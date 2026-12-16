"""Sinduscon-SE: leitura do boletim de novembro/2026 (texto em layout do PDF oficial) e conferências de segurança."""
from pathlib import Path

import pytest

from app import cub_adaptadores as c

LAYOUT = (Path(__file__).parent / "fixtures" / "cub" / "SE-2026-11.layout.txt").read_text(encoding="utf-8")


def test_se_le_os_19_projetos_e_confere_parcelas():
    leitura = c.totais_se(LAYOUT)
    assert len(leitura.projetos) == 19
    assert leitura.projetos["R8-N"] == 2105.07
    assert leitura.projetos["R1-B"] == 1939.18
    assert leitura.projetos["PIS"] == 1388.18
    assert leitura.projetos["GI"] == 1169.87
    assert any("sem título" in a for a in leitura.avisos)


def test_se_recusa_total_que_nao_fecha():
    adulterado = LAYOUT.replace("2.105,07", "2.205,07")
    with pytest.raises(ValueError, match="não fecham"):
        c.totais_se(adulterado)


def test_se_recusa_bloco_baixo_sem_pis():
    sem_pis = LAYOUT.replace("PIS", "XXX", 1)
    with pytest.raises(ValueError):
        c.totais_se(sem_pis)
