"""Gera a base ouro DERIVADA da busca de composições (P03).

Cada par é (consulta, unidade, código esperado). O código esperado é real: vem da aba CSD do ZIP oficial.
A CONSULTA é derivada por regras determinísticas (abreviar, errar uma letra, trocar a ordem das cláusulas, tirar o sufixo AF_).
Não é rotulagem humana: mede robustez do motor a variações de escrita, não o desempenho de produção.
Uso: PYTHONPATH=. python scripts/base_ouro_busca.py ZIP 2026-11 PE saida_pares.json saida_refs.json
"""
import hashlib, json, random, re, sys, unicodedata
from app import sinapi_caixa as s

ABREV = {"concreto": "conc.", "alvenaria": "alv.", "argamassa": "arg.", "porcelanato": "porcel.", "pintura": "pint.",
         "acrílica": "acr.", "espessura": "esp.", "interna": "int.", "externa": "ext.", "assentamento": "assent.",
         "cerâmico": "ceram.", "cerâmica": "ceram."}
N_POR_ESTILO = 85
SEMENTE = 5101


def sem_af(t):
    return re.sub(r"\s*AF_\d{2}/\d{4}(?:_[A-Z]+)?\.?\s*$", "", t).strip(" .")


def norm(t):
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", t).strip()


def abreviar(t):
    return " ".join(ABREV.get(w.lower(), w) for w in t.split())


def digitar(t, rng):
    ws = t.split()
    cand = [i for i, w in enumerate(ws) if re.fullmatch(r"[A-Za-zÀ-ú]{6,}", w)]
    if not cand:
        return None
    i = rng.choice(cand); w = list(ws[i]); k = rng.randrange(1, len(w) - 2)
    w[k], w[k + 1] = w[k + 1], w[k]
    ws[i] = "".join(w)
    return " ".join(ws)


def trocar_ordem(t, rng):
    cl = [c.strip() for c in re.split(r",\s+", t) if c.strip()]  # vírgula decimal (1,5) não separa cláusulas
    if len(cl) < 3:
        return None
    r = cl[:]; rng.shuffle(r)
    return None if r == cl else ", ".join(r)


def curta(t, rng):
    """Atalho de quem pede à mão: primeira cláusula + os números e unidades que aparecem no resto."""
    cl = re.split(r",\s+", t)
    if len(cl) < 2:
        return None
    resto = re.findall(r"\d+(?:,\d+)?\s?(?:MPA|MM|CM|M2|M3|M|KG|L|KV|V|W|HP|MPa)?\b", ", ".join(cl[1:]))
    q = (cl[0] + " " + " ".join(x.strip() for x in resto[:3])).strip()
    return q if q != t and len(q.split()) >= 3 else None


ESTILOS = {"curta": curta, "abreviada": lambda t, r: (abreviar(t) if abreviar(t) != t else None),
           "digitacao": digitar, "ordem_livre": trocar_ordem, "sem_sufixo": lambda t, r: t}


def main(zipp, mes, uf, pares_out, refs_out):
    dados = open(zipp, "rb").read()
    refs = s.extract(dados, mes, uf, "SD", "C")
    por_norm = {}
    for c, d, u, g, p, _ in refs:
        por_norm.setdefault((norm(sem_af(d)), u), []).append(c)
    rng = random.Random(SEMENTE)
    ordem = sorted(refs, key=lambda r: r[0]); rng.shuffle(ordem)
    pares, usados = [], set()
    for estilo, fn in ESTILOS.items():
        n = 0
        for c, d, u, g, p, _ in ordem:
            if n >= N_POR_ESTILO: break
            if c in usados or len(por_norm[(norm(sem_af(d)), u)]) > 1 or p is None:
                continue
            q = fn(sem_af(d), rng)
            if not q: continue
            usados.add(c); n += 1
            pares.append(dict(consulta=q, unidade=u, esperado=c, estilo=estilo, grupo=g))
    meta = dict(fonte="CAIXA SINAPI, aba CSD (composição sem desoneração)", competencia=mes, uf=uf,
                zip_sha256=hashlib.sha256(dados).hexdigest(), semente=SEMENTE, rotulagem="derivada por regras, não humana",
                observacao="Mede robustez a variações de escrita. Não mede desempenho de produção nem substitui conferência de escopo.")
    json.dump(dict(meta=meta, pares=pares), open(pares_out, "w"), ensure_ascii=False, indent=1)
    json.dump([[c, d, u, g, p] for c, d, u, g, p, _ in refs], open(refs_out, "w"), ensure_ascii=False)
    print(len(pares), "pares;", {e: sum(p["estilo"] == e for p in pares) for e in ESTILOS})


if __name__ == "__main__":
    main(*sys.argv[1:6])
