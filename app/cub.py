"""CUB/m² por projeto-padrão (NBR 12.721), lido dos boletins oficiais dos Sinduscons estaduais.

Cada fonte devolve o texto do boletim mais recente; `ler_tabela` extrai os valores de todos os projetos-padrão.
"""
from __future__ import annotations

import io
import re

PROJETOS = ["R1-B", "R1-N", "R1-A", "PP4-B", "PP4-N", "R8-B", "R8-N", "R8-A", "R16-N", "R16-A", "PIS", "RP1Q",
            "CAL8-N", "CAL8-A", "CSL8-N", "CSL8-A", "CSL16-N", "CSL16-A", "GI"]
# quantas ocorrências (sem sufixo B/N/A) cada rótulo tem numa tabela padrão, e quais padrões, do menor para o maior valor
_PADROES = {"R1": "BNA", "PP4": "BN", "R8": "BNA", "R16": "NA", "CAL8": "NA", "CSL8": "NA", "CSL16": "NA", "PIS": "", "RP1Q": "", "GI": ""}
_MESES = {m: i + 1 for i, m in enumerate(["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"])}
_RE = re.compile(r"(?<![A-Z0-9])(R\s?-?\s?16|R\s?-?\s?1|R\s?-?\s?8|PP\s?-?\s?4|PIS|RP1Q|CAL\s?-?\s?8|CSL\s?-?\s?16|CSL\s?-?\s?8|GI)"
                 r"(?:\s?-\s?([BNA])|\s?([BNA])(?=\s))?(?![0-9])\s*[|:]?\s*(?:R\$\s*)?(\d{1,2}\.\d{3},\d{2}|\d{3},\d{2})(?![0-9])")


def _num(s: str) -> float:
    return float(s.replace(".", "").replace(",", "."))


def ler_mes(texto: str) -> str | None:
    t = texto.lower()
    m = re.search(r"(janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s*(?:/|de)\s*(20\d\d)", t)
    if m:
        nome = m.group(1).replace("marco", "março")
        return f"{m.group(2)}-{_MESES[nome]:02d}"
    return None


def ler_tabela(texto: str, *, inferidos=None, nao_identificados=None) -> dict:
    """{projeto: valor} só com rótulo explícito (R8-N, PP4-B…) ou projeto de padrão único (PIS, RP1Q, GI).
    Rótulo sem sufixo B/N/A NÃO é deduzido pela ordem dos preços: vai para `nao_identificados` e fica fora.
    `inferidos` é mantido por compatibilidade e nunca recebe itens."""
    from app.cub_adaptadores import ler_texto_rotulado
    leitura = ler_texto_rotulado(texto)
    if nao_identificados is not None:
        nao_identificados.extend(leitura.nao_identificados)
    return {k: leitura.projetos[k] for k in PROJETOS if k in leitura.projetos}


def pdf_texto(dados: bytes) -> str:
    from pypdf import PdfReader
    r = PdfReader(io.BytesIO(dados))
    return "\f".join((p.extract_text() or "") for p in r.pages[:4])


# Fontes oficiais conhecidas. tipo "wp": site WordPress, busca o PDF mais recente na biblioteca pública de mídia.
# tipo "pe": Sinduscon-PE publica em /cub/download/<id>/cubSemDeson, com id crescente.
FONTES = {
    "PE": {"tipo": "pe", "base": "https://www.sindusconpe.com.br", "nome": "Sinduscon-PE"},
    "AL": {"tipo": "wp", "base": "https://sinduscon.fiea.com.br", "busca": "RELATORIO DO CUB", "filtro": r"cub", "evita": r"deson", "nome": "Sinduscon-AL"},
    "PR": {"tipo": "wp", "base": "https://sindusconpr.com.br", "busca": "Tabela CUB", "filtro": r"tabela-cub", "evita": r"deson", "nome": "Sinduscon-PR"},
}


async def _wp_pdf_recente(cli, f: dict) -> list[str]:
    r = await cli.get(f["base"] + "/wp-json/wp/v2/media", params={"search": f["busca"], "per_page": 20, "orderby": "date", "order": "desc"})
    r.raise_for_status()
    urls = []
    for it in r.json():
        u = it.get("source_url") or ""
        if u.lower().endswith(".pdf") and re.search(f["filtro"], u, re.I) and not re.search(f.get("evita", "$^"), u, re.I):
            urls.append(u)
    return urls[:4]


async def _pe_pdf_recente(cli, f: dict, inicio: int) -> list[str]:
    """Procura, do id mais alto para o mais baixo, o boletim mais recente publicado (sem desoneração)."""
    for i in range(inicio, inicio - 40, -1):
        u = f"{f['base']}/cub/download/{i}/cubSemDeson"
        r = await cli.get(u)
        if r.status_code == 200 and r.content[:4] == b"%PDF":
            return [u]
    return []


_MES3 = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"]


def _al_candidatos(hoje=None) -> list[str]:
    """Sinduscon-AL: RELATORIO-DO-CUB-NORMAL-<MÊS>-<AA>.pdf em /wp-content/uploads/sites/3/<ano>/<mês de upload>/."""
    import datetime as dt
    hoje = hoje or dt.date.today()
    out = []
    for atras in range(0, 4):
        a, m = hoje.year, hoje.month - atras
        while m < 1:
            m += 12; a -= 1
        nome = f"RELATORIO-DO-CUB-NORMAL-{_MES3[m - 1]}-{a % 100:02d}"
        for d in (0, 1, -1, 2):
            ua, um = a, m + d
            if um > 12: um -= 12; ua += 1
            if um < 1: um += 12; ua -= 1
            for suf in ("", "-1"):
                out.append(f"https://sinduscon.fiea.com.br/wp-content/uploads/sites/3/{ua}/{um:02d}/{nome}{suf}.pdf")
    return out


def _links(html: str, base: str) -> list[str]:
    from urllib.parse import urljoin
    vistos = []
    for h in re.findall(r'href=["\']([^"\']+)["\']', html):
        if re.search(r"pdf|relat|cub|tabela|download", h, re.I):
            u = urljoin(base, h)
            if u not in vistos:
                vistos.append(u)
    return vistos


CBIC_UFS = set("AC AM BA CE DF ES GO MA MT MG PR PB PA PE PI RN RJ RO RR SC SE".split())


async def _cbic(cli, uf: str, log, competencia=None) -> dict | None:
    """Portal oficial da CBIC (cub.org.br). Padrões vêm do rótulo ou da coluna do boletim, nunca da ordem dos preços: pede a 'Tabela do CUB/m²' do Sinduscon da UF, do mês mais recente publicado (PDF)."""
    import datetime as dt
    if uf not in CBIC_UFS:
        return None
    scheme = "https" if competencia else "http"
    url = f"{scheme}://www.cub.org.br/cub-m2-estadual/{uf}/"
    r = await cli.get(url, timeout=15.0)
    tk = re.search(r"csrfmiddlewaretoken' value='([^']+)", r.text)
    sel = re.search(r'name="sinduscon"[^>]*>(.*?)</select>', r.text, re.S)
    sinds = re.findall(r'<option value="(\d+)">([^<]*)', sel.group(1)) if sel else []
    if not tk or not sinds:
        log(f"CBIC {uf}: formulário sem token ou sem Sinduscon")
        return None
    sid, snome = ([x for x in sinds if x[1].strip() == f"Sinduscon-{uf}"] or sinds)[0]
    hoje = dt.date.today()
    if competencia:
        hoje = dt.date.fromisoformat(competencia + "-01")
    for atras in range(1 if competencia else 15):
        a, m = hoje.year, hoje.month - atras
        while m < 1:
            m += 12; a -= 1
        dados = {"csrfmiddlewaretoken": tk.group(1), "uf": uf, "sinduscon": sid, "relatorio": "tabela-cub-m2", "ano": str(a), "mes": str(m),
                 "desoneracao": "sem-desoneracao", "variacao": "sem-variacao"}
        r2 = await cli.post(url, data=dados, timeout=25.0, headers={"Referer": url})
        if competencia and len(r2.content) > 4_000_000:
            raise ValueError("PDF acima de 4 MB. Consulte o boletim original.")
        if r2.content[:4] != b"%PDF":
            continue  # "Relatório ainda não foi publicado"
        txt = pdf_texto(r2.content)
        if competencia:
            if snome.strip() not in txt:
                raise ValueError("Entidade divergente no PDF da CBIC.")
            return auditar_pdf(txt, r2.content, uf, competencia, snome, url)
        from app.cub_adaptadores import interpretar_pdf
        leit = interpretar_pdf(r2.content, txt)
        tab, inferidos = {k: leit.projetos[k] for k in PROJETOS if k in leit.projetos}, []
        if snome.strip() not in txt or len(tab) < 5:
            log(f"CBIC {uf} {a}-{m:02d}: PDF não confere ({snome} ausente ou {len(tab)} projetos)")
            continue
        return {"uf": uf, "mes": ler_mes(txt) or f"{a}-{m:02d}", "projetos": tab, "padroes_inferidos": inferidos, "nao_identificados": leit.nao_identificados, "avisos": leit.avisos,
                "sinduscon": snome, "fonte": f"{snome} via portal oficial do CUB/m² da CBIC (cub.org.br). Padrões lidos pelo rótulo ou pela coluna do boletim", "url": url}
    if competencia:
        if "ainda não foi publicado" in r2.text.lower():
            raise LookupError("A CBIC informa que o boletim ainda não foi publicado.")
        raise ValueError("O portal não forneceu um PDF identificável.")
    log(f"CBIC {uf}: nenhum relatório publicado nos últimos 15 meses")
    return None


async def buscar(uf: str, log, estado: dict) -> dict:
    import httpx
    from app.cub_adaptadores import DIRETAS, oficial
    if uf in DIRETAS:
        try:
            return await oficial(uf)
        except (LookupError, httpx.HTTPError) as exc:
            log(f"{uf}: índice oficial indisponível ({type(exc).__name__}).")
            if uf not in CBIC_UFS:
                raise
    f = FONTES.get(uf)
    async with httpx.AsyncClient(timeout=15.0, follow_redirects=True, headers={"User-Agent": "ObraMatchAvalia/1.0 (consulta mensal do CUB)"}) as cli:
        urls = []
        if uf in CBIC_UFS and uf != "PE":
            try:
                res = await _cbic(cli, uf, log)
            except Exception as e:  # noqa: BLE001
                res = None
                log(f"CBIC {uf}: {type(e).__name__}: {str(e)[:120]}")
            if res:
                return res
        if f:
            try:
                if f["tipo"] == "wp":
                    urls = await _wp_pdf_recente(cli, f)
                else:
                    urls = await _pe_pdf_recente(cli, f, estado.get("pe_id", 100) + 6)
            except Exception as e:  # noqa: BLE001
                log(f"{f['nome']}: {type(e).__name__}: {str(e)[:120]}")
            if not urls and uf == "AL":
                import asyncio
                cand = _al_candidatos()

                async def tenta(u):
                    try:
                        r = await cli.head(u, timeout=8.0)
                        return r.status_code
                    except Exception as e:  # noqa: BLE001
                        return type(e).__name__
                cods = await asyncio.gather(*[tenta(u) for u in cand])
                urls = [u for u, c in zip(cand, cods) if c == 200][:1]
                if not urls:
                    from collections import Counter
                    log("Sinduscon-AL: relatório não encontrado nos endereços esperados; respostas: " + str(dict(Counter(map(str, cods)))))
        if not urls:
            if uf == "PE":
                res = await _cbic(cli, uf, log)
                if res:
                    return res
            try:
                res = await _paggo(cli, uf, log)
            except Exception as e:  # noqa: BLE001
                res = None
                log(f"Paggo {uf}: {type(e).__name__}")
            if res:
                return res
            raise LookupError("sem_fonte" if not f else "boletim_nao_encontrado")
        for u in urls:
            r = await cli.get(u)
            if r.status_code != 200 or r.content[:4] != b"%PDF":
                log(f"{u}: HTTP {r.status_code}")
                continue
            txt = pdf_texto(r.content)
            from app.cub_adaptadores import interpretar_pdf
            leit = interpretar_pdf(r.content, txt)
            tab, inferidos = {k: leit.projetos[k] for k in PROJETOS if k in leit.projetos}, []
            if len(tab) >= 5:
                m = re.search(r"/download/(\d+)/", u)
                if m:
                    estado["pe_id"] = int(m.group(1))
                return {"uf": uf, "mes": ler_mes(txt), "projetos": tab, "padroes_inferidos": inferidos, "nao_identificados": leit.nao_identificados, "avisos": leit.avisos, "fonte": f"{f['nome']}, boletim do CUB/m² (NBR 12.721). Padrões lidos pelo rótulo ou pela coluna do boletim", "url": u}
            log(f"{u}: tabela não reconhecida ({len(tab)} projetos)")
    raise LookupError("tabela_nao_reconhecida")


# ---- Reserva para estados sem fonte oficial acessível: Paggo (republica a tabela completa dos Sinduscons; robots.txt libera uso automatizado)
PAGGO_SLUG = {"AC": "acre", "AL": "alagoas", "AP": "amapa", "AM": "amazonas", "BA": "bahia", "CE": "ceara", "DF": "distrito-federal", "ES": "espirito-santo",
              "GO": "goias", "MA": "maranhao", "MT": "mato-grosso", "MS": "mato-grosso-do-sul", "MG": "minas-gerais", "PA": "para", "PB": "paraiba", "PR": "parana",
              "PE": "pernambuco", "PI": "piaui", "RJ": "rio-de-janeiro", "RN": "rio-grande-do-norte", "RS": "rio-grande-do-sul", "RO": "rondonia", "RR": "roraima",
              "SC": "santa-catarina", "SP": "sao-paulo", "SE": "sergipe", "TO": "tocantins"}
_ROT = {"R1": "R1", "PP4": "PP4", "R8": "R8", "R16": "R16", "PIS": "PIS", "CAL8": "CAL8", "CSL8": "CSL8", "CSL16": "CSL16", "GI": "GI", "RP1Q": "RP1Q"}


def ler_json_paggo(html: str) -> dict:
    """Dados embutidos na página: "onerado":{"padroes":{"R1_B":{"valor":2057.99,...}}} (às vezes com aspas escapadas).
    Usa o bloco 'onerado'; a primeira ocorrência de cada padrão é a onerada."""
    t = html.replace('\\\\"', '"').replace('\\"', '"')
    i = t.find('"onerado"')
    if i >= 0:
        t = t[i:]
    out: dict = {}
    for cod, v in re.findall(r'"(R1_[BNA]|PP4_[BN]|R8_[BNA]|R16_[NA]|PIS|RP1Q|CAL8_[NA]|CSL8_[NA]|CSL16_[NA]|GI)"\s*:\s*\{\s*"valor"\s*:\s*([\d.]+)', t):
        k = cod.replace("_", "-")
        val = float(v)
        if 300 <= val <= 20000:
            out.setdefault(k, val)
    return {k: out[k] for k in PROJETOS if k in out}


def ler_tabelas_html(html: str) -> dict:
    """Tabelas HTML com linhas 'Projeto | Baixo | Normal | Alto' (ou 'Normal | Alto'). Usa só a primeira ocorrência de cada projeto (tabela onerada vem primeiro)."""
    out: dict = {}
    for tab in re.findall(r"<table.*?</table>", html, re.I | re.S):
        cols = None
        for tr in re.findall(r"<tr.*?</tr>", tab, re.I | re.S):
            cel = [re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", c)).strip() for c in re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", tr, re.I | re.S)]
            if not cel:
                continue
            cab = [c.lower() for c in cel]
            if any(re.search(r"baixo|normal|alto", c) for c in cab[1:]) and not re.search(r"\d,\d\d", " ".join(cab)):
                cols = ["B" if "baixo" in c else "N" if "normal" in c else "A" if "alto" in c else None for c in cab[1:]]
                continue
            rot = re.sub(r"[\s\-–]", "", cel[0]).upper()
            if rot not in _ROT:
                continue
            vals = cel[1:]
            for k, v in enumerate(vals):
                m = re.fullmatch(r"(?:R\$\s*)?(\d{1,2}\.\d{3},\d{2}|\d{3},\d{2})", v)
                if not m:
                    continue
                if rot in ("PIS", "GI", "RP1Q"):
                    out.setdefault(rot, _num(m.group(1)))
                    break
                pad = cols[k] if cols and k < len(cols) else None
                if pad and pad in _PADROES.get(rot, ""):
                    out.setdefault(f"{rot}-{pad}", _num(m.group(1)))
    return {k: out[k] for k in PROJETOS if k in out}


def ler_tabela_texto_linhas(texto: str) -> dict:
    """Tabela em texto corrido 'R-1 2.057,99 2.355,79 3.227,77 PP-4 1.897,98 2.262,52 – ...' (colunas na ordem do padrão).
    Percentuais (variações) são ignorados; usa só a primeira ocorrência de cada projeto."""
    tokens = re.findall(r"R\$?\s*-?\s*16|CSL\s*-?\s*16|CSL\s*-?\s*8|CAL\s*-?\s*8|PP\s*-?\s*4|R\s*-\s*1(?!\d)|R\s*-\s*8|R1(?!\d)|R8|R16|PIS|RP1Q|GI|-?\d{1,2}\.\d{3},\d{2}%?|-?\d{1,3},\d{1,4}\s*%|\d{3},\d{2}%?", texto)
    out: dict = {}
    atual, vals = None, []

    def fecha():
        if not atual or atual in {k.split("-")[0] for k in out} | {k for k in out}:
            return
        pads = _PADROES.get(atual, "")
        if not pads:
            if vals:
                out[atual] = vals[0]
            return
        if len(vals) >= len(pads):
            for p, v in zip(pads, vals):
                out[f"{atual}-{p}"] = v
    for t in tokens:
        t2 = re.sub(r"[\s\-$]", "", t).upper()
        if t2 in _PADROES or t2.replace("R", "R", 1) in _PADROES:
            fecha()
            atual, vals = t2, []
        elif not t.strip().endswith("%") and atual:
            v = _num(t.strip().lstrip("-"))
            if 300 <= v <= 20000 and len(vals) < 3:
                vals.append(v)
    fecha()
    return {k: out[k] for k in PROJETOS if k in out}


async def _paggo(cli, uf: str, log) -> dict | None:
    slug = PAGGO_SLUG.get(uf)
    if not slug:
        return None
    url = f"https://www.paggo.com.br/indices/cub/{slug}"
    r = await cli.get(url, timeout=15.0)
    if r.status_code != 200:
        log(f"Paggo {uf}: HTTP {r.status_code}")
        return None
    tab = ler_json_paggo(r.text)
    if len(tab) < len(PROJETOS):
        tab = {**ler_tabelas_html(r.text), **tab}
    txt = re.sub(r"<[^>]+>", " ", r.text)
    mes = None
    m = re.search(r"Tabela completa de (janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro) de (20\d\d)", txt, re.I)
    if m:
        mes = f"{m.group(2)}-{_MESES[m.group(1).lower()]:02d}"
    if len(tab) < len(PROJETOS):
        limpo = re.sub(r"\s+", " ", re.sub(r"<script.*?</script>|<style.*?</style>", " ", r.text, flags=re.S | re.I))
        limpo = re.sub(r"<[^>]+>", " ", limpo)
        i = limpo.lower().find("tabela completa de")
        trecho = limpo[i:] if i >= 0 else limpo
        extra = ler_tabela_texto_linhas(trecho[:20000])  # 1ª ocorrência de cada projeto = tabela onerada
        tab = {k: tab.get(k, extra.get(k)) for k in PROJETOS if k in tab or k in extra}
        faltam = [k for k in PROJETOS if k not in tab]
        if faltam:
            j = r.text.find("CAL")
            log(f"Paggo {uf}: faltaram {faltam}; HTML perto de CAL: {r.text[max(0, j - 400):j + 600] if j >= 0 else 'CAL não aparece'}")
    if len(tab) < 5:
        k = r.text.find("2.") if False else r.text.find("R-1")
        log(f"Paggo {uf}: tabela não reconhecida ({len(tab)} projetos); HTML perto de R-1: {r.text[max(0, k - 300):k + 700] if k >= 0 else 'R-1 não aparece no HTML'}")
        return None
    return {"uf": uf, "mes": mes or ler_mes(txt), "projetos": tab, "fonte": f"Sinduscon-{uf}, valores republicados por paggo.com.br (fonte não oficial; confira no Sinduscon)", "url": url, "nao_oficial": True}


# Série histórica auditada em 15/12/2026. Somente as células transcritas,
# sem deduzir acabamento pela ordem de grandeza ou copiar os documentos.
from fastapi import APIRouter, HTTPException, Request

router = APIRouter()
_PE_URL = "https://www.sindusconpe.com.br/cub/download/{}/cubSemDeson"
_AL_URL = "https://sinduscon.fiea.com.br/wp-content/uploads/sites/3/2026/02/RELATORIO-DO-CUB-NORMAL-{}.pdf"
_BOLETINS = {
    ("PE", "2026-01"): (_PE_URL.format(91), 1, (1853.51, 2116.15, 2583.05)),
    ("PE", "2026-04"): (_PE_URL.format(94), 1, (1934.61, 2182.65, 2680.02)),
    ("AL", "2026-01"): (_AL_URL.format("JAN-26-1"), 4, (1728.03, 1957.77, 2487.94)),
    ("AL", "2026-04"): (_AL_URL.format("ABR-2026"), 4, (1768.50, 1976.57, 2519.61)),
}


def historico():
    return [
        dict(uf=uf, mes=mes, url=url, pagina=page, fonte=FONTES[uf]["nome"],
             regime="Sem desoneração" if uf == "PE" else "Normal (boletim AL)",
             projetos=dict(zip(("R8-B", "R8-N", "R8-A"), precos)),
             verificacao="Transcrição por coluna do boletim", obtido="2026-12-15")
        for (uf, mes), (url, page, precos) in _BOLETINS.items()
    ]


def auditar_pdf(texto, pdf, uf, mes, entidade, url):
    """A entrada em histórico exige identificação direta de rótulos e competência."""
    from datetime import datetime, timezone
    import hashlib
    if not texto.strip():
        raise ValueError("PDF sem texto. Necessária leitura manual ou OCR revisado.")
    if not re.search(r"\bCUB\b", texto, re.I) or not re.search(r"12\.?721", texto):
        raise ValueError("Faltam identificação CUB e cabeçalho da série NBR 12721.")
    if ler_mes(texto) != mes:
        raise ValueError("Competência ausente ou divergente no documento recebido.")
    if re.search(r"com\s+desonera", texto, re.I):
        raise ValueError("Regime divergente ou múltiplos regimes no mesmo PDF.")
    if not re.search(r"sem\s+desonera|n[aã]o\s+desonera|encargos\s+sociais\s+integrais", texto, re.I):
        raise ValueError("Não foi possível confirmar o regime sem desoneração no documento.")
    if pdf[:4] == b"%PDF":
        from app.cub_adaptadores import interpretar_pdf
        leit = interpretar_pdf(pdf, texto)
        if leit.projetos:
            return dict(uf=uf, mes=mes, url=url, fonte=entidade, paginas=leit.paginas, projetos=leit.projetos,
                        nao_identificados=leit.nao_identificados, avisos=leit.avisos,
                        regime="Sem desoneração", sha256=hashlib.sha256(pdf).hexdigest(),
                        obtido=datetime.now(timezone.utc).isoformat(),
                        verificacao="Extração por rótulo ou coluna. Conferência humana pendente")
    paginas = {}
    projetos = {}
    for page, trecho in enumerate(texto.split("\f"), 1):
        for m in _RE.finditer(trecho):
            # Rejeita números separados do rótulo por uma quebra de linha de outra coluna.
            if "\n" in m.group(0):
                continue
            label = re.sub(r"[\s-]", "", m.group(1))
            suffix = m.group(2) or m.group(3)
            if _PADROES[label] and not suffix:
                continue
            code = label if not suffix else label + "-" + suffix
            valor = _num(m.group(4))
            if code not in PROJETOS or valor <= 0:
                continue
            if code in projetos and projetos[code] != valor:
                raise ValueError("Mais de um valor para o mesmo padrão. Confira as colunas.")
            projetos[code] = valor
            paginas[code] = page
    if not projetos:
        raise ValueError("Os padrões dependem da posição das colunas. Confira o PDF original.")
    return dict(uf=uf, mes=mes, url=url, fonte=entidade, paginas=paginas, projetos=projetos,
                regime="Sem desoneração", sha256=hashlib.sha256(pdf).hexdigest(),
                obtido=datetime.now(timezone.utc).isoformat(),
                verificacao="Extração de rótulos explícitos. Conferência humana pendente")


@router.get("/api/custos/cub/boletins")
async def boletins(uf: str = "", competencia: str = ""):
    import httpx
    from app import cub_arquivo
    from app.cub_adaptadores import REGISTRO, AdaptadorCBIC, oficial
    if not uf and not competencia:
        return {"boletins": historico(), "consulta": sorted(REGISTRO)}
    uf = uf.upper().strip()
    if not re.fullmatch(r"20\d\d-(0[1-9]|1[0-2])", competencia):
        raise HTTPException(422, "Use competência AAAA-MM.")
    for item in historico():
        if (item["uf"], item["mes"]) == (uf, competencia):
            return item
    if uf in REGISTRO and not isinstance(REGISTRO[uf], AdaptadorCBIC):
        try:
            return await oficial(uf, competencia)
        except LookupError as exc:
            if uf not in CBIC_UFS:
                if guardado := cub_arquivo.obter(uf, competencia):
                    return guardado
                raise HTTPException(404, str(exc)) from exc
        except httpx.HTTPError as exc:
            if uf not in CBIC_UFS:
                if guardado := cub_arquivo.obter(uf, competencia):
                    return guardado
                raise HTTPException(503, "Fonte indisponível. O histórico foi preservado.") from exc
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except Exception as exc:
            raise HTTPException(502, "Não foi possível validar o boletim original.") from exc
    if uf not in CBIC_UFS:
        raise HTTPException(404, "Sem adaptador histórico para esta UF e competência.")
    try:
        async with httpx.AsyncClient(timeout=15.0, follow_redirects=False) as cli:
            result = await _cbic(cli, uf, lambda _: None, competencia=competencia)
        if not result:
            if guardado := cub_arquivo.obter(uf, competencia):
                return guardado
            raise HTTPException(502, "O formulário da CBIC não foi reconhecido.")
        return result
    except LookupError as exc:
        if guardado := cub_arquivo.obter(uf, competencia):
            return guardado
        raise HTTPException(404, str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    except httpx.HTTPError as exc:
        if guardado := cub_arquivo.obter(uf, competencia):
            return guardado
        raise HTTPException(503, "Falha de conexão com a CBIC. O histórico salvo permanece disponível.") from exc
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, "Erro de leitura do boletim. Confira o original.") from exc

@router.post("/api/custos/cub/boletins/pdf")
async def conferir_anexo(request: Request, uf: str, competencia: str):
    """Prévia de boletim informado pelo usuário. Não alimenta o cache oficial."""
    import asyncio
    from app.cub_adaptadores import FONTES_OFICIAIS, UFS
    if uf not in UFS or not re.fullmatch(r"20\d\d-(0[1-9]|1[0-2])", competencia):
        raise HTTPException(422, "UF ou competência inválida.")
    if request.headers.get("content-type") != "application/pdf":
        raise HTTPException(415, "Envie um PDF.")
    dados = bytearray()
    async for parte in request.stream():
        if len(dados) + len(parte) > 4_000_000:
            raise HTTPException(413, "Limite de 4 MB.")
        dados.extend(parte)
    if not dados.startswith(b"%PDF-"):
        raise HTTPException(422, "O arquivo não é um PDF.")
    def conferir():
        original = bytes(dados)
        texto = pdf_texto(original)
        if not re.search(r"\bsinduscon\s*[-–/]?\s*" + uf + r"\b", texto, re.I):
            raise ValueError("A identificação Sinduscon e UF não confere.")
        if re.search(r"(?<!não )(?<!nao )\bdesonerad[oa]\b", texto, re.I):
            raise ValueError("Regime desonerado ou ambíguo.")
        pagina = FONTES_OFICIAIS.get(uf, "https://cbic.org.br/hubdedados/custo-construcao/")
        return auditar_pdf(texto, original, uf, competencia,
                           f"PDF do usuário · Sinduscon-{uf} · autoria não verificada", pagina)
    try:
        return await asyncio.to_thread(conferir)
    except ValueError as exc:
        raise HTTPException(422, str(exc)[:180]) from exc
    except Exception as exc:
        raise HTTPException(422, "Não foi possível validar este PDF. Confira o original.") from exc
