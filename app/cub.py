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


def ler_tabela(texto: str) -> dict:
    """{projeto: valor} a partir do texto de um boletim. Sem sufixo explícito, os padrões são atribuídos pela ordem dos valores
    (baixo < normal < alto), o que vale qualquer que seja a ordem das colunas no PDF."""
    explicitos: dict = {}
    soltos: dict = {}
    for m in _RE.finditer(texto):
        rot = re.sub(r"[\s-]", "", m.group(1)).upper()
        suf = m.group(2) or m.group(3)
        v = _num(m.group(4))
        if not 300 <= v <= 20000:
            continue
        if suf and _PADROES.get(rot) and suf in _PADROES[rot]:
            explicitos.setdefault(f"{rot}-{suf}", v)
        else:
            soltos.setdefault(rot, []).append(v)
    out = dict(explicitos)
    for rot, vals in soltos.items():
        pads = _PADROES[rot]
        if not pads:
            out.setdefault(rot, vals[0])
            continue
        vals = sorted(vals[: len(pads)])  # primeira tabela do boletim
        if len(vals) == len(pads):
            for p, v in zip(pads, vals):
                out.setdefault(f"{rot}-{p}", v)
    return {k: out[k] for k in PROJETOS if k in out}


def pdf_texto(dados: bytes) -> str:
    from pypdf import PdfReader
    r = PdfReader(io.BytesIO(dados))
    return "\n".join((p.extract_text() or "") for p in r.pages[:4])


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


def _form_campos(h: str) -> tuple[dict, dict]:
    """Campos do primeiro formulário POST: selects (nome -> opções) e inputs (nome -> valor)."""
    m = re.search(r"<form[^>]*method=[\"']?post[\"']?[^>]*>(.*?)</form>", h, re.I | re.S)
    corpo = m.group(1) if m else h
    sels = {}
    for sm in re.finditer(r"<select[^>]*name=[\"']?([^\"'>\s]+)[^>]*>(.*?)</select>", corpo, re.I | re.S):
        sels[sm.group(1)] = re.findall(r"<option[^>]*value=[\"']?([^\"'>]*)", sm.group(2), re.I)
    ins = {}
    for im in re.finditer(r"<input[^>]*>", corpo, re.I):
        tag = im.group(0)
        n = re.search(r"name=[\"']?([^\"'>\s]+)", tag, re.I)
        if n and not re.search(r"type=[\"']?(checkbox|radio)", tag, re.I):
            v = re.search(r"value=[\"']?([^\"'>]*)", tag, re.I)
            ins[n.group(1)] = v.group(1) if v else ""
    return sels, ins


async def _cbic_sinduscon(cli, html: str, url: str, uf: str, log) -> list:
    """O campo 'sinduscon' é preenchido por JavaScript conforme a UF: descobre a chamada e devolve os ids do(s) Sinduscon(s) da UF."""
    from urllib.parse import urljoin
    fontes = [html]
    for src in re.findall(r'<script[^>]*src=["\']([^"\']+)["\']', html, re.I)[:12]:
        if "jquery" in src.lower() or "bootstrap" in src.lower():
            continue
        try:
            rs = await cli.get(urljoin(url, src), timeout=10.0)
            if rs.status_code == 200:
                fontes.append(rs.text)
        except Exception:  # noqa: BLE001
            pass
    trechos = []
    for f in fontes:
        for m in re.finditer(r"sinduscon", f, re.I):
            trechos.append(f[max(0, m.start() - 160): m.start() + 220])
    urls = []
    for t in trechos:
        for u in re.findall(r'["\']((?:/|https?://)[^"\']*(?:sinduscon|ajax|json|api)[^"\']*)["\']', t, re.I):
            if u not in urls:
                urls.append(u)
    for u in urls:
        alvo = urljoin(url, u)
        for tent in (alvo.replace("{uf}", uf), alvo.rstrip("/") + "/" + uf + "/", alvo + ("&" if "?" in alvo else "?") + "uf=" + uf):
            try:
                rj = await cli.get(tent, timeout=10.0, headers={"X-Requested-With": "XMLHttpRequest", "Referer": url})
            except Exception:  # noqa: BLE001
                continue
            if rj.status_code != 200:
                continue
            ids = re.findall(r'(?:value=["\']?|"(?:id|pk|value)"\s*:\s*"?)(\d+)', rj.text)
            ids = [i for i in ids if i not in ("-1", "0")]
            if ids:
                log(f"CBIC: sinduscon de {uf} via {tent}: {ids[:5]}")
                return list(dict.fromkeys(ids))
    log("CBIC: lista de sinduscon não encontrada; trechos JS: " + " ‖ ".join(re.sub(r"\s+", " ", t) for t in trechos[:4])[:1200])
    return []


async def _cbic(cli, uf: str, log) -> dict | None:
    """Portal oficial da CBIC (cub.org.br): envia o formulário 'Tabela do CUB/m²' para a UF e lê a tabela devolvida (HTML ou PDF)."""
    import datetime as dt
    url = "http://www.cub.org.br/cub-m2-estadual"
    try:
        r = await cli.get(url, timeout=12.0)
    except Exception as e:  # noqa: BLE001
        log(f"CBIC: {type(e).__name__}")
        return None
    sels, ins = _form_campos(r.text)
    sind = await _cbic_sinduscon(cli, r.text, url, uf, log)
    if sind:
        sels["sinduscon"] = sind
    hoje = dt.date.today()
    tentativas = []
    for atras in range(0, 4):
        a, m = hoje.year, hoje.month - atras
        while m < 1:
            m += 12; a -= 1
        tentativas.append((a, m))
    vistos = set()
    for a, m in tentativas:
        dados = dict(ins)
        for nome, ops in sels.items():
            ops2 = [o for o in ops if o not in ("", "--", "-1", "0")]
            if nome == "uf":
                dados[nome] = uf
            elif nome == "relatorio":
                dados[nome] = "tabela-cub-m2"
            elif nome == "ano":
                dados[nome] = str(a)
            elif "mes" in nome.lower():
                alvo = [o for o in ops2 if o.lstrip("0") == str(m)]
                dados[nome] = alvo[0] if alvo else (f"{m:02d}" if not ops2 else ops2[-1])
            else:
                dados[nome] = ops2[0] if ops2 else (ops[0] if ops else "")
        chave = tuple(sorted(dados.items()))
        if chave in vistos:
            continue
        vistos.add(chave)
        try:
            r2 = await cli.post(url, data=dados, timeout=20.0, headers={"Referer": url})
        except Exception as e:  # noqa: BLE001
            log(f"CBIC POST {dados}: {type(e).__name__}")
            continue
        tipo = r2.headers.get("content-type", "")
        if r2.content[:4] == b"%PDF":
            txt = pdf_texto(r2.content)
        else:
            txt = re.sub(r"<[^>]+>", " ", r2.text)
        tab = ler_tabela(txt)
        if len(tab) >= 5:
            mes = ler_mes(txt) or f"{a}-{m:02d}"
            return {"uf": uf, "mes": mes, "projetos": tab, "fonte": "CBIC — portal oficial do CUB/m² (cub.org.br), dados do Sinduscon estadual", "url": url + f" (UF {uf})"}
        trecho = re.sub(r"\s+", " ", txt)
        erros = re.findall(r'class="errorlist[^"]*"[^>]*>(.*?)</ul>', r2.text, re.S)
        if erros:
            log("CBIC: formulário recusado: " + re.sub(r"<[^>]+>", " ", " | ".join(erros))[:300])
        k = trecho.find("R-1")
        log(f"CBIC POST {dados}: HTTP {r2.status_code} {tipo[:30]} {len(r2.content)}B, {len(tab)} projetos; trecho: {trecho[max(0, k - 200):k + 300] if k >= 0 else trecho[:400]}; selects={ {n: o[:6] for n, o in sels.items()} }")
    return None


async def buscar(uf: str, log, estado: dict) -> dict:
    import httpx
    f = FONTES.get(uf)
    async with httpx.AsyncClient(timeout=15.0, follow_redirects=True, headers={"User-Agent": "ObraMatchAvalia/1.0 (consulta mensal do CUB)"}) as cli:
        urls = []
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
            res = await _cbic(cli, uf, log)
            if res:
                return res
            raise LookupError("sem_fonte" if not f else "boletim_nao_encontrado")
        for u in urls:
            r = await cli.get(u)
            if r.status_code != 200 or r.content[:4] != b"%PDF":
                log(f"{u}: HTTP {r.status_code}")
                continue
            txt = pdf_texto(r.content)
            tab = ler_tabela(txt)
            if len(tab) >= 5:
                m = re.search(r"/download/(\d+)/", u)
                if m:
                    estado["pe_id"] = int(m.group(1))
                return {"uf": uf, "mes": ler_mes(txt), "projetos": tab, "fonte": f"{f['nome']}, boletim oficial do CUB/m² (NBR 12.721)", "url": u}
            log(f"{u}: tabela não reconhecida ({len(tab)} projetos)")
    raise LookupError("tabela_nao_reconhecida")
