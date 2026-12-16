"""Sinduscon-RS e Sinduscon-MS: leitura dos boletins de novembro/2026 (texto dos PDFs oficiais) e conferências."""
from pathlib import Path

import pytest

from app import cub_adaptadores as c

PASTA = Path(__file__).parent / "fixtures" / "cub"
RS = (PASTA / "RS-2026-11.txt").read_text(encoding="utf-8")
MS = (PASTA / "MS-2026-11.layout.txt").read_text(encoding="utf-8")


def test_rs_19_projetos_conferidos_pela_composicao():
    l = c.totais_rs(RS)
    assert len(l.projetos) == 19 and not l.avisos
    assert l.projetos["R8-N"] == 2985.45 and l.projetos["CSL16-A"] == 4723.41 and l.projetos["GI"] == 1421.94


def test_rs_recusa_tabela_diferente_da_composicao():
    with pytest.raises(ValueError):
        c.totais_rs(RS.replace("2.985,45", "2.995,45", 1))


def test_ms_19_projetos_pela_posicao_da_coluna():
    l = c.totais_ms(MS)
    assert len(l.projetos) == 19
    assert l.projetos["R8-N"] == 1882.98 and l.projetos["R16-N"] == 1832.45 and l.projetos["R16-A"] == 2432.52
    assert l.projetos["PIS"] == 1292.11 and l.projetos["R8-A"] == 2248.29


def test_ms_recusa_destaque_divergente():
    with pytest.raises(ValueError):
        c.totais_ms(MS.replace("R8-N = R$ 1.882,98", "R8-N = R$ 1.892,98"))


def test_ms_ano_vem_da_pasta_de_publicacao():
    html = ('<a href="http://sindusconms.com.br/wp-content/uploads/2026/01/11-NOV-NBR_12721_2006.pdf">a</a>'
            '<a href="http://sindusconms.com.br/wp-content/uploads/2026/12/11-NOV-NBR_12721_2006.pdf">b</a>'
            '<a href="http://sindusconms.com.br/wp-content/uploads/2026/12/11-NOVEMBRO-DESONERADO-NBR_12721_2006.pdf">c</a>')
    links = c.links_estaduais("MS", html)
    assert links == {"2025-11": "https://sindusconms.com.br/wp-content/uploads/2026/01/11-NOV-NBR_12721_2006.pdf",
                     "2026-11": "https://sindusconms.com.br/wp-content/uploads/2026/12/11-NOV-NBR_12721_2006.pdf"}
