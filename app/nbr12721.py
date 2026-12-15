"""Dados FACTUAIS da ABNT NBR 12721:2006 (versão corrigida 3, 2021) usados pelo app, conferidos contra a edição fornecida.

- Tabela 1: características principais dos projetos-padrão (números de áreas e composição resumida).
- 5.7.3: coeficientes médios de equivalência de área (faixas), válidos "na falta" do cálculo do 5.7.2.
- 8.3.5: itens NÃO incluídos no CUB, que precisam ser somados ao custo de construção.
- 14653-2:2011, 8.3.1.1.3: custo unitário de construção a partir do CUB (fórmula conferida na imagem da página).
O enquadramento do projeto-padrão é do avaliador (8.2.1: decide-se só pelos acabamentos); o assistente apenas sugere.
"""
from __future__ import annotations

# sigla-padrão: tipo, pavimentos (texto curto), número de pavimentos-tipo, dormitórios por unidade, área real e equivalente (m²)
PROJETOS = {
    "R1-B":  dict(tipo="unifamiliar", composicao="casa térrea", pav=1, dorm=2, real=58.64, equiv=51.94),
    "R1-N":  dict(tipo="unifamiliar", composicao="casa térrea", pav=1, dorm=3, real=106.44, equiv=99.47),
    "R1-A":  dict(tipo="unifamiliar", composicao="casa térrea", pav=1, dorm=4, real=224.82, equiv=210.44),
    "RP1Q":  dict(tipo="popular", composicao="casa térrea", pav=1, dorm=1, real=39.56, equiv=39.56),
    "PIS":   dict(tipo="multifamiliar", composicao="térreo + 4 pavimentos-tipo", pav=5, dorm=2, real=991.45, equiv=978.09),
    "PP4-B": dict(tipo="multifamiliar", composicao="térreo + 3 pavimentos-tipo", pav=4, dorm=2, real=1415.07, equiv=927.08),
    "PP4-N": dict(tipo="multifamiliar", composicao="pilotis + 4 pavimentos-tipo", pav=4, dorm=3, real=2590.35, equiv=1840.45),
    "R8-B":  dict(tipo="multifamiliar", composicao="térreo + 7 pavimentos-tipo", pav=8, dorm=2, real=2801.64, equiv=1885.51),
    "R8-N":  dict(tipo="multifamiliar", composicao="garagem, pilotis + 8 pavimentos-tipo", pav=8, dorm=3, real=5998.73, equiv=4135.22),
    "R8-A":  dict(tipo="multifamiliar", composicao="garagem, pilotis + 8 pavimentos-tipo", pav=8, dorm=4, real=5917.79, equiv=4644.79),
    "R16-N": dict(tipo="multifamiliar", composicao="garagem, pilotis + 16 pavimentos-tipo", pav=16, dorm=3, real=10562.07, equiv=8224.50),
    "R16-A": dict(tipo="multifamiliar", composicao="garagem, pilotis + 16 pavimentos-tipo", pav=16, dorm=4, real=10461.85, equiv=8371.40),
    "CSL-8": dict(tipo="comercial_salas", composicao="garagem, térreo com lojas + 8 pavimentos-tipo", pav=8, dorm=None, real=5942.94, equiv=3921.55),
    "CSL-16": dict(tipo="comercial_salas", composicao="garagem, térreo com lojas + 16 pavimentos-tipo", pav=16, dorm=None, real=9140.57, equiv=5734.46),
    "CAL-8": dict(tipo="comercial_andar_livre", composicao="garagem, térreo com lojas + 8 andares corridos", pav=8, dorm=None, real=5290.62, equiv=3096.09),
    "GI":    dict(tipo="galpao", composicao="galpão com área administrativa", pav=1, dorm=None, real=1000.00, equiv=None),
}
# padrões de acabamento publicados por projeto (Tabelas 4 a 9): comerciais só N e A; R16 só N e A; PP-4 só B e N
PADROES = {"R1": "BNA", "PP4": "BN", "R8": "BNA", "R16": "NA", "CSL-8": "NA", "CSL-16": "NA", "CAL-8": "NA"}

# 5.7.3 coeficientes médios (mín, máx)
COEFICIENTES_MEDIOS = {
    "garagem_subsolo": (0.50, 0.75), "privativa_padrao": (1.00, 1.00), "salas_com_acabamento": (1.00, 1.00),
    "salas_sem_acabamento": (0.75, 0.90), "loja_sem_acabamento": (0.40, 0.60), "varanda": (0.75, 1.00),
    "terraco_descoberto_sobre_laje": (0.30, 0.60), "estacionamento_sobre_terreno": (0.05, 0.10),
    "terreno_sem_benfeitoria": (0.00, 0.00), "servico_aberta_r1b": (0.50, 0.50), "barrilete": (0.50, 0.75),
    "caixa_dagua": (0.50, 0.75), "casa_de_maquinas": (0.50, 0.75), "piscina": (0.50, 0.75),
    "quintal_calcada_jardim": (0.10, 0.30),
}

# 8.3.5: itens que o CUB não considera (rótulos curtos)
NAO_INCLUIDOS_NO_CUB = [
    "fundações, submuramentos, paredes-diafragma, tirantes, rebaixamento de lençol",
    "elevadores",
    "equipamentos e instalações (fogões, aquecedores, bombas, ar-condicionado, ventilação etc.)",
    "playground (quando não for área construída)",
    "obras complementares (urbanização, piscinas, ajardinamento, instalação do condomínio)",
    "outros serviços (quadro III)",
    "impostos, taxas e emolumentos",
    "projetos",
    "remuneração do construtor",
    "remuneração do incorporador",
]


def verificar_coeficiente(dependencia: str, coef: float) -> str | None:
    """Aviso (não erro) se o coeficiente fugir da faixa média do 5.7.3; outro valor exige a demonstração do 5.7.2."""
    faixa = COEFICIENTES_MEDIOS.get(dependencia)
    if faixa is None or coef is None:
        return None
    lo, hi = faixa
    if lo <= coef <= hi:
        return None
    return (f"Coeficiente {coef:g} fora da faixa média {lo:g}–{hi:g} do 5.7.3 da NBR 12721 para '{dependencia}'. "
            "Use a faixa ou demonstre o custo da dependência como manda o 5.7.2.")


def custo_unitario_construcao(cub: float, area_equivalente: float, elevadores: float = 0.0, instalacoes: float = 0.0,
                              fundacoes_especiais: float = 0.0, fundacoes_diretas: float = 0.0,
                              adm_pct: float = 0.0, financeiro_pct: float = 0.0, lucro_pct: float = 0.0) -> float:
    """NBR 14653-2:2011, 8.3.1.1.3: C = [CUB + (OE + OI + (OFe − OFd))/S]·(1+A)(1+F)(1+L). Percentuais em %."""
    if cub <= 0 or area_equivalente <= 0:
        raise ValueError("CUB e área equivalente devem ser positivos.")
    s = area_equivalente
    base = cub + (elevadores + instalacoes + (fundacoes_especiais - fundacoes_diretas)) / s
    return base * (1 + adm_pct / 100) * (1 + financeiro_pct / 100) * (1 + lucro_pct / 100)


def sugerir_projeto(tipo: str, pavimentos: int | None = None, dormitorios: int | None = None) -> list[dict]:
    """Ordena os projetos-padrão do mesmo tipo pela proximidade de pavimentos e dormitórios (Tabela 1).
    É sugestão: o padrão (B/N/A) é decidido pelos acabamentos (8.2.1) e o enquadramento é do avaliador."""
    cand = []
    for sigla, p in PROJETOS.items():
        if p["tipo"] != tipo:
            continue
        d_pav = abs((pavimentos or p["pav"]) - p["pav"])
        d_dorm = abs((dormitorios or p["dorm"] or 0) - (p["dorm"] or 0)) if p["dorm"] is not None else 0
        cand.append({"sigla": sigla, "distancia": d_pav + 2 * d_dorm, **p})
    cand.sort(key=lambda c: (c["distancia"], c["sigla"]))
    return cand
