"""Planilhas Excel dos dez casos integrais (dados FICTÍCIOS).

Aba Base: dados numéricos do caso na escala da semente. Aba Cálculo: no nível guiado traz o passo a passo com
fórmulas reais; nos demais níveis só os rótulos, com as células de resposta vazias. As fórmulas não são
enviadas fora do nível guiado, que só existe para a base padrão (semente 0).
"""
import re

from .academia_correcao import caso_renderizado
from .xlsx_min import Formula, gerar_xlsx  # gerador próprio, sem dependência de biblioteca externa em produção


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
    leia = [f"Caso {i + 1} · {c['titulo']} · {c['metodo']}", "DADOS FICTÍCIOS. Exercício de estudo, sem validade profissional.",
            f"Nível: {nivel}.", f"Pedido: {c['solicitacao']}", f"Problema: {c['problema']}",
            "Aba Base: dados do caso. Aba Cálculo: " + ("passo a passo com fórmulas." if guiado else "preencha com fórmulas e confira no site."),
            "Cite a norma aplicável no laudo e confira o texto vigente. Esta planilha não substitui revisão humana."]
    usar = (1, 1, 0, 1, 0, 1, 1)  # caso 7: decisões do tratamento da base, justificadas nas devolutivas do caso
    base = []
    for r, linha in enumerate(linhas, 2):
        row = [v if v != "" else None for v in linha]
        for j, (_, f) in enumerate(aux):
            if guiado and f:
                row.append(Formula(f(r)[1:]))
            elif guiado and i == 6:
                row.append(usar[r - 2])
            else:
                row.append(None)
        base.append(row)
    abas = [{"nome": "Leia-me", "cabecalho": [leia[0]], "linhas": [[t] for t in leia[1:]]},
            {"nome": "Base", "cabecalho": list(cab) + [a[0] for a in aux], "linhas": base},
            {"nome": "Cálculo", "cabecalho": ["Item", "Valor"],
             "linhas": [[rot, Formula(f[1:]) if guiado else None] for rot, f in calculo]}]
    return gerar_xlsx(abas)
