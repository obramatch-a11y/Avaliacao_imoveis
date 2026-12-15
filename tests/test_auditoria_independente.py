"""Auditoria matemática independente (V5.1): reconta com aritmética RACIONAL EXATA (fractions) o que o app calcula em ponto flutuante.
Caminho diferente do código do app: nenhuma função do app é usada para obter o valor esperado."""
import json, os, random, shutil, subprocess, tempfile
from fractions import Fraction as Fr
import pytest
from app.custos import evolutivo, ross, ross_heidecke, HEIDECKE

R = random.Random(20261215)


def q(x):
    return Fr(str(x))


def bdi_exato(p):
    ac, s, g, r, df, l, i = (q(p[k]) / 100 for k in ("AC", "S", "G", "R", "DF", "L", "I"))
    return (1 + ac + s + g + r) * (1 + df) * (1 + l) / (1 - i) - 1


def casos_bdi(n=60):
    return [{k: round(R.uniform(0, 8), 2) for k in ("AC", "S", "G", "R", "DF", "L")} | {"I": round(R.uniform(0, 25), 2)} for _ in range(n)]


def test_bdi_do_javascript_contra_racionais():
    cs = casos_bdi()
    js = "const {bdi}=require('./static/analitico.js');const c=JSON.parse(process.argv[1]);console.log(JSON.stringify(c.map(p=>bdi(Object.fromEntries(Object.entries(p).map(([k,v])=>[k,String(v).replace('.',',')]))))))"
    out = json.loads(subprocess.run(["node", "-e", js, json.dumps(cs)], capture_output=True, text=True, check=True).stdout)
    for p, v in zip(cs, out):
        assert v == pytest.approx(float(bdi_exato(p)), rel=1e-12, abs=1e-15), p


def test_ross_e_heidecke_contra_racionais():
    for _ in range(200):
        vida = R.randint(10, 100); idade = R.randint(0, 130); est = R.choice(list(HEIDECKE))
        a = min(Fr(idade, vida), Fr(1))
        rs = (a * a + a) / 2
        c = q(HEIDECKE[est][1])
        assert ross(idade, vida) == pytest.approx(float(rs), rel=1e-13, abs=1e-15)
        assert ross_heidecke(idade, vida, est) == pytest.approx(float(rs + (1 - rs) * c), rel=1e-13, abs=1e-15)


def test_evolutivo_contra_racionais():
    for _ in range(80):
        bens, cn_total, ca_total = [], Fr(0), Fr(0)
        for _ in range(R.randint(1, 3)):
            b = dict(descricao="x", area=R.randint(20, 400), custo_unitario=R.randint(1000, 5000), residual_pct=R.choice([0, 10, 20, 30]),
                     idade=R.randint(0, 60), vida_util=R.randint(30, 90), estado=R.choice(list(HEIDECKE)), justificativa="auditoria", origem_custo="novo")
            bens.append(b)
            cn = Fr(b["area"]) * b["custo_unitario"]
            cd = cn * (1 - Fr(b["residual_pct"], 100))
            a = min(Fr(b["idade"], b["vida_util"]), Fr(1)); rs = (a * a + a) / 2
            d = rs + (1 - rs) * q(HEIDECKE[b["estado"]][1])
            ca_total += cn - d * cd
        terr, fc = R.randint(50000, 900000), round(R.uniform(0.8, 1.3), 2)
        esperado = (Fr(terr) + ca_total) * q(fc)
        r = evolutivo({"terreno": {"valor": terr, "justificativa": "x"}, "benfeitorias": bens, "comercializacao": {"valor": fc, "justificativa": "x"}})
        assert r["valor"] == pytest.approx(float(esperado), rel=1e-12)
        s = r["sensibilidade"]["linhas"]
        t = next(l for l in s if l["parametro"] == "terreno")["valores"][4]
        assert t == pytest.approx(float((Fr(terr) * Fr(12, 10) + ca_total) * q(fc)), rel=1e-12)


@pytest.mark.skipif(not shutil.which("soffice"), reason="LibreOffice ausente")
def test_planilha_orca_recalculada_contra_racionais():
    openpyxl = pytest.importorskip("openpyxl")
    from app.orca_xlsx import montar
    from app.xlsx_min import gerar_xlsx
    for caso in range(3):
        bdi = {k: round(R.uniform(0, 6), 2) for k in ("AC", "S", "G", "R", "DF", "L")} | {"I": round(R.uniform(0, 15), 2)}
        etapas = ["E1", "E2"]; serv = []
        for i in range(6):
            serv.append(dict(etapa=etapas[i % 2], codigo=str(i), descricao=f"s{i}", unidade="un", quantidade=round(R.uniform(1, 90), 2),
                             custo_unitario=None if i == 5 else round(R.uniform(5, 900), 2)))
        pct = lambda: [40, 35, 25] if R.random() < .5 else [10, 10, 80]
        crono = dict(periodos=3, etapas=[dict(etapa=e, percentuais=pct()) for e in etapas])
        abas = montar(dict(bdi=bdi, servicos=serv, cronograma=crono))
        with tempfile.TemporaryDirectory() as d:
            open(d + "/o.xlsx", "wb").write(gerar_xlsx(abas))
            subprocess.run(["soffice", "--headless", "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", d + "/r", d + "/o.xlsx"],
                           capture_output=True, timeout=120, env={**os.environ, "HOME": d})
            wb = openpyxl.load_workbook(d + "/r/o.xlsx", data_only=True)
        f = 1 + bdi_exato(bdi)
        custo = {e: sum(q(s["quantidade"]) * q(s["custo_unitario"]) for s in serv if s["etapa"] == e and s["custo_unitario"] is not None) for e in etapas}
        total = sum(custo.values())
        assert wb["Orçamento"]["G8"].value == pytest.approx(float(total), rel=1e-12)
        assert wb["Orçamento"]["I8"].value == pytest.approx(float(total * f), rel=1e-12)
        acum = Fr(0)
        for k in range(3):
            per = sum(custo[e["etapa"]] * q(e["percentuais"][k]) / 100 for e in crono["etapas"]) * f
            acum += per
            assert wb["Curva S"][f"B{k + 2}"].value == pytest.approx(float(per), rel=1e-12)
            assert wb["Curva S"][f"C{k + 2}"].value == pytest.approx(float(acum), rel=1e-12)
        assert wb["Curva S"]["D4"].value == pytest.approx(1.0, rel=1e-12)
