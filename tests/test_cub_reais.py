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
    ("MG", [2265.94, 2575.15, 3161.06]),   # nov/2026; PDF anexado pelo André; pdftotext -layout. R-8 ALTO na linha do PP-4.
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


def test_mg_novembro_2026_19_projetos_sem_padroes_inexistentes():
    ref = json.loads((Path(__file__).parent / "fixtures" / "cub" / "MG.json").read_text())
    p = ler_colunas(ref["fragmentos"]).projetos
    assert len(p) == 19 and ref["competencia"] == "2026-11"
    assert p["R16-N"] == 2506.56 and p["R16-A"] == 3238.12 and p["PP4-N"] == 2962.78 and p["GI"] == 1323.91
    assert "R16-B" not in p and "PP4-A" not in p and "R1-N" in p


def test_go_novembro_2026_coordenadas_perdem_comerciais_e_layout_completa():
    """No PDF do Sinduscon-GO o rótulo "CAL - 8" vem quebrado em fragmentos: por coordenada saem só os 13
    residenciais/RP1Q/GI; o layout do texto completa os 6 comerciais pelo cabeçalho da coluna."""
    ref = json.loads((Path(__file__).parent / "fixtures" / "cub" / "GO.json").read_text())
    from app.cub_adaptadores import ler_layout_texto
    c = ler_colunas(ref["fragmentos"]).projetos
    assert [c["R8-" + k] for k in "BNA"] == [1942.50, 2251.11, 2718.76] and "CAL8-N" not in c
    L = ler_layout_texto(ref["layout"]).projetos
    assert len(L) == 19 and L["CAL8-N"] == 2556.54 and L["CSL16-A"] == 3236.85 and L["GI"] == 1261.17
    assert all(L[k] == v for k, v in c.items())                 # as duas leituras concordam no que têm em comum
