"""Recalcula em Python, lendo o enunciado, os cálculos das avaliações das aulas de normas e ética."""
import json, re, shutil, subprocess
import pytest

pytestmark = pytest.mark.skipif(not shutil.which("node"), reason="node ausente")
js = ("const A=require('./static/avaliacao-pratica.js');require('./static/avaliacao-normas.js');const o=[];"
      "for(let i=0;i<6;i++)for(let s=1;s<=40;s++)o.push({i,s,q:A.prova(i,s,'normas')});console.log(JSON.stringify(o))")
P = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
num = lambda t: float(t.replace(".", "").replace(",", "."))


@pytest.mark.parametrize("p", P, ids=lambda p: f"aula{p['i']}-s{p['s']}")
def test_calculos(p):
    i, q = p["i"], [x for x in p["q"] if x["tipo"] == "calc"]
    e0, e1 = q[0]["enunciado"], q[1]["enunciado"]
    ap = lambda a: pytest.approx(a, rel=1e-9)
    if i == 0:
        lista = re.search(r"afirmações: (.*?)\. Classifique", e0).group(1)
        itens = [re.sub(r"^\d+\) ", "", x) for x in lista.split("; ")]
        R = {"Informar a data de referência do valor", "Justificar a escolha do método", "Apresentar a memória de cálculo", "Identificar o responsável técnico no laudo", "Declarar o objetivo e a finalidade da avaliação"}
        Pp = {"Só liberar o módulo seguinte do curso com nota acima de 7", "Exportar o laudo em PDF com a logomarca da empresa contratante", "Exigir foto de fachada em todo anúncio coletado", "Bloquear o botão de enviar enquanto houver campo em branco na ficha"}
        assert q[0]["resposta"] == sum(x in R for x in itens) and q[1]["resposta"] == ap(sum(x in Pp for x in itens) / len(itens) * 100)
    elif i == 1:
        pres = re.search(r"estes elementos: (.*?)\.$", e0).group(1).split("; ")
        assert q[0]["resposta"] == 9 - len(pres) and q[1]["resposta"] == ap(len(pres) / 9 * 100)
        assert f"tem {len(pres)} dos 9" in e1
    elif i == 2:
        E, Y = (num(x) for x in re.search(r"deu R\$ ([\d.]+)\. O cliente quer ver publicado R\$ ([\d.]+)", e0).groups())
        assert q[0]["resposta"] == ap((Y - E) / E * 100)
        E2 = num(re.search(r"estimativa é R\$ ([\d.]+)\.", e1).group(1)); assert q[1]["resposta"] == ap(E2 * 1.01)
    elif i == 3:
        N, M = (int(x) for x in re.search(r"fechou (\d+) serviços.*?, (\d+) têm", e0).groups())
        assert q[0]["resposta"] == N - M and q[1]["resposta"] == ap(M / N * 100)
    elif i == 4:
        E, Y = (num(x) for x in re.search(r"sustentam R\$ ([\d.]+)\. O cliente diz .*? passar de R\$ ([\d.]+)\.", e0).groups())
        assert q[0]["resposta"] == ap((Y - E) / E * 100)
        E2 = num(re.search(r"sustentam R\$ ([\d.]+)\. Suponha", e1).group(1)); assert q[1]["resposta"] == ap(E2 * 1.15)
    elif i == 5:
        K, J = (int(x) for x in re.search(r"cita (\d+) limites.*?conferiu (\d+) deles", e0).groups())
        assert q[0]["resposta"] == K - J and q[1]["resposta"] == ap(J / K * 100)
