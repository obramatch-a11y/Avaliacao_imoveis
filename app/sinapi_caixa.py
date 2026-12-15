"""Leitura seletiva de Referência SINAPI XLSX. Não executa fórmulas nem extrai arquivos no disco."""
from functools import lru_cache
import asyncio
import hashlib
import io
import math
import re
import time
import unicodedata
import zipfile
from datetime import datetime, timezone
from pathlib import PurePosixPath

import httpx
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response, JSONResponse
from lxml import etree as ET

router = APIRouter(prefix="/api/custos/caixa")
UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split()
REGIMES = {"SD": "SEM DESONERACAO", "CD": "COM DESONERACAO", "SE": "SEM ENCARGOS SOCIAIS"}
MAX_BYTES = 32 * 1024**2
VERSION = "referencia-2"
gate = asyncio.Lock()
_cache = {}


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


async def download(month):
    address = url(month)
    now = time.monotonic()
    if month in _cache and now - _cache[month][0] < 3600:
        return _cache[month][1:]
    async with httpx.AsyncClient(timeout=35, follow_redirects=False) as client:
        async with client.stream("GET", address) as res:
            if res.status_code in (301,302,307,308) and res.headers.get("location")==address:
                raise HTTPException(503,"A CAIXA redirecionou para o mesmo endereço. Tente baixar o ZIP ou use o cache.")
            if res.status_code != 200:
                raise HTTPException(503, f"CAIXA retornou HTTP {res.status_code}. Confira o portal de downloads.")
            buf = bytearray()
            async for chunk in res.aiter_bytes(65536):
                if len(buf)+len(chunk) > MAX_BYTES:
                    raise HTTPException(413, "ZIP excede o limite de 32 MiB.")
                buf.extend(chunk)
    if buf[:4] != b"PK\x03\x04":
        raise HTTPException(503, "A CAIXA não devolveu um ZIP.")
    _cache.clear()
    _cache[month] = (now, bytes(buf), datetime.now(timezone.utc).isoformat())
    return _cache[month][1:]


@router.api_route("/referencias", methods=["GET", "POST"])
async def api(request: Request, competencia: str, uf: str, regime: str, tipo: str = "C"):
    if uf not in UFS or regime not in REGIMES or tipo not in ("C","I","A"):
        raise HTTPException(422, "UF, regime ou tipo inválido.")
    manual = request.method == "POST"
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
            sha = hashlib.sha256(raw).hexdigest()
            etag = f'"{VERSION}-{competencia}-{uf}-{regime}-{tipo}-{sha}"'
            if request.headers.get("if-none-match") == etag:
                return Response(status_code=304, headers={"ETag":etag})
            def run():
                records = extract(raw, competencia, uf, regime, tipo)
                return JSONResponse(dict(uf=uf, competencia=competencia, regime=regime, tipo=tipo,
                    hash=sha, obtido=stamp, versao=VERSION, url=address if not manual else None,
                    registros=records),headers={"ETag":etag,"Cache-Control":"no-store"})
            return await asyncio.to_thread(run)
        except (httpx.HTTPError,ImportError) as exc:
            raise HTTPException(503, "Falha de comunicação com a CAIXA.") from exc
        except HTTPException:
            raise
        except (ValueError, KeyError, IndexError, StopIteration, zipfile.BadZipFile, ET.XMLSyntaxError, RuntimeError, EOFError) as exc:
            if not manual:
                _cache.pop(competencia,None)
            raise HTTPException(422, str(exc)[:180] if isinstance(exc,ValueError) else "Arquivo incompatível ou corrompido.") from exc
