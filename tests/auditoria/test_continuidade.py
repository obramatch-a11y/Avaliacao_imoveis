import numpy as np
import pytest
from app.estatistica import moran
from app import nbr14653 as urbana, nbr14653_3 as rural
from app.orca_xlsx import montar


@pytest.mark.parametrize("k",[1,3,7])
def test_moran_matriz_independente(k):
    rng = np.random.default_rng(458)
    y = rng.normal(size=24)
    z = y - np.mean(y)
    w = np.zeros((24,24))
    viz = []
    for i in range(len(y)):
        js = rng.choice(np.delete(np.arange(24), i),size=k,replace=False)
        w[i,js] = 1/k
        viz.append(list(js))
    esperado = len(z)/w.sum() * (z @ w @ z)/(z @ z)
    assert moran(y,None,vizinhos=viz,permutacoes=0)["I"] == pytest.approx(esperado,abs=5.1e-7)


@pytest.mark.parametrize("bad",[[],[[]]*8,[[9]]*8,[[-1]]*8,[[1,1]]*8])
def test_vizinhanca_invalida(bad):
    with pytest.raises(ValueError):
        moran(range(8),None,vizinhos=bad)


def test_criterios_distintos():
    assert urbana.micronumerosidade(31,{"grupo":3})
    assert not rural.micronumerosidade(31,2,{"grupo":3})
    assert rural.grau_item2_regressao(6,2)=="I"
    assert rural.micronumerosidade(6,2)
    assert urbana.grau_item2(6,2) is None


def test_orcamento_zerado_sem_divisao_por_zero():
    from app.xlsx_min import gerar_xlsx
    import io, zipfile
    abas=montar(dict(bdi=dict.fromkeys(["AC","S","G","R","DF","L","I"],0),
                     servicos=[dict(descricao="Teste",quantidade=1,custo_unitario=0)]))
    with zipfile.ZipFile(io.BytesIO(gerar_xlsx(abas))) as z:
        xml=z.read("xl/worksheets/sheet2.xml").decode()
    assert "SUM($G$2:$G$2)&gt;0" in xml and "Custo zero" in xml


def test_intervalos_independentes_da_tela():
    from app.modelagem import ajustar_modelo
    dados=[dict(id=i,x=i,y=100+i*3+i%4) for i in range(1,21)]
    vs=[dict(nome="y",papel="dependente",tipo="continua"),dict(nome="x",papel="independente",tipo="continua")]
    def estimate(nivel):
        return ajustar_modelo(dados,vs,avaliando={"x":10},nivel_confianca=nivel)["estimativa"]
    a,b = estimate(.95),estimate(.80)
    assert a["ip80_original"] == pytest.approx(b["escala_original"]["ip"])
    assert a["ic80_original"] == pytest.approx(b["escala_original"]["ic"])
    assert a["ip80_original"][0]<a["ic80_original"][0]<a["ic80_original"][1]<a["ip80_original"][1]
