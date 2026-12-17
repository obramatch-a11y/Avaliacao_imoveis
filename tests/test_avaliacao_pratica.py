"""Recalcula com NumPy/SciPy as respostas dos cálculos da avaliação prática, lendo os números do próprio enunciado."""
import json, re, shutil, subprocess
import numpy as np, pytest

pytestmark = pytest.mark.skipif(not shutil.which("node"), reason="node ausente")
st = pytest.importorskip("scipy.stats")


def provas():
    js = "const A=require('./static/avaliacao-pratica.js');const o=[];for(let i=0;i<10;i++)for(let s=1;s<=30;s++)o.push({i,s,q:A.prova(i,s),T:A.T80});console.log(JSON.stringify(o))"
    return json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)


P = provas()
num = lambda t: float(t.replace(".", "").replace(",", "."))
pares = lambda txt: [(num(a), num(b)) for a, b in re.findall(r"(\d+) → ([\d.,]+)", txt)]


def test_tabela_t():
    T = P[0]["T"]
    for g in range(1, 61):
        assert T[g] == pytest.approx(st.t.ppf(0.9, g), abs=6e-5)


@pytest.mark.parametrize("p", P, ids=lambda p: f"aula{p['i']}-s{p['s']}")
def test_calculos(p):
    i, q = p["i"], [x for x in p["q"] if x["tipo"] == "calc"]
    if i == 0:
        v = np.array([num(x) for x in q[0]["enunciado"].split(": ", 1)[1].rstrip(".").split(" · ")])
        assert q[0]["resposta"] == pytest.approx(v.mean()); assert q[1]["resposta"] == pytest.approx(v.std(ddof=1) / v.mean() * 100)
    elif i == 1:
        a, b = np.array(pares(q[0]["enunciado"])).T
        assert q[0]["resposta"] == pytest.approx(np.corrcoef(a, b)[0, 1])
    elif i == 2:
        a, b = np.array(pares(q[1]["enunciado"])).T
        assert q[1]["resposta"] == pytest.approx(np.polyfit(a, b, 1)[0])
    elif i == 4:
        n, k = map(int, re.search(r"n = (\d+) dados, k = (\d+)", q[1]["enunciado"]).groups())
        sg, sr = (num(x) for x in re.findall(r"= ([\d.]+)", q[1]["enunciado"])[-2:])
        assert q[1]["resposta"] == pytest.approx((sg / k) / (sr / (n - k - 1)))
    elif i == 5:
        gl = int(re.search(r"tem (\d+) graus", q[1]["enunciado"]).group(1))
        assert q[1]["resposta"] == pytest.approx(st.t.ppf(0.9, gl), abs=6e-5)
    elif i == 6:
        r2 = num(re.search(r"R² auxiliar = ([\d,]+)", q[0]["enunciado"]).group(1))
        assert q[0]["resposta"] == pytest.approx(1 / (1 - r2)); assert q[1]["resposta"] == pytest.approx((1 / (1 - r2)) ** 0.5)
    elif i == 9:
        n = int(re.search(r"homogeneizou (\d+)", q[0]["enunciado"]).group(1))
        s = num(re.search(r"desvio-padrão ([\d.]+)", q[0]["enunciado"]).group(1))
        ep = s / n ** 0.5
        assert q[0]["resposta"] == pytest.approx(ep)
        assert q[1]["resposta"] == pytest.approx(st.t.ppf(0.9, n - 1) * ep, rel=1e-4)
