"""Coleta de descrições HUMANAS de itens com código SINAPI, para a base de ouro da busca (P03).

Fonte: API pública de consulta do PNCP (https://pncp.gov.br/api/consulta). Este script NÃO é chamado pelo app.
Uso (em máquina com acesso à rede):
    python scripts/pncp_coleta_orcamentos.py --itens itens.jsonl --saida tests/fixtures/busca_humana.json
`itens.jsonl` tem uma linha por item já baixado dos orçamentos: {"codigo": "87878", "descricao": "...", "fonte": "url"}.
A parte de rede (listar contratações e baixar planilhas) fica a cargo de quem rodar; aqui só filtramos e gravamos.

Regras: descrição idêntica à do SINAPI (após normalizar) é descartada, pois não mede a busca; cada item guarda a URL
de origem e o SHA-256 do texto; código inexistente na base SINAPI informada é descartado, nunca corrigido.
"""
import argparse
import hashlib
import json
import re
import unicodedata
from pathlib import Path


def norm(t):
    t = unicodedata.normalize("NFKD", str(t)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def filtrar(itens, sinapi):
    """`sinapi`: {codigo: descricao_oficial}. Devolve (aceitos, descartes{motivo: n})."""
    aceitos, desc, vistos = [], {"codigo_inexistente": 0, "copia_literal": 0, "curta": 0, "duplicada": 0}, set()
    for it in itens:
        cod, txt = str(it.get("codigo", "")).strip(), str(it.get("descricao", "")).strip()
        if cod not in sinapi:
            desc["codigo_inexistente"] += 1
        elif len(norm(txt).split()) < 2:
            desc["curta"] += 1
        elif norm(txt) == norm(sinapi[cod]):
            desc["copia_literal"] += 1
        elif (cod, norm(txt)) in vistos:
            desc["duplicada"] += 1
        else:
            vistos.add((cod, norm(txt)))
            aceitos.append(dict(codigo=cod, consulta=txt, fonte=it.get("fonte", ""),
                                sha256=hashlib.sha256(txt.encode()).hexdigest()))
    return aceitos, desc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--itens", required=True)
    ap.add_argument("--sinapi", default="tests/fixtures/busca_ouro.json", help="JSON com as referências {codigo, descricao}")
    ap.add_argument("--saida", required=True)
    a = ap.parse_args()
    ref = json.loads(Path(a.sinapi).read_text())
    ref = ref.get("referencias", ref) if isinstance(ref, dict) else ref
    sinapi = {str(r["codigo"]): r.get("descricao") or r.get("ref", "") for r in ref}
    itens = [json.loads(l) for l in Path(a.itens).read_text().splitlines() if l.strip()]
    aceitos, desc = filtrar(itens, sinapi)
    Path(a.saida).write_text(json.dumps(dict(itens=aceitos, descartes=desc), ensure_ascii=False, indent=1))
    print(f"{len(aceitos)} aceitos; descartes: {desc}")


if __name__ == "__main__":
    main()
