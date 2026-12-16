"""SINAPI transcrito: o ZIP oficial da CAIXA de cada mês vira dois arquivos leves (CSV compactado).

- catálogo:  tipo,codigo,descricao,unidade,grupo
- preços:    tipo,codigo, e para cada UF e regime duas colunas: preço e %AS (parcela com preço atribuído de SP)
Célula vazia = preço ausente na publicação (nunca vira zero).
O manifesto guarda o SHA-256 do ZIP original (prova de origem) e o de cada arquivo transcrito.
O leitor confere o SHA-256 dos arquivos antes de usar.
"""
from __future__ import annotations

import csv
import gzip
import hashlib
import io

REGIMES = ("SD", "CD", "SE")
TIPOS = ("C", "I")
_cache: dict = {}          # mes -> (entrada, catalogo_gz, precos_gz); no máximo 2 meses


def colunas(ufs) -> list[str]:
    return [f"{uf}_{reg}" for reg in REGIMES for uf in ufs]


def _num(x):
    return "" if x is None else repr(float(x))


def transcrever(dados: bytes, mes: str) -> tuple[bytes, bytes, dict]:
    """Lê o ZIP oficial com o mesmo leitor do app (extract) e devolve (catalogo.csv.gz, precos.csv.gz, contagem)."""
    from app.sinapi_caixa import UFS, extract
    catalogo: dict = {}
    precos: dict = {}
    for tipo in TIPOS:
        for reg in REGIMES:
            for uf in UFS:
                for cod, desc, un, grp, preco, pct in extract(dados, mes, uf, reg, tipo):
                    chave = (tipo, str(cod))
                    anterior = catalogo.setdefault(chave, (desc, un, grp))
                    if anterior != (desc, un, grp):
                        raise ValueError(f"Descrição diferente entre UFs para {tipo} {cod}.")
                    precos.setdefault(chave, {})[f"{uf}_{reg}"] = (preco, pct)
    cols = colunas(UFS)
    b1 = io.StringIO()
    w = csv.writer(b1, lineterminator="\n")
    w.writerow(["tipo", "codigo", "descricao", "unidade", "grupo"])
    for (tipo, cod), v in catalogo.items():
        w.writerow([tipo, cod, *v])
    b2 = io.StringIO()
    w = csv.writer(b2, lineterminator="\n")
    w.writerow(["tipo", "codigo"] + [c + s for c in cols for s in ("", "_as")])
    for chave in catalogo:
        d = precos[chave]
        linha = []
        for c in cols:
            p = d.get(c)
            linha += ["", "-"] if p is None else [_num(p[0]), _num(p[1])]   # "-" = item ausente nesta UF/regime
        w.writerow([*chave, *linha])
    gz = lambda b: gzip.compress(b.getvalue().encode("utf-8"), 9, mtime=0)
    return gz(b1), gz(b2), {"itens": len(catalogo)}


def registros(catalogo_gz: bytes, precos_gz: bytes, uf: str, regime: str, tipo: str) -> list[list]:
    """Mesma saída de extract(): [codigo, descricao, unidade, grupo, preco|None, %AS|None], na ordem do catálogo."""
    col = f"{uf}_{regime}"
    with gzip.open(io.BytesIO(precos_gz), "rt", encoding="utf-8") as f:
        r = csv.reader(f)
        cab = next(r)
        i = cab.index(col)
        valores = {}
        for linha in r:
            if linha[0] != tipo or linha[i + 1] == "-":
                continue
            valores[linha[1]] = (float(linha[i]) if linha[i] else None, float(linha[i + 1]) if linha[i + 1] else None)
    saida = []
    with gzip.open(io.BytesIO(catalogo_gz), "rt", encoding="utf-8") as f:
        r = csv.reader(f)
        next(r)
        for t, cod, desc, un, grp in r:
            if t == tipo and cod in valores:
                saida.append([cod, desc, un, grp, *valores[cod]])
    return saida


async def ler(mes: str, uf: str, regime: str, tipo: str, transport=None):
    """(registros, entrada do manifesto) da transcrição vigente do mês, ou None se não houver ou não conferir."""
    from app import sinapi_espelho as e
    if tipo not in TIPOS or regime not in REGIMES:
        return None
    if mes not in _cache:
        versoes = [x for x in await e.manifesto(transport) if x["competencia"] == mes and isinstance(x.get("transcricao"), dict)]
        if not versoes:
            return None
        entrada = versoes[-1]
        t = entrada["transcricao"]
        arquivos = []
        for nome, sha in ((t.get("catalogo"), t.get("catalogo_sha256")), (t.get("precos"), t.get("precos_sha256"))):
            if not nome or not str(nome).startswith(f"SINAPI-{mes}-") or not str(nome).endswith(".csv.gz"):
                return None
            dados = await e.baixar(e.BASE + nome, 8 * 1024 ** 2, transport)
            if not dados or hashlib.sha256(dados).hexdigest() != sha:
                return None
            arquivos.append(dados)
        while len(_cache) >= 2:
            _cache.pop(next(iter(_cache)))
        _cache[mes] = (entrada, *arquivos)
    entrada, cat, pre = _cache[mes]
    return registros(cat, pre, uf, regime, tipo), entrada
