"""Leitura seletiva de Referência SINAPI XLSX. Não executa fórmulas nem extrai arquivos no disco."""
from functools import lru_cache
import asyncio
import hashlib
import html
import io
import json
import math
import os
import random
import re
import resource
import sys
import time
import unicodedata
import zipfile
from datetime import datetime, timezone
from pathlib import PurePosixPath
from urllib.parse import unquote, urljoin, urlparse

import httpx
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response, JSONResponse
from lxml import etree as ET
from app import sinapi_espelho, sinapi_reserva, sinapi_transcricao

router = APIRouter(prefix="/api/custos/caixa")
sinapi = APIRouter(prefix="/api/sinapi")
HOST = "www.caixa.gov.br"
PAGINA_OFICIAL = "https://www.caixa.gov.br/poder-publico/modernizacao-gestao/sinapi/Paginas/default.aspx"
PAGINAS_CATALOGO = [PAGINA_OFICIAL]
# Índice oficial (SharePoint REST). Sem o cookie do desafio do edge responde 302; com ele devolve JSON paginado
# (3.388 itens em 7 páginas em 15/12/2026). A leitura é opcional: sem catálogo vale o nome padrão.
API_DOWNLOADS = (f"https://{HOST}/_api/web/lists/getbytitle('Downloads')/Items"
                 "?$select=FileLeafRef,FileRef,Modified&$filter=substringof('SINAPI',FileLeafRef)&$top=500")
MAX_PAGINAS_INDICE = 10            # o índice real tem ~3.400 itens em 7 páginas de 500
TENTATIVAS = 6                      # 1 tentativa + 5 novas, cada uma em conexão nova
ESPERA_BASE, ESPERA_MAX = 0.5, 8.0  # backoff exponencial com jitter, em segundos
RETENTAVEIS = {"auto302", "erro_rede", "http_429", "http_500", "http_502", "http_503", "http_504"}
UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split()
REGIMES = {"SD": "SEM DESONERACAO", "CD": "COM DESONERACAO", "SE": "SEM ENCARGOS SOCIAIS"}
MAX_BYTES = 32 * 1024**2
VERSION = "referencia-2"
gate = asyncio.Lock()
_cache = {}
_meta = {}      # competência -> origem do ZIP baixado (url, retificação, data de publicação)
_diag = {}      # competência -> tentativas do último download
_catalogo = {"quando": 0, "dados": {}}
_transport = None   # os testes injetam httpx.MockTransport
# Ponte em São Paulo (Supabase Edge Function, código em supabase/functions/sinapi-ponte). A CAIXA recusa servidores
# fora do Brasil, como o Render; a ponte só repassa endereços SINAPI do portal oficial, sem alterar o conteúdo.
PONTE_URL = os.environ.get("SINAPI_PONTE_URL", "https://sbmqwvalqdhqsslioezk.supabase.co/functions/v1/sinapi-sondagem")
PONTE_CHAVE = os.environ.get("SINAPI_PONTE_CHAVE", "sb_publishable_voAWyzBDau5rRXHLyhSR7Q__MJmtfAL")  # chave pública
_ponte = {"ate": 0.0}   # após um 403 direto, vai primeiro pela ponte durante 1 h
_dormir = asyncio.sleep


def check(ok, msg):
    if not ok:
        raise ValueError(msg)


def url(month):
    check(re.fullmatch(r"20[0-9]{2}-(0[1-9]|1[0-2])", month), "Competência inválida.")
    return f"https://www.caixa.gov.br/Downloads/sinapi-relatorios-mensais/SINAPI-{month}-formato-xlsx.zip"


def normalized(x):
    return " ".join(unicodedata.normalize("NFKD", str(x)).encode("ascii", "ignore").decode().upper().split())


def archive(data):
    check(len(data) <= MAX_BYTES, "Excede 32 MiB.")
    z = zipfile.ZipFile(io.BytesIO(data))
    files = z.infolist()
    check(0 < len(files) <= 256 and len(set(z.namelist())) == len(files), "ZIP vazio ou ambíguo.")
    check(sum(f.file_size for f in files) <= 240 * 1024**2, "Arquivo expandido muito grande.")
    for f in files:
        path = PurePosixPath(f.filename)
        check(not path.is_absolute() and ".." not in path.parts and "\\" not in f.filename
              and f.file_size <= 48 * 1024**2 and not f.flag_bits & 1
              and f.compress_type in (0, 8), "Entrada ZIP não suportada.")
    return z


def xml(z, name, limit=5_000_000):
    check(z.getinfo(name).file_size < limit, "Metadados grandes demais.")
    body = z.read(name)
    check(b"<!DOCTYPE" not in body, "DTD não permitido.")
    return ET.fromstring(body, ET.XMLParser(resolve_entities=False, no_network=True))


def workbook(data, month):
    url(month)
    z = archive(data)
    if "xl/workbook.xml" not in z.namelist():
        files = [f for f in z.namelist() if "REFERENCIA" in normalized(f) and f.lower().endswith(".xlsx")]
        check(len(files) == 1 and month.replace("-", "_") in files[0], "Planilha Referência ausente ou competência divergente.")
        z = archive(z.read(files[0]))
    rel = {r.get("Id"): r.get("Target") for r in xml(z, "xl/_rels/workbook.xml.rels")}
    tabs = {}
    for s in xml(z, "xl/workbook.xml").findall(".//{*}sheet"):
        name = normalized(s.get("name"))
        key = next(k for k in s.attrib if k.endswith("}id"))
        path = rel[s.get(key)]
        check(re.fullmatch(r"worksheets/sheet\d+\.xml", path) and name not in tabs, "Aba incompatível.")
        tabs[name] = "xl/" + path
    strings = ["".join(i.itertext()) for i in xml(z, "xl/sharedStrings.xml")]
    return z, tabs, strings


def rows(book, sheet):
    z, tabs, strings = book
    check(sheet in tabs, f"Aba {sheet} ausente.")
    with z.open(tabs[sheet]) as src:
        for _, row in ET.iterparse(src, events=("end",), tag="{*}row", resolve_entities=False,
                                    load_dtd=False, no_network=True):
            values = {}
            for cell in row:
                col = cell.get("r", "").rstrip("0123456789")
                val = cell.findtext("{*}v")
                if val is None:
                    continue
                if cell.get("t") == "s":
                    check(val.isdigit() and int(val) < len(strings), "Texto inconsistente.")
                    val = strings[int(val)]
                elif col == "B" and cell.find("{*}f") is not None:
                    formula = cell.findtext("{*}f")
                    match = re.fullmatch(r"HYPERLINK\(.*MATCH\((\d+),.*,\s*(\d+)\)", formula, re.I)
                    check(match and match[1] == match[2], "Código de hiperlink não reconhecido.")
                    val = match[1]
                values[col] = val
            yield values
            row.clear()
            while row.getprevious() is not None:
                del row.getparent()[0]


@lru_cache(maxsize=1024)
def adjacent(col):
    check(re.fullmatch("[A-Z]{1,3}",col),"Coluna inválida.")
    if col.endswith("Z"):
        return (adjacent(col[:-1]) if len(col)>1 else "A")+"A"
    return col[:-1]+chr(ord(col[-1])+1)


def table(book, sheet, month):
    iterator = rows(book, sheet)
    expected = month[5:] + "/" + month[:4]
    previous, period, title = {}, None, ""
    for i, row in enumerate(iterator):
        if i > 30:
            break
        name = normalized(row.get("A", ""))
        if name.startswith("MES DE REFERENCIA"):
            period = row.get("B")
        if name.startswith("RELATORIO"):
            title = name
        if normalized(row.get("B", "")).startswith("CODIGO"):
            check(period == expected, "Competência interna divergente.")
            if sheet == "ANALITICO":
                check("ANALITICO" in title and normalized(row.get("G")) == "COEFICIENTE", "Analítico incompatível.")
                return iterator, {}
            check(REGIMES[sheet[1:]] in title and normalized(row.get("D")) == "UNIDADE"
                  and "DESCRICAO" in normalized(row.get("C")), "Regime ou cabeçalho incompatível.")
            line = previous if sheet.startswith("C") else row
            mapping = {uf: col for col, uf in line.items() if uf in UFS}
            check(len(mapping) == sum(x in UFS for x in line.values()) and mapping, "Colunas de UF ambíguas.")
            if sheet.startswith("C"):
                check(all("CUSTO" in normalized(row.get(c)) for c in mapping.values()), "Coluna de custo deslocada.")
                check(all(row.get(adjacent(c)) == "%AS" for c in mapping.values()), "Coluna %AS não reconhecida.")
            return iterator, mapping
        previous = row
    raise ValueError("Cabeçalho não reconhecido.")


def price(raw):
    if raw in ("-", None, ""):
        return None
    v = float(raw)
    check(math.isfinite(v) and v >= 0, "Preço inválido.")
    return v or None


def references(book, sheet, month, states):
    iterator, cols = table(book, sheet, month)
    check(all(uf in cols for uf in states), "UF não publicada.")
    seen = set()
    for r in iterator:
        if not r.get("B") and not r.get("C"):
            continue
        code = r.get("B", "")
        check(code.isdigit() and int(code) and code not in seen and r.get("C") and r.get("D"),
              f"Registro incompleto ou repetido em {sheet} ({code[:16]}).")
        seen.add(code)
        shares = []
        if sheet.startswith("C"):
            for u in states:
                raw = r.get(adjacent(cols[u]))
                value = None if raw in (None,"","-") else float(raw)
                check(value is None or math.isfinite(value), "Percentual inválido.")
                shares.append(value)
        else:
            shares = [None]*len(states)
        yield code, r["C"], r["D"], r.get("A", ""), [price(r.get(cols[u])) for u in states], shares
    check(seen, "Sem registros.")


def extract(data, month, state, regime, kind):
    book = workbook(data, month)
    if kind == "A":
        iterator, _ = table(book, "ANALITICO", month)
        result = []
        for r in iterator:
            if r.get("C"):
                coef = float(r["G"])
                check(math.isfinite(coef) and coef >= 0 and r["B"].isdigit() and r["D"].isdigit(), "Item analítico inconsistente.")
                result.append([r["B"], r["C"], r["D"], coef])
        return result
    return [[code, desc, unit, group, costs[0], shares[0]] for code, desc, unit, group, costs, shares in
            references(book, kind+regime, month, [state])]


class Excede(Exception):
    """O corpo ultrapassou o limite de bytes permitido."""


def url_permitida(address):
    """Só aceitamos ZIPs do próprio portal, em HTTPS. Nunca seguimos endereços de terceiros."""
    p = urlparse(address)
    return (p.scheme == "https" and p.hostname == HOST and p.path.startswith("/Downloads/")
            and p.path.lower().endswith(".zip"))


_DELIMITA = set("\"' \t\r\n<>()=")


def _links_zip(texto, limite=400):
    """Trechos que terminam em .zip, lidos de trás para frente a partir de cada '.zip'.

    Tempo linear: a regex anterior ([^...]+?\\.zip) era quadrática e travou a CPU do Render em páginas grandes."""
    baixo = texto.lower()
    pos = baixo.find(".zip")
    while pos != -1:
        ini = pos
        while ini > 0 and pos - ini < limite and texto[ini - 1] not in _DELIMITA:
            ini -= 1
        if ini < pos and (ini == 0 or texto[ini - 1] in _DELIMITA):
            yield texto[ini:pos + 4]
        pos = baixo.find(".zip", pos + 4)


def parse_catalogo(texto, base=PAGINA_OFICIAL):
    """Extrai links .zip do SINAPI de HTML ou JSON. Devolve {competencia: [entradas]}, sem acessar a rede.

    Retificação: 0 = original; "retificacao" sem número = 1; "retificacao-2" = 2.
    A validação com a página real da CAIXA ainda depende de acesso que o ambiente de teste não obteve.
    """
    modificados = {}
    try:
        j = json.loads(texto)
        itens = j.get("value") if isinstance(j, dict) else None
    except (ValueError, AttributeError):
        itens = None
    if isinstance(itens, list):
        for it in itens:
            if isinstance(it, dict) and it.get("FileRef") and it.get("Modified"):
                modificados[urljoin(base, str(it["FileRef"]))] = str(it["Modified"])
    texto = html.unescape(texto).replace("\\/", "/").replace("\\u002f", "/")
    saida, vistos = {}, set()
    for link in _links_zip(texto):
        address = urljoin(base, link)
        if address in vistos or not url_permitida(address):
            continue
        nome = PurePosixPath(unquote(urlparse(address).path)).name
        comp = re.search(r"(20\d{2})[-_]?(0[1-9]|1[0-2])", nome)
        if not comp or "sinapi" not in nome.lower():
            continue
        vistos.add(address)
        baixa = nome.lower()
        formato = "pdf" if "pdf" in baixa else "xlsx" if "xls" in baixa else "?"
        ret = re.search(r"retific[a-z]*[-_ ]?(\d+)?", baixa) or re.search(r"[-_]r(\d+)(?=[-_.])", baixa)
        retificacao = (int(ret[1]) if ret[1] else 1) if ret else 0
        saida.setdefault(f"{comp[1]}-{comp[2]}", []).append(
            dict(url=address, nome=nome, formato=formato, retificacao=retificacao,
                 **({"modificado": modificados[address]} if address in modificados else {})))
    for lista in saida.values():
        lista.sort(key=lambda e: -e["retificacao"])
    return saida


def cliente():
    """Cada chamada abre conexão nova e sem keep-alive para cair em outro nó do CDN."""
    return httpx.AsyncClient(timeout=35, follow_redirects=False, transport=_transport,
                             limits=httpx.Limits(max_keepalive_connections=0, max_connections=2),
                             headers={"Connection": "close"})


def cookie_desafio(res, address):
    """Cookie `nome=valor` do desafio do edge da CAIXA (Set-Cookie no auto-302). Só vale para o próprio host."""
    if urlparse(address).hostname != HOST:
        return None
    for bruto in res.headers.get_list("set-cookie"):
        par = bruto.split(";", 1)[0].strip()
        if re.fullmatch(r"[A-Za-z0-9_.-]{1,40}=[A-Za-z0-9_.-]{0,80}", par):
            return par
    return None


async def tentar(address, modo):
    """Direto na CAIXA; se ela recusar este servidor (401/403), pela ponte em São Paulo."""
    usar_ponte = bool(PONTE_URL) and urlparse(address).hostname == HOST
    if usar_ponte and time.monotonic() < _ponte["ate"]:
        return await tentar_ponte(address, modo)
    resultado = await tentar_direto(address, modo)
    if usar_ponte and resultado[2] in (401, 403):
        _ponte["ate"] = time.monotonic() + 3600
        return await tentar_ponte(address, modo)
    return resultado


async def tentar_ponte(address, modo):
    cabecalho = {"apikey": PONTE_CHAVE, "Authorization": f"Bearer {PONTE_CHAVE}", "x-region": "sa-east-1"}
    if modo == "sonda":
        cabecalho["Range"] = "bytes=0-3"
    if modo == "texto":
        cabecalho["Accept"] = "application/json;odata=nometadata, text/html;q=0.8, */*;q=0.5"
    async with httpx.AsyncClient(timeout=90, follow_redirects=False, transport=_transport) as client:
        async with client.stream("GET", PONTE_URL, params={"u": address}, headers=cabecalho) as res:
            st, hdr = res.status_code, dict(res.headers)
            hdr["x-ponte"] = "1"
            if st == 503 and hdr.get("x-motivo") == "auto302":
                return None, "auto302", 302, hdr
            if st in (301, 302, 303, 307, 308):
                return None, "redirecionamento_externo", st, hdr
            return await _ler(res, st, hdr, modo)


async def tentar_direto(address, modo):
    """Uma única tentativa. Devolve (corpo, motivo, status, cabeçalhos). Nunca segue redirecionamento.

    O edge da CAIXA (Azion) responde 302 para a própria URL com `Set-Cookie: security=true`; repetir a mesma requisição
    com esse cookie devolve o arquivo (medido em 15/12/2026). Isso é feito uma vez, só para o host da CAIXA."""
    cabecalho = {"Range": "bytes=0-3"} if modo == "sonda" else {}
    if modo == "texto":
        cabecalho["Accept"] = "application/json;odata=nometadata, text/html;q=0.8, */*;q=0.5"
    async with cliente() as client:
        desafio = None
        for volta in range(2):
            async with client.stream("GET", address, headers=dict(cabecalho, **({"Cookie": desafio} if desafio else {}))) as res:
                st, hdr = res.status_code, dict(res.headers)
                if st in (301, 302, 303, 307, 308):
                    alvo = urljoin(address, hdr.get("location", ""))
                    if alvo == address and volta == 0 and (desafio := cookie_desafio(res, address)):
                        continue
                    return None, ("auto302" if alvo == address else "redirecionamento_externo"), st, hdr
                if desafio:
                    hdr["x-cookie-desafio"] = "1"
                return await _ler(res, st, hdr, modo)
    return None, "auto302", 302, {}


async def _ler(res, st, hdr, modo):
    """Corpo da resposta já sem redirecionamento."""
    if st in (404, 410) or st >= 500 or st == 429 or st not in (200, 206):
        return None, f"http_{st}", st, hdr
    limite = 4 if modo == "sonda" else (2 * 1024**2 if modo == "texto" else MAX_BYTES)
    buf = bytearray()
    async for chunk in res.aiter_bytes(65536):
        buf.extend(chunk)
        if modo == "sonda" and len(buf) >= 4:
            break
        if len(buf) > limite:
            if modo == "zip":
                raise Excede()
            break
    if modo != "texto" and bytes(buf[:4]) != b"PK\x03\x04":
        return None, "nao_zip", st, hdr
    return bytes(buf), "ok", st, hdr


async def com_retentativa(address, modo, log, tentativas=TENTATIVAS):
    """Repete só o que é transitório (auto-302, 429, 5xx, rede), com backoff exponencial e jitter."""
    for n in range(1, tentativas + 1):
        inicio = time.monotonic()
        try:
            corpo, motivo, st, hdr = await tentar(address, modo)
        except httpx.HTTPError as exc:
            corpo, motivo, st, hdr = None, "erro_rede", None, {}
            log.append(dict(url=address, modo=modo, tentativa=n, status=None, motivo=motivo,
                            erro=type(exc).__name__, ms=int((time.monotonic() - inicio) * 1000)))
        else:
            log.append(dict(url=address, modo=modo, tentativa=n, status=st, motivo=motivo,
                            ms=int((time.monotonic() - inicio) * 1000),
                            **({"cookie_desafio": True} if hdr.get("x-cookie-desafio") else {}),
                            **({"ponte": "sa-east-1"} if hdr.get("x-ponte") else {})))
        if motivo == "ok":
            return corpo, hdr
        if motivo not in RETENTAVEIS or n == tentativas:
            return None, None
        espera = min(ESPERA_MAX, ESPERA_BASE * 2 ** (n - 1)) * random.uniform(0.75, 1.25)
        await _dormir(min(espera, ESPERA_MAX))
    return None, None


async def catalogo(log, forcar=False):
    """Catálogo {competencia: [entradas]} lido da página oficial. Vazio se o portal não deixar ler."""
    if not forcar and _catalogo["dados"] and time.monotonic() - _catalogo["quando"] < 3600:
        return _catalogo["dados"]
    dados, extras = {}, [API_DOWNLOADS]
    for pagina in PAGINAS_CATALOGO:
        corpo, _ = await com_retentativa(pagina, "texto", log, tentativas=3)
        if not corpo:
            continue
        texto = corpo.decode("utf-8", "replace")
        for k, v in parse_catalogo(texto, pagina).items():
            dados.setdefault(k, []).extend(v)
        extras += [urljoin(pagina, p) for p in re.findall(r"""/_api/web/[^"'\s<>]+""", html.unescape(texto))][:3]
    for api_url in dict.fromkeys(extras):
        proxima = api_url
        for _pagina in range(MAX_PAGINAS_INDICE):
            if not proxima or urlparse(proxima).hostname != HOST:
                break
            corpo, _ = await com_retentativa(proxima, "texto", log, tentativas=2)
            if not corpo:
                break
            texto = corpo.decode("utf-8", "replace")
            for k, v in parse_catalogo(texto, proxima).items():
                dados.setdefault(k, []).extend(v)
            proxima = None
            try:
                link = json.loads(texto).get("odata.nextLink")
            except (ValueError, AttributeError):
                link = None
            if link:
                proxima = urljoin(api_url, str(link)).replace("http://", "https://", 1)
    for lista in dados.values():
        lista.sort(key=lambda e: -e["retificacao"])
    if dados:
        _catalogo.update(quando=time.monotonic(), dados=dados)
    return dados


async def candidatos(month, log, com_catalogo=True):
    """Nomes reais do catálogo primeiro; o padrão SINAPI-AAAA-MM-formato-xlsx.zip é só o último recurso."""
    lista = []
    if com_catalogo:
        lista = [dict(e, origem="catalogo") for e in (await catalogo(log)).get(month, []) if e["formato"] != "pdf"]
    padrao = url(month)
    if all(c["url"] != padrao for c in lista):
        lista.append(dict(url=padrao, nome=PurePosixPath(padrao).name, formato="xlsx", retificacao=0, origem="padrao"))
    # Último recurso: nome de retificação visto em robôs públicos (SINAPI-AAAA-MM-formato-xlsx_Retificacao02.zip).
    for n in (3, 2, 1):
        nome = padrao.replace("-formato-xlsx.zip", f"-formato-xlsx_Retificacao{n:02d}.zip")
        if all(c["url"] != nome for c in lista):
            lista.append(dict(url=nome, nome=PurePosixPath(nome).name, formato="xlsx", retificacao=n,
                              origem="especulativo"))
    return lista


async def resolver(month, log, tentativas=TENTATIVAS, com_catalogo=True):
    """Primeiro candidato que responde com um ZIP na sonda de 4 bytes. None se nenhum responder."""
    for cand in await candidatos(month, log, com_catalogo):
        corpo, hdr = await com_retentativa(cand["url"], "sonda", log,
                                           min(tentativas, 3) if cand["origem"] == "especulativo" else tentativas)
        if corpo:
            return dict(cand, publicado=(hdr or {}).get("last-modified") or cand.get("modificado"))
    return None


def falha(month, log):
    """404 só quando o portal respondeu sempre "não existe aqui" (auto-302, 404). Rede e 5xx continuam 503."""
    motivos = {e["motivo"] for e in log if e["modo"] != "texto"}
    if motivos & {"http_401", "http_403"}:
        return HTTPException(503, "A CAIXA restringiu a consulta deste servidor. A publicação não pôde ser verificada. "
                             "Abra o portal da CAIXA e importe o arquivo mensal original.",
                             headers={"X-Tentativas": str(len(log)), "X-Fonte-Restrita": "CAIXA"})
    if motivos & {"erro_rede", "nao_zip"} or any(m.startswith("http_5") or m == "http_429" for m in motivos):
        return HTTPException(503, "Falha de comunicação com a CAIXA. Tente novamente ou use o upload manual.",
                             headers={"X-Tentativas": str(len(log))})
    enderecos = len({e["url"] for e in log if e["modo"] != "texto"})
    return HTTPException(404, f"Competência {month} não localizada no portal da CAIXA "
                              f"({len(log)} tentativas em {enderecos} endereço(s)). Baixe o ZIP em {PAGINA_OFICIAL} "
                              "e envie pelo upload manual.", headers={"X-Tentativas": str(len(log))})


async def download(month):
    url(month)
    now = time.monotonic()
    if month in _cache and now - _cache[month][0] < 3600:
        return _cache[month][1:]
    log = []
    _diag[month] = log
    achado = await resolver(month, log)
    if not achado:
        if any(e["motivo"] in {"http_401", "http_403", "erro_rede", "http_503"} for e in log):
            espelho = await sinapi_espelho.ler(month, _transport)
            if espelho:
                dados, e = espelho
                _meta[month] = dict(url=e.get("url_oficial") or url(month), origem="espelho_oficial",
                                    retificacao=e.get("retificacao", 0), publicado=None)
                _cache.clear()
                _cache[month] = (now, dados, e.get("obtido"))
                return _cache[month][1:]
            reserva = await asyncio.to_thread(sinapi_reserva.ler, month)
            if reserva:
                _meta[month] = dict(url=url(month), origem="reserva_verificada", retificacao=0)
                _cache.clear()
                _cache[month] = (now, *reserva)
                return reserva
        raise falha(month, log)
    try:
        corpo, _ = await com_retentativa(achado["url"], "zip", log)
    except Excede:
        raise HTTPException(413, "ZIP excede o limite de 32 MiB.")
    if not corpo:
        raise falha(month, log)
    _cache.clear()
    _meta.clear()
    _cache[month] = (now, corpo, datetime.now(timezone.utc).isoformat())
    _meta[month] = dict(url=achado["url"], retificacao=achado["retificacao"], origem=achado["origem"],
                        publicado=achado.get("publicado"), tentativas=len(log),
                        **({"via": "ponte_sao_paulo"} if log and log[-1].get("ponte") else {}))
    return _cache[month][1:]


def _pico_rss_mb():
    pico = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    return round(pico / (1024 * 1024 if sys.platform == "darwin" else 1024), 1)


def _hoje():
    return datetime.now(timezone.utc)


def _meses_recentes(n=4):
    hoje, ano, mes = _hoje(), _hoje().year, _hoje().month
    for _ in range(n):
        yield f"{ano}-{mes:02d}"
        mes -= 1
        if mes == 0:
            ano, mes = ano - 1, 12


@sinapi.get("/ultima")
async def ultima():
    """Competência mais recente disponível: testa do mês corrente para trás (máx. 4) com a sonda de 4 bytes."""
    meses, log = list(_meses_recentes(4)), []

    async def sondar(m):
        parcial = []
        achado = await resolver(m, parcial, tentativas=TENTATIVAS)
        return m, achado, parcial

    resultados = await asyncio.gather(*(sondar(m) for m in meses))
    for _, _, parcial in resultados:
        log += parcial
    for m, achado, _ in resultados:
        if achado:
            return dict(competencia=m, url=achado["url"], retificacao=achado["retificacao"],
                        origem=achado["origem"], publicado=achado.get("publicado"), tentativas=len(log),
                        pico_rss_mb=_pico_rss_mb())
    if any(e["motivo"] in {"http_401", "http_403"} and e["modo"] != "texto" for e in log):
        recentes = [e for e in await sinapi_espelho.manifesto(_transport) if e["competencia"] in meses]
        if recentes:
            e = max(reversed(recentes), key=lambda x: x["competencia"])  # reversed: vale a última versão coletada
            return dict(competencia=e["competencia"], url=e.get("url_oficial"), retificacao=e.get("retificacao", 0),
                        origem="espelho_oficial", publicado=None, obtido=e.get("obtido"), tentativas=len(log),
                        pico_rss_mb=_pico_rss_mb())
        raise falha(meses[0], log)
    raise HTTPException(404, f"Nenhuma das competências {meses[-1]} a {meses[0]} foi localizada no portal "
                             f"da CAIXA ({len(log)} tentativas). Use o upload manual: {PAGINA_OFICIAL}",
                        headers={"X-Tentativas": str(len(log))})


@router.get("/diagnostico")
async def diagnostico(competencia: str):
    """Registra as tentativas contra o portal para uma competência (sonda de 4 bytes, sem baixar o ZIP)."""
    try:
        url(competencia)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    log = []
    achado = await resolver(competencia, log)
    return dict(competencia=competencia, localizada=bool(achado), escolhida=achado,
                catalogo={k: v for k, v in _catalogo["dados"].items() if k == competencia},
                tentativas=log, pico_rss_mb=_pico_rss_mb())


def _mapa(raw, month, uf, regime, tipo):
    return {r[0]: r for r in extract(raw, month, uf, regime, tipo)}


@router.get("/comparar")
async def comparar(de: str, para: str, uf: str, regime: str, tipo: str = "C", busca: str = "",
                   ordem: str = "pct", limite: int = 200):
    """Variação de custo por código entre duas competências. Um ZIP por vez na memória do servidor."""
    if uf not in UFS or regime not in REGIMES or tipo not in ("C", "I") or ordem not in ("pct", "abs", "codigo"):
        raise HTTPException(422, "UF, regime, tipo ou ordem inválido.")
    try:
        url(de), url(para)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    if de == para:
        raise HTTPException(422, "Escolha duas competências diferentes.")
    if gate.locked():
        raise HTTPException(429, "Há uma importação em curso. Tente novamente em instantes.")
    limite = max(1, min(limite, 2000))
    async with gate:
        try:
            raw, _ = await download(de)
            antes = await asyncio.to_thread(_mapa, raw, de, uf, regime, tipo)
            info_de = dict(_meta.get(de, {}))
            del raw
            _cache.clear()          # libera o primeiro ZIP antes de abrir o segundo
            raw, _ = await download(para)
            depois = await asyncio.to_thread(_mapa, raw, para, uf, regime, tipo)
            info_para = dict(_meta.get(para, {}))
            del raw
        except (httpx.HTTPError, ImportError) as exc:
            raise HTTPException(503, "Falha de comunicação com a CAIXA.") from exc
        except HTTPException:
            raise
        except (ValueError, KeyError, IndexError, StopIteration, zipfile.BadZipFile, ET.XMLSyntaxError,
                RuntimeError, EOFError) as exc:
            raise HTTPException(422, str(exc)[:180] if isinstance(exc, ValueError)
                                else "Arquivo incompatível ou corrompido.") from exc
    termo = normalized(busca)
    itens, sem_custo = [], 0
    for codigo, b in depois.items():
        a = antes.get(codigo)
        if a is None:
            continue
        if a[4] is None or b[4] is None:
            sem_custo += 1                # custo ausente não vira zero: fica fora da variação
            continue
        if termo and termo not in normalized(b[1]) and termo != codigo:
            continue
        delta = round(b[4] - a[4], 2)
        itens.append(dict(codigo=codigo, descricao=b[1], unidade=b[2], custo_de=a[4], custo_para=b[4],
                          variacao=delta, variacao_pct=round((b[4] / a[4] - 1) * 100, 2) if a[4] > 0 else None))
    chave = {"pct": lambda i: -abs(i["variacao_pct"] or 0), "abs": lambda i: -abs(i["variacao"]),
             "codigo": lambda i: int(i["codigo"])}[ordem]
    itens.sort(key=chave)
    return JSONResponse(dict(uf=uf, regime=regime, tipo=tipo, de=de, para=para,
                             retificacao_de=info_de.get("retificacao", 0), retificacao_para=info_para.get("retificacao", 0),
                             total_comparados=len(itens), sem_custo=sem_custo,
                             so_em_de=len(set(antes) - set(depois)), so_em_para=len(set(depois) - set(antes)),
                             itens=itens[:limite], truncado=len(itens) > limite, pico_rss_mb=_pico_rss_mb()),
                        headers={"Cache-Control": "no-store"})


@router.api_route("/referencias", methods=["GET", "POST"])
async def api(request: Request, competencia: str, uf: str, regime: str, tipo: str = "C"):
    if uf not in UFS or regime not in REGIMES or tipo not in ("C","I","A"):
        raise HTTPException(422, "UF, regime ou tipo inválido.")
    manual = request.method == "POST"
    if not manual and tipo in sinapi_transcricao.TIPOS:
        # 1º: transcrição oficial pré-coletada (rápida, sem ir à CAIXA na hora). Conferida por SHA-256.
        try:
            url(competencia)
            achado = await sinapi_transcricao.ler(competencia, uf, regime, tipo, _transport)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except Exception:  # noqa: BLE001 — sem transcrição, segue o caminho de sempre
            achado = None
        if achado:
            records, e = achado
            etag = f'"{VERSION}-{competencia}-{uf}-{regime}-{tipo}-{e["sha256"]}-t"'
            if request.headers.get("if-none-match") == etag:
                return Response(status_code=304, headers={"ETag": etag})
            return JSONResponse(dict(uf=uf, competencia=competencia, regime=regime, tipo=tipo, hash=e["sha256"],
                                     obtido=e.get("obtido"), versao=VERSION, url=e.get("url_oficial") or url(competencia),
                                     retificacao=e.get("retificacao", 0), origem="transcricao_oficial", via=None, publicado=None,
                                     link_oficial=PAGINA_OFICIAL, registros=records),
                                headers={"ETag": etag, "Cache-Control": "no-store"})
    if gate.locked():
        raise HTTPException(429, "Há uma importação em curso. Tente novamente em instantes.")
    async with gate:
        try:
            address = url(competencia)
            if manual:
                raw = bytearray()
                async for chunk in request.stream():
                    if len(raw)+len(chunk) > MAX_BYTES:
                        raise HTTPException(413, "Arquivo excede 32 MiB.")
                    raw.extend(chunk)
                stamp = datetime.now(timezone.utc).isoformat()
            else:
                raw, stamp = await download(competencia)
            info = {} if manual else _meta.get(competencia, {})
            sha = hashlib.sha256(raw).hexdigest()
            etag = f'"{VERSION}-{competencia}-{uf}-{regime}-{tipo}-{sha}"'
            if manual and sinapi_reserva.corresponde(competencia, raw):
                try:
                    await asyncio.to_thread(sinapi_reserva.guardar, competencia, raw)
                except OSError:
                    pass  # O envio ainda pode ser lido sem cache no servidor.
            if info.get("origem") == "reserva_verificada":
                etag = etag[:-1] + '-reserva"'
            elif info.get("origem") == "espelho_oficial":
                etag = etag[:-1] + '-espelho"'
            if request.headers.get("if-none-match") == etag:
                return Response(status_code=304, headers={"ETag":etag})
            def run():
                records = extract(raw, competencia, uf, regime, tipo)
                return JSONResponse(dict(uf=uf, competencia=competencia, regime=regime, tipo=tipo,
                    hash=sha, obtido=stamp, versao=VERSION, url=(info.get("url") or address) if not manual else None,
                    retificacao=info.get("retificacao", 0), origem=info.get("origem"), via=info.get("via"), publicado=info.get("publicado"),
                    link_oficial=PAGINA_OFICIAL, registros=records),headers={"ETag":etag,"Cache-Control":"no-store"})
            return await asyncio.to_thread(run)
        except (httpx.HTTPError,ImportError) as exc:
            raise HTTPException(503, "Falha de comunicação com a CAIXA.") from exc
        except HTTPException:
            raise
        except (ValueError, KeyError, IndexError, StopIteration, zipfile.BadZipFile, ET.XMLSyntaxError, RuntimeError, EOFError) as exc:
            if not manual:
                _cache.pop(competencia,None)
            raise HTTPException(422, str(exc)[:180] if isinstance(exc,ValueError) else "Arquivo incompatível ou corrompido.") from exc
