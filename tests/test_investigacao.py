import math
import pytest
from app.modelagem import ajustar_modelo


def fit(rows, transform="nenhuma"):
    vs = [dict(nome=k, campo=k, tipo="continua", papel="dependente" if k=="y" else "independente",
               transformacao=transform if k=="y" else "nenhuma") for k in ["y","x","z"]]
    return ajustar_modelo(rows, vs, avaliando={"x":75,"z":2}, graficos=True)


@pytest.mark.parametrize("transform", ["nenhuma","ln","raiz","inversa","quadrado"])
def test_exclusao_e_parciais(transform):
    np = pytest.importorskip("numpy")
    rows = [dict(id=60-i,x=50+i,z=i%4,y=300000+4100*i+1800*(i%7),
                 latitude=-8, longitude=-34.9 if i else 200) for i in range(32)]
    out = fit(rows,transform)
    obs = out["observacoes"]
    assert "geo" not in obs[0] and obs[1]["geo"] == [-8,-34.9]
    x = np.array([[1,r["x"],r["z"]] for r in rows],float)
    y = np.array([{"nenhuma":float,"ln":math.log,"raiz":math.sqrt,"inversa":lambda a:1/a,"quadrado":lambda a:a*a}[transform](r["y"]) for r in rows])
    for i,o in enumerate(obs):
        beta = np.linalg.lstsq(np.delete(x,i,0),np.delete(y,i),rcond=None)[0]
        z = [1,75,2] @ beta
        pred = {"nenhuma":float,"ln":math.exp,"raiz":lambda a:a*a,"inversa":lambda a:1/a,"quadrado":math.sqrt}[transform](z)
        assert o["sem_linha"] == pytest.approx(pred,rel=1e-9)
    for j in (1,2):
        other = np.delete(x,j,1)
        def residual(a):
            return a-other@np.linalg.lstsq(other,a,rcond=None)[0]
        rx = np.array([o["x_parcial"][j-1] for o in obs])
        assert rx == pytest.approx(residual(x[:,j]),abs=1e-9)
        assert out["modelo"]["residuos"]+out["modelo"]["coeficientes"][j]*rx == pytest.approx(residual(y),abs=1e-9,rel=1e-8)


def test_perda_de_posto():
    rows = [dict(id=i,x=50+i,z=int(i==0),y=100+i*i) for i in range(10)]
    assert "sem_linha" not in fit(rows)["observacoes"][0]
