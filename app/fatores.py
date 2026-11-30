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
    # saneamento: valores dentro de ±30% da média (NBR 14653-2, 8.2.1.4)
    lo_, hi_ = m * 0.7, m * 1.3
    for l in linhas:
        l["dentro_30"] = lo_ <= l["homogeneizado"] <= hi_
    san = [l["homogeneizado"] for l in linhas if l["dentro_30"]]
    ns = len(san)
    ms = sum(san) / ns if ns else None
    sds = math.sqrt(sum((x - ms) ** 2 for x in san) / (ns - 1)) if ns and ns > 1 else None
    est = ms * A0 if ms else None
    return {
        "n": n, "n_saneados": ns, "media": m, "desvio": sd, "cv": sd / m if m else None,
        "media_saneada": ms, "desvio_saneado": sds, "cv_saneado": (sds / ms) if sds and ms else None,
        "estimativa_unitaria": ms, "estimativa_total": est,
        "arbitrio": [est * 0.85, est * 1.15] if est else None,
        "fatores_aplicados": ativos, "linhas": linhas, "avisos": avisos,
        "minimo_dados_efetivos": 5, "atende_minimo": ns >= 5,
        "obs": "Resultado informativo: grau de fundamentação/precisão não é declarado pelo app. Fatores e justificativas são do avaliador.",
    }
