"""Garante que a plataforma não reintroduz referências a produtos concorrentes.

O termo proibido é montado em partes para que este arquivo não o contenha por extenso.
A busca é global, sem diferenciar maiúsculas de minúsculas, em todo arquivo textual versionado.
"""
import re
import subprocess
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PROIBIDOS = [re.compile("sis" + r"[\s_-]?" + "dea", re.I)]
BINARIOS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".pdf", ".xlsx", ".woff", ".woff2", ".ttf", ".zip", ".gz", ".mp4", ".mp3", ".db", ".sqlite"}


def _arquivos():
    try:
        saida = subprocess.run(["git", "ls-files"], cwd=RAIZ, capture_output=True, text=True, check=True).stdout.split("\n")
        return [RAIZ / p for p in saida if p]
    except Exception:
        return [p for p in RAIZ.rglob("*") if p.is_file() and ".git" not in p.parts]


def test_nenhuma_referencia_proibida_nos_arquivos_mantidos():
    achados = []
    for p in _arquivos():
        if p.suffix.lower() in BINARIOS or not p.is_file():
            continue
        try:
            texto = p.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        nome = str(p.relative_to(RAIZ))
        for rx in PROIBIDOS:
            if rx.search(texto) or rx.search(nome):
                achados.append(nome)
    assert not achados, "Referência proibida em: " + ", ".join(sorted(set(achados)))
