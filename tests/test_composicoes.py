"""Composições próprias e adaptadas (P04.c): aritmética exata, rastreio e bloqueios."""
from decimal import Decimal
from fractions import Fraction
import math

import pytest
from fastapi.testclient import TestClient

from app import composicoes as comp
from app.main import app

ORIGINAL = [
    dict(tipo="mao de obra", codigo="88309", descricao="PEDREIRO COM ENCARGOS", unidade="H", coeficiente=0.6, custo_unitario=27.53),
    dict(tipo="mao de obra", codigo="88316", descricao="SERVENTE COM ENCARGOS", unidade="H", coeficiente=0.3, custo_unitario=21.17),
    dict(tipo="auxiliar", codigo="87292", descricao="ARGAMASSA TRAÇO 1:2:8", unidade="M3", coeficiente=0.0163, custo_unitario=567.89),
    dict(tipo="material", codigo="7271", descricao="BLOCO CERÂMICO 9X19X19", unidade="UN", coeficiente=27.21, custo_unitario=0.93),
]


def adaptada(**kw):
    itens = [dict(x) for x in ORIGINAL]
    itens[3]["coeficiente"] = 28.5          # perda maior justificada
    itens.append(dict(tipo="material", codigo="", descricao="TELA DE AMARRAÇÃO", unidade="M", coeficiente=0.8,
                      custo_unitario=2.4, fonte="Cotação Loja X 10/12/2026"))
    c = dict(origem="adaptada", descricao="ALVENARIA BLOCO 9X19X19 COM TELA", unidade="M2",
             justificativa="Projeto estrutural exige tela de amarração a cada 2 fiadas e perda de 4,7 % nos blocos.",
             itens=[dict(x, fonte=x.get("fonte") or "SINAPI 2026-11 PE SD") for x in itens],
             base=dict(codigo="103322", competencia="2026-11", uf="PE", regime="SD", hash="a" * 64, unidade="M2",
                       descricao="ALVENARIA ORIGINAL", custo_publicado=None, itens=ORIGINAL))
    c.update(kw)
    return c


def referencia(itens, truncar=True):
    """Cálculo independente com frações exatas."""
    tot = Fraction(0)
    for x in itens:
        p = Fraction(str(x["coeficiente"])) * Fraction(str(x["custo_unitario"]))
        tot += Fraction(math.floor(p * 100), 100) if truncar else p
    return tot


def test_trunca_cada_parcela_e_confere_com_fracoes():
    r = comp.calcular(adaptada())
    itens = adaptada()["itens"]
    assert Fraction(str(r["custo_unitario"])) == referencia(itens)
    # 0,0163 × 567,89 = 9,256607 → 9,25 (truncado, não 9,26)
    aux = next(i for i in r["itens"] if i["codigo"] == "87292")
    assert aux["parcela"] == 9.25
    assert r["base"]["custo_recalculado"] == float(referencia(ORIGINAL))


def test_sem_arredondar_arredonda_so_o_total():
    r = comp.calcular(adaptada(regra="sem_arredondar"))
    esperado = Decimal(str(referencia(adaptada()["itens"], truncar=False).numerator)) / referencia(adaptada()["itens"], False).denominator
    assert r["custo_unitario"] == float(esperado.quantize(Decimal("0.01")))


def test_alteracoes_registradas():
    r = comp.calcular(adaptada())
    tipos = {(a["tipo"], a["item"]) for a in r["alteracoes"]}
    assert ("coeficiente", "7271") in tipos and ("incluido", "TELA DE AMARRAÇÃO") in tipos
    assert len(r["alteracoes"]) == 2
    assert r["variacao_pct"] > 0


def test_custo_ausente_nao_vira_zero():
    c = adaptada()
    c["itens"][4]["custo_unitario"] = None
    r = comp.calcular(c)
    assert r["incompleta"] and r["custo_unitario"] is None and r["sem_custo"] == ["TELA DE AMARRAÇÃO"]


@pytest.mark.parametrize("mexe,erro", [
    (lambda c: c.update(justificativa="curta"), "justificativa"),
    (lambda c: c.update(base=None), "origem"),
    (lambda c: c["itens"][0].update(coeficiente=0), "positivo"),
    (lambda c: c["itens"][0].update(fonte=""), "fonte"),
    (lambda c: c["itens"].append(dict(c["itens"][0])), "repetido"),
    (lambda c: c.update(unidade="M3"), "unidade"),
    (lambda c: c["itens"][1].update(coeficiente=float("nan")), "inválido"),
])
def test_bloqueios(mexe, erro):
    c = adaptada()
    mexe(c)
    with pytest.raises(comp.Invalida, match=erro):
        comp.calcular(c)


def test_sem_alteracao_avisa():
    c = adaptada(itens=[dict(x, fonte="SINAPI") for x in ORIGINAL])
    r = comp.calcular(c)
    assert r["alteracoes"] == [] and any("publicada" in a for a in r["avisos"])


def test_propria_e_assinatura_estavel():
    c = dict(origem="propria", descricao="LIMPEZA DE FACHADA COM HIDROJATO", unidade="M2",
             justificativa="Serviço sem composição no SINAPI; produtividade medida em obra de referência.",
             itens=[dict(tipo="mao de obra", descricao="Ajudante", unidade="H", coeficiente=0.12, custo_unitario=20,
                         fonte="SINAPI 88316"),
                    dict(tipo="equipamento", descricao="Hidrojateadora", unidade="H", coeficiente=0.12,
                         custo_unitario=8.5, fonte="Cotação")])
    a, b = comp.calcular(c), comp.calcular(c)
    assert a["custo_unitario"] == 3.42 and a["assinatura"] == b["assinatura"] and "base" not in a
    c["itens"][0]["coeficiente"] = 0.13
    assert comp.calcular(c)["assinatura"] != a["assinatura"]


def test_api():
    cli = TestClient(app)
    r = cli.post("/api/orca/composicao", json=adaptada())
    assert r.status_code == 200 and r.json()["alteracoes"]
    r = cli.post("/api/orca/composicao", json=adaptada(justificativa="x"))
    assert r.status_code == 422 and "justificativa" in r.json()["erro"]
