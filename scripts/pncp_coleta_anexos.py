"""Coleta descrições HUMANAS de serviços com código SINAPI nos ANEXOS das contratações do PNCP (planilhas orçamentárias).

Não é chamado pelo app. Uso (máquina com acesso a pncp.gov.br e um ZIP oficial do SINAPI já baixado):
    python -I scripts/pncp_coleta_anexos.py --sinapi-zip /tmp/z/2026-01.zip --competencia 2026-01 --uf PE \\
        --de 20261201 --ate 20261210 --saida tests/fixtures/busca_humana.json

Fluxo: lista compras (API de consulta) -> triagem pelo objeto -> lista anexos (API PNCP) -> baixa pelo campo `url`
devolvido pelo próprio PNCP -> extrai texto (PDF via pdftotext -layout, XLSX via openpyxl, ZIP com limites) -> acha
linhas de orçamento com banco SINAPI, código existente no catálogo e unidade igual à do catálogo -> filtrar().

Regras (ausência ≠ aceitação):
- o código só conta se a MESMA linha disser SINAPI e não citar outro banco (ORSE, SICRO, SEINFRA, EMOP, próprio...);
- a unidade da linha tem de ser a do catálogo SINAPI para aquele código; senão é descartada como unidade_divergente;
- a linha precisa trazer ao menos dois números depois da unidade (quantidade e preço), o que exclui catálogos;
- documento com muitas linhas SINAPI e quase nenhuma com quantidade é tratado como "banco de custos" anexado e ignorado.
"""
import argparse
import hashlib
import io
import json
import re
import subprocess
import sys
import time
import unicodedata
import zipfile
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.pncp_coleta_orcamentos import filtrar  # noqa: E402

CONSULTA = "https://pncp.gov.br/api/consulta/v1/contratacoes/publicacao"
ARQUIVOS = "https://pncp.gov.br/api/pncp/v1/orgaos/{cnpj}/compras/{ano}/{seq}/arquivos"
MAX_ARQUIVO = 25 * 1024**2
MAX_ZIP_MEMBROS = 50

OBJETO = re.compile(r"\b(obras?|engenharia|reforma|constru\w*|amplia\w*|paviment\w*|drenagem|saneamento|edifica\w*|"
                    r"urbaniza\w*|recupera\w*|manutencao predial|sinapi|planilha orcamentaria|pracas?|escola|creche|"
                    r"unidade basica|quadra|calcamento|recapeamento)\b")
OUTROS_BANCOS = re.compile(r"\b(ORSE|SICRO\d?|SEINFRA|EMOP|SBC|SETOP|SUDECAP|IOPES|AGETOP|GOINFRA|CPOS|FDE|SIURB|"
                           r"PROPRI[AO]|COMPOSICAO PROPRIA|CPU|COTACAO|MERCADO|CAERN|DER\w*)\b")
PRIORIDADE = [  # (peso, padrão no título ou tipo); peso None = pular
    (100, r"planilha.*or[cç]ament|or[cç]amento|sint[eé]tic|anal[ií]tic"),
    (95, r"quantitativ|memoria.*calculo|mem[oó]ria"),
    (90, r"planilha|custo"),
    (85, r"composi[cç]"),
    (80, r"projeto b[aá]sico|projeto executivo"),
    (70, r"anexo|outros"),
    (65, r"termo de refer"),
    (50, r"edital"),
    (None, r"aviso|dfd|formaliza[cç][aã]o da demanda|estudo t[eé]cnico|etp|ato que autoriza|despacho|portaria|"
           r"ata|parecer|minuta|contrato|declara"),
]


def norm(t):
    t = unicodedata.normalize("NFKD", str(t or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", t).strip()


def interessa(compra):
    """Triagem pelo objeto (a API de consulta não traz categoria do processo). Confirmação vem do documento."""
    return bool(OBJETO.search(norm(compra.get("objetoCompra"))))


def prioridade(doc):
    texto = norm(f"{doc.get('tipoDocumentoNome', '')} {doc.get('titulo', '')}")
    for peso, pad in PRIORIDADE:
        if re.search(pad, texto):
            return peso
    return 60


def unidade_canon(u):
    u = norm(u).upper().replace("²", "2").replace("³", "3").replace(" ", "")
    return {"M²": "M2", "M³": "M3", "UND": "UN", "UNID": "UN", "U": "UN", "PC": "UN", "HR": "H", "KGF": "KG"}.get(u, u)


NUM = r"\d{1,3}(?:\.\d{3})*,\d{2,4}|\d+,\d{2,4}|\d+"


def achar_itens(paginas, catalogo):
    """paginas: lista de textos (uma por página). catalogo: {codigo: (descricao, unidade)}.
    Devolve (itens, motivos{motivo: n}, banco_de_custos: bool)."""
    itens, mot = [], {"outro_banco": 0, "codigo_fora_do_catalogo": 0, "unidade_divergente": 0, "sem_quantidade": 0}
    com_sinapi = com_qtd = 0
    for pg, texto in enumerate(paginas, 1):
        for linha in texto.splitlines():
            ln = norm(linha).upper()
            if not re.search(r"\bSINAPI\b", ln):
                continue
            codigos = [m for m in re.finditer(r"(?<![\d.,/])(\d{4,6})(?![\d.,/])", linha)]
            if not codigos:
                continue
            com_sinapi += 1
            if OUTROS_BANCOS.search(ln.replace("SINAPI", "")):
                mot["outro_banco"] += 1
                continue
            m = next((c for c in codigos if c.group(1) in catalogo), None)
            if not m:
                mot["codigo_fora_do_catalogo"] += 1
                continue
            cod = m.group(1)
            desc_of, un_of = catalogo[cod]
            ini = max(m.end(), re.search(r"SINAPI", linha, re.I).end() if re.search(r"SINAPI", linha, re.I) else 0)
            resto = linha[ini:]
            # primeira unidade isolada seguida de números
            achou = None
            for u in re.finditer(r"(?<!\w)([A-Za-z²³]{1,5}\d?)(?=\s+(?:" + NUM + r"))", resto):
                achou = u
                break
            if not achou:
                mot["sem_quantidade"] += 1
                continue
            nums = re.findall(NUM, resto[achou.end():])
            if len(nums) < 2:
                mot["sem_quantidade"] += 1
                continue
            com_qtd += 1
            if unidade_canon(achou.group(1)) != unidade_canon(un_of):
                mot["unidade_divergente"] += 1
                continue
            descricao = " ".join(resto[:achou.start()].split()).strip(" -–;:")
            itens.append(dict(codigo=cod, descricao=descricao, pagina=pg, unidade=un_of))
    banco = com_sinapi >= 200 and com_qtd < 0.2 * com_sinapi
    if banco:
        itens = []
    return itens, mot, banco


def _tokens(t):
    return [w for w in re.findall(r"[a-z0-9]+", norm(t)) if len(w) > 1]


def trecho_do_oficial(descricao, oficial, limiar=0.8):
    """Verdadeiro quando a descrição é, na prática, o texto oficial do SINAPI (inteiro, cortado na quebra de linha ou
    com sobra de outra coluna): >= 80% das palavras dela estão na descrição oficial. Isso não mede a busca."""
    t = _tokens(descricao)
    if not t:
        return True
    ol = _tokens(oficial)
    if len(t) >= 5 and t[:5] == ol[:5]:          # começa igual ao oficial: é o texto da CAIXA com sobra de coluna
        return True
    of = set(ol)
    return sum(w in of for w in t) / len(t) >= limiar


def paginas_pdf(dados):
    out = subprocess.run(["pdftotext", "-layout", "-", "-"], input=dados, stdout=subprocess.PIPE,
                         stderr=subprocess.DEVNULL, timeout=120, check=True).stdout.decode("utf-8", "replace")
    return out.split("\f")


def paginas_xlsx(dados):
    import openpyxl
    wb = openpyxl.load_workbook(io.BytesIO(dados), read_only=True, data_only=True)
    pags = []
    for ws in wb.worksheets:
        linhas = []
        for row in ws.iter_rows(values_only=True):
            cel = []
            for v in row:
                if v is None:
                    continue
                if isinstance(v, float):
                    v = f"{v:.2f}".replace(".", ",")
                cel.append(str(v))
            if cel:
                linhas.append("   ".join(cel))
        pags.append("\n".join(linhas))
    return pags


def documentos(dados, nome=""):
    """Devolve [(nome, paginas)] para PDF, XLSX ou ZIP (um nível, com limites)."""
    if dados.startswith(b"%PDF-"):
        return [(nome, paginas_pdf(dados))]
    if dados.startswith(b"PK"):
        z = zipfile.ZipFile(io.BytesIO(dados))
        nomes = z.namelist()
        if "xl/workbook.xml" in nomes:
            return [(nome, paginas_xlsx(dados))]
        out = []
        for info in z.infolist()[:MAX_ZIP_MEMBROS]:
            n = info.filename
            if n.startswith("/") or ".." in Path(n).parts or info.file_size > MAX_ARQUIVO or info.is_dir():
                continue
            if not re.search(r"\.(pdf|xlsx)$", n, re.I):
                continue
            out += documentos(z.read(info), f"{nome}!{n}")
        return out
    return []


class _Resp:
    def __init__(self, content):
        self.status_code, self.content = 200, content

    def json(self):
        return json.loads(self.content)


class Cliente:
    def __init__(self, limite=300, pausa=1.0, http=None, cache=None):
        import httpx
        self.http = http or httpx.Client(timeout=60, follow_redirects=False)
        self.limite, self.pausa, self.feitas = limite, pausa, 0
        self.cache = Path(cache) if cache else None

    def get(self, url, **params):
        if urlparse(url).hostname != "pncp.gov.br":
            raise ValueError(f"Host fora do PNCP: {url}")
        chave = self.cache and self.cache / hashlib.sha256((url + json.dumps(params, sort_keys=True)).encode()).hexdigest()
        if chave and chave.exists():
            return _Resp(chave.read_bytes())
        r = self._get(url, **params)
        if chave and r.status_code == 200:
            self.cache.mkdir(parents=True, exist_ok=True)
            chave.write_bytes(r.content)
        return r

    def _get(self, url, **params):
        for tent in range(3):
            if self.feitas >= self.limite:
                raise RuntimeError("Limite de requisições atingido.")
            self.feitas += 1
            r = self.http.get(url, params=params or None)
            if r.status_code == 429 or r.status_code >= 500:
                espera = float(r.headers.get("Retry-After", 2 * (tent + 1)) or 2)
                time.sleep(min(espera, 60) if self.pausa else 0)
                continue
            time.sleep(self.pausa)
            return r
        return r


def itens_da_compra(cli, catalogo, c, stats, vistos_sha, max_docs_por_compra=2, log=print):
    """Itens SINAPI válidos dos anexos de UMA contratação. RuntimeError (limite de requisições) sobe para quem chamou."""
    itens = []
    cnpj = c.get("orgaoEntidade", {}).get("cnpj")
    try:
        r = cli.get(ARQUIVOS.format(cnpj=cnpj, ano=c["anoCompra"], seq=c["sequencialCompra"]))
        if r.status_code != 200:
            return itens
        docs = [x for x in r.json() if x.get("statusAtivo", True) and prioridade(x)]
        stats["anexos_listados"] += len(docs)
        for doc in sorted(docs, key=prioridade, reverse=True)[:max_docs_por_compra]:
            r = cli.get(doc["url"])           # usa o endereço devolvido pelo PNCP, não remonta o caminho
            if r.status_code != 200 or len(r.content) > MAX_ARQUIVO:
                continue
            sha = hashlib.sha256(r.content).hexdigest()
            if sha in vistos_sha:
                continue
            vistos_sha.add(sha)
            for nome, pags in documentos(r.content, doc.get("titulo", "")):
                stats["arquivos_lidos"] += 1
                achados, mot, banco = achar_itens(pags, catalogo)
                stats["bancos_de_custos"] += banco
                for k, v in mot.items():
                    stats["motivos"][k] = stats["motivos"].get(k, 0) + v
                for it in achados:
                    itens.append(dict(it, fonte=doc["url"], sha256_arquivo=sha, arquivo=nome,
                                      compra=c.get("numeroControlePNCP"),
                                      uf=(c.get("unidadeOrgao") or {}).get("ufSigla"),
                                      data=(c.get("dataPublicacaoPncp") or "")[:10]))
    except RuntimeError:
        raise
    except Exception as e:  # um documento ruim não derruba a coleta
        stats["erros"] += 1
        log(f"erro em {c.get('numeroControlePNCP')}: {type(e).__name__}: {str(e)[:120]}")
    return itens


def coletar(cli, catalogo, de, ate, modalidades=(4, 5, 8, 6), max_compras=40, max_docs_por_compra=2, log=print):
    stats = dict(compras_vistas=0, compras_triadas=0, anexos_listados=0, arquivos_lidos=0, bancos_de_custos=0,
                 motivos={}, erros=0)
    itens, vistos_sha = [], set()
    triadas = []
    for mod in modalidades:
        pagina = 1
        while len(triadas) < max_compras:
            r = cli.get(CONSULTA, dataInicial=de, dataFinal=ate, codigoModalidadeContratacao=mod, pagina=pagina,
                        tamanhoPagina=50)
            if r.status_code == 204 or r.status_code != 200:
                break
            d = r.json()
            for c in d.get("data", []):
                stats["compras_vistas"] += 1
                if interessa(c) and len(triadas) < max_compras:
                    triadas.append(c)
            if pagina >= int(d.get("totalPaginas") or 1):
                break
            pagina += 1
        if len(triadas) >= max_compras:
            break
    stats["compras_triadas"] = len(triadas)
    for c in triadas:
        try:
            itens.extend(itens_da_compra(cli, catalogo, c, stats, vistos_sha, max_docs_por_compra, log))
        except RuntimeError:
            break
    stats["requisicoes"] = cli.feitas
    return itens, stats


def catalogo_do_zip(caminho, competencia, uf, regime="SD"):
    from app import sinapi_caixa as s
    dados = Path(caminho).read_bytes()
    cat = {}
    for tipo in "CI":
        for cod, desc, un, *_ in s.extract(dados, competencia, uf, regime, tipo):
            cat[str(cod)] = (desc, un)
    return cat


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sinapi-zip", required=True)
    ap.add_argument("--competencia", required=True)
    ap.add_argument("--uf", default="PE")
    ap.add_argument("--de", required=True)
    ap.add_argument("--ate", required=True)
    ap.add_argument("--saida", required=True)
    ap.add_argument("--max-compras", type=int, default=40)
    ap.add_argument("--limite", type=int, default=300)
    ap.add_argument("--cache", help="diretório para guardar respostas (fora do repo)")
    a = ap.parse_args()
    cat = catalogo_do_zip(a.sinapi_zip, a.competencia, a.uf)
    itens, stats = coletar(Cliente(a.limite, cache=a.cache), cat, a.de, a.ate, max_compras=a.max_compras)
    trecho = sum(trecho_do_oficial(i["descricao"], cat[i["codigo"]][0]) for i in itens)
    itens = [i for i in itens if not trecho_do_oficial(i["descricao"], cat[i["codigo"]][0])]
    aceitos, desc = filtrar(itens, {k: v[0] for k, v in cat.items()})
    desc["trecho_do_oficial"] = trecho
    for x in aceitos:  # guarda a compra e a unidade de cada item aceito
        orig = next(i for i in itens if i["codigo"] == x["codigo"] and i["descricao"] == x["consulta"])
        x.update(compra=orig["compra"], arquivo=orig["arquivo"], unidade=orig["unidade"])
    print(json.dumps(dict(stats=stats, candidatos=len(itens), aceitos=len(aceitos), descartes=desc), ensure_ascii=False))
    if aceitos:
        Path(a.saida).write_text(json.dumps(dict(
            origem="PNCP, anexos de contratações", janela=[a.de, a.ate], catalogo=f"SINAPI {a.competencia} {a.uf} SD",
            situacao="triagem automática; revisão humana pendente", stats=stats, itens=aceitos, descartes=desc),
            ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
