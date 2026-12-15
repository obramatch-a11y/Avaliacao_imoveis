"""CUB nacional · interface de adaptador por UF, leitores de PDF/HTML/XLSX e registro de status das 27 UFs.

Regra central: o padrão de acabamento (B/N/A) vem do **rótulo** lido no boletim (sufixo explícito, ou o cabeçalho
de coluna "PADRÃO BAIXO/NORMAL/ALTO" localizado pela posição no PDF). Nunca pela ordem dos preços. Se não houver
rótulo, o projeto fica em `nao_identificados` e não é usado.
"""
from __future__ import annotations

import hashlib
import io
import re
import zipfile
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone

UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split()
# padrões que cada projeto tem em um boletim NBR 12721 (só como validação do rótulo lido, nunca para atribuir)
VALIDOS = {"R1": "BNA", "PP4": "BN", "R8": "BNA", "R16": "NA", "CAL8": "NA", "CSL8": "NA", "CSL16": "NA",
           "PIS": "", "RP1Q": "", "GI": ""}
COLUNAS = {"BAIXO": "B", "NORMAL": "N", "ALTO": "A"}
_ROTULO = re.compile(r"^(R\s?-?\s?16|R\s?-?\s?1|R\s?-?\s?8|PP\s?-?\s?4|PIS|RP\s?-?\s?1Q|CAL\s?-?\s?8|CSL\s?-?\s?16|CSL\s?-?\s?8|GI)$", re.I)
_VALOR = re.compile(r"^(?:R\$\s*)?(\d{1,2}\.\d{3},\d{2}|\d{3},\d{2})$")
_PCT = re.compile(r"^-?\d{1,3},\d{1,2}\s?%$")


def canon(rotulo: str) -> str:
    return re.sub(r"[\s-]", "", rotulo).upper()


def numero(s: str) -> float:
    return float(s.replace(".", "").replace(",", "."))


@dataclass
class BoletimCUB:
    uf: str
    competencia: str
    regime: str
    entidade: str
    url: str
    sha256: str
    obtido: str
    projetos: dict
    paginas: dict = field(default_factory=dict)
    nao_identificados: list = field(default_factory=list)
    avisos: list = field(default_factory=list)
    formato: str = "pdf"
    verificacao: str = "Extração por rótulo. Conferência humana pendente"

    def dict(self):
        d = asdict(self)
        d["mes"] = self.competencia          # compatível com a rota antiga
        return d


@dataclass
class Leitura:
    projetos: dict = field(default_factory=dict)
    paginas: dict = field(default_factory=dict)
    nao_identificados: list = field(default_factory=list)
    avisos: list = field(default_factory=list)


# ---- PDF por coordenadas -----------------------------------------------------------------------------------

def fragmentos_pdf(dados: bytes, paginas: int = 4):
    """[(pagina, texto, x, y)] na ordem de desenho. y cresce para cima, como no PDF."""
    from pypdf import PdfReader
    saida = []
    for n, pg in enumerate(PdfReader(io.BytesIO(dados)).pages[:paginas], 1):
        def visita(texto, cm, tm, fonte, tamanho, n=n):
            t = " ".join(texto.split())
            if t:
                x = tm[4] * cm[0] + tm[5] * cm[2] + cm[4]
                y = tm[4] * cm[1] + tm[5] * cm[3] + cm[5]
                saida.append((n, t, round(x, 1), round(y, 1)))
        pg.extract_text(visitor_text=visita)
    return saida


def _mesma_linha(a, b, tol=2.5):
    return abs(a - b) <= tol


def _reunir(fs):
    # Alguns PDFs repartem identificadores e preços em vários operadores de texto.
    i = 0
    while i < len(fs):
        p, t, x, y = fs[i]
        i += 1
        if re.fullmatch(r"R|PP|CAL|CSL|RP|[0-9.]+", t, re.I):
            anterior = x
            while i < len(fs):
                _, parte, px, py = fs[i]
                if abs(py-y) > 0.6 or not 0 < px-anterior <= 18:
                    break
                if not re.fullmatch(r"[-0-9.,Q]+", parte):
                    break
                t += parte
                anterior = px
                i += 1
                if _VALOR.fullmatch(t):
                    break
        yield p, t, x, y


def ler_colunas(frags) -> Leitura:
    """Associa cada valor à coluna de cabeçalho BAIXO/NORMAL/ALTO mais próxima em x. Sem ordenar por preço."""
    L = Leitura()
    for pag in sorted({f[0] for f in frags}):
        fs = list(_reunir([f for f in frags if f[0] == pag]))
        cab = [(f[1].upper(), f[2], f[3]) for f in fs
               if re.fullmatch(r"(PADR[ÃA]O\s+)?(BAIXO|NORMAL|ALTO)", f[1].strip(), re.I)]
        faixas, atual = [], []
        for t, x, y in sorted(cab, key=lambda c: -c[2]):
            if atual and not _mesma_linha(atual[0][2], y, 5):
                faixas.append(atual); atual = []
            atual.append((t, x, y))
        if atual:
            faixas.append(atual)
        faixas = [sorted(f, key=lambda c: c[1]) for f in faixas if len({c[0].split()[-1] for c in f}) >= 2]
        for i, faixa in enumerate(faixas):
            topo = faixa[0][2]
            base = faixas[i + 1][0][2] if i + 1 < len(faixas) else -1e9
            centros = [(COLUNAS[c[0].split()[-1]], c[1]) for c in faixa]
            passo = min([b[1] - a[1] for a, b in zip(centros, centros[1:])] or [1e9])
            rotulos = [f for f in fs if base < f[3] < topo and _ROTULO.match(f[1])]
            valores = [f for f in fs if base < f[3] < topo and _VALOR.match(f[1])]
            for r in rotulos:
                lab = canon(r[1])
                mesmos = sorted([v for v in valores if _mesma_linha(v[3], r[3]) and v[2] > r[2]], key=lambda v: v[2])
                # cada rótulo leva o primeiro valor à sua direita antes do próximo rótulo da linha
                prox = [o[2] for o in rotulos if _mesma_linha(o[3], r[3]) and o[2] > r[2]]
                limite = min(prox) if prox else 1e9
                mesmos = [v for v in mesmos if v[2] < limite]
                if not mesmos:
                    L.nao_identificados.append(lab)
                    L.avisos.append(f"{lab}: sem valor à direita do rótulo (página {pag}).")
                    continue
                v = mesmos[0]
                if not VALIDOS[lab]:
                    L.projetos.setdefault(lab, numero(_VALOR.match(v[1]).group(1))); L.paginas.setdefault(lab, pag)
                    continue
                col, dist = min(((c, abs((r[2] + v[2]) / 2 - cx)) for c, cx in centros), key=lambda p: p[1])
                if v[2] - r[2] > passo or dist > 0.6 * passo or col not in VALIDOS[lab]:
                    L.nao_identificados.append(lab)
                    L.avisos.append(f"{lab}: valor {v[1]} fora de uma coluna reconhecida (página {pag}).")
                    continue
                cod, valor = f"{lab}-{col}", numero(_VALOR.match(v[1]).group(1))
                if cod in L.projetos and L.projetos[cod] != valor:
                    L.avisos.append(f"{cod}: dois valores diferentes. Confira o original.")
                    L.projetos.pop(cod); L.nao_identificados.append(cod)
                    continue
                L.projetos[cod] = valor; L.paginas[cod] = pag
        # rótulo de padrão múltiplo fora de qualquer faixa de cabeçalho: não há como saber o padrão
        for f in fs:
            if not _ROTULO.match(f[1]):
                continue
            lab0 = canon(f[1])
            if not VALIDOS[lab0] and lab0 not in L.projetos:
                direita = sorted([v for v in fs if _VALOR.match(v[1]) and _mesma_linha(v[3], f[3]) and v[2] > f[2]], key=lambda v: v[2])
                if direita:
                    L.projetos[lab0] = numero(_VALOR.match(direita[0][1]).group(1)); L.paginas[lab0] = pag
                continue
            if VALIDOS[canon(f[1])] and not any(
                    (faixas[i + 1][0][2] if i + 1 < len(faixas) else -1e9) < f[3] < faixas[i][0][2] for i in range(len(faixas))):
                L.nao_identificados.append(canon(f[1]))
                L.avisos.append(f"{canon(f[1])}: sem cabeçalho de coluna BAIXO/NORMAL/ALTO acima (página {pag}).")
    L.nao_identificados = sorted(set(L.nao_identificados) - {c.split("-")[0] for c in L.projetos if "-" in c})
    return L


# ---- PDF por layout de texto (fallback quando o PDF não entrega coordenadas) ------------------------------------
_CAB_LAYOUT = re.compile(r"PADR[ÃA]O\s+(BAIXO|NORMAL|ALTO)", re.I)
_PAR_LAYOUT = re.compile(r"(?<![A-Z0-9])(R\s{0,4}-?\s{0,2}16|R\s{0,4}-?\s{0,2}1|R\s{0,4}-?\s{0,2}8|PP\s{0,4}-?\s{0,2}4|PIS|RP\s{0,4}-?\s{0,2}1Q|CAL\s{0,4}-?\s{0,2}8|CSL\s{0,4}-?\s{0,2}16|CSL\s{0,4}-?\s{0,2}8|GI)"
                         r"[ \t]{1,40}(\d{1,2}\.\d{3},\d{2}|\d{3},\d{2})(?![0-9])", re.I)


_PALAVRAS_ESPACADAS = [re.compile(r"(?<![A-Za-z0-9])" + r"[ ]{0,2}".join(re.escape(c) for c in w) + r"(?![A-Za-z0-9])", re.I)
                       for w in ("BAIXO", "NORMAL", "ALTO", "PADRÃO", "CAL", "CSL", "PIS", "RP1Q")]


def _junta_letras(linha: str) -> str:
    """Alguns PDFs (Sinduscon-GO, mar/2026) saem com letras espaçadas: "PADRÃO A  L TO", "CA  L - 8", "RP1 Q".
    Junta só essas palavras conhecidas e completa com espaços no fim, para a linha manter o comprimento e as
    colunas continuarem na mesma posição."""
    for rx in _PALAVRAS_ESPACADAS:
        linha = rx.sub(lambda m: re.sub(r"[ ]", "", m.group(0)) + " " * m.group(0).count(" "), linha)
    return linha


def ler_layout_texto(paginas: list[str]) -> Leitura:
    """Lê o texto em modo `layout` (colunas preservadas por posição de caractere). Mesmas salvaguardas da leitura por
    coordenadas: o padrão vem do CABEÇALHO da coluna mais próxima, nunca da ordem dos preços, e valor longe demais de
    qualquer coluna não é usado. Dois valores diferentes para o mesmo projeto retiram o projeto da leitura."""
    L = Leitura()
    for pag, texto in enumerate(paginas, 1):
        colunas, passo = [], 1e9                       # [(coluna B/N/A, centro)]
        for linha in texto.split("\n"):
            linha = _junta_letras(linha)
            cab = [(COLUNAS[m.group(1).upper()], (m.start() + m.end()) / 2) for m in _CAB_LAYOUT.finditer(linha)]
            if len({c for c, _ in cab}) >= 2:
                colunas = sorted(cab, key=lambda c: c[1])
                passo = min(b[1] - a[1] for a, b in zip(colunas, colunas[1:]))
                continue
            pares = list(_PAR_LAYOUT.finditer(linha))
            if not pares:
                if len(" ".join(linha.split())) >= 60:   # texto corrido (espaços normalizados) encerra o bloco da tabela
                    colunas = []
                continue
            for m in pares:
                lab = canon(m.group(1))
                valor = numero(m.group(2))
                if not VALIDOS[lab]:
                    L.projetos.setdefault(lab, valor); L.paginas.setdefault(lab, pag)
                    continue
                if not colunas:
                    L.nao_identificados.append(lab)
                    L.avisos.append(f"{lab}: sem cabeçalho de coluna BAIXO/NORMAL/ALTO acima (página {pag}).")
                    continue
                centro = (m.start(1) + m.end(2)) / 2
                col, dist = min(((c, abs(centro - cx)) for c, cx in colunas), key=lambda p: p[1])
                if dist > 0.6 * passo or col not in VALIDOS[lab]:
                    L.nao_identificados.append(lab)
                    L.avisos.append(f"{lab}: valor {m.group(2)} fora de uma coluna reconhecida (página {pag}).")
                    continue
                cod = f"{lab}-{col}"
                if cod in L.projetos and L.projetos[cod] != valor:
                    L.avisos.append(f"{cod}: dois valores diferentes. Confira o original.")
                    L.projetos.pop(cod); L.nao_identificados.append(cod)
                    continue
                L.projetos[cod] = valor; L.paginas[cod] = pag
    L.nao_identificados = sorted(set(L.nao_identificados) - {c.split("-")[0] for c in L.projetos if "-" in c})
    return L


def ler_layout(dados: bytes, paginas: int = 4) -> Leitura:
    from pypdf import PdfReader
    return ler_layout_texto([pg.extract_text(extraction_mode="layout") or "" for pg in PdfReader(io.BytesIO(dados)).pages[:paginas]])


# ---- texto com sufixo explícito (R8-N 1.234,56) --------------------------------------------------------------

_EXPL = re.compile(r"(?<![A-Z0-9])(R\s?-?\s?16|R\s?-?\s?1|R\s?-?\s?8|PP\s?-?\s?4|PIS|RP1Q|CAL\s?-?\s?8|CSL\s?-?\s?16|CSL\s?-?\s?8|GI)"
                   r"(?:\s?-\s?([BNA])|\s?([BNA])(?=\s))?(?![0-9])[ \t]*[|:]?[ \t]*(?:R\$\s*)?(\d{1,2}\.\d{3},\d{2}|\d{3},\d{2})(?![0-9])")


def ler_texto_rotulado(texto: str) -> Leitura:
    """Só aceita rótulo com sufixo explícito (ou projeto de padrão único). Rótulo sem sufixo vira não identificado."""
    L = Leitura()
    for pag, trecho in enumerate(texto.split("\f"), 1):
        for m in _EXPL.finditer(trecho):
            lab, suf, valor = canon(m.group(1)), m.group(2) or m.group(3), numero(m.group(4))
            if not 300 <= valor <= 20000:
                continue
            if not VALIDOS[lab]:
                L.projetos.setdefault(lab, valor); L.paginas.setdefault(lab, pag)
            elif suf and suf in VALIDOS[lab]:
                cod = f"{lab}-{suf}"
                if cod in L.projetos and L.projetos[cod] != valor:
                    L.avisos.append(f"{cod}: dois valores diferentes. Confira o original.")
                    continue
                L.projetos.setdefault(cod, valor); L.paginas.setdefault(cod, pag)
            else:
                L.nao_identificados.append(lab)
    L.nao_identificados = sorted(set(L.nao_identificados) - {c.split("-")[0] for c in L.projetos if "-" in c})
    return L


def interpretar_pdf(dados: bytes, texto: str | None = None) -> Leitura:
    """Rótulos explícitos do texto + colunas por coordenada. Em conflito, o projeto sai da leitura."""
    a = ler_texto_rotulado(texto) if texto else Leitura()
    try:
        b = ler_colunas(fragmentos_pdf(dados))
    except Exception as exc:  # noqa: BLE001  PDF sem coordenadas utilizáveis
        b = Leitura(avisos=[f"Leitura por colunas indisponível: {type(exc).__name__}."])
    L = Leitura(projetos=dict(a.projetos), paginas=dict(a.paginas), avisos=a.avisos + b.avisos)
    for k, v in b.projetos.items():
        if k in L.projetos and L.projetos[k] != v:
            L.avisos.append(f"{k}: leituras divergentes ({L.projetos[k]} × {v}). Descartado.")
            L.projetos.pop(k)
        else:
            L.projetos.setdefault(k, v); L.paginas.setdefault(k, b.paginas.get(k))
    faltam = (set(a.nao_identificados) | set(b.nao_identificados)) - {c.split("-")[0] for c in L.projetos}
    # família inteira ausente (ex.: "CAL - 8" quebrado em fragmentos no PDF do Sinduscon-GO) também aciona o layout,
    # mas só se o texto do documento citar a família; nada é inventado.
    if texto:
        presentes = {canon(m.group(1)) for m in re.finditer(
            r"(?<![A-Za-z0-9])(R\s?-?\s?16|R\s?-?\s?1|R\s?-?\s?8|PP\s?-?\s?4|PIS|RP\s?-?\s?1Q|CAL\s?-?\s?8|CSL\s?-?\s?16|CSL\s?-?\s?8|GI)(?![A-Za-z0-9])",
            texto)}
        faltam |= presentes - {c.split("-")[0] for c in L.projetos}
    if faltam:
        # PDFs sem coordenadas utilizáveis (pypdf devolve 0,0): usa o texto em modo layout só para o que ficou sem padrão
        try:
            c = ler_layout(dados)
        except Exception as exc:  # noqa: BLE001
            c = Leitura(avisos=[f"Leitura por layout indisponível: {type(exc).__name__}."])
        achou = False
        for k, v in c.projetos.items():
            if k.split("-")[0] in faltam and k not in L.projetos:
                L.projetos[k] = v; L.paginas[k] = c.paginas.get(k); achou = True
        if achou:
            L.avisos = [x for x in L.avisos if x.split(":")[0] not in {k.split("-")[0] for k in L.projetos}]
            L.avisos.append("Padrões lidos pelo layout do texto (o PDF não traz coordenadas). Conferência humana obrigatória.")
        L.avisos += [x for x in c.avisos if x.split(":")[0] in faltam and x not in L.avisos]
        faltam -= {k.split("-")[0] for k in L.projetos}
    L.nao_identificados = sorted(faltam)
    return L


# ---- HTML (BeautifulSoup) e XLSX (leitor próprio, sem openpyxl) ---------------------------------------------------

def interpretar_html(html: str) -> Leitura:
    """Tabelas HTML com cabeçalho BAIXO/NORMAL/ALTO na mesma tabela. Linha: rótulo e valores por coluna de <th>."""
    from bs4 import BeautifulSoup
    L = Leitura()
    for tab in BeautifulSoup(html, "lxml").find_all("table"):
        linhas = [[c.get_text(" ", strip=True) for c in tr.find_all(["th", "td"])] for tr in tab.find_all("tr")]
        cab = next((l for l in linhas if sum(bool(re.search(r"BAIXO|NORMAL|ALTO", c, re.I)) for c in l) >= 2), None)
        if not cab:
            continue
        cols = {i: COLUNAS[re.search(r"BAIXO|NORMAL|ALTO", c, re.I).group(0).upper()]
                for i, c in enumerate(cab) if re.search(r"BAIXO|NORMAL|ALTO", c, re.I)}
        for l in linhas:
            if not l or not _ROTULO.match(l[0].strip()):
                continue
            lab = canon(l[0])
            for i, c in enumerate(l[1:], 1):
                m = _VALOR.match(c.strip())
                if not m:
                    continue
                if not VALIDOS[lab]:
                    L.projetos.setdefault(lab, numero(m.group(1)))
                elif i in cols and cols[i] in VALIDOS[lab]:
                    L.projetos.setdefault(f"{lab}-{cols[i]}", numero(m.group(1)))
                else:
                    L.nao_identificados.append(lab)
    L.nao_identificados = sorted(set(L.nao_identificados) - {c.split("-")[0] for c in L.projetos})
    return L


def interpretar_xlsx(dados: bytes) -> Leitura:
    """Primeira planilha: procura uma linha com BAIXO/NORMAL/ALTO e lê as linhas de rótulo abaixo dela."""
    from lxml import etree as ET
    z = zipfile.ZipFile(io.BytesIO(dados))
    if sum(i.file_size for i in z.infolist()) > 60 * 1024**2:
        raise ValueError("XLSX expandido muito grande.")
    ns = "{*}"
    textos = []
    if "xl/sharedStrings.xml" in z.namelist():
        textos = ["".join(si.itertext()) for si in ET.fromstring(z.read("xl/sharedStrings.xml"), ET.XMLParser(resolve_entities=False, no_network=True))]
    nome = sorted(n for n in z.namelist() if re.fullmatch(r"xl/worksheets/sheet\d+\.xml", n))[0]
    linhas = []
    for row in ET.fromstring(z.read(nome), ET.XMLParser(resolve_entities=False, no_network=True)).iter(f"{ns}row"):
        d = {}
        for c in row:
            v = c.findtext(f"{ns}v")
            if v is None:
                continue
            col = re.match(r"[A-Z]+", c.get("r", "")).group(0)
            d[col] = textos[int(v)] if c.get("t") == "s" else v
        linhas.append(d)
    L, cols = Leitura(), {}
    for d in linhas:
        achados = {k: COLUNAS[re.search(r"BAIXO|NORMAL|ALTO", v, re.I).group(0).upper()] for k, v in d.items()
                   if re.search(r"BAIXO|NORMAL|ALTO", str(v), re.I)}
        if len(achados) >= 2:
            cols = achados
            continue
        rot = next((v for v in d.values() if _ROTULO.match(str(v).strip())), None)
        if rot and cols:
            lab = canon(rot)
            for k, v in d.items():
                try:
                    valor = float(v)
                except (TypeError, ValueError):
                    continue
                if not 300 <= valor <= 20000:
                    continue
                if not VALIDOS[lab]:
                    L.projetos.setdefault(lab, round(valor, 2))
                elif k in cols and cols[k] in VALIDOS[lab]:
                    L.projetos.setdefault(f"{lab}-{cols[k]}", round(valor, 2))
    return L


# ---- interface de adaptador ---------------------------------------------------------------------------------------

class AdaptadorCUB:
    """Contrato: `buscar(uf, competencia) -> BoletimCUB`. Subclasses só dizem onde está o documento e em que formato."""
    uf: str = ""
    entidade: str = ""
    formato: str = "pdf"           # pdf | html | xlsx
    fonte: str = ""                # página oficial onde o boletim é publicado
    regime: str = "Sem desoneração"

    async def localizar(self, client, competencia: str) -> str:
        """Devolve a URL do boletim da competência. Subclasses implementam."""
        raise NotImplementedError

    def auditar(self, texto: str, competencia: str):
        from app import cub
        if cub.ler_mes(texto) != competencia:
            raise ValueError("Competência ausente ou divergente no documento recebido.")
        if re.search(r"com\s+desonera|desonerado", texto, re.I) and not re.search(r"sem\s+desonera", texto, re.I):
            raise ValueError("Regime divergente: o documento é desonerado.")
        if self.entidade and self.entidade.lower() not in texto.lower():
            raise ValueError("Entidade divergente no documento.")

    def interpretar(self, dados: bytes, competencia: str, url: str = "") -> BoletimCUB:
        from app import cub
        if self.formato == "pdf":
            texto = cub.pdf_texto(dados)
            self.auditar(texto, competencia)
            leitura = interpretar_pdf(dados, texto)
        elif self.formato == "html":
            texto = dados.decode("utf-8", "replace")
            self.auditar(re.sub(r"<[^>]+>", " ", texto), competencia)
            leitura = interpretar_html(texto)
        else:
            leitura = interpretar_xlsx(dados)
        if not leitura.projetos:
            raise ValueError("Nenhum projeto com rótulo identificado. Confira o boletim original.")
        return BoletimCUB(uf=self.uf, competencia=competencia, regime=self.regime, entidade=self.entidade, url=url,
                          sha256=hashlib.sha256(dados).hexdigest(), obtido=datetime.now(timezone.utc).isoformat(),
                          projetos=leitura.projetos, paginas=leitura.paginas, nao_identificados=leitura.nao_identificados,
                          avisos=leitura.avisos, formato=self.formato)

    async def buscar(self, uf: str, competencia: str, client=None) -> BoletimCUB:
        import httpx
        if uf != self.uf:
            raise ValueError("UF diferente da do adaptador.")
        if not re.fullmatch(r"20\d\d-(0[1-9]|1[0-2])", competencia):
            raise ValueError("Use competência AAAA-MM.")
        dono = client is None
        client = client or httpx.AsyncClient(timeout=25, follow_redirects=False)
        try:
            url = await self.localizar(client, competencia)
            r = await client.get(url)
            if r.status_code != 200:
                raise LookupError(f"Boletim {uf} {competencia}: HTTP {r.status_code}.")
            if len(r.content) > 8 * 1024**2:
                raise ValueError("Boletim acima de 8 MiB.")
            return self.interpretar(r.content, competencia, url)
        finally:
            if dono:
                await client.aclose()


class AdaptadorPorModelo(AdaptadorCUB):
    """Fontes cujo endereço segue um modelo previsível com {ano}, {mes} (AAAA, MM) e {mes3} (JAN…DEZ)."""

    def __init__(self, uf, entidade, fonte, modelo, formato="pdf"):
        self.uf, self.entidade, self.fonte, self.modelo, self.formato = uf, entidade, fonte, modelo, formato

    async def localizar(self, client, competencia):
        ano, mes = competencia.split("-")
        mes3 = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"][int(mes) - 1]
        return self.modelo.format(ano=ano, mes=mes, mes3=mes3, aa=ano[2:])


class AdaptadorPorPagina(AdaptadorCUB):
    """Lê a página de listagem do Sinduscon e escolhe o PDF da competência pelo NOME do arquivo.
    `casa(nome, ano, mes)` decide se o arquivo é o boletim normal (sem desoneração e sem composição) da competência."""
    tipo = "página"

    extensoes = ("pdf",)
    excluir = r"deson|composi"

    def __init__(self, uf, entidade, pagina, casa, formato="pdf"):
        self.uf, self.entidade, self.fonte, self.casa, self.formato = uf, entidade, pagina, casa, formato

    async def localizar(self, client, competencia):
        from urllib.parse import unquote, urljoin, urlparse
        r = await client.get(self.fonte)
        if r.status_code != 200:
            raise LookupError(f"Página do {self.entidade}: HTTP {r.status_code}.")
        ano, mes = competencia.split("-")
        achados = []
        ext = "|".join(self.extensoes)
        for h in re.findall(rf"""href\s*=\s*["']([^"']+\.(?:{ext}))(?:\?[^"']*)?["']""", r.text, re.I):
            u = urljoin(self.fonte, h)
            nome = unquote(urlparse(u).path.rsplit("/", 1)[-1])
            if urlparse(u).scheme == "https" and not (self.excluir and re.search(self.excluir, nome, re.I)) and self.casa(nome, ano, int(mes)):
                achados.append(u)
        achados = sorted(set(achados))
        if not achados:
            raise LookupError(f"{self.entidade}: boletim de {competencia} não está na página de listagem.")
        if len(achados) > 1:
            raise ValueError(f"{self.entidade}: mais de um arquivo para {competencia}. Escolha manualmente: {achados}")
        return achados[0]


_MES_PT3 = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]


_MES_PT_EXT = ["Janeiro", "Fevereiro", "Mar[cç]o", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro",
               "Novembro", "Dezembro"]


def casa_ba(nome, ano, mes):
    """Sinduscon-BA: CUB-Nov-2026.pdf, CUB-Out-2026-1.pdf (reenvio do WordPress) ou CUB-Outubro-2025.pdf (sem
    desoneração). Desonerado e Composição já foram excluídos pelo nome; a competência é conferida no PDF."""
    return re.fullmatch(rf"CUB-(?:{_MES_PT3[mes - 1]}|{_MES_PT_EXT[mes - 1]})-{ano}(?:-\d)?\.pdf", nome, re.I) is not None


def casa_pr(nome, ano, mes):
    """Sinduscon-PR: 2026-10-Tabela-CUB.pdf, 2026-8-Tabela-CUB-m2.pdf (mês com ou sem zero) ou, nos arquivos migrados
    de jan a jun/2026, f280-abril-2026-sem-desoneracao.pdf (prefixo hexadecimal de 4 dígitos)."""
    return (re.fullmatch(rf"{ano}-0?{mes}-Tabela-CUB(?:-m2)?\.pdf", nome, re.I) is not None or
            re.fullmatch(rf"[0-9a-f]{{4}}-{_MES_PT[mes - 1]}-{ano}-sem-desoneracao\.pdf", nome, re.I) is not None)


_MES_PT = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro",
           "novembro", "dezembro"]


class AdaptadorMG(AdaptadorCUB):
    """Sinduscon-MG: o PDF fica em wp-content/uploads/AAAA/MM/ com AAAA/MM do mês SEGUINTE à competência e nome
    tabela_cub_<mês por extenso>_AAAA.pdf (padrão visto em 2024 e 2025 por pesquisa; sem fixture real ainda).
    Março é tentado com e sem cedilha, pois o nome real não foi confirmado."""
    uf, entidade, formato = "MG", "Sinduscon-MG", "pdf"
    fonte = "https://sinduscon-mg.org.br/"
    tipo = "modelo"
    BASE = "https://sinduscon-mg.org.br/wp-content/uploads/{pa}/{pm:02d}/tabela_cub_{nome}_{ano}.pdf"

    def candidatas(self, competencia):
        ano, mes = competencia.split("-")
        a, m = int(ano), int(mes)
        pa, pm = (a + 1, 1) if m == 12 else (a, m + 1)
        nomes = [_MES_PT[m - 1]] + (["março"] if m == 3 else [])
        return [self.BASE.format(pa=pa, pm=pm, nome=n, ano=ano) for n in nomes]

    async def localizar(self, client, competencia):
        for u in self.candidatas(competencia):
            r = await client.get(u)
            if r.status_code == 200:
                return u
        raise LookupError(f"Sinduscon-MG: boletim de {competencia} não encontrado no endereço previsto.")


def casa_sp(nome, ano, mes):
    """Sinduscon-SP (página /servicos/cub/): sem nome conhecido, aceita arquivo que traga o ano e o mês (número ou
    nome) e rejeita desonerado/composição. Se mais de um casar, o adaptador pede escolha manual."""
    n = unicodedata_ascii(nome).lower()
    if not re.search(rf"(?<!\d){ano}(?!\d)", n):
        return False
    por_nome = _MES_PT[mes - 1] in n
    por_num = re.search(rf"(?<!\d)0?{mes}(?!\d)", n.replace(str(ano), " ")) is not None
    return por_nome or por_num


def unicodedata_ascii(t):
    import unicodedata
    return unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode()


def casa_ce(nome, ano, mes):
    """Sinduscon-CE: nomes irregulares (cubjan26.zip, cub_fev2026.zip, maio2026.zip, 2026-11-Tabela-...zip,
    cub042024.zip). Aceita o ano (AAAA ou AA colado ao mês) e o mês (número, abreviação ou nome).
    A competência é conferida de novo DENTRO do PDF, então um nome ambíguo nunca vira valor errado."""
    n = unicodedata_ascii(nome).lower()
    aa = ano[2:]
    m3, mn = _MES_PT3[mes - 1].lower(), _MES_PT[mes - 1]
    padroes = [rf"^{ano}-0?{mes}-", rf"(?:{m3}|{mn})_?(?:{ano}|{aa})(?!\d)", rf"cub_?0?{mes}_?{ano}(?!\d)",
               rf"^re?cub{mn}{aa}\.", rf"^{mn}{ano}\."]
    return any(re.search(p, n) for p in padroes)


class AdaptadorCE(AdaptadorPorPagina):
    """Sinduscon-CE publica cada mês num ZIP. Lê o ZIP na memória (sem gravar em disco) e escolhe o PDF da tabela
    normal: nome com 'tabela' e sem 'deson'; se houver um único PDF, usa esse; se houver dúvida, pede escolha."""
    extensoes = ("zip",)
    excluir = ""
    LIMITE_ZIP = 16 * 1024**2

    def __init__(self):
        super().__init__("CE", "Sinduscon-CE", FONTES_OFICIAIS["CE"], casa_ce)

    @staticmethod
    def pdf_do_zip(dados: bytes) -> bytes:
        """Escolhe a tabela normal (sem desoneração) pelo CONTEÚDO. Em 15/12/2026 o ZIP de nov/2026 trazia duas
        'Tabela-CUB-m2-variacao-percentual': a de nome com ' (1)' era a desonerada, e o nome não dizia isso.
        Também há arquivos '.html' dentro do ZIP e relatórios de composição, que são ignorados."""
        import io, zipfile
        from app import cub
        with zipfile.ZipFile(io.BytesIO(dados)) as z:
            pdfs = [i for i in z.infolist() if i.filename.lower().endswith(".pdf") and not i.is_dir()]
            if any(i.file_size > 8 * 1024**2 for i in pdfs):
                raise ValueError("PDF dentro do ZIP acima de 8 MiB.")
            tabelas = []
            for i in pdfs:
                nome = i.filename.lower()
                if "deson" in nome or "composi" in nome or "tabela" not in nome:
                    continue
                conteudo = z.read(i)
                if conteudo[:4] != b"%PDF":
                    continue
                texto = cub.pdf_texto(conteudo)
                if re.search(r"desonerad", texto, re.I) and not re.search(r"sem\s+desonera", texto, re.I):
                    continue
                tabelas.append((i.filename, conteudo))
            if len(tabelas) != 1:
                raise ValueError(f"ZIP do Sinduscon-CE com {len(tabelas)} tabelas sem desoneração entre {len(pdfs)} PDFs; "
                                 f"escolha manualmente: {[i.filename for i in pdfs]}")
            return tabelas[0][1]

    def interpretar(self, dados: bytes, competencia: str, url: str = "") -> BoletimCUB:
        import hashlib
        if len(dados) > self.LIMITE_ZIP:
            raise ValueError("ZIP acima de 16 MiB.")
        b = super().interpretar(self.pdf_do_zip(dados) if dados[:2] == b"PK" else dados, competencia, url)
        b.sha256 = hashlib.sha256(dados).hexdigest()   # o hash é do arquivo baixado (o ZIP), não do PDF interno
        return b


_MES_SLUG = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro",
             "novembro", "dezembro"]


class AdaptadorSP(AdaptadorCUB):
    """Sinduscon-SP publica o 'Boletim Econômico' mensal, com a tabela do CUB por projeto-padrão, numa página de
    download por competência e regime: /download/boletim-economico-{mês}-{ano}-sem-desoneracao/. O PDF vem de um link
    com token gerado pela própria página, então primeiro lemos a página.
    O PDF 'sem desoneração' NÃO declara o regime no texto (o desonerado traz '(desonerado)' no título). O regime é
    provado pela página escolhida e pela ausência do marcador; o aviso fica registrado no boletim."""
    uf, entidade, formato, tipo = "SP", "", "pdf", "página de download"
    fonte = "https://sindusconsp.com.br/servicos/cub/"
    BASE = "https://sindusconsp.com.br/download/boletim-economico-{mes}-{ano}-sem-desoneracao/"

    async def localizar(self, client, competencia):
        import html as _h
        ano, mes = competencia.split("-")
        pagina = self.BASE.format(mes=_MES_SLUG[int(mes) - 1], ano=ano)
        r = await client.get(pagina)
        if r.status_code == 404:
            raise LookupError(f"Sinduscon-SP: boletim de {competencia} (sem desoneração) não encontrado.")
        if r.status_code != 200:
            raise LookupError(f"Sinduscon-SP: página do boletim com HTTP {r.status_code}.")
        links = [_h.unescape(h) for h in re.findall(r"""href\s*=\s*["'](https://sindusconsp\.com\.br/download/[^"']*wpdmdl=[^"']+)["']""", r.text)]
        # a página repete o MESMO arquivo em dois links (genérico e com filename); arquivos diferentes = ambíguo
        por_arquivo = {}
        for h in dict.fromkeys(links):
            por_arquivo.setdefault(re.search(r"wpdmdl=(\d+)", h).group(1), []).append(h)
        if len(por_arquivo) != 1:
            raise ValueError(f"Sinduscon-SP: {len(por_arquivo)} arquivos na página de {competencia}. Escolha manualmente: {pagina}")
        cand = next(iter(por_arquivo.values()))
        return next((h for h in cand if "filename=" in h), cand[0])

    def auditar(self, texto: str, competencia: str):
        from app import cub
        if cub.ler_mes(texto) != competencia:
            raise ValueError("Competência ausente ou divergente no documento recebido.")
        if re.search(r"desonerad", texto, re.I) and not re.search(r"sem\s+desonera", texto, re.I):
            raise ValueError("Regime divergente: o documento do Sinduscon-SP é o desonerado.")

    def interpretar(self, dados, competencia, url=""):
        b = super().interpretar(dados, competencia, url)
        b.entidade = "Sinduscon-SP"
        b.avisos.append("Regime sem desoneração provado pela página de origem e pela ausência do marcador '(desonerado)': "
                        "o texto do PDF não declara o regime.")
        return b


class AdaptadorCBIC(AdaptadorCUB):
    """Portal nacional da CBIC (cub.org.br): formulário por UF e competência que devolve o PDF do Sinduscon."""
    formato = "pdf"
    tipo = "CBIC"
    fonte = "https://www.cub.org.br/cub-m2-estadual/"

    def __init__(self, uf):
        self.uf, self.entidade = uf, f"Sinduscon-{uf}"

    async def buscar(self, uf, competencia, client=None):
        import httpx
        from app import cub
        dono = client is None
        client = client or httpx.AsyncClient(timeout=25, follow_redirects=False)
        try:
            r = await cub._cbic(client, uf, lambda _: None, competencia=competencia)
        finally:
            if dono:
                await client.aclose()
        if not r:
            raise LookupError("O portal da CBIC não reconheceu a consulta.")
        return BoletimCUB(uf=uf, competencia=competencia, regime=r.get("regime", self.regime), entidade=r.get("fonte", self.entidade),
                          url=r.get("url", ""), sha256=r.get("sha256", ""), obtido=r.get("obtido", ""), projetos=r["projetos"],
                          paginas=r.get("paginas", {}), nao_identificados=r.get("nao_identificados", []), avisos=r.get("avisos", []))


# ---- registro das 27 UFs -------------------------------------------------------------------------------------------

REGISTRO: dict[str, AdaptadorCUB] = {}


def registrar(adaptador: AdaptadorCUB):
    if adaptador.uf not in UFS:
        raise ValueError("UF inválida.")
    REGISTRO[adaptador.uf] = adaptador
    return adaptador


# Fontes oficiais já identificadas (página onde o Sinduscon publica). Nenhum endereço de arquivo é inventado:
# onde o nome do arquivo não segue modelo conhecido não há adaptador e a UF aparece como "não coberta".
FONTES_OFICIAIS = {
    "PE": "https://www.sindusconpe.com.br/cub",
    "AL": "https://sinduscon.fiea.com.br",
    "PR": "https://sindusconpr.com.br/tabela-completa-370-p",
    "BA": "https://sinduscon-ba.com.br/cub/",
    "CE": "https://sindusconce.com.br/cub/",
    "GO": "https://www.sinduscongoias.com.br/cub-custo-unitario-basico",
    "SP": "https://sindusconsp.com.br/servicos/cub/",
    "MG": "https://sinduscon-mg.org.br/",
    # SE: endereço citado pela Anoreg-SE (orientação técnica 01/2021); não respondeu em 15/12/2026, sem adaptador próprio.
    "SE": "http://www.sinduscon-se.com.br/sinduscon/interna.wsp?tmp_page=downloadpadrao_ano&tmp_secao=12",
}
# Fonte nacional de apoio, que republica as tabelas dos Sinduscons: CBIC (cub.org.br).


def status_ufs(testadas: set | None = None) -> list[dict]:
    """Uma linha por UF para o VALIDACAO_CUB.md. `testadas`: UFs com fixture real e teste."""
    testadas = testadas or set()
    linhas = []
    for uf in UFS:
        ad = REGISTRO.get(uf)
        linhas.append(dict(uf=uf, fonte_oficial=FONTES_OFICIAIS.get(uf), formato=ad.formato if ad else None,
                           adaptador=bool(ad), tipo=getattr(ad, "tipo", None), testado=uf in testadas))
    return linhas


def casa_go(nome, ano, mes):
    """Sinduscon-GO: cub-novembro-2026.pdf (mês por extenso, sem acento). A página só lista a tabela normal."""
    return re.fullmatch(rf"cub-{_MES_PT[mes - 1]}-{ano}\.pdf", nome, re.I) is not None


class AdaptadorGO(AdaptadorPorPagina):
    """O PDF do Sinduscon-GO não escreve o nome da entidade, só o endereço do site no rodapé: é isso que se confere."""

    def __init__(self):
        super().__init__("GO", "Sinduscon-GO", "https://www.sinduscongoias.com.br/cub-custo-unitario-basico", casa_go)

    def auditar(self, texto, competencia):
        if "sinduscongoias.com.br" not in texto.lower():
            raise ValueError("Entidade divergente no documento (rodapé sinduscongoias.com.br ausente).")
        ent, self.entidade = self.entidade, ""
        try:
            super().auditar(texto, competencia)
        finally:
            self.entidade = ent


class AdaptadorPR(AdaptadorCUB):
    """Sinduscon-PR: a página /economia/cub-pr/ mostra só o mês mais recente e carrega os outros por fragmentos
    /cubpr/<id>/?ajax=true (um por mês, ids sem relação com o mês). O adaptador procura o arquivo da competência
    primeiro na página e depois nos fragmentos, do mais novo ao mais antigo, até 30 consultas. O nome do arquivo
    (2026-10-Tabela-CUB.pdf ou 2026-9-Tabela-CUB-m2.pdf) é só pista: a competência é conferida no PDF."""
    uf, entidade, formato = "PR", "Sinduscon-PR", "pdf"
    fonte = "https://sindusconpr.com.br/economia/cub-pr/"
    tipo = "página"
    MAX_FRAGMENTOS = 30

    def _achar(self, html, ano, mes):
        achados = set()
        for h in re.findall(r"""href\s*=\s*["'](https://sindusconpr\.com\.br/wp-content/uploads/[^"']+\.pdf)["']""", html, re.I):
            nome = h.rsplit("/", 1)[-1]
            if not re.search(r"(?<!sem-)deson|composi|relatorio", nome, re.I) and casa_pr(nome, ano, mes):
                achados.add(h)
        if len(achados) > 1:
            raise ValueError(f"Sinduscon-PR: mais de um arquivo para {ano}-{mes:02d}: {sorted(achados)}")
        return next(iter(achados), None)

    async def localizar(self, client, competencia):
        ano, mes = competencia.split("-")
        r = await client.get(self.fonte)
        if r.status_code != 200:
            raise LookupError(f"Página do Sinduscon-PR: HTTP {r.status_code}.")
        u = self._achar(r.text, ano, int(mes))
        if u:
            return u
        ids = sorted({int(i) for i in re.findall(r'data-url="https://sindusconpr\.com\.br/cubpr/(\d+)/\?ajax=true"', r.text)}, reverse=True)
        for i in ids[: self.MAX_FRAGMENTOS]:
            f = await client.get(f"https://sindusconpr.com.br/cubpr/{i}/?ajax=true")
            if f.status_code == 200:
                u = self._achar(f.text, ano, int(mes))
                if u:
                    return u
        raise LookupError(f"Sinduscon-PR: boletim de {competencia} não encontrado na página nem em {min(len(ids), self.MAX_FRAGMENTOS)} fragmentos.")


class AdaptadorPE(AdaptadorCUB):
    """Sinduscon-PE: /cub/download/<id>/cubSemDeson, com id sequencial (dez/2025 = 90, jan/2026 = 91, ... nov/2026 = 101,
    medido em 15/12/2026). O id só é a PISTA: a competência é sempre conferida no texto do PDF (auditar), então um
    id que mude de ritmo falha em vez de entregar o mês errado."""
    uf, entidade, formato = "PE", "Sinduscon-PE", "pdf"
    fonte = "https://www.sindusconpe.com.br/cub"
    BASE = "https://www.sindusconpe.com.br/cub/download/{id}/cubSemDeson"
    ID_DEZ_2025 = 90

    def id_do_mes(self, competencia):
        ano, mes = (int(x) for x in competencia.split("-"))
        n = (ano - 2025) * 12 + mes - 12
        if n < 0:
            raise LookupError("Sinduscon-PE: ids conhecidos só a partir de 2025-12.")
        return self.ID_DEZ_2025 + n

    async def localizar(self, client, competencia):
        return self.BASE.format(id=self.id_do_mes(competencia))


def registrar_padrao():
    from app import cub
    for uf in sorted(cub.CBIC_UFS - {"PE"}):
        registrar(AdaptadorCBIC(uf))
    registrar(AdaptadorPE())
    registrar(AdaptadorGO())
    # fontes próprias com nome de arquivo conhecido (a página lista, o adaptador escolhe pelo nome)
    registrar(AdaptadorPorPagina("BA", "Sinduscon-BA", FONTES_OFICIAIS["BA"], casa_ba))
    registrar(AdaptadorPR())
    registrar(AdaptadorMG())
    registrar(AdaptadorCE())
    registrar(AdaptadorSP())


registrar_padrao()
