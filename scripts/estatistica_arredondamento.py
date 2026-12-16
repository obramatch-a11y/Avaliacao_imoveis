"""P01.7 · Qual regra de arredondamento reproduz o custo publicado da composição SINAPI?
Uso: PYTHONPATH=. python scripts/estatistica_arredondamento.py 2026-11 /caminho/SINAPI.zip [UF ...]
Compara, por composição, o custo recalculado (soma coeficiente x custo publicado do item) com o custo publicado:
sem arredondar, arredondando cada parcela e truncando cada parcela (centavos). Auxiliares entram com o custo publicado."""
import json
import sys
from decimal import Decimal as D, ROUND_DOWN, ROUND_HALF_UP
from collections import defaultdict
from app import sinapi_caixa as ca

C2 = D("0.01")
METODOS = {
    "sem_arredondar": lambda x: x,
    "arredondar_parcela": lambda x: x.quantize(C2, ROUND_HALF_UP),
    "truncar_parcela": lambda x: x.quantize(C2, ROUND_DOWN),
}


def dados(raw, mes, uf, regime="SD"):
    comp = {r[0]: r[4] for r in ca.extract(raw, mes, uf, regime, "C")}
    ins = {r[0]: r[4] for r in ca.extract(raw, mes, uf, regime, "I")}
    itens = defaultdict(list)
    for cod, tipo, item, coef in ca.extract(raw, mes, uf, regime, "A"):
        itens[cod].append((tipo, item, coef))
    return comp, ins, itens


def parcelas(cod, comp, ins, itens):
    """Lista [(coef, custo_unitario)] ou None se algum item não tem custo publicado (ausente != zero)."""
    out = []
    for tipo, item, coef in itens[cod]:
        custo = (ins if tipo == "INSUMO" else comp).get(item)
        if custo is None:
            return None
        out.append((D(repr(coef)), D(repr(custo))))
    return out


def avaliar(raw, mes, uf, regime="SD", guardar=0):
    comp, ins, itens = dados(raw, mes, uf, regime)
    ok = {m: 0 for m in METODOS}
    n = sem_custo = sem_analitico = 0
    amostra = []
    for cod, publicado in comp.items():
        if publicado is None:
            continue
        if cod not in itens:
            sem_analitico += 1
            continue
        p = parcelas(cod, comp, ins, itens)
        if p is None:
            sem_custo += 1
            continue
        n += 1
        pub = D(repr(publicado)).quantize(C2)
        for nome, f in METODOS.items():
            total = sum((f(c * u) for c, u in p), D(0)).quantize(C2, ROUND_HALF_UP)
            ok[nome] += total == pub
        if len(amostra) < guardar:
            amostra.append(dict(codigo=cod, uf=uf, publicado=str(pub), parcelas=[[str(c), str(u)] for c, u in p]))
    return dict(uf=uf, avaliadas=n, sem_custo_de_item=sem_custo, sem_analitico=sem_analitico,
                acertos=ok, pct={k: round(100 * v / n, 2) if n else None for k, v in ok.items()}), amostra


if __name__ == "__main__":
    mes, caminho, ufs = sys.argv[1], sys.argv[2], sys.argv[3:] or ["PE", "SP", "BA"]
    raw = open(caminho, "rb").read()
    print(json.dumps([avaliar(raw, mes, uf)[0] for uf in ufs], ensure_ascii=False, indent=1))
