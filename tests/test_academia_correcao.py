"""Correção no servidor dos dez casos integrais: gabarito conferido, regras de aprovação e ausência de gabarito no navegador."""
import json
import re
import statistics
import subprocess
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import academia_correcao as ac
from app.main import app

RAIZ = Path(__file__).resolve().parent.parent
TEXTO = "x" * 80
# Gabarito recalculado à mão, independente do arquivo de dados.
MANUAL = [[5250, 430500], [4200, 588000], [875, 315000], [8200, 820000], [337500, 393500],
          [336000, 654480], [5, 364000], [4690, 427450], [73920, 924000], [598500, 5]]


def certo(i):
    c = ac.CASOS[i]
    return {"justification": TEXTO, "defense": TEXTO,
            "numbers": [f'{n["esperado"]:.2f}'.replace(".", ",") for n in c["numeros"]],
            "decisions": [d["correta"] for d in c["decisoes"]]}


@pytest.fixture(autouse=True)
def zera_limite():
    ac._usos.clear()
    yield
    ac._usos.clear()


def test_dez_casos_e_gabarito_conferido():
    assert len(ac.CASOS) == 10
    for i, c in enumerate(ac.CASOS):
        for n, esperado in zip(c["numeros"], MANUAL[i]):
            assert abs(n["esperado"] - esperado) < 1e-6, c["titulo"]
        assert len(c["decisoes"]) == 3 and any(d["critica"] for d in c["decisoes"])
        for d in c["decisoes"]:
            assert len(d["opcoes"]) == 3 and 0 <= d["correta"] < 3
        r = ac.corrigir(i, certo(i))
        assert r["points"] == 10 and r["pass"] and r["reference"]


def test_primeiros_casos_recalculados_a_partir_da_base():
    l = {c["titulo"]: c["linhas"] for c in ac.CASOS}
    a = [390000 / 75, 424000 / 80, 442000 / 85, 495000 / 90]
    assert statistics.median(a) == pytest.approx(ac.CASOS[0]["numeros"][0]["esperado"])
    assert 82 * statistics.median(a) == pytest.approx(ac.CASOS[0]["numeros"][1]["esperado"])
    assert l["Terreno urbano"] and statistics.median([255000 / 300, 316800 / 360, 360000 / 400, 287100 / 330]) == 875


def test_erro_critico_reprova_mesmo_com_oito():
    for i, c in enumerate(ac.CASOS):
        a = certo(i)
        k = next(k for k, d in enumerate(c["decisoes"]) if d["critica"])
        a["decisions"][k] = (c["decisoes"][k]["correta"] + 1) % 3
        r = ac.corrigir(i, a)
        assert r["points"] == 8 and r["critical"] and not r["pass"] and "reference" not in r


def test_aprovacao_exige_mais_de_sete_sem_erro_critico():
    a = certo(0); a["numbers"][0] = "1"
    assert ac.corrigir(0, a)["pass"] is True
    a["numbers"][1] = "1"
    assert ac.corrigir(0, a)["pass"] is False
    assert ac.corrigir(0, {**certo(0), "defense": ""})["complete"] is False
    r = ac.corrigir(0, {"justification": TEXTO, "defense": TEXTO})
    assert r["points"] == 0 and len(r["errors"]) == 5


def test_formato_numerico_brasileiro():
    assert ac.numero("R$ 430.500,00") == 430500 and ac.numero("5%") == 5
    for ruim in ["430,500.00", "", None, "abc", "1,2,3"]:
        assert ac.numero(ruim) != ac.numero(ruim)  # NaN


def test_endpoint_e_limites():
    cl = TestClient(app)
    r = cl.post("/api/academia/casos/0/corrigir", json=certo(0))
    assert r.status_code == 200 and r.json()["pass"] is True
    assert cl.post("/api/academia/casos/10/corrigir", json=certo(0)).status_code == 404
    assert cl.post("/api/academia/casos/0/corrigir", json={"numbers": ["1"] * 9}).status_code == 422
    for _ in range(ac._MAXIMO):
        cl.post("/api/academia/casos/0/corrigir", json=certo(0))
    assert cl.post("/api/academia/casos/0/corrigir", json=certo(0)).status_code == 429


def test_gabarito_nao_vai_ao_navegador():
    for f in (RAIZ / "static").rglob("*"):
        if f.suffix in {".js", ".html", ".json", ".css"}:
            t = f.read_text(encoding="utf-8", errors="ignore")
            assert "casos_integrais.json" not in t, f
    publico = (RAIZ / "static" / "casos-integrais-dados.js").read_text(encoding="utf-8")
    for proibido in ["esperado", "correta", "critica", "consequencia"]:
        assert proibido not in publico
    r = TestClient(app).get("/static/casos_integrais.json")
    assert r.status_code == 404
    assert TestClient(app).get("/app/casos_integrais.json").status_code in (404, 405)


def test_arquivo_publico_esta_em_dia_com_a_fonte():
    r = subprocess.run([sys.executable, str(RAIZ / "scripts" / "gerar_casos_publicos.py"), "--verificar"])
    assert r.returncode == 0, "rode: python scripts/gerar_casos_publicos.py"


# ---- níveis, versões em outra escala e planilhas ----
import io  # noqa: E402
import shutil  # noqa: E402
import statistics as st  # noqa: E402
import subprocess as sp  # noqa: E402
import tempfile  # noqa: E402

from openpyxl import load_workbook  # noqa: E402

SEMENTES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]


def _n(x):
    return float(str(x).replace(".", "").replace(",", "."))


def referencia_independente(i, semente):
    """Recalcula os dois resultados só a partir das linhas renderizadas, sem usar o gabarito do arquivo."""
    L = ac.caso_renderizado(i, semente)["linhas"]
    if i in (0, 1, 2, 3):
        unit = {0: lambda: [r[2] / r[1] for r in (L[0], L[1], L[3], L[4])],
                1: lambda: [r[2] * (0.9 if r[3] == "oferta" else 1) / r[1] for r in L],
                2: lambda: [r[2] / r[1] for r in L[:4]],
                3: lambda: [r[2] / r[1] for r in L[:3]]}[i]()
        m = st.mean(unit) if i == 3 else st.median(unit)
        area = {0: 82, 1: 140, 2: 360, 3: 100}[i]
        return [m, area * m]
    if i == 4:
        un = [_n(__import__("re").search(r"R\$\s*([\d.,]+)", r[2])[1]) for r in L]
        cd = [r[1] * u * (1 - r[3] / 100) for r, u in zip(L, un)]
        return [cd[0], sum(cd)]
    if i == 5:
        red = L[1][1] * L[1][2] * (1 - L[1][3] / 100)
        return [red, (L[0][1] * L[0][2] + red) * 1.08]
    if i == 6:
        validos = [(r[3] * 1000 if r[3] < 1000 else r[3]) / r[1] for r in L if r[0] in (1, 2, 4, 6, 7)]
        return [5, 70 * st.median(validos)]
    if i == 7:
        x, y = [r[0] for r in L], [r[1] for r in L]
        mx, my = st.mean(x), st.mean(y)
        b = sum((a - mx) * (c - my) for a, c in zip(x, y)) / sum((a - mx) ** 2 for a in x)
        return [b * 1000, (my - b * mx + b * 85) * 1000]
    if i == 8:
        renda = (L[0][1] * (1 - L[1][1] / 100) - L[2][1]) * 12
        return [renda, renda / (L[3][1] / 100)]
    uni = [_n(x) for x in L[0][1].split(";")]
    evo = (L[1][1] + L[2][1]) * L[3][1]
    comp = st.median(uni) * 120
    return [evo, abs(evo - comp) / comp * 100]


@pytest.mark.parametrize("i", range(10))
def test_resultado_em_todas_as_escalas_confere_com_recalculo_independente(i):
    for semente in SEMENTES:
        f = ac.fator(semente)
        for k, n in enumerate(ac.CASOS[i]["numeros"]):
            esperado = n["esperado"] * (f if n.get("escala") else 1)
            assert esperado == pytest.approx(referencia_independente(i, semente)[k], abs=0.01), (i + 1, semente, k)


def test_fator_e_variante_sem_gabarito():
    assert ac.fator(0) == 1.0 and len(set(ac.fator(s) for s in range(1, 9))) == 8 and ac.fator(9) == ac.fator(1)
    v = ac.variante(2, 1)
    texto = json.dumps(v, ensure_ascii=False)
    for proibido in ["esperado", "correta", "critica", "consequencia", "escala"]:
        assert proibido not in texto
    assert v["rows"][0][2] != ac.variante(2, 0)["rows"][0][2]
    assert "1.560" in v["decisions"][0]["q"] and "1.500" in ac.variante(2, 0)["decisions"][0]["q"]
    assert ac.variante(8, 3)["property"] != ac.variante(8, 0)["property"]


def resposta_certa(i, semente):
    f = ac.fator(semente)
    c = ac.CASOS[i]
    return {"justification": TEXTO, "defense": TEXTO,
            "numbers": [f'{n["esperado"] * (f if n.get("escala") else 1):.2f}'.replace(".", ",") for n in c["numeros"]],
            "decisions": [d["correta"] for d in c["decisoes"]]}


def test_niveis_devolutiva_e_contagem():
    for i in range(10):
        errada = resposta_certa(i, 0); errada["numbers"][0] = "1"
        g = ac.corrigir(i, errada, "guiado")
        assert g["counts"] is False and any("·" in e for e in g["errors"])
        ind_certa = ac.corrigir(i, resposta_certa(i, 3), "independente", 3)
        assert ind_certa["pass"] and ind_certa["counts"] and "reference" not in ind_certa
        errada_i = resposta_certa(i, 3); errada_i["numbers"][0] = "1"
        r = ac.corrigir(i, errada_i, "independente", 3)
        assert all("·" not in e for e in r["errors"]) and r["errors"][0] == ac.caso_renderizado(i, 3)["numeros"][0]["rotulo"]
        # resposta da base padrão perde pontos na versão escalada (no caso 7 só o 2º número muda de escala)
        assert ac.corrigir(i, resposta_certa(i, 0), "independente", 3)["points"] < 10
    assert ac.corrigir(0, resposta_certa(0, 0), "guiado")["reference"]


def test_rotas_de_nivel_variante_e_planilha():
    cl = TestClient(app)
    assert cl.post("/api/academia/casos/0/corrigir", json={**certo(0), "level": "independente", "seed": 0}).status_code == 422
    assert cl.post("/api/academia/casos/0/corrigir", json={**certo(0), "level": "guiado", "seed": 2}).status_code == 422
    assert cl.post("/api/academia/casos/0/corrigir", json={**certo(0), "level": "x"}).status_code == 422
    r = cl.post("/api/academia/casos/0/corrigir", json={**resposta_certa(0, 2), "level": "independente", "seed": 2})
    assert r.status_code == 200 and r.json()["pass"]
    assert cl.get("/api/academia/casos/0/variante?semente=0").status_code == 422
    assert cl.get("/api/academia/casos/0/variante?semente=2").json()["rows"][0][2] == ac.variante(0, 2)["rows"][0][2]
    assert cl.get("/api/academia/casos/12/variante?semente=2").status_code == 404
    x = cl.get("/api/academia/casos/0/planilha?nivel=guiado")
    assert x.status_code == 200 and "spreadsheetml" in x.headers["content-type"] and "caso-1-guiado" in x.headers["content-disposition"]
    assert cl.get("/api/academia/casos/0/planilha?nivel=guiado&semente=3").status_code == 422
    assert cl.get("/api/academia/casos/0/planilha?nivel=independente").status_code == 422
    assert cl.get("/api/academia/casos/0/planilha?nivel=independente&semente=3").status_code == 200


def formulas(wb):
    return [c.value for ws in wb.worksheets for row in ws.iter_rows() for c in row if isinstance(c.value, str) and c.value.startswith("=")]


def test_planilha_sem_guiado_nao_traz_formula_nem_resposta():
    from app.academia_planilhas import gerar
    for i in range(10):
        for nivel, sem in (("supervisionado", 0), ("independente", 4)):
            wb = load_workbook(io.BytesIO(gerar(i, nivel, sem)))
            assert not formulas(wb), (i, nivel)
            assert [c.value for c in wb["Cálculo"]["B"][1:]] == [None, None]
        wb = load_workbook(io.BytesIO(gerar(i, "guiado", 0)))
        assert len(formulas(wb)) >= 2


@pytest.mark.skipif(not shutil.which("soffice"), reason="LibreOffice ausente")
def test_planilhas_guiadas_recalculadas_no_libreoffice_batem_com_o_gabarito():
    from app.academia_planilhas import gerar
    with tempfile.TemporaryDirectory() as d:
        ent, sai = Path(d, "in"), Path(d, "out")
        ent.mkdir(); sai.mkdir()
        for i in range(10):
            for s in (0, 1, 5):
                (ent / f"c{i}_s{s}.xlsx").write_bytes(gerar(i, "guiado", s))
        # Reunir as células dos 30 arquivos realmente gerados em um workbook.
        # Só a referência à aba Base é renomeada para isolar cada cenário.
        # Mantém todas as fórmulas e as mesmas 60 verificações numéricas.
        from openpyxl import Workbook
        arquivos = sorted(ent.glob("*.xlsx"))
        assert len(arquivos) == 30
        wb = Workbook()
        wb.remove(wb.active)
        for arq in arquivos:
            src = load_workbook(arq)
            for nome, destino in [("Base", arq.stem + "_base"), ("Cálculo", arq.stem + "_calc")]:
                out = wb.create_sheet(destino)
                for linha in src[nome].iter_rows():
                    for cel in linha:
                        valor = cel.value
                        if valor is not None:
                            if cel.data_type == "f":
                                valor = valor.replace("Base!", arq.stem + "_base!")
                            out[cel.coordinate] = valor
        origem = ent / "todos.xlsx"
        wb.save(origem)
        sp.run(["soffice", "--headless", "--calc", "--convert-to", "xlsx", "--outdir", str(sai), str(origem)],
               check=True, capture_output=True, timeout=240)
        recalculada = load_workbook(sai / origem.name, data_only=True)
        for i in range(10):
            for s in (0, 1, 5):
                ws = recalculada[f"c{i}_s{s}_calc"]
                f = ac.fator(s)
                for k, n in enumerate(ac.CASOS[i]["numeros"]):
                    assert ws.cell(2 + k, 2).value == pytest.approx(n["esperado"] * (f if n.get("escala") else 1), abs=0.05), (i + 1, s, k)



def test_producao_nao_depende_de_openpyxl():
    """requirements.txt não traz openpyxl (só o dev); o gerador de planilhas usa app/xlsx_min.py."""
    fonte = (RAIZ / "app" / "academia_planilhas.py").read_text(encoding="utf-8")
    assert "openpyxl" not in fonte and "xlsx_min" in fonte
    assert "openpyxl" not in (RAIZ / "requirements.txt").read_text(encoding="utf-8")
