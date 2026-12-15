"""ObraMatch Orça · PDF profissional do orçamento (P04.c).

Usa as MESMAS validações e a MESMA aritmética da planilha Excel (app/orca_xlsx.py): nada é arredondado no meio
do cálculo; os valores só são exibidos a centavos. Custo ausente continua ausente (o serviço aparece sinalizado e fica
fora do total). Composições próprias e adaptadas entram como anexo, com justificativa, alterações e assinatura SHA-256.
O documento é uma peça técnica de apoio: não substitui a ART/RRT nem a conferência do responsável técnico.
"""
import hashlib
import io
import json
from datetime import datetime, timezone, timedelta

from fastapi import Body
from fastapi.responses import JSONResponse, Response
from reportlab.lib import colors
from reportlab.lib.enums import TA_RIGHT
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle)

from app import composicoes as comp
from app.orca_xlsx import PARCELAS, Invalido, orca, validar

AZUL, CINZA, ALERTA = colors.HexColor("#14325c"), colors.HexColor("#eef1f5"), colors.HexColor("#b42318")
_SUBST = {"−": "-", "–": "-", "—": "-", "→": "->", "≥": ">=", "≤": "<=", "≠": "!=", "…": "...", "²": "²", "³": "³",
          "“": '"', "”": '"', "‘": "'", "’": "'", "·": "·", "•": "·", " ": " "}


def _limpo(t):
    """Helvetica do PDF cobre só cp1252. Troca o que não cabe, sem perder o sentido."""
    t = "".join(_SUBST.get(ch, ch) for ch in str(t))
    return t.encode("cp1252", "replace").decode("cp1252")


def _esc(t):
    return _limpo(t).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def brl(x, casas=2):
    if x is None:
        return "—"
    s = f"{x:,.{casas}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def pct(x, casas=2):
    return "—" if x is None else brl(x * 100, casas) + " %"


def bdi_fracao(p):
    return ((1 + (p["AC"] + p["S"] + p["G"] + p["R"]) / 100) * (1 + p["DF"] / 100) * (1 + p["L"] / 100)
            / (1 - p["I"] / 100)) - 1


def _meta(c):
    m = c.get("meta") if isinstance(c.get("meta"), dict) else {}
    lim = lambda k, n=200: str(m.get(k) or "").strip()[:n]
    return dict(titulo=lim("titulo") or "Orçamento de obra", obra=lim("obra"), cliente=lim("cliente"), local=lim("local"),
                responsavel=lim("responsavel", 120), registro=lim("registro", 60), art=lim("art", 60),
                uf=lim("uf", 2), competencia=lim("competencia", 7), regime=lim("regime", 2), hash=lim("hash", 64),
                observacoes=lim("observacoes", 1500), data=lim("data", 10))


def calcular(c):
    """Números do PDF. Mesmas fórmulas do Excel: custo total = q×c; preço c/ BDI = custo×(1+BDI)."""
    parc, linhas, n, etapas = validar(c)
    bdi = bdi_fracao(parc)
    if bdi <= -1:
        raise Invalido("BDI inválido.")
    servs = c.get("servicos") or []
    comps_in = c.get("composicoes") or []
    if not isinstance(comps_in, list) or len(comps_in) > 100:
        raise Invalido("Até 100 composições próprias ou adaptadas por documento.")
    try:
        comps = [comp.calcular(x) for x in comps_in]
    except comp.Invalida as e:
        raise Invalido("Composição própria: " + str(e))
    for i, (l, s) in enumerate(zip(linhas, servs), 1):
        ref = s.get("composicao") if isinstance(s, dict) else None
        l["composicao"] = None
        if ref is None:
            continue
        if isinstance(ref, bool) or not isinstance(ref, int) or not 0 <= ref < len(comps):
            raise Invalido(f"Serviço {i}: composição própria inexistente.")
        cc = comps[ref]
        if cc["incompleta"]:
            if l["custo"] is not None:
                raise Invalido(f"Serviço {i}: a composição vinculada está incompleta e não pode ter custo.")
        elif l["custo"] is None or abs(l["custo"] - cc["custo_unitario"]) > 0.005:
            raise Invalido(f"Serviço {i}: o custo unitário difere do calculado na composição vinculada "
                           f"({brl(cc['custo_unitario'])}). Recalcule antes de emitir.")
        l["composicao"] = ref
    for l in linhas:
        l["total"] = None if l["custo"] is None else l["qtd"] * l["custo"]
        l["preco"] = None if l["custo"] is None else l["custo"] * (1 + bdi)
        l["total_bdi"] = None if l["total"] is None else l["total"] * (1 + bdi)
    direto = sum(l["total"] for l in linhas if l["total"] is not None)
    for l in linhas:
        l["peso"] = (l["total"] / direto) if (l["total"] is not None and direto > 0) else None
    # Curva ABC pelo custo direto (A até 80 %, B até 95 %); o serviço que cruza o corte fica na classe iniciada.
    ordem = sorted((l for l in linhas if l["total"]), key=lambda l: -l["total"])
    acum = 0
    for l in ordem:
        antes = acum
        acum += l["total"]
        l["abc"] = "A" if antes / direto < 0.8 - 1e-12 else "B" if antes / direto < 0.95 - 1e-12 else "C"
    crono = None
    if etapas:
        por_etapa = {}
        for l in linhas:
            if l["total"] is not None:
                por_etapa[l["etapa"]] = por_etapa.get(l["etapa"], 0) + l["total"]
        desembolso = [sum(por_etapa.get(nome, 0) * p[k] / 100 * (1 + bdi) for nome, p in etapas) for k in range(n)]
        acumulado, s = [], 0
        for v in desembolso:
            s += v
            acumulado.append(s)
        crono = dict(periodos=n, etapas=[(nome, por_etapa.get(nome, 0), p) for nome, p in etapas],
                     desembolso=desembolso, acumulado=acumulado)
    return dict(parcelas=parc, bdi=bdi, linhas=linhas, direto=direto, preco=direto * (1 + bdi),
                sem_custo=sum(1 for l in linhas if l["custo"] is None), crono=crono, composicoes=comps)


def _estilos():
    ss = getSampleStyleSheet()
    base = ParagraphStyle("b", parent=ss["BodyText"], fontName="Helvetica", fontSize=8.5, leading=11)
    return dict(
        t=ParagraphStyle("t", parent=base, fontName="Helvetica-Bold", fontSize=16, leading=20, textColor=AZUL),
        h=ParagraphStyle("h", parent=base, fontName="Helvetica-Bold", fontSize=11, leading=14, textColor=AZUL,
                         spaceBefore=8, spaceAfter=4),
        b=base, p=ParagraphStyle("p", parent=base, fontSize=7.2, leading=9),
        n=ParagraphStyle("n", parent=base, fontSize=7.2, leading=9, alignment=TA_RIGHT),
        a=ParagraphStyle("a", parent=base, textColor=ALERTA))


_CAB = ParagraphStyle("cab", fontName="Helvetica-Bold", fontSize=7.2, leading=8.6, textColor=colors.white)
_TIPO = {"mao de obra": "mão de obra", "servico": "serviço"}


def _tabela(dados, larguras, cab=1, numeros=(), zebra=True, total=False):
    dados = [[Paragraph(_esc(x), _CAB) if isinstance(x, str) else x for x in linha] if i < cab else linha
             for i, linha in enumerate(dados)]
    t = Table(dados, colWidths=larguras, repeatRows=cab)
    st = [("FONT", (0, 0), (-1, cab - 1), "Helvetica-Bold", 7.4), ("BACKGROUND", (0, 0), (-1, cab - 1), AZUL),
          ("TEXTCOLOR", (0, 0), (-1, cab - 1), colors.white), ("FONT", (0, cab), (-1, -1), "Helvetica", 7.2),
          ("VALIGN", (0, 0), (-1, -1), "TOP"), ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#c9d1db")),
          ("TOPPADDING", (0, 0), (-1, -1), 2), ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]
    for c in numeros:
        st.append(("ALIGN", (c, cab), (c, -1), "RIGHT"))
    if zebra:
        for r in range(cab, len(dados)):
            if (r - cab) % 2:
                st.append(("BACKGROUND", (0, r), (-1, r), CINZA))
    if total:
        st += [("FONT", (0, -1), (-1, -1), "Helvetica-Bold", 7.4), ("LINEABOVE", (0, -1), (-1, -1), 0.8, AZUL)]
    t.setStyle(TableStyle(st))
    return t


def gerar_pdf(c, agora=None):
    r = calcular(c)
    m = _meta(c)
    E = _estilos()
    P = lambda t, s="p": Paragraph(_esc(t), E[s])
    agora = agora or datetime.now(timezone(timedelta(hours=-3)))
    numeros = dict(direto=round(r["direto"], 2), preco=round(r["preco"], 2), bdi=round(r["bdi"], 8),
                   linhas=[(l["codigo"], l["descricao"], l["qtd"], l["custo"]) for l in r["linhas"]],
                   comps=[x["assinatura"] for x in r["composicoes"]])
    assinatura = hashlib.sha256(json.dumps(numeros, ensure_ascii=False, default=str).encode()).hexdigest()

    buf = io.BytesIO()
    larg = landscape(A4)
    doc = SimpleDocTemplate(buf, pagesize=larg, leftMargin=12 * mm, rightMargin=12 * mm, topMargin=14 * mm,
                            bottomMargin=14 * mm, title=_limpo(m["titulo"]), author=_limpo(m["responsavel"] or "ObraMatch Orça"),
                            subject="Orçamento de obra", creator="ObraMatch Orça")
    W = larg[0] - 24 * mm
    s = []
    s.append(P(m["titulo"], "t"))
    linha1 = " · ".join(x for x in [m["obra"], m["local"], m["cliente"] and "Cliente: " + m["cliente"]] if x)
    if linha1:
        s.append(P(linha1, "b"))
    ref = []
    if m["competencia"] or m["uf"]:
        ref.append(f"Referência SINAPI {m['competencia']} · {m['uf']} · regime {m['regime'] or 'não informado'}")
    if m["hash"]:
        ref.append("SHA-256 do arquivo: " + m["hash"])
    ref.append("Emitido em " + (m["data"] or agora.strftime("%d/%m/%Y")))
    s.append(P(" · ".join(ref), "p"))
    s.append(Spacer(1, 5))

    # Resumo
    resumo = [["Custo direto (R$)", "BDI", "Preço total com BDI (R$)", "Serviços", "Sem custo (fora do total)"],
              [brl(r["direto"]), pct(r["bdi"]), brl(r["preco"]), str(len(r["linhas"])), str(r["sem_custo"])]]
    s.append(_tabela(resumo, [W / 5] * 5, zebra=False))
    if r["sem_custo"]:
        s.append(Spacer(1, 3))
        s.append(P(f"Atenção: {r['sem_custo']} serviço(s) sem custo confirmado. O preço total está INCOMPLETO e "
                   "não deve ser apresentado como global até que todos tenham custo.", "a"))

    # BDI
    s.append(P("1. Composição do BDI", "h"))
    bl = [["Parcela", "%"]] + [[f"{nome} ({k})", brl(r["parcelas"][k], 4)] for k, nome in PARCELAS]
    bl.append(["BDI resultante", pct(r["bdi"], 4)])
    s.append(_tabela(bl, [W * 0.35, W * 0.12], numeros=(1,), total=True))
    s.append(P("Fórmula: BDI = [(1 + AC + S + G + R) × (1 + DF) × (1 + L) ÷ (1 - I)] - 1 (modelo referencial do "
               "Acórdão TCU 2.622/2013). O enquadramento das parcelas e a incidência dos tributos devem ser "
               "documentados pelo orçamentista."))

    # Planilha
    s.append(P("2. Planilha orçamentária", "h"))
    cab = ["Item", "Código", "Descrição", "Und", "Quant.", "Custo unit.", "Custo total", "Preço unit. c/ BDI",
           "Preço total c/ BDI", "Peso", "ABC"]
    lw = [0.045, 0.075, 0.33, 0.04, 0.065, 0.075, 0.085, 0.085, 0.095, 0.055, 0.035]
    dados, etapa_atual, item, sub, n_et = [cab], None, 0, 0.0, 0
    subtotais = []

    def fecha_etapa():
        if etapa_atual is not None:
            dados.append(["", "", P(f"Subtotal · {etapa_atual}"), "", "", "", P(brl(sub), "n"), "", P(brl(sub * (1 + r["bdi"])), "n"), "", ""])
            subtotais.append(len(dados) - 1)

    for l in r["linhas"]:
        et = l["etapa"] or "Sem etapa"
        if et != etapa_atual:
            fecha_etapa()
            n_et += 1
            item, sub, etapa_atual = 0, 0.0, et
            dados.append([str(n_et), "", P(et.upper()), "", "", "", "", "", "", "", ""])
            subtotais.append(len(dados) - 1)
        item += 1
        sub += l["total"] or 0
        cod = l["codigo"] + (" (própria)" if l["composicao"] is not None else "")
        desc = l["descricao"] + ("" if l["custo"] is not None else "  [SEM CUSTO: fora do total]")
        dados.append([f"{n_et}.{item}", P(cod), P(desc), P(l["unidade"]), P(brl(l["qtd"], 4 if l["qtd"] % 1 else 2), "n"),
                      P(brl(l["custo"]), "n"), P(brl(l["total"]), "n"), P(brl(l["preco"]), "n"), P(brl(l["total_bdi"]), "n"),
                      P(pct(l["peso"]), "n"), l.get("abc", "")])
    fecha_etapa()
    dados.append(["", "", "TOTAL GERAL", "", "", "", brl(r["direto"]), "", brl(r["preco"]), "100,00 %" if r["direto"] else "—", ""])
    t = _tabela(dados, [W * x for x in lw], numeros=(4, 5, 6, 7, 8, 9), zebra=False, total=True)
    t.setStyle(TableStyle([("BACKGROUND", (0, i), (-1, i), CINZA) for i in subtotais]
                          + [("FONT", (0, i), (-1, i), "Helvetica-Bold", 7.2) for i in subtotais]))
    s.append(t)
    s.append(P("Valores calculados sem arredondamentos intermediários, como na planilha Excel com fórmulas; a exibição a "
               "centavos pode gerar diferença de um centavo na soma visual. Curva ABC pelo custo direto: A até 80 %, "
               "B até 95 %."))

    # Cronograma
    if r["crono"]:
        cr = r["crono"]
        s.append(PageBreak())
        s.append(P("3. Cronograma físico-financeiro (valores com BDI, R$)", "h"))
        n = cr["periodos"]
        blocos = [list(range(i, min(i + 12, n))) for i in range(0, n, 12)]
        for bloco in blocos:
            cab = ["Etapa", "Total c/ BDI"] + [f"Mês {k + 1}" for k in bloco]
            linhas_c = [cab]
            for nome, custo_et, p in cr["etapas"]:
                linhas_c.append([P(nome), P(brl(custo_et * (1 + r["bdi"])), "n")]
                                + [P(brl(custo_et * p[k] / 100 * (1 + r["bdi"])) + f"<br/>{brl(p[k], 1)} %", "n") for k in bloco])
            linhas_c.append(["Desembolso", ""] + [brl(cr["desembolso"][k]) for k in bloco])
            linhas_c.append(["Acumulado", ""] + [brl(cr["acumulado"][k]) for k in bloco])
            linhas_c.append(["Acumulado (%)", ""] + [pct(cr["acumulado"][k] / r["preco"] if r["preco"] else None, 1) for k in bloco])
            w0 = W * 0.2
            s.append(_tabela(linhas_c, [w0, W * 0.1] + [(W - w0 - W * 0.1) / len(bloco)] * len(bloco),
                             numeros=tuple(range(1, len(bloco) + 2)), zebra=True))
            s.append(Spacer(1, 6))

    # Composições próprias e adaptadas
    if r["composicoes"]:
        s.append(PageBreak())
        s.append(P("Anexo · Composições próprias e adaptadas", "h"))
        for i, x in enumerate(r["composicoes"], 1):
            bloco = [P(f"C{i} · {x['codigo'] or 'sem código'} · {x['descricao']} ({x['unidade']}) · "
                       f"{'Adaptada' if x['origem'] == 'adaptada' else 'Própria'}", "b"),
                     P("Justificativa técnica: " + x["justificativa"])]
            if x.get("base"):
                b = x["base"]
                bloco.append(P(f"Origem: SINAPI {b['codigo']} · {b['competencia']} · {b['uf']} · {b['regime']} · "
                               f"custo publicado {brl(b['custo_publicado'])} · recalculado {brl(b['custo_recalculado'])}"
                               + (f" · SHA-256 {b['hash'][:16]}…" if b["hash"] else "")))
            ci = [["Tipo", "Código", "Descrição", "Und", "Coeficiente", "Custo unit.", "Parcela", "Fonte"]]
            for it in x["itens"]:
                ci.append([P(_TIPO.get(it["tipo"], it["tipo"])), P(it["codigo"]), P(it["descricao"]), P(it["unidade"]),
                           P(brl(it["coeficiente"], 7).rstrip("0").rstrip(","), "n"), P(brl(it["custo_unitario"]), "n"),
                           P(brl(it["parcela"]), "n"), P(it["fonte"] or "—")])
            ci.append(["", "", "Custo unitário", "", "", "", brl(x["custo_unitario"]) if not x["incompleta"] else "INCOMPLETA", ""])
            bloco.append(_tabela(ci, [W * f for f in (0.08, 0.08, 0.36, 0.05, 0.09, 0.09, 0.09, 0.16)],
                                 numeros=(4, 5, 6), total=True))
            if x.get("alteracoes"):
                rot = dict(incluido="Incluído", excluido="Excluído", coeficiente="Coeficiente", custo="Custo")
                bloco.append(P("Alterações frente à original: " + "; ".join(
                    f"{rot[a['tipo']]} {a['item']}" + (f" ({a.get('antes')} -> {a.get('depois')})"
                                                      if a["tipo"] in ("coeficiente", "custo") else "")
                    for a in x["alteracoes"])))
            regra = "truncamento de cada parcela a centavos" if x["regra"] == "truncar_parcela" else "sem arredondamento por parcela"
            bloco.append(P(f"Regra de cálculo: {regra}. Assinatura do conteúdo: {x['assinatura']}"))
            for av in x["avisos"]:
                bloco.append(P("Aviso: " + av, "a"))
            bloco.append(Spacer(1, 8))
            s.append(KeepTogether(bloco) if len(x["itens"]) < 25 else bloco[0])
            if len(x["itens"]) >= 25:
                s.extend(bloco[1:])

    # Ressalvas e assinatura
    s.append(P("Ressalvas", "h"))
    ress = ["Os custos de referência foram obtidos das fontes indicadas e conferidos pelo SHA-256 do arquivo de origem. "
            "Preços de mercado, quantitativos e adequação técnica das composições são responsabilidade do orçamentista.",
            "Serviços sem custo não entram nos totais. Composições próprias e adaptadas trazem justificativa e alterações "
            "registradas no anexo.",
            "Este documento não substitui a ART/RRT do orçamento."]
    if m["observacoes"]:
        ress.insert(0, m["observacoes"])
    for x in ress:
        s.append(P("· " + x))
    s.append(Spacer(1, 22))
    ass = [["_______________________________________", ""],
           [_limpo(m["responsavel"] or "Responsável técnico"),
            _limpo(" · ".join(x for x in [m["registro"] and "Registro " + m["registro"], m["art"] and "ART/RRT " + m["art"]] if x))]]
    t = Table(ass, colWidths=[W * 0.45, W * 0.55])
    t.setStyle(TableStyle([("FONT", (0, 0), (-1, -1), "Helvetica", 8)]))
    s.append(t)

    rodape = _limpo(f"ObraMatch Orça · assinatura do conteúdo {assinatura[:16]}… · {m['titulo'][:60]}")

    def pagina(canvas, d):
        canvas.saveState()
        canvas.setFont("Helvetica", 6.8)
        canvas.setFillColor(colors.HexColor("#5b6675"))
        canvas.drawString(12 * mm, 8 * mm, rodape)
        canvas.drawRightString(larg[0] - 12 * mm, 8 * mm, f"Página {d.page}")
        canvas.setStrokeColor(AZUL)
        canvas.setLineWidth(1.2)
        canvas.line(12 * mm, larg[1] - 10 * mm, larg[0] - 12 * mm, larg[1] - 10 * mm)
        canvas.restoreState()

    doc.build(s, onFirstPage=pagina, onLaterPages=pagina)
    return buf.getvalue(), assinatura, r


@orca.post("/pdf")
async def pdf(corpo: dict = Body(...)):
    try:
        dados, assinatura, _ = gerar_pdf(corpo)
    except Invalido as e:
        return JSONResponse({"erro": str(e)}, status_code=422)
    return Response(dados, media_type="application/pdf",
                    headers={"Content-Disposition": 'attachment; filename="orcamento.pdf"',
                             "X-Assinatura-Conteudo": assinatura})


@orca.post("/composicao")
async def composicao(corpo: dict = Body(...)):
    try:
        return comp.calcular(corpo)
    except comp.Invalida as e:
        return JSONResponse({"erro": str(e)}, status_code=422)
