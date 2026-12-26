"""Decisões e contas: refaz cada resposta com fórmulas escritas à parte, só com os parâmetros do enunciado.

Também confere se todo parâmetro usado na conta aparece escrito para o aluno, se há uma única opção certa,
se as opções não se confundem e se a resposta varia (exercício de resposta fixa não ensina)."""
import json
import math
import re
import shutil
import statistics as st
import subprocess
from collections import Counter, defaultdict
from pathlib import Path

import pytest

from app.custos import HEIDECKE, ross, ross_heidecke
from app.nbr14653 import grau_item2, grau_item5, grau_item6, grau_precisao, item4_extrapolacao, micronumerosidade

RAIZ = Path(__file__).resolve().parents[1]
SEMENTES = 250
JS = f"""const P=require('./static/pratica-dados.js'),o=[];for(const e of P.EX)for(let s=1;s<={SEMENTES};s++)o.push(P.abrir(e.id,s*7919));
require('fs').writeSync(1,JSON.stringify({{temas:P.TEMAS,n:P.EX.length,o}}))"""
pytestmark = pytest.mark.skipif(not shutil.which("node"), reason="requer Node")
MULT = {"III": 6, "II": 4, "I": 3}


@pytest.fixture(scope="module")
def dados():
    return json.loads(subprocess.run(["node", "-e", JS], cwd=RAIZ, capture_output=True, text=True, check=True).stdout)


def g(x):
    return x or ""


def pior(*gs):
    ordem = ["III", "II", "I", ""]
    return max((g(x) for x in gs), key=ordem.index)


def _extrap(k):
    if k["mn"] <= k["a"] <= k["mx"]:
        return "III"
    r = item4_extrapolacao([{"nome": "a", "minimo": k["mn"], "maximo": k["mx"], "valor": k["a"]}], lambda v: k["va"] if v["a"] == k["a"] else k["vl"])
    return g(r["grau"])


def _pontos(gs):
    s, ob, ou = sum(gs), [gs[i] for i in (1, 3, 4, 5)], [gs[0], gs[2]]
    if s >= 16 and all(x == 3 for x in ob) and all(x >= 2 for x in ou):
        return "III"
    return "II" if s >= 10 and all(x >= 2 for x in ob) else "I"


def _modelos(k):
    def bom(m):
        return g(grau_item2(m["n"], m["k"])) in ("II", "III") and g(grau_item5([m["p"] / 100])) in ("II", "III") and m["s"]
    ok = {n: 1 - (1 - m["R"] / 100) * (m["n"] - 1) / (m["n"] - m["k"] - 1) for n, m in k.items() if bom(m)}
    return max(ok, key=ok.get) if ok else "nenhum"


def _direcao(k):
    f = {"nenhuma": lambda q: q, "ln": math.log, "inversa": lambda q: 1 / q}
    volta = {"nenhuma": lambda q: q, "ln": math.exp, "inversa": lambda q: 1 / q}[k["y"]]
    y = [volta(10 + k["s"] * f[k["x"]](x)) for x in (2.0, 3.0)]
    d = "sobe" if y[1] > y[0] else "desce"
    esperado = {"área": "desce", "distância ao centro": "desce", "idade": "desce", "frente do lote": "sobe"}[k["nome"]]
    return d + ("+" if d == esperado else "-")


def _micro(k):
    sem = k["n"] - k["c"]
    if micronumerosidade(k["n"], {"com": k["c"]}):
        return "com"
    return "sem" if micronumerosidade(k["n"], {"sem": sem}) else "ok"


def _retirar(k):
    ruins = re.compile("irmãos|Leilão|interditada|temporada|Troca")
    return next((i for i, _, t in k["linhas"] if ruins.search(t)), 0)


def _sinal(k):
    sobe = {"Vagas", "Padrão alto"}
    return next((n for n, b in k["linhas"] if (b > 0) != (n in sobe)), "nenhuma")


def _faixas(k):
    fora = [i for i, (c, (a, b)) in enumerate(zip(k["cs"], ((66, 74), (85, 95), (95, 100)))) if not a <= 100 * c / k["n"] <= b]
    assert len(fora) <= 1
    return fora[0] if fora else -1


def _met(k):
    t = k["cenario"].lower()
    if re.search(r"\b(45|38|30)\b", t):
        return "comparativo"
    if "receitas e despesas" in t:
        return "renda"
    return "involutivo" if "prédios" in t else "evolutivo"


C = {
    "minimo": lambda k: MULT[k["g"]] * (k["k"] + 1),
    "maximo": lambda k: max(q for q in range(0, 30) if k["n"] >= MULT[k["g"]] * (q + 1)),
    "faltam": lambda k: max(0, MULT[k["g"]] * (k["k"] + 1) - k["n"]),
    "grauqtd": lambda k: g(grau_item2(k["n"], k["k"])),
    "micro": _micro,
    "repetidos": lambda k: k["n"] - k["a"] - k["b"] + 2,
    "areacerta": lambda k: k["preco"] / k["priv"],
    "oferta": lambda k: k["an"] * st.mean(b / a for a, b in k["pares"]),
    "retirar": _retirar,
    "prever": lambda k: k["a"] * (k["b0"] - k["ba"] * k["a"] + k["bv"] * k["g"] - k["bi"] * k["i"]),
    "voltaln": lambda k: math.exp(k["b0"] - k["ba"] * k["a"] + k["bp"]),
    "voltainv": lambda k: 1 / (k["b0"] + k["ba"] * k["a"] - k["bp"]),
    "voltaraiz": lambda k: (k["b0"] - k["ba"] * k["a"] + k["bv"] * k["g"]) ** 2,
    "icinv": lambda k: min(1 / k["a"], 1 / k["b"]),
    "dicotlin": lambda k: k["b"] * k["a"],
    "dicotln": lambda k: 100 * math.expm1(k["b"]),
    "elastic": lambda k: 100 * ((1 + k["p"] / 100) * (1 + k["p"] / 100) ** -k["e"] - 1),
    "direcao": _direcao,
    "r2aj": lambda k: 100 - (100 - k["R"]) * (k["n"] - 1) / (k["n"] - k["k"] - 1),
    "fcalc": lambda k: k["R"] / (100 - k["R"]) * (k["n"] - k["k"] - 1) / k["k"],
    "tirarvar": lambda k: max(k["linhas"], key=lambda x: x[1])[0] if g(grau_item5([x[1] / 100 for x in k["linhas"]])) not in ("II", "III") else "nenhuma",
    "sinalquadro": _sinal,
    "relativo": lambda k: 100 * (1 - k["e"] / k["o"]),
    "residdp": lambda k: "conferir" if abs(k["o"] - k["e"]) > 2 * k["s"] else "normal",
    "faixas": _faixas,
    "piorrel": lambda k: max(k["linhas"], key=lambda x: abs(1 - x[2] / x[1]))[0],
    "amplitude": lambda k: g(grau_precisao((k["ls"] - k["li"]) / k["e"])),
    "semi": lambda k: g(grau_precisao(2 * k["s"] / 100)),
    "teto": lambda k: pior(grau_item2(k["n"], k["k"]), grau_item5([p / 100 for p in k["ps"]]), grau_item6(k["f"] / 100)),
    "pontos": lambda k: _pontos(k["g"]),
    "extrap": _extrap,
    "doismodelos": _modelos,
    "arbitrio": lambda k: 1.15 * k["e"],
    "adotar": lambda k: "pode" if 0.85 * k["e"] <= k["a"] <= 1.15 * k["e"] else "nao",
    "icip": lambda k: "ic" if k["ic"][0] <= k["p"] <= k["ic"][1] else "ip" if k["ip"][0] <= k["p"] <= k["ip"][1] else "fora",
    "liquidez": lambda k: k["V"] * (1 + k["i"] / 100) ** -k["n"],
    "partilha": lambda k: k["V"] / 2 - k["s"] / 2,
    "garantia": lambda k: k["p"] * min(k["a"], k["q"]) / 100,
    "parcial": lambda k: k["A"] * k["u"] - k["D"],
    "indice": lambda k: k["V"] / k["a"] * k["b"],
    "evolutivo": lambda k: k["fc"] * (k["at"] * k["ut"] + k["ac"] * k["cu"] * (100 - k["d"]) / 100),
    "ross": lambda k: 100 * ross(k["i"], k["vu"]),
    "heidecke": lambda k: 100 * ross_heidecke(k["i"], k["vu"], next(e for e, (_, c) in HEIDECKE.items() if abs(100 * c - k["c"]) < 1e-9)),
    "fatorcom": lambda k: st.mean(v / (t + b) for v, t, b in k["linhas"]),
    "terreno": lambda k: k["V"] / k["fc"] - k["cb"] * (100 - k["d"]) / 100,
    "renda": lambda k: 1200 * (k["al"] * (100 - k["va"]) / 100 - k["de"]) / k["tx"],
    "taxa": lambda k: st.mean(1200 * a / v for v, a in k["linhas"]),
    "vgv": lambda k: k["A"] * k["ca"] * k["ef"] * k["u"] / 100,
    "involutivo": lambda k: k["G"] * (100 - k["dv"] - k["lu"]) / 100 - k["co"],
    "metodo": _met,
}


def _testet(k):
    t = pytest.importorskip("scipy.stats").t
    p = 2 * t.sf(k["b"] / k["ep"], k["gl"])
    for x, a in zip(k["L"], (0.10, 0.20, 0.30)):
        assert x == pytest.approx(t.isf(a / 2, k["gl"]), abs=0.0006)
    return g(grau_item5([p]))


C["testet"] = _testet


def _num(t):
    return [float(x.replace(".", "").replace(",", ".")) for x in re.findall(r"\d[\d.]*(?:,\d+)?", t)]


def _escalares(v):
    if isinstance(v, bool):
        return []
    if isinstance(v, (int, float)):
        return [abs(v)]
    if isinstance(v, dict):
        return [x for y in v.values() for x in _escalares(y)]
    return [x for y in v for x in _escalares(y)] if isinstance(v, list) else []


def test_cada_resposta_confere_com_a_conta_refeita(dados):
    assert dados["n"] == 52 and set(C) | {"arredondar"} == {o["id"] for o in dados["o"]}
    for o in dados["o"]:
        rot, certas = (o["id"], o["k"]), [x[0] for x in o["op"] if x[1]]
        assert len(certas) == 1, rot
        if o["id"] == "arredondar":
            e = o["k"]["e"]
            dentro = [x[0] for x in o["op"] if abs(_num(x[0])[0] / e - 1) <= 0.01]
            assert dentro == certas, rot
            continue
        v = C[o["id"]](o["k"])
        if isinstance(v, (int, float)):
            assert v == pytest.approx(o["v"], rel=1e-9), rot
        else:
            assert v == o["v"], (rot, v, o["v"])


def test_a_opcao_certa_mostra_o_valor_calculado(dados):
    """O texto da opção certa precisa trazer o número da conta, na precisão em que é mostrado."""
    texto = {"III": "Grau III", "II": "Grau II", "I": "Grau I", "": "Não atinge o Grau I"}
    for o in dados["o"]:
        certa, v = next(x[0] for x in o["op"] if x[1]), o["v"]
        if o["id"] in ("grauqtd", "testet", "amplitude", "semi", "teto", "pontos", "extrap"):
            assert certa == texto[v]
        elif isinstance(v, (int, float)) and o["id"] not in ("faixas", "retirar", "faltam", "repetidos"):
            ns = _num(certa)
            assert min(abs(x - abs(v)) for x in ns) <= max(0.51 if abs(v) >= 100 else 0.051, 1e-9), (o["id"], certa, v)
        elif o["id"] == "repetidos":
            assert certa.startswith(f"{v} imóveis") and certa.endswith(texto[g(grau_item2(v, o["k"]["k"]))].replace("Não", "não"))
        elif o["id"] == "faltam":
            assert certa == ("Nenhum, a quantidade já basta" if v == 0 else "Falta 1 imóvel" if v == 1 else f"Faltam {v} imóveis")
        elif o["id"] == "retirar":
            assert certa == (f"O imóvel {v}" if v else "Nenhum deles")
        elif o["id"] == "faixas":
            assert certa == ("As três faixas passam" if v < 0 else f"A faixa ± {('1,00', '1,64', '1,96')[v]} não passa")
        elif o["id"] == "direcao":
            assert certa.startswith("Sobe" if v[:4] == "sobe" else "Desce") and (", e combina" in certa) == (v[-1] == "+")
        elif o["id"] in ("tirarvar", "sinalquadro"):
            assert certa == v or v == "nenhuma" and certa.startswith("Nenhuma")


def test_enunciado_traz_todos_os_numeros_da_conta(dados):
    for o in dados["o"]:
        if o["id"] in ("metodo", "direcao", "pontos"):
            continue
        ns = _num(" ".join([o["c"], o["p"], *(c for l in o.get("t") or [] for c in l)]))
        for x in _escalares({k: v for k, v in o["k"].items()}):
            assert any(abs(x - y) <= 1e-9 * max(1, x) for y in ns), (o["id"], x, o["c"], o.get("t"))


def test_opcoes_limpas_e_respostas_variadas(dados):
    resp, lugar = defaultdict(Counter), defaultdict(Counter)
    for o in dados["o"]:
        t = [x[0] for x in o["op"]]
        assert 3 <= len(t) <= 5 and len(set(t)) == len(t), o["id"]
        assert not re.search("NaN|undefined|null|Infinity", json.dumps([o["c"], o["p"], o.get("t") or "", o["op"], o["conta"], o["leva"]], ensure_ascii=False)), o["id"]
        assert o["conta"] and o["leva"] and o["tema"] in dados["temas"]
        i = next(i for i, x in enumerate(o["op"]) if x[1])
        resp[o["id"]][t[i]] += 1
        lugar[o["id"]][i] += 1
    for id_, c in resp.items():
        assert len(c) >= 2 and max(c.values()) <= 0.7 * SEMENTES, (id_, c.most_common(3))
        assert max(lugar[id_].values()) <= 0.7 * SEMENTES, (id_, lugar[id_])
    for id_ in ("grauqtd", "testet", "amplitude", "semi", "teto", "extrap"):
        assert len(resp[id_]) == 4 and min(resp[id_].values()) >= 0.05 * SEMENTES, (id_, resp[id_])
    for id_ in ("faixas", "micro", "icip", "pontos", "doismodelos"):
        assert len(resp[id_]) >= 3, (id_, resp[id_])
    assert len(resp["faixas"]) == 4
