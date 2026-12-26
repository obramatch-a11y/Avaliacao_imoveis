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
    assert len(casos) == 96 and len({c["id"] for c in casos}) == 12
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
