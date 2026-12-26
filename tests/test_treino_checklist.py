"""Cada semente do treino: o caso começa com o problema anunciado, o caminho de referência resolve e o valor chega perto do mercado simulado."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

from app.modelagem import ajustar_modelo

RAIZ = Path(__file__).resolve().parents[1]
JS = """
const D=require('./static/treino-checklist-dados.js'),CK=require('./static/checklist-modelo.js');
const e={meta:'II',hipoteses:D.hipoteses(),vistos:{aderencia:1}};
if(process.argv[1]==='gera'){const o=[];for(const c of D.CASOS)for(const s of D.SEMENTES[c.id]){const q=D.abrir(c.id,s);o.push({id:c.id,s,quer:c.quer,verdade:q.verdade,area:q.alvo.area_privativa,a:D.pedido(q,D.inicio(c)),b:D.pedido(q,D.resolver(c,q))})}console.log(JSON.stringify(o))}
else{const l=JSON.parse(require('fs').readFileSync(0,'utf8'));console.log(JSON.stringify(l.map(k=>Object.fromEntries(k.itens.map(i=>[i.id,CK.situacao(i,e)])))))}
"""


def _node(modo, entrada=None):
    return json.loads(subprocess.run(["node", "-e", JS, modo], cwd=RAIZ, input=entrada, capture_output=True, text=True, check=True).stdout)


@pytest.mark.skipif(not shutil.which("node"), reason="requer Node")
def test_casos_comecam_com_o_problema_e_terminam_resolvidos():
    casos = _node("gera")
    assert len(casos) == 320 and len({c["id"] for c in casos}) == 40
    aj = lambda p: ajustar_modelo(p["registros"], p["variaveis"], p["ids_usados"], p["avaliando"], 0.8, graficos=True)  # noqa: E731
    antes, depois = [aj(c["a"]) for c in casos], [aj(c["b"]) for c in casos]
    sa, sb = (_node("situa", json.dumps([r["checklist"] for r in x])) for x in (antes, depois))
    for c, a, b, r in zip(casos, sa, sb, depois):
        rot = (c["id"], c["s"])
        if c["quer"]:
            assert any(a[k] not in ("ok", "olhar") for k in c["quer"]), rot
        else:
            assert set(a.values()) == {"ok"}, rot
        assert set(b.values()) == {"ok"}, (rot, b)
        assert abs(r["estimativa"]["escala_original"]["estimativa"] * c["area"] / c["verdade"] - 1) < 0.05, rot


JS_EX = """
const D=require('./static/treino-checklist-dados.js'),CK=require('./static/checklist-modelo.js');
const e={meta:'II',hipoteses:D.hipoteses(),vistos:{maximos:1}},l=JSON.parse(require('fs').readFileSync(0,'utf8'));
console.log(JSON.stringify(l.map(R=>Object.fromEntries(R.checklist.itens.map(i=>[i.id,CK.exercicio(i,R,e)])))));
"""


@pytest.mark.skipif(not shutil.which("node"), reason="requer Node")
def test_resposta_do_exercicio_nunca_contradiz_o_que_esta_desenhado():
    """Refaz cada gabarito com regras escritas à parte, a partir dos pontos do gráfico e dos limites mostrados."""
    np = pytest.importorskip("numpy")
    from collections import Counter, defaultdict
    casos = _node("gera")
    hip = json.loads(subprocess.run(["node", "-e", "console.log(JSON.stringify(require('./static/treino-checklist-dados.js').hipoteses()))"],
                                    cwd=RAIZ, capture_output=True, text=True, check=True).stdout)
    rs = [ajustar_modelo(p["registros"], p["variaveis"], p["ids_usados"], p["avaliando"], 0.8, graficos=True) for c in casos for p in (c["a"], c["b"])]
    exs = json.loads(subprocess.run(["node", "-e", JS_EX], cwd=RAIZ, input=json.dumps(rs), capture_output=True, text=True, check=True).stdout)
    grau = lambda v, l: "III" if v <= l[0] else "II" if v <= l[1] else "I" if v <= l[2] else ""  # noqa: E731
    cont = defaultdict(Counter)
    for r, ex in zip(rs, exs):
        o, m, n = r["observacoes"], r["modelo"], r["modelo"]["n"]
        d = {i["id"]: i["dados"] for i in r["checklist"]["itens"]}
        z = [abs(q["residuo"] / m["erro_padrao_regressao"]) for q in o]
        cook = sorted((q["cook"] for q in o), reverse=True)
        for id_, x in ex.items():
            if x is None:
                continue
            certa = x["certa"]
            cont[id_][certa] += 1
            assert certa in [q[0] for q in x["op"]]
            if id_ == "quantidade":
                esperado = next((g for g, k in (("III", 6), ("II", 4), ("I", 3)) if n >= k * (m["k"] + 1)), "")
            elif id_ == "regressores":
                esperado = grau(max(m["p_valores"][1:]), (0.1, 0.2, 0.3))
            elif id_ == "modelo":
                esperado = grau(m["F_p_valor"], (0.01, 0.02, 0.05))
            elif id_ == "precisao":
                e = r["estimativa"]
                esperado = grau((e["ic80_original"][1] - e["ic80_original"][0]) / e["escala_original"]["estimativa"], (0.3, 0.4, 0.5))
            else:
                if id_ == "normalidade":
                    pct = [100 * sum(v <= l for v in z) / n for l in (1, 1.64, 1.96)]
                    bom = all(a <= p <= b for p, (a, b) in zip(pct, ((66, 74), (85, 95), (95, 100))))
                elif id_ == "homocedasticidade":
                    bom = max(z) <= 3 and min(q for q in (d[id_]["breusch_pagan_p"], d[id_]["white_p"]) if q is not None) >= 0.05
                    f = np.array([q["ajustado"] for q in o])
                    f = (f - f.mean()) / f.std()
                    X = np.column_stack([np.ones(n), f, f * f])
                    e = np.array([q["residuo"] for q in o])
                    b, *_ = np.linalg.lstsq(X, e, rcond=None)
                    s2 = ((e - X @ b) ** 2).sum() / (n - 3)
                    bom = bom and abs(b[2]) / np.sqrt(s2 * np.linalg.inv(X.T @ X)[2, 2]) < 2.05
                elif id_ == "cook":
                    bom = cook[0] < 1 and not (cook[0] > 4 / n and cook[0] >= 3 * cook[1])
                elif id_ == "relativos":
                    bom = max(abs(q["observado_original"] - q["estimado_original"]) / q["observado_original"] for q in o) < 0.4
                elif id_ == "correlacoes":
                    bom = all(abs(v) < 0.8 for i, l in enumerate(d[id_]["isoladas"]) for v in l[:i])
                elif id_ == "maximos":
                    y = [p[1] for p in d[id_]["pontos"]]
                    bom = all(b > a for a, b in zip(y, y[1:]))
                elif id_ == "extrapolacao":
                    bom = all(f["minimo"] <= f["valor"] <= f["maximo"] for f in d[id_]["faixas"])
                elif id_ == "hipoteses":
                    bom = all((v["pontos"][-1][1] > v["pontos"][0][1]) == (hip[v["nome"]] == "sobe") for v in d[id_]["variaveis"])
                elif id_ == "micronumerosidade":
                    bom = min(d[id_]["contagens"].values()) >= (3 if n <= 30 else 0.1 * n)
                else:
                    bom = m["r2"] > 0.75 if id_ == "r2" else m["F"] > 20
                esperado = "ok" if bom else "nao"
            assert certa == esperado, (id_, certa, esperado)
    # Exercício em que a resposta é sempre a mesma não ensina: todo item precisa ter caso bom e caso ruim.
    assert len(cont) == 15
    for id_, c in cont.items():
        assert len(c) >= 2, (id_, c)
    print(dict(cont))


def test_arco_nos_residuos_nunca_passa():
    casos = [c for c in _node("gera") if c["id"] == "curva"]
    for c in casos:
        p = c["a"]
        r = ajustar_modelo(p["registros"], p["variaveis"], p["ids_usados"], p["avaliando"], 0.8)
        i = next(x for x in r["checklist"]["itens"] if x["id"] == "homocedasticidade")
        assert i["situacao"] != "ok" and i["dados"]["curva_p"] < 0.05, c["s"]


def test_curva_total_e_unitaria_conferem_com_a_predicao():
    from app.estatistica import predizer, regressao
    c = next(c for c in _node("gera") if c["id"] == "curva")
    p = c["a"]
    r = ajustar_modelo(p["registros"], p["variaveis"], p["ids_usados"], p["avaliando"], 0.8)
    d = next(x for x in r["checklist"]["itens"] if x["id"] == "maximos")["dados"]
    regs = p["registros"]
    m = regressao([q["valor_unitario"] for q in regs], {"a": [q["area_privativa"] for q in regs], "v": [q["vagas"] for q in regs]}, 0.8)
    for t, u in zip(d["pontos"], d["unitario"]):
        e = predizer(m, {"a": t[0], "v": p["avaliando"]["Vagas"]}, 0.8)
        assert u[1:] == pytest.approx([e["estimativa"], *e["ic"], *e["ip"]])
        assert t[1:] == pytest.approx([v * t[0] for v in u[1:]])
