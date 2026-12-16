"""Guia do laboratório completo e alerta de interação sem efeitos principais; fórmulas do Excel conferidas."""
import math

from app.lab_explicacoes import GUIA
from app.laboratorio import alertas_interacao

CAMPOS = ("nome", "significado", "interpretar", "risco", "impacto", "investigar", "excel")


def test_guia_cobre_indicadores_e_campos():
    for chave in ("r2", "anova", "t", "residuos", "cook", "vif", "press", "cv", "aic", "bp", "normalidade", "dw", "moran",
                  "boxcox", "interacao", "extrapolacao"):
        assert all(GUIA[chave][c].strip() for c in CAMPOS), chave


def test_alerta_hierarquico():
    vs = [{"nome": "VU", "papel": "dependente", "tipo": "continua", "campo": "valor_unitario"},
          {"nome": "area", "papel": "independente", "tipo": "continua", "campo": "area"},
          {"nome": "area x vagas", "papel": "independente", "tipo": "derivada", "derivada": {"a": "area", "op": "*", "b": "vagas"}}]
    assert len(alertas_interacao(vs)) == 1 and "vagas" in alertas_interacao(vs)[0]
    vs.append({"nome": "vagas", "papel": "independente", "tipo": "discreta", "campo": "vagas"})
    assert alertas_interacao(vs) == []


def test_formula_aic_do_excel_bate_com_o_app():
    from app.estatistica import regressao
    y = [10.0, 12.1, 13.9, 16.2, 18.1, 19.7, 22.3, 24.0]
    x = [1, 2, 3, 4, 5, 6, 7, 8]
    m = regressao(y, {"x": x})
    n, p = m["n"], m["k"] + 1
    excel_aic = n * (math.log(2 * math.pi * m["sq_residuos"] / n) + 1) + 2 * p
    assert math.isclose(excel_aic, m["aic"], rel_tol=1e-12)
    assert math.isclose(excel_aic - 2 * p + math.log(n) * p, m["bic"], rel_tol=1e-12)
