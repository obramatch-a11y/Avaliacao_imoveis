import pytest
import numpy as np
from app.modelagem import ajustar_modelo

@pytest.mark.parametrize("tx,ty",[("nenhuma","nenhuma"),("ln","ln"),("inversa","ln"),("raiz","quadrado"),("quadrado","raiz"),("nenhuma","inversa")])
def test_curvas(tx,ty):
    sm=pytest.importorskip("statsmodels.api")
    x=np.arange(50.,90.)
    z=np.arange(len(x))%3
    y=220000+3000*x+20000*z+7000*np.sin(x)
    vs=[dict(nome="preco",tipo="continua",papel="dependente",transformacao=ty),
        dict(nome="area",tipo="continua",papel="independente",transformacao=tx),
        dict(nome="vagas",tipo="discreta",papel="independente")]
    tr={"nenhuma":lambda a:a,"ln":np.log,"raiz":np.sqrt,"quadrado":np.square,"inversa":lambda a:1/a}
    inv={**tr,"ln":np.exp,"quadrado":np.sqrt,"raiz":np.square}
    fit=sm.OLS(tr[ty](y),np.column_stack([np.ones(len(x)),tr[tx](x),z])).fit()
    rows=[dict(id=i,area=a,vagas=b,preco=c) for i,(a,b,c) in enumerate(zip(x,z,y))]
    curves=ajustar_modelo(rows,vs,avaliando={"area":tr[tx](72.),"vagas":2},graficos=True)["curvas"]
    for anchor,v in [("media",z.mean()),("avaliando",2)]:
        a,b=curves[anchor]
        assert [p[0] for p in b["pontos"]]==[0,1,2]
        assert b["elasticidade"] is None
        for val,estimate,lo,hi in a["pontos"][::5]:
            ref=fit.get_prediction([[1,tr[tx](val),v]])
            np.testing.assert_allclose([estimate,lo,hi],[inv[ty](ref.predicted_mean[0]),*sorted(inv[ty](ref.conf_int(alpha=.2)[0]))],rtol=1e-7)
        r=a["referencia"]
        def pred(u):
            return inv[ty](fit.predict([[1,tr[tx](u),v]])[0])
        numeric=(pred(r*1.00001)-pred(r*.99999))/(.00002*pred(r))
        assert a["elasticidade"]==pytest.approx(numeric,rel=1e-6,abs=1e-8)
