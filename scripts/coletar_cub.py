"""Coleta automática do CUB/m² das 27 UFs (executada diariamente pelo GitHub Actions).

Uso: python -m scripts.coletar_cub PASTA   (PASTA = worktree do branch cub-dados)

Regras:
- Só fontes oficiais: site do Sinduscon da UF ou portal da CBIC (cub.org.br). Agregadores nunca entram.
- Um boletim só substitui o guardado se for da mesma competência ou mais novo.
- Falha de consulta nunca apaga dado: o boletim anterior fica, e a falha é registrada.
- Cada competência lida entra também no histórico da UF (até 24 meses).
"""
from __future__ import annotations

import asyncio
import json
import sys
from datetime import date, datetime, timezone
from pathlib import Path

ARQUIVO = "cub.json"
MESES_HISTORICO = 24


def meses_recentes(hoje: date, n: int) -> list[str]:
    a, m, saida = hoje.year, hoje.month, []
    for _ in range(n):
        m -= 1
        if m < 1:
            a, m = a - 1, 12
        saida.append(f"{a}-{m:02d}")
    return saida


def normalizar(uf: str, r: dict, via: str) -> dict:
    mes = r.get("competencia") or r.get("mes")
    if not mes or not r.get("projetos"):
        raise ValueError("boletim sem competência ou sem projetos")
    if r.get("nao_oficial"):
        raise ValueError("fonte não oficial recusada")
    return {
        "uf": uf, "mes": mes, "projetos": r["projetos"],
        "entidade": r.get("entidade") or r.get("sinduscon") or f"Sinduscon-{uf}",
        "fonte": r.get("fonte") or r.get("entidade"), "url": r.get("url"), "sha256": r.get("sha256"),
        "via": via, "obtido": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "nao_identificados": r.get("nao_identificados") or [], "avisos": r.get("avisos") or [],
    }


async def consultar(uf: str, hoje: date) -> tuple[dict | None, list[str]]:
    import httpx
    from app import cub
    from app.cub_adaptadores import REGISTRO, AdaptadorCBIC, Estadual, oficial
    log: list[str] = []
    achados: list[dict] = []
    ad = REGISTRO.get(uf)
    if ad is not None and not isinstance(ad, AdaptadorCBIC):
        tentativas = [""] + meses_recentes(hoje, 1) if isinstance(ad, Estadual) else meses_recentes(hoje, 3)
        for mes in tentativas:
            try:
                achados.append(normalizar(uf, await asyncio.wait_for(oficial(uf, mes), 90), "sinduscon"))
                break
            except Exception as e:  # noqa: BLE001
                log.append(f"Sinduscon {mes or 'mais recente'}: {type(e).__name__}: {str(e)[:120]}")
    if uf in cub.CBIC_UFS:
        try:
            async with httpx.AsyncClient(timeout=25, follow_redirects=True, headers={"User-Agent": "ObraMatchAvalia/5.2 (leitura de boletins CUB publicos)"}) as cli:
                r = await asyncio.wait_for(cub._cbic(cli, uf, log.append), 240)
            if r:
                achados.append(normalizar(uf, r, "cbic"))
        except Exception as e:  # noqa: BLE001
            log.append(f"CBIC: {type(e).__name__}: {str(e)[:120]}")
    if not achados:
        if not log:
            log.append("sem fonte oficial conhecida")
        return None, log
    # o mais novo; empate fica com o site do próprio Sinduscon
    return max(achados, key=lambda b: (b["mes"], b["via"] == "sinduscon")), log


def assinatura(d: dict) -> str:
    """O que importa para o usuário: competência e valores de cada UF, e quais UFs falharam."""
    return json.dumps({"ufs": {u: (r["mes"], r.get("sha256"), r["projetos"]) for u, r in d.get("ufs", {}).items()},
                       "falhas": sorted(d.get("falhas", {}))}, sort_keys=True)


def semente() -> dict:
    """Primeira carga: parte da reserva validada no repositório (app/cub_arquivo.json)."""
    from app.cub_arquivo import ARQUIVO as RESERVA
    dados = {"versao": 1}
    for b in json.loads(RESERVA.read_text(encoding="utf-8"))["boletins"]:
        rec = {"uf": b["uf"], "mes": b["mes"], "projetos": b["projetos"], "entidade": b.get("entidade"),
               "fonte": b.get("entidade"), "url": b.get("url"), "sha256": b.get("sha256"), "via": "reserva",
               "obtido": b.get("obtido"), "nao_identificados": b.get("nao_identificados") or [], "avisos": b.get("avisos") or []}
        mesclar(dados, b["uf"], rec, [], b.get("obtido") or "")
    dados["falhas"] = {}
    return dados


def mesclar(anterior: dict, uf: str, novo: dict | None, log: list[str], agora: str) -> None:
    ufs, hist, falhas = anterior.setdefault("ufs", {}), anterior.setdefault("historico", {}), anterior.setdefault("falhas", {})
    if novo is None:
        falhas[uf] = {"em": agora, "log": log[-4:]}
        return
    falhas.pop(uf, None)
    atual = ufs.get(uf)
    if atual is not None and (atual["mes"], atual.get("sha256"), atual["projetos"]) == (novo["mes"], novo.get("sha256"), novo["projetos"]):
        novo = atual                       # mesmo boletim: mantém a data em que foi lido pela primeira vez
    elif atual is None or novo["mes"] >= atual["mes"]:
        ufs[uf] = novo
    ufs[uf]["verificado_em"] = agora
    h = hist.setdefault(uf, {})
    h[novo["mes"]] = {k: novo.get(k) for k in ("projetos", "entidade", "fonte", "url", "sha256", "via", "obtido")}
    for velho in sorted(h)[:-MESES_HISTORICO]:
        del h[velho]


async def coletar(pasta: Path, ufs: list[str] | None = None) -> dict:
    from app.cub_adaptadores import UFS, registrar_padrao
    registrar_padrao()
    caminho = pasta / ARQUIVO
    dados = json.loads(caminho.read_text(encoding="utf-8")) if caminho.exists() else semente()
    hoje = date.today()
    agora = datetime.now(timezone.utc).isoformat(timespec="seconds")
    trava = asyncio.Semaphore(4)

    async def uma(uf):
        async with trava:
            return uf, *(await consultar(uf, hoje))

    for uf, novo, log in await asyncio.gather(*[uma(u) for u in (ufs or UFS)]):
        mesclar(dados, uf, novo, log, agora)
        print(f"{uf}: {novo['mes'] + ' via ' + novo['via'] if novo else 'falhou: ' + ' | '.join(log[-2:])}")
    dados["coletado_em"] = agora
    if caminho.exists() and assinatura(dados) == assinatura(json.loads(caminho.read_text(encoding="utf-8"))) \
            and hoje.weekday() != 0:
        print("sem mudança nos boletins; arquivo não regravado (a verificação é registrada às segundas)")
        return dados
    caminho.write_text(json.dumps(dados, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")
    return dados


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit("uso: python -m scripts.coletar_cub PASTA [UF ...]")
    destino = Path(sys.argv[1])
    destino.mkdir(parents=True, exist_ok=True)
    resultado = asyncio.run(coletar(destino, sys.argv[2:] or None))
    if not resultado.get("ufs"):
        raise SystemExit("nenhuma UF coletada")
