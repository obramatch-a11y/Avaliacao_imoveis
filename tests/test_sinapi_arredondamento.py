"""P01.7 e P01.8 · regra de arredondamento e varredura das 27 UFs.
A fixture é um recorte numérico (20 composições por UF, PE/SP/BA, nov/2026, SD). Os testes com o ZIP real
só rodam se SINAPI_ZIP apontar para SINAPI-2026-11-formato-xlsx.zip (o arquivo oficial não é versionado)."""
import json
import os
import resource
import sys
import time
from decimal import Decimal as D, ROUND_DOWN, ROUND_HALF_UP
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import estatistica_arredondamento as est  # noqa: E402
from app import sinapi_caixa as ca  # noqa: E402

FX = json.loads((Path(__file__).parent / "fixtures" / "sinapi_arredondamento.json").read_text(encoding="utf-8"))
C2 = D("0.01")
REGRAS = {"sem_arredondar": est.METODOS["sem_arredondar"], "arredondar_parcela": est.METODOS["arredondar_parcela"],
          "truncar_parcela": est.METODOS["truncar_parcela"]}


def recalcula(caso, regra):
    total = sum((REGRAS[regra](D(c) * D(u)) for c, u in caso["parcelas"]), D(0))
    return total.quantize(C2, ROUND_HALF_UP)


def test_fixture_tem_20_composicoes_de_3_ufs():
    por_uf = {}
    for c in FX["casos"]:
        por_uf.setdefault(c["uf"], set()).add(c["codigo"])
    assert set(por_uf) == {"PE", "SP", "BA"} and all(len(v) >= 20 for v in por_uf.values())


@pytest.mark.parametrize("caso", FX["casos"], ids=lambda c: f'{c["uf"]}-{c["codigo"]}')
def test_truncar_parcela_reproduz_o_custo_publicado(caso):
    assert recalcula(caso, "truncar_parcela") == D(caso["publicado"]).quantize(C2)


def test_regras_comparadas_na_fixture():
    """Registra a estatística. Na fixture a truncagem acerta tudo; as outras regras ficam muito abaixo."""
    acertos = {r: sum(recalcula(c, r) == D(c["publicado"]).quantize(C2) for c in FX["casos"]) for r in REGRAS}
    n = len(FX["casos"])
    assert acertos["truncar_parcela"] == n
    assert acertos["sem_arredondar"] < 0.5 * n and acertos["arredondar_parcela"] < 0.5 * n


def test_exemplo_104658_pe():
    caso = next(c for c in FX["casos"] if c["codigo"] == "104658" and c["uf"] == "PE")
    assert D(caso["publicado"]) == D("169.53") and recalcula(caso, "truncar_parcela") == D("169.53")


ZIP = os.environ.get("SINAPI_ZIP")
real = pytest.mark.skipif(not ZIP or not Path(ZIP).exists(), reason="defina SINAPI_ZIP com o ZIP oficial de 2026-11")


@real
@pytest.mark.parametrize("uf", ["PE", "SP", "BA"])
def test_truncar_parcela_em_todas_as_composicoes_da_uf(uf):
    r, _ = est.avaliar(Path(ZIP).read_bytes(), "2026-11", uf)
    assert r["avaliadas"] > 5000 and r["acertos"]["truncar_parcela"] == r["avaliadas"]
    assert r["pct"]["sem_arredondar"] < 30 and r["pct"]["arredondar_parcela"] < 30


@real
def test_27_ufs_3_regimes_cabem_em_512_mib():
    raw = Path(ZIP).read_bytes()
    inicio, vazias = time.time(), []
    for uf in ca.UFS:
        for reg in ca.REGIMES:
            n = len(ca.extract(raw, "2026-11", uf, reg, "C"))
            if n == 0:
                vazias.append((uf, reg))
    pico = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
    print(f"\n27 UFs x 3 regimes: {time.time()-inicio:.0f} s, pico RSS {pico:.0f} MiB")
    assert pico < 400
    assert not vazias, f"UF/regime sem composições: {vazias}"
