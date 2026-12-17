"""Planilhas Excel dos dez casos integrais (dados FICTÍCIOS).

Aba Base: dados numéricos do caso na escala da semente. Aba Cálculo: no nível guiado traz o passo a passo com
fórmulas reais; nos demais níveis só os rótulos, com as células de resposta vazias. As fórmulas não são
enviadas fora do nível guiado, que só existe para a base padrão (semente 0).
"""
import io
import re

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill

from .academia_correcao import caso_renderizado

AZUL, LARANJA = "0A3D91", "FFF1E0"


def _br(txt) -> float:
    return float(str(txt).replace(".", "").replace(",", "."))


def _un(c):  # custo unitário escrito como "R$ 2.500/m²"
    return _br(re.search(r"R\$\s*([\d.,]+)", c).group(1))


def _definicao(i: int, c: dict):
    """(cabeçalho da base, linhas numéricas, colunas auxiliares [(cabeçalho, fórmula por linha ou None)], cálculo [(rótulo, fórmula)])"""
    L = c["linhas"]
    n = len(L)
    r1, rN = 2, 1 + n
    unit = lambda: [("Preço unitário R$/m²", lambda r: f"=C{r}/B{r}")]  # noqa: E731
    if i == 0:
        return (c["colunas"], L, unit(),
                [(c["numeros"][0]["rotulo"], "=MEDIAN(Base!E2,Base!E3,Base!E5,Base!E6)"), (c["numeros"][1]["rotulo"], "=82*B2")])
    if i == 1:
        aux = [("Fator de oferta", lambda r: f'=IF(D{r}="oferta",0.9,1)'), ("Unitário homogeneizado R$/m²", lambda r: f"=C{r}*E{r}/B{r}")]
        return c["colunas"], L, aux, [(c["numeros"][0]["rotulo"], f"=MEDIAN(Base!F{r1}:F{rN})"), (c["numeros"][1]["rotulo"], "=140*B2")]
    if i == 2:
        return c["colunas"], L, unit(), [(c["numeros"][0]["rotulo"], "=MEDIAN(Base!E2:E5)"), (c["numeros"][1]["rotulo"], "=360*B2")]
    if i == 3:
        return c["colunas"], L, unit(), [(c["numeros"][0]["rotulo"], "=AVERAGE(Base!E2:E4)"), (c["numeros"][1]["rotulo"], "=100*B2")]
    if i == 4:
        linhas = [[r[0], r[1], _un(r[2]), r[3]] for r in L]
        aux = [("Custo depreciado R$", lambda r: f"=B{r}*C{r}*(1-D{r}/100)")]
        return (["Benfeitoria", "Quantidade", "Custo novo unitário R$", "Depreciação %"], linhas, aux,
                [(c["numeros"][0]["rotulo"], "=Base!E2"), (c["numeros"][1]["rotulo"], "=SUM(Base!E2:E4)")])
    if i == 5:
        aux = [("Valor depreciado R$", lambda r: f"=B{r}*C{r}*(1-D{r}/100)")]
        return (c["colunas"], L, aux, [(c["numeros"][0]["rotulo"], "=Base!E3"), (c["numeros"][1]["rotulo"], "=(Base!E2+B2)*1.08")])
    if i == 6:
        aux = [("Preço tratado R$", lambda r: f"=IF(D{r}<1000,D{r}*1000,D{r})"), ("Usar? (1 = sim, 0 = não)", None),
               ("Unitário privativo R$/m²", lambda r: f'=IF(G{r}=1,F{r}/B{r},"")')]
        return (c["colunas"], L, aux, [(c["numeros"][0]["rotulo"], "=SUM(Base!G2:G8)"), (c["numeros"][1]["rotulo"], "=70*MEDIAN(Base!H2:H8)")])
    if i == 7:
        return (c["colunas"], L, [], [(c["numeros"][0]["rotulo"], "=SLOPE(Base!B2:B6,Base!A2:A6)*1000"),
                                      (c["numeros"][1]["rotulo"], "=(INTERCEPT(Base!B2:B6,Base!A2:A6)+SLOPE(Base!B2:B6,Base!A2:A6)*85)*1000")])
    if i == 8:
        return (c["colunas"], L, [], [(c["numeros"][0]["rotulo"], "=(Base!B2*(1-Base!B3/100)-Base!B4)*12"),
                                      (c["numeros"][1]["rotulo"], "=B2/(Base!B5/100)")])
    unit5 = [_br(x) for x in L[0][1].split(";")]
    linhas = [[f"Unitário comparável {k + 1} R$/m²", v] for k, v in enumerate(unit5)] + [list(r) for r in L[1:]]
    return (["Elemento", "Valor"], linhas, [], [(c["numeros"][0]["rotulo"], "=(Base!B7+Base!B8)*Base!B9"),
                                                  (c["numeros"][1]["rotulo"], "=ABS(B2-120*MEDIAN(Base!B2:B6))/(120*MEDIAN(Base!B2:B6))*100")])


def gerar(i: int, nivel: str, semente: int = 0) -> bytes:
    c = caso_renderizado(i, semente)
    cab, linhas, aux, calculo = _definicao(i, c)
    guiado = nivel == "guiado"
    wb = Workbook()
    ler = wb.active
    ler.title = "Leia-me"
    texto = [f"Caso {i + 1} · {c['titulo']} · {c['metodo']}", "DADOS FICTÍCIOS. Exercício de estudo, sem validade profissional.",
             f"Nível: {nivel}.", f"Pedido: {c['solicitacao']}", f"Problema: {c['problema']}",
             "Aba Base: dados do caso. Aba Cálculo: " + ("passo a passo com fórmulas." if guiado else "preencha com fórmulas e confira no site."),
             "Cite a norma aplicável no laudo e confira o texto vigente. Esta planilha não substitui revisão humana."]
    for k, t in enumerate(texto, 1):
        ler.cell(k, 1, t)
    ler["A1"].font = Font(bold=True, size=13, color=AZUL)
    ler.column_dimensions["A"].width = 110
    base = wb.create_sheet("Base")
    todas = list(cab) + [a[0] for a in aux]
    for k, h in enumerate(todas, 1):
        cel = base.cell(1, k, h)
        cel.font, cel.fill = Font(bold=True, color="FFFFFF"), PatternFill("solid", fgColor=AZUL)
        cel.alignment = Alignment(wrap_text=True, vertical="top")
        base.column_dimensions[cel.column_letter].width = 22
    for r, linha in enumerate(linhas, 2):
        for k, v in enumerate(linha, 1):
            base.cell(r, k, v if v != "" else None)
        if guiado:
            for j, (_, f) in enumerate(aux):
                if f:
                    base.cell(r, len(cab) + 1 + j, f(r))
    if guiado and i == 6:  # decisões do tratamento da base (justificadas nas devolutivas do caso)
        for r, usar in zip(range(2, 9), (1, 1, 0, 1, 0, 1, 1)):
            base.cell(r, 7, usar)
    calc = wb.create_sheet("Cálculo")
    calc["A1"], calc["B1"] = "Item", "Valor"
    calc["A1"].font = calc["B1"].font = Font(bold=True, color="FFFFFF")
    calc["A1"].fill = calc["B1"].fill = PatternFill("solid", fgColor=AZUL)
    for k, (rotulo, f) in enumerate(calculo, 2):
        calc.cell(k, 1, rotulo)
        cel = calc.cell(k, 2, f if guiado else None)
        if not guiado:
            cel.fill = PatternFill("solid", fgColor=LARANJA)
    calc.column_dimensions["A"].width = 70
    calc.column_dimensions["B"].width = 20
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
