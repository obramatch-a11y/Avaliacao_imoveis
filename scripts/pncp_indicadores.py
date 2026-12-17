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
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.pncp_coleta_anexos import Cliente, coletar  # noqa: E402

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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pasta")
    ap.add_argument("--dias", type=int, default=2)
    ap.add_argument("--max-compras", type=int, default=60)
    ap.add_argument("--limite", type=int, default=600)
    a = ap.parse_args()
    pasta = Path(a.pasta)
    pasta.mkdir(parents=True, exist_ok=True)
    caminho = pasta / ARQUIVO
    base = json.loads(caminho.read_text(encoding="utf-8")) if caminho.exists() else {"versao": 1}
    catalogo, origem = catalogo_oficial()
    ate = date.today() - timedelta(days=1)
    de = ate - timedelta(days=a.dias - 1)
    janela = [de.strftime("%Y%m%d"), ate.strftime("%Y%m%d")]
    itens, stats = coletar(Cliente(a.limite), catalogo, *janela, max_compras=a.max_compras)
    agregar(base, itens, catalogo, janela, stats, origem)
    caminho.write_text(json.dumps(base, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")
    print(json.dumps(base["coletas"][-1], ensure_ascii=False))


if __name__ == "__main__":
    main()
