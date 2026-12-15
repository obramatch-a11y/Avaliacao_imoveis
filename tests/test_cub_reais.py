"""Valores conferidos separadamente com pdftotext -layout nos originais."""
import hashlib
import json
import os
from pathlib import Path

import pytest

from app.cub_adaptadores import fragmentos_pdf, ler_colunas


@pytest.mark.parametrize("uf,esperado", [
    ("AL", [1768.50, 1976.57, 2519.61]),
    ("PE", [1934.61, 2182.65, 2680.02]),
    ("BA", [2017.21, 2258.33, 2681.87]),
    ("PB", [1515.52, 1727.12, 2116.83]),
    ("PR", [2334.17, 2745.40, 3332.71]),
    ("DF", [2179.61, 2416.66, 2906.29]),
    ("CE", [2225.49, 2490.79, 2966.57]),   # nov/2026; conferido com pdftotext -layout. O R-8 ALTO fica na linha do PP-4.
])
def test_r8(uf, esperado):
    ref = json.loads((Path(__file__).parent / "fixtures" / "cub" / (uf+".json")).read_text())
    entradas = [ref["fragmentos"]]
    if os.getenv("CUB_ORIGINAIS"):
        pdf = (Path(os.environ["CUB_ORIGINAIS"]) / (uf+".pdf")).read_bytes()
        assert hashlib.sha256(pdf).hexdigest() == ref["sha256"]
        entradas.append(fragmentos_pdf(pdf))
    for frags in entradas:
        dados = ler_colunas(frags)
        assert [dados.projetos["R8-"+k] for k in "BNA"] == esperado
        assert dados.paginas["R8-N"] == (4 if uf == "AL" else 1)


def test_pe_novembro_2026_r8():
    """Segunda fixture de PE (nov/2026, id 101); a de abril (id 94) segue em test_r8."""
    ref = json.loads((Path(__file__).parent / "fixtures" / "cub" / "PE-2026-11.json").read_text())
    dados = ler_colunas(ref["fragmentos"])
    assert [dados.projetos["R8-" + k] for k in "BNA"] == [1992.13, 2264.50, 2778.31]
    assert len(dados.projetos) == 19 and ref["competencia"] == "2026-11"
