"""Tratamento por fatores (homogeneização) — NBR 14653-2, 8.2.1.4.
Todos os fatores são informados e justificados pelo avaliador; nada é inventado aqui."""
from __future__ import annotations
import math
from datetime import date


def _f(x):
    try:
        v = float(x)
        return v if math.isfinite(v) else None
    except (TypeError, ValueError):
        return None


def _meses(d1: str | None, d2: str | None):
    try:
        a = date.fromisoformat((d1 or "")[:10]); b = date.fromisoformat((d2 or "")[:10])
    except ValueError:
        return None
    return (b.year - a.year) * 12 + (b.month - a.month) + (b.day - a.day) / 30.0


def homogeneizar(registros: list[dict], ids_usados: list | None, cfg: dict) -> dict:
    """cfg: area_avaliando, bairro_avaliando, data_ref, oferta{valor,justificativa}, atualizacao{taxa_mensal_pct,justificativa},
    area{expoente,justificativa}, localizacao{indices:{bairro:indice},justificativa}."""
    cfg = cfg or {}
    A0 = _f(cfg.get("area_avaliando"))
    if not A0 or A0 <= 0:
        raise ValueError("Informe a área do imóvel avaliando.")
    usados = set(ids_usados) if ids_usados else None
    fo, at, ar, lo = (cfg.get(k) or {} for k in ("oferta", "atualizacao", "area", "localizacao"))
    ativos, avisos = [], []
    vo = _f(fo.get("valor")); ta = _f(at.get("taxa_mensal_pct")); ex = _f(ar.get("expoente"))
    idx = {str(k).strip().lower(): _f(v) for k, v in (lo.get("indices") or {}).items()}
    b0 = idx.get(str(cfg.get("bairro_avaliando") or "").strip().lower())
    for nome, ok, j in (("oferta", vo, fo), ("atualização", ta is not None, at), ("área", ex is not None, ar), ("localização", bool(idx), lo)):
        if ok and not str(j.get("justificativa") or "").strip():
            raise ValueError(f"Fator de {nome}: informe a justificativa/fonte.")
        if ok:
            ativos.append(nome)
    if idx and (b0 is None or b0 <= 0):
        raise ValueError("Fator de localização: informe o índice do bairro do avaliando.")
    linhas, hom = [], []
    for r in registros:
        if usados is not None and r.get("id") not in usados:
            continue
        vt, a = _f(r.get("valor_total")), _f(r.get("area_privativa"))
        if not vt or not a or a <= 0:
            continue
        u = vt / a; f = {}
        if vo: f["oferta"] = vo
        if ta is not None:
            m = _meses(r.get("data_coleta"), cfg.get("data_ref"))
            if m is None:
                avisos.append(f"Amostra {r.get('id')}: sem data para atualização; excluída."); continue
            f["atualização"] = (1 + ta / 100) ** m
        if ex is not None:
            f["área"] = (a / A0) ** ex
        if idx:
            ia = idx.get(str(r.get("bairro") or "").strip().lower())
            if not ia or ia <= 0:
                avisos.append(f"Amostra {r.get('id')}: bairro sem índice; excluída."); continue
            f["localização"] = ia and b0 / ia
        prod = math.prod(f.values()) if f else 1.0
        uh = u * prod
        hom.append(uh)
        linhas.append({"id": r.get("id"), "bairro": r.get("bairro"), "area": a, "unitario": u, "fatores": f, "produto": prod, "homogeneizado": uh})
    n = len(hom)
    if n < 2:
        raise ValueError("Poucas amostras utilizáveis para o tratamento por fatores.")
    m = sum(hom) / n
    sd = math.sqrt(sum((x - m) ** 2 for x in hom) / (n - 1))
    mantidos = _sanear_chauvenet(hom)
    for i, l in enumerate(linhas):
        l["mantido"] = i in mantidos
        l["dentro_30"] = m * 0.7 <= l["homogeneizado"] <= m * 1.3      # só informativo (convenção usual, não normativa)
        l["semelhante_b22"] = all(0.5 <= v <= 2.0 for v in l["fatores"].values())
    san = [l["homogeneizado"] for l in linhas if l["mantido"]]
    ns = len(san)
    ms = sum(san) / ns if ns else None
    sds = math.sqrt(sum((x - ms) ** 2 for x in san) / (ns - 1)) if ns and ns > 1 else None
    est = ms * A0 if ms else None
    usadas = [l for l in linhas if l["mantido"]]
    amp = None
    if ns and ns > 1 and ms:
        from app.estatistica import t_ppf
        amp = 2 * t_ppf(0.90, ns - 1) * sds / math.sqrt(ns) / ms
    graus = {"item2": _grau_item2(ns), "item4": _grau_item4([l["produto"] for l in usadas], ns),
             "precisao": _grau_precisao(amp)}
    graus["teto_tabela4"] = _teto(graus["item2"], graus["item4"])
    if any(not l["semelhante_b22"] for l in usadas):
        avisos.append("Anexo B.2.2: há dado com algum fator fora de 0,50 a 2,00; ele não é considerado semelhante ao avaliando.")
    return {
        "n": n, "n_saneados": ns, "media": m, "desvio": sd, "cv": sd / m if m else None,
        "media_saneada": ms, "desvio_saneado": sds, "cv_saneado": (sds / ms) if sds and ms else None,
        "estimativa_unitaria": ms, "estimativa_total": est,
        "arbitrio": [est * 0.85, est * 1.15] if est else None,
        "fatores_aplicados": ativos, "linhas": linhas, "avisos": avisos,
        "criterio_saneamento": ("Anexo B.3 da NBR 14653-2:2011: retirada um a um, começando pelo dado mais distante da média, "
                                "pelo critério de Chauvenet, com reintrodução quando o dado volta a ser aceito."),
        "amplitude_ic80": amp, "graus": graus,
        "minimo_dados_efetivos": 3, "atende_minimo": ns >= 3,
        "obs": ("Enquadramento parcial pela Tabela 3 (itens 2 e 4) e Tabela 5. Os itens 1 e 3, as exigências do 9.2.2.1 e a "
                "pontuação da Tabela 4 (10/6/4) são do avaliador. Fatores e justificativas são do avaliador."),
    }


def _sanear_chauvenet(x: list[float]) -> set[int]:
    """B.3: retira um a um o mais distante da média enquanto ele for rejeitado (n·P(|Z|>z) < 0,5); depois tenta
    reintroduzir os retirados contra a amostra final. Devolve os índices mantidos."""
    ativos = set(range(len(x)))

    def rejeita(i, grupo):
        g = [x[j] for j in grupo]
        k = len(g)
        if k < 3:
            return False
        mu = sum(g) / k
        s = math.sqrt(sum((v - mu) ** 2 for v in g) / (k - 1))
        tol = 1e-9 * max(abs(mu), 1.0)
        if s <= tol:                       # dispersão nula: só arredondamento, não é dado discrepante
            return abs(x[i] - mu) > tol
        return k * math.erfc(abs(x[i] - mu) / s / math.sqrt(2)) < 0.5

    while len(ativos) >= 3:
        mu = sum(x[j] for j in ativos) / len(ativos)
        pior = max(sorted(ativos), key=lambda j: abs(x[j] - mu))
        if not rejeita(pior, ativos):
            break
        ativos.discard(pior)
    for i in sorted(set(range(len(x))) - ativos):
        if not rejeita(i, ativos | {i}):
            ativos.add(i)
    return ativos


def _grau_item2(n: int):
    return "III" if n >= 12 else "II" if n >= 5 else "I" if n >= 3 else None


def _grau_item4(produtos: list[float], n: int):
    """Tabela 3, item 4, para o conjunto de fatores de cada dado; nota a: menos de 5 dados → só 0,80 a 1,25."""
    if not produtos:
        return None
    lo, hi = min(produtos), max(produtos)
    if 0.80 <= lo and hi <= 1.25:
        return "III"
    if n < 5:
        return None
    if 0.50 <= lo and hi <= 2.00:
        return "II"
    if 0.40 <= lo and hi <= 2.50:
        return "I"
    return None


def _grau_precisao(amp):
    if amp is None:
        return None
    return "III" if amp <= 0.30 else "II" if amp <= 0.40 else "I" if amp <= 0.50 else None


def _teto(*gs):
    ordem = {"III": 3, "II": 2, "I": 1}
    if any(g is None for g in gs):
        return None
    return {3: "III", 2: "II", 1: "I"}[min(ordem[g] for g in gs)]
