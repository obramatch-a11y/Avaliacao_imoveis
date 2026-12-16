"""CUB pré-coletado: lido do branch `cub-dados` (atualizado todo dia pelo GitHub Actions).

O usuário não espera consulta a site nenhum: o app entrega o último boletim oficial já coletado e diz de que mês é.
Se o GitHub não responder, usa a reserva validada que vai junto com o app (app/cub_arquivo.json).
"""
from __future__ import annotations

import json
import time
from datetime import date

URL = "https://raw.githubusercontent.com/obramatch-a11y/Avaliacao_imoveis/cub-dados/cub.json"
VALIDADE = 3600
_cache: dict = {"em": 0.0, "dados": None}

_MESES = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split()


def mes_extenso(mes: str) -> str:
    a, m = mes.split("-")
    return f"{_MESES[int(m) - 1]}/{a}"


def esperado(hoje: date | None = None) -> str:
    """O boletim de um mês sai no mês seguinte: em dezembro, o esperado é o de novembro."""
    hoje = hoje or date.today()
    a, m = (hoje.year, hoje.month - 1) if hoje.month > 1 else (hoje.year - 1, 12)
    return f"{a}-{m:02d}"


def defasagem(mes: str, hoje: date | None = None) -> int:
    e = esperado(hoje)
    return max(0, (int(e[:4]) - int(mes[:4])) * 12 + int(e[5:]) - int(mes[5:]))


async def carregar(cliente=None) -> dict | None:
    if _cache["dados"] is not None and time.monotonic() - _cache["em"] < VALIDADE:
        return _cache["dados"]
    import httpx
    try:
        if cliente is None:
            async with httpx.AsyncClient(timeout=10) as cli:
                r = await cli.get(URL)
        else:
            r = await cliente.get(URL)
        r.raise_for_status()
        dados = r.json()
        if not isinstance(dados.get("ufs"), dict):
            raise ValueError("cub.json sem UFs")
    except Exception:  # noqa: BLE001
        return _cache["dados"]          # mantém a última cópia boa em memória (ou None)
    _cache.update(em=time.monotonic(), dados=dados)
    return dados


def montar(rec: dict, coletado_em: str = "", hoje: date | None = None) -> dict:
    mes = rec["mes"]
    atraso = defasagem(mes, hoje)
    aviso = ""
    if atraso:
        aviso = (f"Último boletim disponível nesta consulta: {mes_extenso(mes)}. "
                 f"Não foi possível confirmar o de {mes_extenso(esperado(hoje))}.")
    return {**rec, "competencia": mes, "mes_extenso": mes_extenso(mes), "defasagem_meses": atraso,
            "aviso_competencia": aviso, "coletado_automaticamente": True,
            "verificado_em": rec.get("verificado_em") or coletado_em}


async def obter(uf: str, competencia: str = "", hoje: date | None = None) -> dict | None:
    dados = await carregar()
    if dados:
        if competencia:
            h = dados.get("historico", {}).get(uf, {}).get(competencia)
            if h:
                return montar({"uf": uf, "mes": competencia, **h}, dados.get("coletado_em", ""), hoje)
        elif uf in dados["ufs"]:
            return montar(dados["ufs"][uf], dados.get("coletado_em", ""), hoje)
    from app import cub_arquivo
    guardado = cub_arquivo.obter(uf, competencia)
    if guardado:
        return {**montar(guardado, "", hoje), "coletado_automaticamente": False}
    return None
