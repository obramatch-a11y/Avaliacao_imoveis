"""Auditoria dos indicadores PNCP (pncp.json): vínculo contratação ↔ serviços SINAPI e coerência das contagens.

Uso: python -m scripts.auditar_pncp CAMINHO/pncp.json [--json]
Só lê. Não infere código de contratação antiga: onde o vínculo falta, informa que falta.
"""
from __future__ import annotations

import json
import sys
from collections import Counter, defaultdict
from pathlib import Path


def auditar(base: dict) -> dict:
    compras, codigos = base.get("compras", {}), base.get("codigos", {})
    com = {k: v for k, v in compras.items() if v.get("servicos") is not None}
    sem = {k: v for k, v in compras.items() if v.get("servicos") is None}
    erros: list[str] = []

    for cid, c in com.items():
        s = c["servicos"]
        if c.get("codigos") != len(s):
            erros.append(f"{cid}: contagem {c.get('codigos')} difere da lista ({len(s)})")
        if len(set(s)) != len(s) or list(s) != sorted(s):
            erros.append(f"{cid}: lista de serviços repetida ou fora de ordem")
        for cod in s:
            if cod not in codigos:
                erros.append(f"{cid}: código {cod} ausente do catálogo agregado")
    for cid, c in sem.items():
        if not isinstance(c.get("codigos"), int) or c["codigos"] <= 0:
            erros.append(f"{cid}: sem lista e sem contagem válida")

    for cod, c in codigos.items():
        if sum(c["ufs"].values()) != c["compras"]:
            erros.append(f"código {cod}: soma por UF difere do total")
        if sum(c["meses"].values()) != c["compras"]:
            erros.append(f"código {cod}: soma por mês difere do total")

    # Contagens agregadas contra as contratações (inclui as antigas, que só têm a contagem)
    for dim, campo in (("uf", "ufs"), ("mes", "meses")):
        esperado, agregado = Counter(), Counter()
        for c in compras.values():
            esperado[c[dim]] += c.get("codigos", 0)
        for c in codigos.values():
            for k, n in c[campo].items():
                agregado[k] += n
        for k in sorted(set(esperado) | set(agregado)):
            if esperado[k] != agregado[k]:
                erros.append(f"{dim} {k}: contratações somam {esperado[k]} códigos, o agregado soma {agregado[k]}")

    # Viabilidade do que falta: cada código precisa caber nas contratações ainda sem lista
    antigas_uf = Counter(c["uf"] for c in sem.values())
    vistos_uf = defaultdict(Counter)
    vistos_total = Counter()
    for c in com.values():
        for cod in c["servicos"]:
            if cod in codigos:
                vistos_total[cod] += 1
                vistos_uf[cod][c["uf"]] += 1
    for cod, c in codigos.items():
        resto = c["compras"] - vistos_total[cod]
        if resto < 0:
            erros.append(f"código {cod}: mais contratações vinculadas ({vistos_total[cod]}) que o total ({c['compras']})")
        elif resto > len(sem):
            erros.append(f"código {cod}: faltam {resto} contratações antigas, há só {len(sem)} sem lista")
        for uf, n in c["ufs"].items():
            r = n - vistos_uf[cod][uf]
            if r < 0:
                erros.append(f"código {cod}/{uf}: vinculadas excedem o total da UF")
            elif r > antigas_uf[uf]:
                erros.append(f"código {cod}/{uf}: faltam {r} contratações antigas, há só {antigas_uf[uf]} sem lista")

    return {
        "contratacoes": len(compras), "com_lista": len(com), "sem_lista": len(sem),
        "sem_lista_por_uf": dict(sorted(antigas_uf.items())),
        "sem_lista_por_mes": dict(sorted(Counter(c["mes"] for c in sem.values()).items())),
        "codigos_distintos": len(codigos),
        "pares_contratacao_codigo": sum(c.get("codigos", 0) for c in compras.values()),
        "pares_sem_lista": sum(c.get("codigos", 0) for c in sem.values()),
        "erros": erros,
        "coerente": not erros,
        "nota": "Contratações sem lista não foram associadas a serviços; a lista só pode ser recuperada relendo o PNCP.",
    }


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    r = auditar(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")))
    if "--json" in sys.argv:
        print(json.dumps(r, ensure_ascii=False, indent=1))
        return
    print(f"Contratações: {r['contratacoes']} · com lista: {r['com_lista']} · sem lista: {r['sem_lista']}")
    print(f"Pares contratação×código: {r['pares_contratacao_codigo']} (sem lista: {r['pares_sem_lista']}) · códigos distintos: {r['codigos_distintos']}")
    print("Sem lista por UF:", r["sem_lista_por_uf"], "· por mês:", r["sem_lista_por_mes"])
    print("Coerente" if r["coerente"] else f"{len(r['erros'])} inconsistência(s):")
    for e in r["erros"][:40]:
        print(" -", e)
    sys.exit(0 if r["coerente"] else 1)


if __name__ == "__main__":
    main()
