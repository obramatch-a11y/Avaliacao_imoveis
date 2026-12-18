"""XLSX didático: somente dados e fórmulas autorais fixos, nunca conteúdo de usuários."""
import json
import re
from pathlib import Path

from .xlsx_min import Formula, gerar_xlsx

MODELOS = json.loads(Path(__file__).with_name("planilhas_professor.json").read_text(encoding="utf-8"))
NOVAS = re.compile(r"\b(STDEV\.S|STDEV\.P|QUARTILE\.INC|T\.INV\.2T|T\.DIST\.2T|T\.DIST\.RT|CONFIDENCE\.T|F\.DIST\.RT)\(")


def gerar(aula: str, resolvida: bool) -> bytes:
    modelo = MODELOS[aula]
    plan = modelo["plan"]
    linhas = [list(plan["cab"])] + [list(r) for r in plan["lin"]]
    instrucoes = []
    for p in modelo["passos"]:
        instrucoes.append([p["onde"], p["nota"], p["f"] if resolvida else "", p["res"] if resolvida else ""])
        cel = p["onde"]
        col = ord(cel[0]) - ord("A")
        row = int(cel[1:])
        end = int(p.get("ate", cel)[1:])
        formula = NOVAS.sub(r"_xlfn.\1(", p["en"][1:]).replace(";", ",")
        for r in range(row, end + 1):
            while len(linhas) < r:
                linhas.append([])
            while len(linhas[r - 1]) <= col:
                linhas[r - 1].append("")
            if resolvida:
                f = re.sub(rf"([A-Z]){row}\b", rf"\g<1>{r}", formula)
                linhas[r - 1][col] = Formula(f)
    return gerar_xlsx([
        {"nome": "Dados simulados", "cabecalho": linhas[0], "linhas": linhas[1:]},
        {"nome": "Orientações", "cabecalho": ["Célula", "Procedimento", "Fórmula pt-BR", "Resultado esperado"],
         "linhas": [["", "Material exclusivamente didático. Não utilizar como avaliação real.", "", ""]] + instrucoes}
    ])
