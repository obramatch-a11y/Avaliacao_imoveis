"""Checklist do modelo: critérios nas fronteiras, correlação parcial, valor total, equação direta e caminhos simulados."""
import copy
import math
import random

import pytest
from fastapi.testclient import TestClient

from app import checklist as C
from app.modelagem import ajustar_modelo


def _base(n=40, semente=4, ruido=250):
    r = random.Random(semente)
    regs = []
    for i in range(n):
        a, v, p = r.randint(45, 140), i % 3, i % 2
        u = 6000 - 12 * (a - 90) + 450 * v + 1500 * p + ruido * r.gauss(0, 1)
        regs.append({"id": i + 1, "area_privativa": a, "vagas": v, "padrao": p, "valor_unitario": u, "valor_total": u * a})
    return regs


def _vars(y="nenhuma", x="nenhuma"):
    v = lambda n, c, t, p, tr="nenhuma": {"nome": n, "campo": c, "tipo": t, "papel": p, "transformacao": tr, "unidade": ""}  # noqa: E731
    return [v("Preço unitário", "valor_unitario", "continua", "dependente", y), v("Área privativa", "area_privativa", "continua", "independente", x),
            v("Vagas", "vagas", "discreta", "independente"), v("Padrão alto", "padrao", "dicotomica", "independente")]


ALVO = {"Área privativa": 90.0, "Vagas": 1.0, "Padrão alto": 1.0}


def _item(r, id_):
    return next(i for i in r["checklist"]["itens"] if i["id"] == id_)


def test_dezesseis_itens_numerados_e_com_origem():
    r = ajustar_modelo(_base(), _vars(), None, ALVO)
    it = r["checklist"]["itens"]
    assert [i["n"] for i in it] == list(range(1, 17)) and len({i["id"] for i in it}) == 16
    assert {i["origem"] for i in it} == {"norma", "pratica"}
    # R² e F mínimos são referência de curso, nunca apresentados como norma
    assert {i["id"] for i in it if i["origem"] == "pratica"} == {"r2", "f", "cook", "relativos", "aderencia", "maximos"}
    nb = r["nbr14653_2"]
    assert (_item(r, "quantidade")["grau"], _item(r, "regressores")["grau"], _item(r, "modelo")["grau"]) == (nb["item2"], nb["item5"], nb["item6"])


def test_sem_avaliando_fica_pendente_e_nao_reprovado():
    r = ajustar_modelo(_base(), _vars())
    assert _item(r, "precisao")["situacao"] == _item(r, "extrapolacao")["situacao"] == "pendente"


def test_normalidade_tolera_um_imovel_mas_nao_dois():
    ok = {"p_valor": 0.6, "assimetria": 0, "shapiro_wilk": {"p_valor": 0.5}}
    # 20 dados: 13 dentro de ±1 = 65 %, um imóvel abaixo de 66 %
    base = [0.5] * 13 + [1.3] * 5 + [1.8, 2.5]
    q = C._normalidade(base, ok)
    assert q["faixas"][0]["pct"] == pytest.approx(65) and q["faixas"][0]["situacao"] == "atencao" and q["situacao"] == "ok"
    pior = C._normalidade([0.5] * 10 + [1.3] * 8 + [1.8, 2.5], ok)
    assert pior["faixas"][0]["situacao"] == "rever" and pior["situacao"] == "atencao"
    assert C._normalidade([0.5] * 10 + [1.3] * 8 + [1.8, 2.5], {**ok, "p_valor": 0.01})["situacao"] == "rever"


def test_correlacao_com_influencia_igual_a_dos_residuos():
    from app.estatistica import correlacao, regressao
    regs = _base()
    r = ajustar_modelo(regs, _vars())
    d = _item(r, "correlacoes")["dados"]
    cols = {n: [float(q[c]) for q in regs] for n, c in (("Área privativa", "area_privativa"), ("Vagas", "vagas"), ("Padrão alto", "padrao"))}
    outra = {"Padrão alto": cols["Padrão alto"]}
    a = regressao(cols["Área privativa"], outra)["residuos"]
    b = regressao(cols["Vagas"], outra)["residuos"]
    i, j = d["nomes"].index("Vagas"), d["nomes"].index("Área privativa")
    assert d["so_independentes"][i][j] == pytest.approx(correlacao(a, b), abs=1e-10)
    assert d["isoladas"][i][j] == pytest.approx(correlacao(cols["Vagas"], cols["Área privativa"]), abs=1e-12)


def test_valor_total_com_pico_e_reprovado_e_inversa_resolve():
    regs = []
    r = random.Random(2)
    for i in range(36):
        a = 28 + 6 * i
        u = 3900 + 205000 / a + 100 * r.gauss(0, 1)
        regs.append({"id": i, "area_privativa": a, "vagas": i % 3, "padrao": i % 2, "valor_unitario": u})
    reta = _item(ajustar_modelo(regs, _vars(), None, ALVO), "maximos")
    curva = _item(ajustar_modelo(regs, _vars(x="inversa"), None, {**ALVO, "Área privativa": 1 / 90}), "maximos")
    assert reta["situacao"] == "rever" and reta["dados"]["direcao"] == "muda"
    assert curva["situacao"] == "ok" and curva["dados"]["direcao"] == "sobe"


@pytest.mark.parametrize("y", ["nenhuma", "ln", "raiz", "inversa"])
def test_residuo_relativo_e_equacao_na_unidade_original(y):
    regs = _base()
    r = ajustar_modelo(regs, _vars(y), None, ALVO)
    preco = {q["id"]: q["valor_unitario"] for q in regs}
    for o in r["observacoes"]:
        assert o["observado_original"] == pytest.approx(preco[o["id"]])
        assert o["relativo"] == pytest.approx(1 - o["estimado_original"] / preco[o["id"]])
    # a equação impressa, calculada de verdade, devolve a estimativa
    eq = r["checklist"]["equacao"].split(" = ", 1)[1]
    for n, v in ALVO.items():
        eq = eq.replace(n, str(v))
    eq = eq.replace(" × 10^", "e").replace("×", "*").replace(",", ".").replace(")²", ")**2").replace("raiz(", "math.sqrt(").replace("ln(", "math.log(").replace("exp(", "math.exp(")
    assert eval(eq, {"math": math}) == pytest.approx(r["estimativa"]["escala_original"]["estimativa"], rel=1e-3)  # noqa: S307


def test_caminhos_simulam_sem_mudar_a_entrada_e_mantem_o_avaliando():
    regs, vs = _base(), _vars(x="ln")
    alvo = {**ALVO, "Área privativa": math.log(90)}
    antes = copy.deepcopy((regs, vs, alvo))
    c = C.caminhos(regs, vs, None, alvo)
    assert (regs, vs, alvo) == antes
    ids = {x["id"]: x for x in c["caminhos"]}
    assert {"y:ln", "y:raiz", "y:inversa", "x:nenhuma", "x:inversa", "x:raiz", "xy"} <= set(ids)
    direto = ajustar_modelo(regs, _vars(x="nenhuma"), None, ALVO)
    assert ids["x:nenhuma"]["estimativa"] == pytest.approx(direto["estimativa"]["escala_original"]["estimativa"])
    for x in [c["atual"], *c["caminhos"]]:
        assert x["ok"] + x["atencao"] + x["rever"] + x["olhar"] + x["pendente"] == 16


def test_rota_dos_caminhos():
    from app.main import app
    cli = TestClient(app)
    ok = cli.post("/api/checklist/caminhos", json={"registros": _base(), "variaveis": _vars(), "avaliando": ALVO, "meta": "III"})
    assert ok.status_code == 200 and ok.json()["meta"] == "III"
    assert cli.post("/api/checklist/caminhos", json={"registros": [], "variaveis": []}).status_code == 422
    assert cli.post("/api/checklist/caminhos", json={"registros": _base(), "variaveis": _vars(), "meta": "IV"}).status_code == 422


def test_convencoes_iguais_as_do_relatorio_da_aula():
    """Números lidos no relatório exibido em aula (30 casas, 4 variáveis): fixa as definições, não os dados do modelo."""
    # resíduo / DP = resíduo ÷ erro padrão da regressão, sem a alavancagem
    assert -120.21 / math.sqrt(17038.274) == pytest.approx(-0.920960, abs=1e-4)
    # influência com o preço = t / raiz(t² + gl)
    for t, esperado in ((-4.46, 0.67), (5.71, 0.75), (2.64, 0.47), (4.55, 0.67)):
        assert abs(t) / math.sqrt(t * t + 25) == pytest.approx(esperado, abs=0.006)
    # 22, 29 e 30 de 30 imóveis (73%, 96% e 100%): fora da faixa de 85 a 95 por meio imóvel, e o modelo é bom
    q = C._normalidade([0.5] * 22 + [1.3] * 7 + [1.8], {"p_valor": 0.5, "assimetria": 0, "shapiro_wilk": None})
    assert [f["dentro"] for f in q["faixas"]] == [22, 29, 30] and q["faixas"][1]["situacao"] == "atencao" and q["situacao"] == "ok"


def test_influencia_desconta_o_preco():
    from app.estatistica import correlacao, regressao
    regs = _base()
    r = ajustar_modelo(regs, _vars())
    d = _item(r, "correlacoes")["dados"]
    c = lambda k: [float(q[k]) for q in regs]  # noqa: E731
    outras = {"p": c("padrao"), "y": c("valor_unitario")}
    a, b = regressao(c("area_privativa"), outras)["residuos"], regressao(c("vagas"), outras)["residuos"]
    i, j = d["nomes"].index("Vagas"), d["nomes"].index("Área privativa")
    assert d["influencia"][i][j] == pytest.approx(correlacao(a, b), abs=1e-9)
    o = r["observacoes"][0]
    assert o["residuo_dp"] == pytest.approx(o["residuo"] / r["modelo"]["erro_padrao_regressao"])


def test_predicao_contem_a_confianca():
    r = ajustar_modelo(_base(), _vars("ln"), None, ALVO)
    for p in _item(r, "maximos")["dados"]["unitario"]:
        assert p[4] < p[2] < p[1] < p[3] < p[5]
