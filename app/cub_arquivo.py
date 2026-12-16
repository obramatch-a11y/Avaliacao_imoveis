"""Contingência: boletins lidos da fonte oficial em data anterior. Nunca é apresentada como consulta atual."""
import json
from pathlib import Path

ARQUIVO = Path(__file__).with_name("cub_arquivo.json")


def obter(uf: str, competencia: str = "") -> dict | None:
    """Boletim arquivado da UF (e da competência exata, se pedida). Sem competência, o mais recente."""
    try:
        boletins = json.loads(ARQUIVO.read_text(encoding="utf-8"))["boletins"]
    except (OSError, ValueError, KeyError):
        return None
    achados = [b for b in boletins if b["uf"] == uf and (not competencia or b["mes"] == competencia)]
    if not achados:
        return None
    b = dict(max(achados, key=lambda x: x["mes"]))
    b.update(arquivo_historico=True, desatualizado=True,
             fonte=f"{b['entidade']} · cópia arquivada, lida da fonte oficial em {b['obtido'][:10]}")
    return b
