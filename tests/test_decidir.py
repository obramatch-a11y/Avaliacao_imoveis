"""O motor em JavaScript da área Decidir dá os mesmos números do motor estatístico do app."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

from app import estatistica

RAIZ = Path(__file__).resolve().parents[1]
JS = """
const M=require('./static/decidir-motor.js');const out=[];
for(const c of M.CASOS)for(const s of [11,12,13]){const D=M.amostra(c.id,s),A=M.alvoDe(c.id,s),v=c.essenciais,cols=Object.fromEntries(v.map(k=>[k,D.map(d=>d[k])])),y=D.map(d=>d.total),m=M.ajustar(y,cols),p=m.prever(A);
out.push({y,cols,alvo:Object.fromEntries(v.map(k=>[k,A[k]])),nomes:m.coef.map(x=>x.nome),b:m.coef.map(x=>x.b),ep:m.coef.map(x=>x.ep),p:m.coef.map(x=>x.p),vif:m.coef.map(x=>x.vif),r2aj:m.r2aj,F:m.F,pF:m.pF,cook:m.cook,est:p.est,ic:p.ic})}
console.log(JSON.stringify(out));
"""


@pytest.mark.skipif(not shutil.which("node"), reason="requer Node")
def test_motor_js_igual_ao_do_app():
    casos = json.loads(subprocess.run(["node", "-e", JS], cwd=RAIZ, capture_output=True, text=True, check=True).stdout)
    assert len(casos) == 24
    for c in casos:
        r = estatistica.regressao(c["y"], c["cols"], 0.80)
        perto = lambda x: pytest.approx(x, rel=1e-6, abs=1e-9)  # noqa: E731
        for j, nome in enumerate(c["nomes"]):
            i = r["nomes"].index(nome)
            assert c["b"][j] == perto(r["coeficientes"][i])
            assert c["ep"][j] == perto(r["erros_padrao"][i])
            assert c["p"][j] == perto(r["p_valores"][i])
            assert c["vif"][j] == perto(r["vif"][nome])
        assert c["r2aj"] == perto(r["r2_ajustado"])
        assert c["F"] == perto(r["F"])
        assert c["pF"] == perto(r["F_p_valor"])
        assert c["cook"] == perto(r["distancia_cook"])
        q = estatistica.predizer(r, c["alvo"], 0.80)
        assert c["est"] == perto(q["estimativa"])
        ic = q.get("ic") or q.get("ic_media")
        assert c["ic"] == perto(list(ic))
