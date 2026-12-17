"""Indicadores de uso de códigos SINAPI nas contratações públicas (PNCP), atualizados todo dia pelo GitHub Actions.

Uso: python -m scripts.pncp_indicadores PASTA [--dias 2] [--max-compras 60]
     (PASTA = worktree do branch pncp-dados)

Fontes (só oficiais, documentadas no manual do PNCP):
- API de consulta: https://pncp.gov.br/api/consulta/v1/contratacoes/publicacao  (lista compras publicadas)
- API PNCP de arquivos: https://pncp.gov.br/api/pncp/v1/orgaos/{cnpj}/compras/{ano}/{seq}/arquivos (lista anexos)
- Download: pelo campo `url` que o próprio PNCP devolve.
O código só conta se a linha da planilha disser SINAPI, o código existir no catálogo oficial (espelho com SHA-256),
a unidade for a do catálogo e houver quantidade e preço (regras em scripts/pncp_coleta_anexos.py).
Cada compra conta uma vez por código. Uma compra já processada nunca é contada de novo.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.pncp_coleta_anexos import Cliente, coletar, itens_da_compra  # noqa: E402

ARQUIVO = "pncp.json"


def catalogo_oficial() -> tuple[dict, str]:
    """Catálogo SINAPI (código -> descrição, unidade) do espelho oficial mais recente, com SHA-256 conferido."""
    import asyncio
    from app import sinapi_caixa as s, sinapi_espelho as e
    ultimas = sorted({x["competencia"] for x in asyncio.run(e.manifesto())}, reverse=True)
    for mes in ultimas:
        try:
            dados, entrada = asyncio.run(e.ler(mes)) or (None, None)
            if dados is None:
                continue
        except Exception:  # noqa: BLE001
            continue
        cat = {}
        for tipo in "CI":
            for cod, desc, un, *_ in s.extract(dados, mes, "PE", "SD", tipo):
                cat[str(cod)] = (desc, un)
        return cat, f"SINAPI {mes} (SHA-256 {entrada['sha256'][:12]})"
    raise SystemExit("sem catálogo SINAPI no espelho")


def agregar(base: dict, itens: list[dict], catalogo: dict, janela: list[str], stats: dict, origem_cat: str) -> dict:
    compras, cods = base.setdefault("compras", {}), base.setdefault("codigos", {})
    novas: dict[str, set] = {}
    for it in itens:
        cid = it.get("compra")
        if not cid or cid in compras:
            continue
        novas.setdefault(cid, set()).add(it["codigo"])
        compras_info = novas.setdefault("__info__" + cid, set())
        compras_info.add((it.get("uf") or "??", (it.get("data") or "")[:7]))
    for cid, codigos in list(novas.items()):
        if cid.startswith("__info__"):
            continue
        uf, mes = sorted(novas["__info__" + cid])[0]
        compras[cid] = {"uf": uf, "mes": mes, "codigos": len(codigos), "servicos": sorted(codigos)}
        for cod in codigos:
            desc, un = catalogo[cod]
            c = cods.setdefault(cod, {"descricao": desc, "unidade": un, "compras": 0, "ufs": {}, "meses": {}})
            c["compras"] += 1
            c["ufs"][uf] = c["ufs"].get(uf, 0) + 1
            c["meses"][mes] = c["meses"].get(mes, 0) + 1
    base.setdefault("coletas", []).append({"janela": janela, "em": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                                           "compras_novas": sum(1 for k in novas if not k.startswith("__info__")),
                                           "stats": {k: v for k, v in stats.items() if k != "motivos"}, "motivos": stats.get("motivos", {})})
    base["coletas"] = base["coletas"][-90:]
    base["catalogo"] = origem_cat
    base["atualizado_em"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    base["fonte"] = "PNCP (API de consulta, API de arquivos e download pelo endereço oficial)"
    return base


CID = re.compile(r"^(\d{14})-\d+-(\d+)/(\d{4})$")


def vincular_antigas(base: dict, cli, catalogo: dict, maximo: int = 10, log=print) -> dict:
    """Recupera a lista de serviços SINAPI das contratações antigas, que só têm a contagem de códigos.

    Não mexe nas contagens agregadas (elas já incluem essas contratações). A lista só é gravada se reproduz a
    contagem guardada; se o PNCP devolver outra coisa, registra a divergência em `auditoria_vinculos` e não grava.
    Leitura vazia ou divergente é repetida nas próximas coletas, até 3 tentativas; vinculada não é relida."""
    compras, aud = base.get("compras", {}), base.setdefault("auditoria_vinculos", {})
    TENTATIVAS = 3  # leitura que falha (rede, anexo fora do ar) ou diverge é repetida até 3 vezes antes de ficar como está

    def pendente(c, v):
        a = aud.get(c)
        return v.get("servicos") is None and (a is None or (a["situacao"] in ("divergente", "sem_leitura") and a.get("tentativas", 1) < TENTATIVAS))
    pendentes = [c for c, v in sorted(compras.items()) if pendente(c, v)][:maximo]
    res = dict(tentadas=0, vinculadas=0, divergentes=0, sem_leitura=0, interrompida=False)
    stats = dict(compras_vistas=0, compras_triadas=0, anexos_listados=0, arquivos_lidos=0, bancos_de_custos=0, motivos={}, erros=0)
    agora = datetime.now(timezone.utc).isoformat(timespec="seconds")
    for cid in pendentes:
        m = CID.match(cid)
        info = compras[cid]
        if not m:
            aud[cid] = {"situacao": "identificador fora do padrão", "em": agora}
            continue
        c = {"orgaoEntidade": {"cnpj": m[1]}, "anoCompra": int(m[3]), "sequencialCompra": int(m[2]), "numeroControlePNCP": cid,
             "unidadeOrgao": {"ufSigla": info["uf"]}, "dataPublicacaoPncp": info["mes"] + "-01"}
        try:
            itens = itens_da_compra(cli, catalogo, c, stats, set(), log=log)
        except RuntimeError:
            res["interrompida"] = True
            break
        res["tentadas"] += 1
        achados = {it["codigo"] for it in itens if it.get("compra") == cid}
        if len(achados) == info.get("codigos") and achados <= set(base.get("codigos", {})):
            info["servicos"] = sorted(achados)
            aud[cid] = {"situacao": "vinculada", "em": agora}
            res["vinculadas"] += 1
        else:
            n = aud.get(cid, {}).get("tentativas", 0) + 1
            aud[cid] = {"situacao": "divergente" if achados else "sem_leitura", "esperado": info.get("codigos"),
                        "achado": len(achados), "tentativas": n, "em": agora}
            res["divergentes" if achados else "sem_leitura"] = res.get("divergentes" if achados else "sem_leitura", 0) + 1
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pasta")
    ap.add_argument("--dias", type=int, default=2)
    ap.add_argument("--max-compras", type=int, default=60)
    ap.add_argument("--limite", type=int, default=600)
    ap.add_argument("--vincular-antigas", type=int, default=0, help="relê até N contratações antigas sem lista de serviços")
    a = ap.parse_args()
    pasta = Path(a.pasta)
    pasta.mkdir(parents=True, exist_ok=True)
    caminho = pasta / ARQUIVO
    base = json.loads(caminho.read_text(encoding="utf-8")) if caminho.exists() else {"versao": 1}
    catalogo, origem = catalogo_oficial()
    ate = date.today() - timedelta(days=1)
    de = ate - timedelta(days=a.dias - 1)
    janela = [de.strftime("%Y%m%d"), ate.strftime("%Y%m%d")]
    cli = Cliente(a.limite)
    itens, stats = coletar(cli, catalogo, *janela, max_compras=a.max_compras)
    agregar(base, itens, catalogo, janela, stats, origem)
    if a.vincular_antigas:
        base["coletas"][-1]["vinculos"] = vincular_antigas(base, cli, catalogo, a.vincular_antigas)
    caminho.write_text(json.dumps(base, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")
    print(json.dumps(base["coletas"][-1], ensure_ascii=False))


if __name__ == "__main__":
    main()
