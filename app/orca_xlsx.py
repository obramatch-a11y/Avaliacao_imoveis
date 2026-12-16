"""ObraMatch Orça · planilha Excel com FÓRMULAS VIVAS (P04).

O cliente envia só números e textos. Todas as fórmulas vêm de modelos fixos deste módulo, nunca de texto recebido.
Custo ausente fica em branco e o serviço é sinalizado: ausência não vira zero.
Abas: BDI, Orçamento, Cronograma e Curva S (as duas últimas só se houver cronograma).
"""
import math
import re
from fastapi import APIRouter, Body
from fastapi.responses import JSONResponse, Response

from app.xlsx_min import Formula as F, gerar_xlsx

orca = APIRouter(prefix="/api/orca")
PARCELAS = [("AC", "Administração central"), ("S", "Seguro"), ("G", "Garantia"), ("R", "Risco"),
            ("DF", "Despesas financeiras"), ("L", "Lucro"), ("I", "Tributos sobre o preço")]
MAX_SERVICOS, MAX_PERIODOS = 500, 60


class Invalido(ValueError):
    pass


def _num(x, rotulo, *, minimo=None, maximo_excl=None, obrigatorio=True):
    if x is None or x == "":
        if obrigatorio:
            raise Invalido(f"{rotulo}: informe o valor (zero só se for intencional).")
        return None
    if isinstance(x, bool) or not isinstance(x, (int, float)) or not math.isfinite(x):
        raise Invalido(f"{rotulo}: número inválido.")
    if minimo is not None and x < minimo:
        raise Invalido(f"{rotulo}: menor que {minimo}.")
    if maximo_excl is not None and x >= maximo_excl:
        raise Invalido(f"{rotulo}: deve ser menor que {maximo_excl}.")
    return float(x)


def _txt(x, limite=300):
    t = "" if x is None else str(x)
    t = t.strip()[:limite]
    # Texto que começa com = + - @ vira texto literal na célula (inlineStr), nunca fórmula. Aviso visual só no Excel antigo.
    return t


def validar(c: dict):
    bdi = c.get("bdi")
    if not isinstance(bdi, dict):
        raise Invalido("Informe as parcelas do BDI (AC, S, G, R, DF, L, I), inclusive zeros intencionais.")
    parc = {k: _num(bdi.get(k), f"BDI {k}", minimo=0, maximo_excl=(100 if k == "I" else 1000)) for k, _ in PARCELAS}
    serv = c.get("servicos")
    if not isinstance(serv, list) or not serv or len(serv) > MAX_SERVICOS:
        raise Invalido(f"Informe de 1 a {MAX_SERVICOS} serviços.")
    linhas = []
    for i, s in enumerate(serv, 1):
        if not isinstance(s, dict) or not _txt(s.get("descricao")):
            raise Invalido(f"Serviço {i}: descrição obrigatória.")
        linhas.append(dict(etapa=_txt(s.get("etapa"), 80), codigo=_txt(s.get("codigo"), 40), descricao=_txt(s.get("descricao")),
                           unidade=_txt(s.get("unidade"), 12),
                           qtd=_num(s.get("quantidade"), f"Serviço {i} quantidade", minimo=0),
                           custo=_num(s.get("custo_unitario"), f"Serviço {i} custo unitário", minimo=0, obrigatorio=False)))
        if linhas[-1]["qtd"] == 0:
            raise Invalido(f"Serviço {i}: quantidade zero não é aceita.")
    crono = c.get("cronograma")
    etapas = None
    if crono is not None:
        if not isinstance(crono, dict):
            raise Invalido("Cronograma inválido.")
        n = crono.get("periodos")
        if not isinstance(n, int) or isinstance(n, bool) or not 1 <= n <= MAX_PERIODOS:
            raise Invalido(f"Cronograma: períodos de 1 a {MAX_PERIODOS}.")
        etapas = []
        nomes = {l["etapa"] for l in linhas}
        vistas = set()
        for e in crono.get("etapas") or []:
            if not isinstance(e, dict) or not isinstance(e.get("percentuais"), list):
                raise Invalido("Etapa de cronograma inválida.")
            nome = _txt(e.get("etapa"), 80)
            pct = [_num(v, f"Cronograma {nome}", minimo=0) for v in (e.get("percentuais") or [])]
            if nome.casefold() in vistas or any(x in nome for x in "*?~") or nome.startswith(("=", "<", ">")):
                raise Invalido("Etapa duplicada ou ambígua no Excel. Renomeie a etapa.")
            vistas.add(nome.casefold())
            if nome not in nomes:
                raise Invalido(f"Cronograma: a etapa «{nome}» não existe nos serviços.")
            if len(pct) != n or abs(sum(pct) - 100) > 1e-6:
                raise Invalido(f"Cronograma: a etapa «{nome}» precisa de {n} percentuais somando 100.")
            etapas.append((nome, pct))
        faltam = sorted(n_ for n_ in nomes if n_ and n_ not in {e[0] for e in etapas})
        if faltam or "" in nomes:
            raise Invalido("Cronograma: toda etapa dos serviços precisa de distribuição" + (f" (faltam: {', '.join(faltam)})." if faltam else " (há serviço sem etapa)."))
        crono = n
    return parc, linhas, crono, etapas


def _col(i):
    s = ""
    i += 1
    while i:
        i, r = divmod(i - 1, 26)
        s = chr(65 + r) + s
    return s


def montar(c: dict) -> list:
    parc, linhas, n, etapas = validar(c)
    abas = []
    # BDI: parcelas em %, fator por fórmula multiplicativa (modelo referencial do TCU).
    bl = [[nome + " (" + k + ", %)", parc[k]] for k, nome in PARCELAS]
    bl += [[], ["BDI (fração)", F("((1+(B2+B3+B4+B5)/100)*(1+B6/100)*(1+B7/100)/(1-B8/100))-1")],
           ["Nota", "BDI multiplicativo: [(1+AC+S+G+R)×(1+DF)×(1+L)/(1−I)]−1. Percentuais editáveis nas células B2:B8. A incidência dos tributos deve ser documentada pelo orçamentista."]]
    abas.append(dict(nome="BDI", cabecalho=["Parcela", "Valor"], linhas=bl))
    n_l = len(linhas)
    ult = n_l + 1
    ol = []
    for i, l in enumerate(linhas, 2):
        ol.append([l["etapa"], l["codigo"], l["descricao"], l["unidade"], l["qtd"], l["custo"],
                   F(f'IF(AND(ISNUMBER(E{i}),ISNUMBER(F{i})),E{i}*F{i},"")'),
                   F(f'IF(ISNUMBER(F{i}),F{i}*(1+BDI!$B$10),"")'),
                   F(f'IF(ISNUMBER(G{i}),G{i}*(1+BDI!$B$10),"")'),
                   F(f'IF(AND(ISNUMBER(G{i}),SUM($G$2:$G${ult})>0),G{i}/SUM($G$2:$G${ult}),"")'),
                   F(f'IF(NOT(ISNUMBER(F{i})),"Sem custo: não entra no total",IF(F{i}<0,"Custo negativo: revisar",IF(F{i}=0,"Custo zero: confirmar","")))')])
    ol.append(["TOTAL", "", "", "", "", "", F(f"SUM(G2:G{ult})"), "", F(f"SUM(I2:I{ult})"), F(f"SUM(J2:J{ult})"),
               F(f'IF(COUNTBLANK(F2:F{ult})>0,"Parcial · "&COUNTBLANK(F2:F{ult})&" serviço(s) sem custo",IF(COUNTIF(F2:F{ult},"<=0")>0,"Revisar custos não positivos","Custos informados"))')])
    abas.append(dict(nome="Orçamento", cabecalho=["Etapa", "Código", "Descrição", "Unidade", "Quantidade", "Custo unitário (R$)",
                                                  "Custo total (R$)", "Preço unitário c/ BDI (R$)", "Preço total c/ BDI (R$)", "Peso", "Observação"], linhas=ol))
    if etapas:
        cl = []
        for r, (nome, pct) in enumerate(etapas, 2):
            cl.append([nome, F(f'SUMIF(Orçamento!$A$2:$A${ult},A{r},Orçamento!$G$2:$G${ult})')] + pct + [F(f"SUM(C{r}:{_col(n + 1)}{r})")])
        abas.append(dict(nome="Cronograma", cabecalho=["Etapa", "Custo direto da etapa (R$)"] + [f"Período {k} (%)" for k in range(1, n + 1)] + ["Soma (deve ser 100)"], linhas=cl))
        m = len(etapas) + 1
        sl = []
        for k in range(n):
            r = k + 2
            cc = _col(k + 2)
            sl.append([k + 1, F(f"SUMPRODUCT(Cronograma!$B$2:$B${m},Cronograma!{cc}$2:{cc}${m})/100*(1+BDI!$B$10)"),
                       F(f"SUM(B$2:B{r})"), F(f'IF(SUM(B$2:B${n + 1})>0,C{r}/SUM(B$2:B${n + 1}),"")')])
        abas.append(dict(nome="Curva S", cabecalho=["Período", "Desembolso c/ BDI (R$)", "Acumulado (R$)", "Acumulado (fração)"], linhas=sl))
    return abas


@orca.post("/xlsx")
async def xlsx(corpo: dict = Body(...)):
    try:
        abas = montar(corpo)
    except Invalido as e:
        return JSONResponse({"erro": str(e)}, status_code=422)
    return Response(gerar_xlsx(abas), media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    headers={"Content-Disposition": 'attachment; filename="orcamento.xlsx"'})
