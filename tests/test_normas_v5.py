"""Regressão da triagem urbana. Nenhuma cópia normativa é necessária no servidor."""
import math
import pytest

from app import nbr14653 as n
from app import modelagem as m
from app.custos import evolutivo


def test_quantidade_efetiva():
    # Para k=2, testar a transição exata de cada grau.
    assert [n.grau_item2(i, 2) for i in (8, 9, 11, 12, 17, 18)] == [
        None, "I", "I", "II", "II", "III"
    ]


@pytest.mark.parametrize("func,limites", [
    (n.grau_item6, (.01, .02, .05)),
    (n.grau_precisao, (.30, .40, .50)),
    (lambda p: n.grau_item5([.0001, p]), (.10, .20, .30)),
])
def test_limites_inclusivos(func, limites):
    for x, grau, seguinte in zip(limites, ["III", "II", "I"], ["II", "I", None]):
        assert func(x) == grau
        assert func(math.nextafter(x, math.inf)) == seguinte
    for x in [-1, math.nan, math.inf]:
        assert func(x) is None


def test_contagens():
    for total, minimo in ((30, 3), (31, 4), (40, 4), (99, 10), (100, 10), (101, 10)):
        assert not n.micronumerosidade(total, {"x": minimo})
        assert len(n.micronumerosidade(total, {"x": minimo - 1})) == 1


def test_extrapolacao_inferior():
    def proj(x, y):
        return n.item4_extrapolacao([
            dict(nome=nome, minimo=100, maximo=120, valor=v)
            for nome, v in (("x", x), ("y", y))
        ], lambda a: a["x"] + a["y"])
    assert proj(100, 100)["grau"] == "III"
    assert proj(70, 100)["grau"] == "II"
    assert proj(60, 100)["grau"] == "I"
    assert proj(80, 80)["grau"] == "I"
    assert proj(79, 79)["grau"] is None


def variaveis(tipo="continua"):
    return [dict(nome="y", papel="dependente", tipo="continua"),
            dict(nome="x", papel="independente", tipo=tipo)]


def test_triagem_urbana():
    dados = [dict(id=i, x=i, y=200+i*3+(i%3)) for i in range(1, 13)]
    dados[-1]["x"] = None
    r = m.ajustar_modelo(dados, variaveis(), avaliando={"x": 12}, nivel_confianca=.95)
    nb = r["nbr14653_2"]
    assert nb["item2"] == "II"  # 11 utilizados, 12 coletados
    assert nb["item4"]["revisao_superior"]
    assert nb["resumo"]["teto_pelos_itens_quantitativos"] is None
    a = r["estimativa"]
    b = m.ajustar_modelo(dados, variaveis(), avaliando={"x": 12})["estimativa"]
    assert a["ic80_original"] == pytest.approx(b["ic80_original"])
    assert a["campo_arbitrio_15"] != a["ic80_original"]
    baixo, alto = a["campo_arbitrio_15"]
    assert alto / baixo == pytest.approx(1.15/.85)


def test_variaveis_qualitativas():
    dados = [dict(id=i, x=i%2, y=200+i%2*5+(i%3)) for i in range(12)]
    with pytest.raises(m.EspecificacaoInvalida, match="categoria observada"):
        m.ajustar_modelo(dados, variaveis("dicotomica"), avaliando={"x": .5})
    with pytest.raises(m.EspecificacaoInvalida, match="ordinal"):
        m.validar_especificacao(variaveis("ordinal"))
    v = variaveis("proxy")
    v[1]["mapa"] = {"a": 1, "b": 2}
    with pytest.raises(m.EspecificacaoInvalida, match="fonte"):
        m.validar_especificacao(v)


def test_fc_e_depreciacao():
    b = dict(area=10, custo_unitario=100, residual_pct=20, idade=20, vida_util=20,
             estado="a", justificativa="ensaio")
    cfg = dict(terreno=dict(valor=500, justificativa="ensaio"), benfeitorias=[b])
    with pytest.raises(ValueError):
        evolutivo(cfg)
    for fc in (.8, 1.2):
        r = evolutivo({**cfg, "comercializacao": dict(valor=fc, justificativa="ensaio")})
        assert r["valor"] == pytest.approx((500+200)*fc)
