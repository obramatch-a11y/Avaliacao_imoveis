"""Junta arquivos "Exportar pares confirmados" do Orça (om-busca-pares) numa base humana de busca (P03).

Uso: python -I scripts/base_humana_busca.py pares1.json pares2.json ... --saida tests/fixtures/busca_humana.json

Regras (as mesmas da coleta do PNCP, para não medir a busca contra o próprio texto da CAIXA):
- descarta consulta que é o texto oficial (igual, cortado ou com as 5 primeiras palavras iguais);
- descarta consulta curta (menos de 2 palavras) e duplicada (mesmo código e mesma consulta normalizada);
- o mesmo texto confirmado com códigos diferentes por pessoas diferentes fica fora e é listado como conflito;
- guarda os refinos ("Detalhar o serviço") à parte: a consulta medida é a descrição original do usuário.
"""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.pncp_coleta_anexos import norm, trecho_do_oficial  # noqa: E402


def chave_texto(t):
    return " ".join(re.findall(r"[a-z0-9]+", norm(t)))


def juntar(docs):
    aceitos, desc, por_texto = {}, {"nao_e_arquivo_de_pares": 0, "texto_oficial": 0, "curta": 0, "duplicada": 0}, {}
    for d in docs:
        if not isinstance(d, dict) or d.get("tipo") != "om-busca-pares" or not isinstance(d.get("pares"), list):
            desc["nao_e_arquivo_de_pares"] += 1
            continue
        for p in d["pares"]:
            q, cod = str(p.get("consulta", "")).strip(), str(p.get("esperado", "")).strip()
            if not q or not cod:
                continue
            if len(chave_texto(q).split()) < 2:
                desc["curta"] += 1
                continue
            if p.get("descricao_oficial") and trecho_do_oficial(q, p["descricao_oficial"]):
                desc["texto_oficial"] += 1
                continue
            chave = (cod, chave_texto(q))
            por_texto.setdefault(chave_texto(q), set()).add(cod)
            if chave in aceitos:
                desc["duplicada"] += 1
                continue
            aceitos[chave] = dict(consulta=q, unidade=p.get("unidade", ""), esperado=cod, refinos=p.get("refinos") or [],
                                  uf=d.get("uf"), competencia=d.get("competencia"), regime=d.get("regime"),
                                  equivalencia_declarada=p.get("equivalencia_declarada"), estilo="humana",
                                  sha256=hashlib.sha256(q.encode()).hexdigest())
    conflitos = {t: sorted(c) for t, c in por_texto.items() if len(c) > 1}
    pares = [p for (cod, t), p in aceitos.items() if t not in conflitos]
    desc["conflito_entre_confirmacoes"] = sum(1 for (cod, t) in aceitos if t in conflitos)
    return pares, desc, conflitos


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("arquivos", nargs="+")
    ap.add_argument("--saida", required=True)
    a = ap.parse_args()
    docs = []
    for f in a.arquivos:
        try:
            docs.append(json.loads(Path(f).read_text()))
        except (OSError, json.JSONDecodeError):
            docs.append(None)
    pares, desc, conflitos = juntar(docs)
    print(json.dumps(dict(pares=len(pares), descartes=desc, conflitos=len(conflitos)), ensure_ascii=False))
    if pares:
        Path(a.saida).write_text(json.dumps(dict(meta=dict(origem="confirmações humanas exportadas do Orça", arquivos=len(a.arquivos),
                                                           descartes=desc, conflitos=conflitos), pares=pares), ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
