import math
import pytest
from app.estatistica import regressao
from app.modelagem import ajustar_modelo


def test_perda_de_posto_e_variancia():
    def diagnostico(y, x):
        return regressao(y, {"x": x}, influencia=True)["_influencia"]
    assert diagnostico([1, 3, 2], [1, 2, 3]) == [None]*3
    assert diagnostico([1, 3, 4, 8], [0, 0, 0, 1])[-1] is None
    assert diagnostico([1, 2, 3, 8], [1, 2, 3, 4])[-1] is None


def test_api_por_id():
    rows = [{"id": 100-i, "x": i, "y": 4*i + i%3} for i in range(12)]
    variables = [dict(campo=k, nome=k, tipo="continua", papel=role)
                 for k, role in (("x","independente"),("y","dependente"))]
    plain = ajustar_modelo(rows, variables)
    extended = ajustar_modelo(rows, variables, graficos=True)
    assert plain["modelo"] == extended["modelo"]
    for a, b in zip(plain["observacoes"], extended["observacoes"]):
        assert len(b.pop("influencia_externa")["dfbetas"]) == 2
        b.pop("x_parcial")
        assert a == b


@pytest.mark.parametrize("scale", [1, 1000000])
def test_statsmodels(scale):
    sm = pytest.importorskip("statsmodels.api")
    x = [[1, scale*(50+i), i%2, math.log(i+1)] for i in range(32)]
    y = [230000+4900*i+1800*(i%7)+22000*(i==17) for i in range(32)]
    ref = sm.OLS(y,x).fit().get_influence()
    actual = regressao(y,{str(j):[r[j] for r in x] for j in range(1,4)},influencia=True)["_influencia"]
    for i, row in enumerate(actual):
        for key, values in (("studentizado_externo",ref.resid_studentized_external),("dffits",ref.dffits[0]),("dfbetas",ref.dfbetas)):
            assert row[key] == pytest.approx(values[i],abs=1e-7,rel=1e-7)
