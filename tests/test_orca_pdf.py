"""PDF profissional do Orça (P04.c): mesmos números do Excel, ressalvas e anexo de composições."""
import io
from fractions import Fraction

import pytest
from fastapi.testclient import TestClient
from pypdf import PdfReader

from app.main import app
from app.orca_pdf import brl, calcular, gerar_pdf
from tests.test_composicoes import adaptada

BDI = dict(AC=4, S=0.8, G=0.4, R=1.27, DF=1.23, L=7.4, I=8.65)


def corpo(**kw):
    c = dict(bdi=dict(BDI), meta=dict(titulo="Reforma da Escola Municipal", obra="Bloco B", local="Recife/PE",
                                responsavel="Eng. Fulano de Tal", registro="CREA-PE 0000", uf="PE",
                                competencia="2026-11", regime="SD", hash="a0cc876c6a202f5f" + "0" * 48),
             servicos=[dict(etapa="Alvenaria", codigo="103322", descricao="Alvenaria de vedação", unidade="m²",
                            quantidade=120.5, custo_unitario=78.37),
                       dict(etapa="Alvenaria", codigo="87878", descricao="Chapisco", unidade="m²", quantidade=241,
                            custo_unitario=4.91),
                       dict(etapa="Pintura", codigo="88489", descricao="Pintura látex — duas demãos", unidade="m²",
                            quantidade=241, custo_unitario=None),
                       dict(etapa="Pintura", codigo="96135", descricao="Massa corrida", unidade="m²", quantidade=241,
                            custo_unitario=17.04)],
             cronograma=dict(periodos=3, etapas=[dict(etapa="Alvenaria", percentuais=[60, 40, 0]),
                                                 dict(etapa="Pintura", percentuais=[0, 30, 70])]))
    c.update(kw)
    return c


def texto(pdf):
    return "\n".join(p.extract_text() for p in PdfReader(io.BytesIO(pdf)).pages)


def test_numeros_iguais_ao_excel_e_independentes():
    r = calcular(corpo())
    F = lambda x: Fraction(str(x))
    bdi = ((1 + (F(4) + F("0.8") + F("0.4") + F("1.27")) / 100) * (1 + F("1.23") / 100) * (1 + F("7.4") / 100)
           / (1 - F("8.65") / 100)) - 1
    direto = F("120.5") * F("78.37") + 241 * F("4.91") + 241 * F("17.04")
    assert abs(Fraction(r["direto"]) - direto) < Fraction(1, 10**8)
    assert abs(Fraction(r["preco"]) - direto * (1 + bdi)) < Fraction(1, 10**6)
    assert r["sem_custo"] == 1
    cr = r["crono"]
    assert abs(cr["acumulado"][-1] - r["preco"]) < 1e-6      # o cronograma fecha no preço total


def test_pdf_contem_partes_e_alertas():
    pdf, ass, _ = gerar_pdf(corpo())
    assert pdf[:5] == b"%PDF-" and len(ass) == 64
    t = texto(pdf)
    for trecho in ("Reforma da Escola Municipal", "Composição do BDI", "Planilha orçamentária", "Cronograma",
                   "SEM CUSTO", "INCOMPLETO", "Subtotal", "TOTAL GERAL", "Ressalvas", "CREA-PE 0000", "Página 1"):
        assert trecho in t, trecho
    r = calcular(corpo())
    assert brl(r["direto"]) in t and brl(r["preco"]) in t


def test_composicao_vinculada_vai_ao_anexo():
    from app.composicoes import calcular as cc
    custo = cc(adaptada())["custo_unitario"]
    c = corpo(composicoes=[adaptada()])
    c["servicos"][0].update(custo_unitario=custo, composicao=0, codigo="C1")
    pdf, _, r = gerar_pdf(c)
    t = texto(pdf)
    assert "Composições próprias e adaptadas" in t and "Justificativa técnica" in t and "Alterações frente" in t
    assert "(própria)" in t and r["linhas"][0]["composicao"] == 0


def test_custo_divergente_da_composicao_bloqueia():
    c = corpo(composicoes=[adaptada()])
    c["servicos"][0].update(custo_unitario=1.0, composicao=0)
    res = TestClient(app).post("/api/orca/pdf", json=c)
    assert res.status_code == 422 and "difere" in res.json()["erro"]


@pytest.mark.parametrize("mexe", [lambda c: c["servicos"][0].update(composicao=3),
                                  lambda c: c["bdi"].pop("L"),
                                  lambda c: c["servicos"][1].update(quantidade=0)])
def test_rejeicoes(mexe):
    c = corpo(composicoes=[adaptada()])
    mexe(c)
    assert TestClient(app).post("/api/orca/pdf", json=c).status_code == 422


def test_rota_pdf_e_muitos_periodos():
    c = corpo()
    c["cronograma"] = dict(periodos=15, etapas=[dict(etapa="Alvenaria", percentuais=[100] + [0] * 14),
                                                 dict(etapa="Pintura", percentuais=[0] * 14 + [100])])
    res = TestClient(app).post("/api/orca/pdf", json=c)
    assert res.status_code == 200 and res.headers["content-type"] == "application/pdf"
    assert len(res.headers["x-assinatura-conteudo"]) == 64
    assert "Mês 15" in texto(res.content)
