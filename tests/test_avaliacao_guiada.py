"""Recalcula com Python, lendo os números do enunciado, as respostas dos cálculos das avaliações do caso guiado."""
import json, math, re, shutil, subprocess
import pytest

pytestmark = pytest.mark.skipif(not shutil.which("node"), reason="node ausente")


def provas():
    js = ("const A=require('./static/avaliacao-pratica.js');require('./static/avaliacao-guiada.js');const o=[];"
          "for(let i=0;i<10;i++)for(let s=1;s<=40;s++)o.push({i,s,q:A.prova(i,s,'guiado')});console.log(JSON.stringify(o))")
    return json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)


P = provas()
num = lambda t: float(t.replace(".", "").replace(",", "."))
rs = lambda t: [num(x) for x in re.findall(r"-?\d[\d.]*(?:,\d+)?", t)]


@pytest.mark.parametrize("p", P, ids=lambda p: f"aula{p['i']}-s{p['s']}")
def test_calculos(p):
    i, q = p["i"], [x for x in p["q"] if x["tipo"] == "calc"]
    e0, e1 = q[0]["enunciado"], q[1]["enunciado"]
    ap = lambda a, b: pytest.approx(a, rel=b)
    if i == 0:
        P0, A = num(re.search(r"pede R\$ ([\d.]+)", e0).group(1)), int(re.search(r"de (\d+) m²", e0).group(1))
        assert q[0]["resposta"] == ap(P0 / A, 1e-9)
        d, P1 = int(re.search(r"cerca de (\d+)%", e1).group(1)), num(re.search(r"equivalente é de R\$ ([\d.]+)", e1).group(1))
        assert q[1]["resposta"] == ap(P1 * (1 - d / 100), 1e-9)
    elif i == 1:
        a, b = (int(x) for x in re.search(r"(\d+) imóveis aparecem em 2 anúncios cada e (\d+) imóveis aparecem em 3", e0).groups())
        assert q[0]["resposta"] == 48 - a - 2 * b
        v = [num(x) for x in re.search(r"apareceram: (.*?)\. A oferta", e1).group(1).split(" · ")]
        assert len(v) == 7 and q[1]["resposta"] == ap(sum(v[:6]) / 6, 1e-9)
    elif i == 2:
        b0, bA, bV, bI = (num(x) for x in re.search(r"preço = ([\d.]+) \+ ([\d.]+) × área \+ ([\d.]+) × vagas − ([\d.]+) × idade", e0).groups())
        assert q[0]["resposta"] == ap(b0 + 82 * bA + bV - 8 * bI, 1e-9)
        bA2, bI2 = (num(x) for x in re.search(r"área: ([\d.]+) por m²; idade: − ([\d.]+) por ano", e1).groups())
        N, M = (int(x) for x in re.search(r"tem (\d+) m² a mais e (\d+) anos", e1).groups())
        assert q[1]["resposta"] == ap(N * bA2 - M * bI2, 1e-9)
    elif i == 3:
        k = int(re.search(r"k = (\d+)", e0).group(1)); assert q[0]["resposta"] == 6 * (k + 1)
        n = int(re.search(r"n = (\d+)", e1).group(1)); assert q[1]["resposta"] == math.ceil(round(n * 0.1, 9))
    elif i == 4:
        n, k = (int(x) for x in re.search(r"n = (\d+) dados e k = (\d+)", e0).groups())
        r2 = num(re.search(r"R² saiu ([\d,]+)", e0).group(1))
        assert q[0]["resposta"] == pytest.approx(1 - (1 - r2) * (n - 1) / (n - k - 1), abs=1e-9)
        b, ep = (num(x) for x in re.search(r"saiu ([\d.]+) R\$/m², com erro padrão de ([\d.]+)", e1).groups())
        assert q[1]["resposta"] == ap(b / ep, 1e-9)
    elif i == 5:
        o, a = (num(x) for x in re.search(r"vendido por R\$ ([\d.]+), e o modelo ajustou R\$ ([\d.]+)", e0).groups())
        assert q[0]["resposta"] == o - a
        r, s = (num(x) for x in re.search(r"resíduo de R\$ (-?[\d.]+)\. O desvio-padrão dos resíduos do modelo é R\$ ([\d.]+)", e1).groups())
        assert q[1]["resposta"] == ap(r / s, 1e-9)
    elif i == 6:
        mx = int(re.search(r"a (\d+) m²\. O cliente", e0).group(1)); A = int(re.search(r"apartamento de (\d+) m²\.", e0).group(1))
        assert q[0]["resposta"] == ap((A - mx) / mx * 100, 1e-9)
        ar, pr, b = re.search(r"apartamento de (\d+) m² avaliado em R\$ ([\d.]+), o coeficiente da área é R\$ ([\d.]+)", e1).groups()
        assert q[1]["resposta"] == ap(num(b) * int(ar) / num(pr), 1e-9)
    elif i == 7:
        E, inf, sup = (num(x) for x in re.search(r"estimativa de valor é R\$ ([\d.]+) e o intervalo de confiança de 80% vai de R\$ ([\d.]+) a R\$ ([\d.]+)", e0).groups())
        assert q[0]["resposta"] == ap((sup - inf) / E * 100, 1e-9)
        E2 = num(re.search(r"estimativa é R\$ ([\d.]+)\.", e1).group(1)); assert q[1]["resposta"] == ap(0.3 * E2, 1e-9)
    elif i == 8:
        pts = [int(x) for x in re.findall(r"item \d = (\d)", e0)]
        assert len(pts) == 6 and q[0]["resposta"] == sum(pts) and q[1]["resposta"] == max(0, 16 - sum(pts))
        assert all(1 <= x <= 3 for x in pts)
    elif i == 9:
        E = num(re.search(r"calculada do caso é R\$ ([\d.]+)", e0).group(1)); assert q[0]["resposta"] == ap(E * 1.15, 1e-9)
        E1, Y = (num(x) for x in re.search(r"calculada é R\$ ([\d.]+)\. O cliente pede que o laudo conclua R\$ ([\d.]+)", e1).groups())
        assert q[1]["resposta"] == ap((Y - E1) / E1 * 100, 1e-9)
