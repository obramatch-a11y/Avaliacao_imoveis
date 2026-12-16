"""Sinduscon-TO: registros demonstrativos nunca viram boletim; item real com link passa a ser lido."""
from pathlib import Path

import pytest

from app import cub_adaptadores as c

HTML = (Path(__file__).parent / "fixtures" / "cub" / "TO-site-demonstrativo.html").read_text(encoding="utf-8")


def test_site_so_com_demonstrativos_nao_gera_link():
    with pytest.raises(LookupError, match="demonstrativos"):
        c.links_estaduais("TO", HTML)


def test_item_real_com_link_e_reconhecido():
    real = ('<ul><li><p>Novembro de 2026</p><p>CUB/TO — novembro de 2026</p>'
            '<a href="/api/public/files/cub-nov-2026.pdf">Baixar</a></li>'
            '<li><p>Outubro de 2026</p><p>[Demonstrativo] CUB/TO</p><a href="/x.pdf">b</a></li></ul>')
    assert c.links_estaduais("TO", real) == {"2026-11": "https://sinduscon-to.org.br/api/public/files/cub-nov-2026.pdf"}
