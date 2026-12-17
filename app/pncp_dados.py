"""Indicadores de uso de códigos SINAPI em contratações públicas (PNCP), lidos do branch `pncp-dados`.

São contagens de contratações (cada compra conta uma vez por código), não preços. Atualizado todo dia pelo GitHub
Actions (scripts/pncp_indicadores.py). Amostra: as contratações processadas até agora, não o universo do PNCP.
"""
from __future__ import annotations

import time

URL = "https://raw.githubusercontent.com/obramatch-a11y/Avaliacao_imoveis/pncp-dados/pncp.json"
VALIDADE = 3600
_cache: dict = {"em": 0.0, "dados": None}


async def carregar() -> dict | None:
    if _cache["dados"] is not None and time.monotonic() - _cache["em"] < VALIDADE:
        return _cache["dados"]
    import httpx
    try:
        async with httpx.AsyncClient(timeout=10) as cli:
            r = await cli.get(URL)
        r.raise_for_status()
        dados = r.json()
        if not isinstance(dados.get("codigos"), dict):
            raise ValueError
    except Exception:  # noqa: BLE001
        return _cache["dados"]
    _cache.update(em=time.monotonic(), dados=dados)
    return dados


def resumo(dados: dict, uf: str = "", codigo: str = "") -> dict:
    compras = dados.get("compras", {})
    base = {"fonte": dados.get("fonte"), "atualizado_em": dados.get("atualizado_em"), "catalogo": dados.get("catalogo"),
            "contratacoes": len(compras), "contratacoes_uf": sum(1 for c in compras.values() if c["uf"] == uf) if uf else None,
            "nota": "Contagem de contratações publicadas no PNCP cujas planilhas citam o código SINAPI. Amostra em formação, não é o universo."}
    cods = dados.get("codigos", {})
    if codigo:
        c = cods.get(codigo)
        return {**base, "codigo": codigo, "uso": c and {"compras": c["compras"], "ufs": c["ufs"], "meses": dict(sorted(c["meses"].items())),
                                                       "descricao": c["descricao"], "unidade": c["unidade"]}}
    return {**base, "uf": uf or None,
            "codigos": {k: [v["compras"], v["ufs"].get(uf, 0) if uf else v["compras"]] for k, v in cods.items()}}


def painel(dados: dict) -> dict:
    """Séries independentes. O arquivo histórico não associa cada código a uma compra."""
    import re
    compras = []
    for controle, c in dados.get("compras", {}).items():
        match = re.fullmatch(r"(\d{14})-\d+-\d+/\d{4}", controle)
        compras.append({"controle": controle, "cnpj": match[1] if match else "",
                        "uf": c["uf"], "mes": c["mes"], "quantidade": c["codigos"], "servicos": c.get("servicos")})
    return {"atualizado": dados.get("atualizado_em"), "catalogo": dados.get("catalogo"),
            "compras": compras,
            "servicos": [{"codigo": k, "nome": c["descricao"], "unidade": c["unidade"],
                          "total": c["compras"], "ufs": c["ufs"]}
                         for k, c in dados["codigos"].items()]}
