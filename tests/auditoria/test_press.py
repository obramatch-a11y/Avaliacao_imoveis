import pytest
import numpy as np
from app.estatistica import regressao, predizer

def test_longley_nist():
    sm = pytest.importorskip("statsmodels.api")
    data = sm.datasets.longley.load_pandas()
    m = regressao(data.endog.tolist(), data.exog.to_dict("list"))
    # https://www.itl.nist.gov/div898/strd/lls/data/LINKS/v-Longley.shtml
    assert m["coeficientes"] == pytest.approx([-3482258.63459582,15.0618722713733,
        -.035819179292591,-2.02022980381683,-1.03322686717359,-.0511041056535807,
        1829.15146461355],rel=1e-8,abs=1e-10)
    assert m["r2"] == pytest.approx(.995479004577296,abs=1e-11)
    assert m["erro_padrao_regressao"] == pytest.approx(304.854073561965,rel=1e-9)

def test_loo_independente():
    sm = pytest.importorskip("statsmodels.api")
    x = np.arange(1., 25.)
    X = np.column_stack([np.ones(len(x)), x, x%2])
    y = 100 + 3*x + np.sin(x)
    fit = sm.OLS(y,X).fit()
    m = regressao(y, {"area": x, "grupo": x%2})
    errors = []
    for i in range(len(x)):
        keep = x != x[i]
        errors.append(y[i] - X[i] @ np.linalg.lstsq(X[keep],y[keep],rcond=None)[0])
    v = m["validacao_loo"]
    for value, expected in [(v["residuos"],errors),(v["press"],np.dot(errors,errors)),
        (v["mae"],np.mean(np.abs(errors))),(v["rmse"],np.sqrt(np.mean(np.square(errors)))),
        (m["covariancia"],fit.cov_params()), (m["aic"],fit.aic),(m["bic"],fit.bic),
        (m["aicc"],fit.info_criteria("aicc")),(m["log_verossimilhanca"],fit.llf)]:
        np.testing.assert_allclose(value,expected,atol=1e-9,rtol=1e-8)
    with pytest.raises(ValueError):
        predizer(m,{"area":2,"grupo":0},0)

@pytest.mark.parametrize("y,nc", [([1]*5,.8),([0]*5,.8),([1,3,4,5,float("nan")],.8),
                                   ([1,2,4,5,6],1),([1,2,4,5,6],0)])
def test_entradas_invalidas(y,nc):
    with pytest.raises(ValueError):
        regressao(y, {"x":range(5)},nc)

def test_perda_de_posto():
    m = regressao([3,1,2,7], {"dummy":[0,0,0,1]})
    assert m["validacao_loo"] is None

@pytest.mark.parametrize("nc",[.8,.9,.95,.99])
@pytest.mark.parametrize("trans",["nenhuma","ln"])
def test_referencia_fixa(nc, trans):
    from app.modelagem import ajustar_modelo
    sm = pytest.importorskip("statsmodels.api")
    x = np.arange(50.,80.)
    y = 5000 + 3*x + 210*np.sin(x)
    regs = [dict(id=i,area=a,pu=b) for i,(a,b) in enumerate(zip(x,y))]
    vs = [dict(nome="PU",campo="pu",papel="dependente",tipo="continua",transformacao=trans),
          dict(nome="Área",campo="area",papel="independente",tipo="continua")]
    e = ajustar_modelo(regs,vs,avaliando={"Área":65},nivel_confianca=nc)["estimativa"]
    pred = sm.OLS(np.log(y) if trans=="ln" else y,sm.add_constant(x)).fit().get_prediction([[1,65]])
    def limits(level,obs=False):
        v = pred.conf_int(alpha=1-level,obs=obs)[0]
        return np.exp(v) if trans=="ln" else v
    for a,b in [(e["ic80_original"],limits(.8)),(e["escala_original"]["ic"],limits(nc)),
                (e["escala_original"]["ip"],limits(nc,True))]:
        np.testing.assert_allclose(a,b,rtol=1e-8,atol=1e-9)
    assert e["amplitude_ic80_original"] == pytest.approx(np.ptp(limits(.8))/e["escala_original"]["estimativa"])
