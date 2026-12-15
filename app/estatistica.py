"""Motor estatístico determinístico (Python puro, sem dependências novas) para o método comparativo direto.

Funções: estatística descritiva, correlação, regressão linear múltipla (OLS) com diagnósticos, predição com
intervalos de confiança/predição e assistente de suficiência amostral (NBR 14653-2:2011, tabela de regressão linear).
Os resultados são validados contra statsmodels em tests/test_estatistica.py (valores de referência fixos).
Este módulo NÃO escolhe modelo nem elimina outliers: apenas calcula e diagnostica.
"""
from __future__ import annotations

import math
from typing import Sequence

# ---------------------------------------------------------------------------------------------
# Funções especiais (distribuições)
# ---------------------------------------------------------------------------------------------


def _betacf(a: float, b: float, x: float) -> float:
    tiny, qab, qap, qam = 1e-300, a + b, a + 1.0, a - 1.0
    c, d = 1.0, 1.0 - qab * x / qap
    d = 1.0 / (d if abs(d) > tiny else tiny)
    h = d
    for m in range(1, 400):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1.0 + aa * d
        d = 1.0 / (d if abs(d) > tiny else tiny)
        c = 1.0 + aa / c
        c = c if abs(c) > tiny else tiny
        h *= d * c
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1.0 + aa * d
        d = 1.0 / (d if abs(d) > tiny else tiny)
        c = 1.0 + aa / c
        c = c if abs(c) > tiny else tiny
        dl = d * c
        h *= dl
        if abs(dl - 1.0) < 1e-15:
            break
    return h


def betainc(a: float, b: float, x: float) -> float:
    """Função beta incompleta regularizada I_x(a, b)."""
    if x <= 0.0:
        return 0.0
    if x >= 1.0:
        return 1.0
    ln_bt = math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b) + a * math.log(x) + b * math.log1p(-x)
    bt = math.exp(ln_bt)
    if x < (a + 1.0) / (a + b + 2.0):
        return bt * _betacf(a, b, x) / a
    return 1.0 - bt * _betacf(b, a, 1.0 - x) / b


def gammainc_lower(a: float, x: float) -> float:
    """Gama incompleta regularizada P(a, x)."""
    if x <= 0:
        return 0.0
    if x < a + 1.0:
        ap, s, d = a, 1.0 / a, 1.0 / a
        for _ in range(1000):
            ap += 1.0
            d *= x / ap
            s += d
            if abs(d) < abs(s) * 1e-16:
                break
        return s * math.exp(-x + a * math.log(x) - math.lgamma(a))
    tiny = 1e-300
    b, c, d = x + 1.0 - a, 1.0 / tiny, 1.0 / (x + 1.0 - a)
    h = d
    for i in range(1, 1000):
        an = -i * (i - a)
        b += 2.0
        d = an * d + b
        d = d if abs(d) > tiny else tiny
        c = b + an / c
        c = c if abs(c) > tiny else tiny
        d = 1.0 / d
        dl = d * c
        h *= dl
        if abs(dl - 1.0) < 1e-15:
            break
    return 1.0 - math.exp(-x + a * math.log(x) - math.lgamma(a)) * h


def chi2_sf(x: float, df: float) -> float:
    return max(0.0, min(1.0, 1.0 - gammainc_lower(df / 2.0, x / 2.0))) if x > 0 else 1.0


def t_cdf(t: float, df: float) -> float:
    x = df / (df + t * t)
    p = 0.5 * betainc(df / 2.0, 0.5, x)
    return 1.0 - p if t > 0 else p


def t_sf2(t: float, df: float) -> float:
    """Valor-p bilateral."""
    return betainc(df / 2.0, 0.5, df / (df + t * t))


def f_sf(f: float, d1: float, d2: float) -> float:
    if f <= 0:
        return 1.0
    return betainc(d2 / 2.0, d1 / 2.0, d2 / (d2 + d1 * f))


def t_ppf(p: float, df: float) -> float:
    """Quantil da t de Student (bisseção; precisão ~1e-12)."""
    if not 0.0 < p < 1.0:
        raise ValueError("p deve estar entre 0 e 1")
    lo, hi = -1e3, 1e3
    for _ in range(200):
        mid = (lo + hi) / 2.0
        if t_cdf(mid, df) < p:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2.0


def norm_cdf(z: float) -> float:
    return 0.5 * math.erfc(-z / math.sqrt(2.0))


# ---------------------------------------------------------------------------------------------
# Estatística descritiva
# ---------------------------------------------------------------------------------------------


def percentil(valores: Sequence[float], q: float) -> float:
    """Percentil por interpolação linear (igual ao numpy.percentile padrão). q em [0, 100]."""
    v = sorted(valores)
    if not v:
        raise ValueError("amostra vazia")
    pos = (len(v) - 1) * q / 100.0
    i = int(math.floor(pos))
    j = min(i + 1, len(v) - 1)
    return v[i] + (v[j] - v[i]) * (pos - i)


def descritiva(valores: Sequence[float | None]) -> dict:
    v = [float(x) for x in valores if x is not None and not (isinstance(x, float) and math.isnan(x))]
    n = len(v)
    if n == 0:
        return {"n": 0}
    media = sum(v) / n
    var = sum((x - media) ** 2 for x in v) / (n - 1) if n > 1 else None
    dp = math.sqrt(var) if var is not None else None
    cont: dict[float, int] = {}
    for x in v:
        cont[x] = cont.get(x, 0) + 1
    topo = max(cont.values())
    moda = sorted(k for k, c in cont.items() if c == topo) if topo > 1 else []
    q1, q3 = percentil(v, 25), percentil(v, 75)
    return {
        "n": n, "media": media, "mediana": percentil(v, 50), "moda": moda, "minimo": min(v), "maximo": max(v),
        "amplitude": max(v) - min(v), "variancia": var, "desvio_padrao": dp,
        "coef_variacao": (dp / media) if dp is not None and media else None,
        "q1": q1, "q3": q3, "iqr": q3 - q1,
        "percentis": {str(p): percentil(v, p) for p in (5, 10, 25, 50, 75, 90, 95)},
    }


def correlacao(a: Sequence[float], b: Sequence[float]) -> float | None:
    n = len(a)
    if n < 3 or n != len(b):
        return None
    ma, mb = sum(a) / n, sum(b) / n
    sa = sum((x - ma) ** 2 for x in a)
    sb = sum((y - mb) ** 2 for y in b)
    if sa == 0 or sb == 0:
        return None
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / math.sqrt(sa * sb)


def matriz_correlacao(colunas: dict[str, Sequence[float]]) -> dict:
    nomes = list(colunas)
    return {"variaveis": nomes, "matriz": [[(1.0 if i == j else correlacao(colunas[a], colunas[b])) for j, b in enumerate(nomes)] for i, a in enumerate(nomes)]}


# ---------------------------------------------------------------------------------------------
# Álgebra linear mínima
# ---------------------------------------------------------------------------------------------


class ModeloSingular(ValueError):
    """Matriz X'X singular: variáveis constantes ou perfeitamente colineares."""


def _inversa(m: list[list[float]]) -> list[list[float]]:
    n = len(m)
    a = [row[:] + [1.0 if i == j else 0.0 for j in range(n)] for i, row in enumerate(m)]
    for col in range(n):
        piv = max(range(col, n), key=lambda r: abs(a[r][col]))
        if abs(a[piv][col]) < 1e-12 * max(1.0, max(abs(x) for x in a[piv][:n])):
            raise ModeloSingular("variáveis perfeitamente colineares ou constantes")
        a[col], a[piv] = a[piv], a[col]
        p = a[col][col]
        a[col] = [x / p for x in a[col]]
        for r in range(n):
            if r != col and a[r][col] != 0.0:
                f = a[r][col]
                a[r] = [x - f * y for x, y in zip(a[r], a[col])]
    return [row[n:] for row in a]


def _xtx(X: list[list[float]]) -> list[list[float]]:
    p = len(X[0])
    out = [[0.0] * p for _ in range(p)]
    for row in X:
        for i in range(p):
            ri = row[i]
            for j in range(i, p):
                out[i][j] += ri * row[j]
    for i in range(p):
        for j in range(i):
            out[i][j] = out[j][i]
    return out


def _mqo_qr(X: list[list[float]], Y: Sequence[float], *, direcoes=None) -> tuple[list[float], list[list[float]], list[float], float]:
    """Mínimos quadrados por Gram–Schmidt modificado com reortogonalização (QR), com colunas equilibradas.
    Equivalente matematicamente a (X'X)^-1 X'y, porém sem formar X'X (cuja condição é o quadrado da de X).
    Devolve (beta, (X'X)^-1, alavancagens h_ii, número de condição de X equilibrado). Levanta ModeloSingular se
    houver colinearidade numérica (componente ortogonal de uma coluna < 1e-10 do seu comprimento)."""
    n, p = len(X), len(X[0])
    norm = [math.sqrt(sum(X[r][c] ** 2 for r in range(n))) for c in range(p)]
    if any(v == 0.0 for v in norm):
        raise ModeloSingular("variáveis perfeitamente colineares ou constantes")
    Q: list[list[float]] = []
    R = [[0.0] * p for _ in range(p)]
    for j in range(p):
        v = [X[r][j] / norm[j] for r in range(n)]
        for _ in range(2):
            for i in range(j):
                q = Q[i]
                d = sum(q[r] * v[r] for r in range(n))
                R[i][j] += d
                v = [v[r] - d * q[r] for r in range(n)]
        rjj = math.sqrt(sum(x * x for x in v))
        if rjj < 1e-10:
            raise ModeloSingular("variáveis perfeitamente colineares, constantes ou numericamente colineares")
        R[j][j] = rjj
        Q.append([x / rjj for x in v])
    qty = [sum(Q[j][r] * Y[r] for r in range(n)) for j in range(p)]
    bs = [0.0] * p
    for i in range(p - 1, -1, -1):
        bs[i] = (qty[i] - sum(R[i][j] * bs[j] for j in range(i + 1, p))) / R[i][i]
    Ri = [[0.0] * p for _ in range(p)]
    for c in range(p):
        for i in range(c, -1, -1):
            Ri[i][c] = ((1.0 if i == c else 0.0) - sum(R[i][j] * Ri[j][c] for j in range(i + 1, c + 1))) / R[i][i]
    inv_s = [[sum(Ri[i][t] * Ri[j][t] for t in range(max(i, j), p)) for j in range(p)] for i in range(p)]
    inv = [[inv_s[i][j] / (norm[i] * norm[j]) for j in range(p)] for i in range(p)]
    beta = [bs[i] / norm[i] for i in range(p)]
    hat = [sum(Q[j][r] ** 2 for j in range(p)) for r in range(n)]
    cond = math.sqrt(sum(x * x for l in R for x in l)) * math.sqrt(sum(x * x for l in Ri for x in l))
    if direcoes is not None:
        # Linhas da pseudoinversa normalizadas por sqrt(Cjj). A escala da coluna cancela.
        for r in range(n):
            direcoes.append([math.fsum(Ri[j][t] * Q[t][r] for t in range(j, p))
                             / math.sqrt(inv_s[j][j]) for j in range(p)])
    return beta, inv, hat, cond


def _influencia_externa(res, hat, sqres, gl, direcoes):
    """Diagnósticos por exclusão individual com matriz de planejamento fixa."""
    for e, h, direcao in zip(res, hat, direcoes):
        if gl <= 1 or 1 - h <= 1e-10:
            yield None
            continue
        restante = sqres - e * e / (1 - h)
        if restante <= 1e-12 * sqres:
            yield None
            continue
        s_i = math.sqrt(restante / (gl - 1))
        t = e / (s_i * math.sqrt(1 - h))
        yield {"studentizado_externo": t,
               "dffits": t * math.sqrt(h / (1 - h)),
               "dfbetas": [t * d / math.sqrt(1 - h) for d in direcao]}



# ---------------------------------------------------------------------------------------------
# Regressão linear múltipla
# ---------------------------------------------------------------------------------------------


def regressao(y: Sequence[float], colunas: dict[str, Sequence[float]], nivel_confianca: float = 0.80, _vif: bool = True, *, influencia=False) -> dict:
    """Mínimos quadrados ordinários com intercepto. `colunas`: nome -> valores (já codificados/transformados)."""
    nomes = list(colunas)
    k = len(nomes)
    n = len(y)
    if any(len(c) != n for c in colunas.values()):
        raise ValueError("colunas com tamanhos diferentes")
    p = k + 1
    if n <= p:
        raise ValueError(f"dados insuficientes: n={n} deve ser maior que k+1={p}")
    X = [[1.0] + [float(colunas[nm][i]) for nm in nomes] for i in range(n)]
    Y = [float(v) for v in y]
    if not k or not 0 < nivel_confianca < 1:
        raise ValueError("Informe regressores e um nível de confiança entre 0 e 1, sem os extremos.")
    if not all(math.isfinite(v) for row in X for v in row) or not all(map(math.isfinite, Y)):
        raise ValueError("A matriz e a resposta devem conter apenas números finitos.")
    if min(Y) == max(Y):
        raise ValueError("Resposta constante. Não há variação para explicar.")
    direcoes = [] if influencia else None
    beta, XtX_inv, hat, cond = _mqo_qr(X, Y, direcoes=direcoes)
    fit = [sum(X[r][c] * beta[c] for c in range(p)) for r in range(n)]
    res = [Y[r] - fit[r] for r in range(n)]
    gl = n - p
    sqres = sum(e * e for e in res)
    media_y = sum(Y) / n
    sqt = sum((v - media_y) ** 2 for v in Y)
    sqreg = sqt - sqres
    s2 = sqres / gl
    if not math.isfinite(s2) or s2 <= 0:
        raise ValueError("Variância residual nula ou inválida. Revise a escala e a dependência entre variáveis.")
    sigma = math.sqrt(s2)
    r2 = 1.0 - sqres / sqt if sqt > 0 else float("nan")
    r2aj = 1.0 - (n - 1) / gl * (1.0 - r2) if sqt > 0 else float("nan")
    se = [math.sqrt(max(s2 * XtX_inv[i][i], 0.0)) for i in range(p)]
    tvals = [(beta[i] / se[i]) if se[i] > 0 else float("inf") for i in range(p)]
    pvals = [t_sf2(t, gl) for t in tvals]
    tcrit = t_ppf(1.0 - (1.0 - nivel_confianca) / 2.0, gl)
    F = (sqreg / k) / s2 if k > 0 and s2 > 0 else float("nan")
    stud = [res[r] / (sigma * math.sqrt(max(1.0 - hat[r], 1e-12))) for r in range(n)]
    cook = [(stud[r] ** 2 / p) * (hat[r] / max(1.0 - hat[r], 1e-12)) for r in range(n)]
    dw_den = sum(e * e for e in res)
    # NBR 14653-2:2011, A.2.1.4: o exame de autocorrelação é precedido do pré-ordenamento das amostras pelos valores ajustados
    # (a ordem das linhas na base é arbitrária e não tem significado em dados de corte transversal).
    ordem = sorted(range(n), key=lambda i: (fit[i], i))
    ro = [res[i] for i in ordem]
    dw = sum((ro[i] - ro[i - 1]) ** 2 for i in range(1, n)) / dw_den if dw_den > 0 else None

    # Normalidade dos resíduos: Jarque–Bera
    m2 = sum(e * e for e in res) / n
    m3 = sum(e ** 3 for e in res) / n
    m4 = sum(e ** 4 for e in res) / n
    assim = m3 / m2 ** 1.5 if m2 > 0 else 0.0
    curt = m4 / m2 ** 2 if m2 > 0 else 3.0
    jb = n / 6.0 * (assim ** 2 + (curt - 3.0) ** 2 / 4.0)
    dentro_1dp = sum(1 for e in stud if abs(e) <= 1.0) / n  # referência normal: ~68%
    dentro_165 = sum(1 for e in stud if abs(e) <= 1.64) / n  # ~90%
    dentro_196 = sum(1 for e in stud if abs(e) <= 1.96) / n  # ~95%

    # Homoscedasticidade: Breusch–Pagan (Koenker, como statsmodels.het_breuschpagan padrão)
    bp = None
    if k >= 1:
        e2 = [e * e for e in res]
        try:
            g = regressao_simples_r2(e2, X)
            lm = n * g
            bp = {"estatistica": lm, "gl": k, "p_valor": chi2_sf(lm, k)}
        except ModeloSingular:
            bp = None

    # Heterocedasticidade: White (com termos quadráticos e cruzados; colunas redundantes são removidas pelo posto)
    white = None
    if k >= 1 and _vif:
        try:
            white = _white(X, res, n)
        except (ModeloSingular, ValueError, ZeroDivisionError):
            white = None

    # Erros-padrão robustos HC3 (MacKinnon–White), complementares ao MQO
    hc3 = None
    try:
        w = [(res[r] / max(1.0 - hat[r], 1e-12)) ** 2 for r in range(n)]
        # meat = X' diag(w) X ; cov = inv * meat * inv
        meat = [[sum(X[r][i] * X[r][j] * w[r] for r in range(n)) for j in range(p)] for i in range(p)]
        tmp = [[sum(XtX_inv[i][a] * meat[a][j] for a in range(p)) for j in range(p)] for i in range(p)]
        cov = [[sum(tmp[i][a] * XtX_inv[a][j] for a in range(p)) for j in range(p)] for i in range(p)]
        se3 = [math.sqrt(max(cov[i][i], 0.0)) for i in range(p)]
        t3 = [(beta[i] / se3[i]) if se3[i] > 0 else float("inf") for i in range(p)]
        hc3 = {"erros_padrao": se3, "t": t3, "p_valores": [t_sf2(t, gl) for t in t3]}
    except (ZeroDivisionError, ValueError):
        hc3 = None

    # Exclusão de uma linha com alavancagem unitária perde posto.
    validation = None
    if max(hat) < 1 - 1e-10:
        deleted = [e / (1 - h) for e, h in zip(res, hat)]
        press = math.fsum(e * e for e in deleted)
        validation = {"press": press, "mae": math.fsum(map(abs, deleted)) / n,
                      "rmse": math.sqrt(press / n), "residuos": deleted}
    else:
        hc3 = None
    loglik = -n / 2 * (math.log(2 * math.pi) + 1 + math.log(sqres / n))
    # AIC e BIC seguem a convenção de statsmodels OLS (p inclui intercepto).
    aic = 2 * p - 2 * loglik
    # VIF
    vif = {}
    if k >= 2 and _vif:
        for i, nm in enumerate(nomes):
            outras = {o: colunas[o] for o in nomes if o != nm}
            try:
                r2i = regressao(list(colunas[nm]), outras, nivel_confianca, _vif=False)["r2"]
                vif[nm] = 1.0 / (1.0 - r2i) if r2i < 1.0 else float("inf")
            except (ModeloSingular, ValueError):
                vif[nm] = float("inf")

    return {
        "n": n, "k": k, "gl_residuos": gl, "nomes": ["(Intercepto)"] + nomes, "coeficientes": beta, "erros_padrao": se,
        "validacao_loo": validation, "posto": p, "log_verossimilhanca": loglik,
        "aic": aic, "bic": math.log(n) * p - 2 * loglik,
        "aicc": aic + 2 * p * (p + 1) / (n - p - 1) if n > p + 1 else None,
        "covariancia": [[s2 * x for x in row] for row in XtX_inv],
        "t": tvals, "p_valores": pvals,
        "intervalos_confianca": [[b - tcrit * s, b + tcrit * s] for b, s in zip(beta, se)], "nivel_confianca": nivel_confianca,
        "r2": r2, "r2_ajustado": r2aj, "r": math.sqrt(r2) if r2 >= 0 else float("nan"),
        "erro_padrao_regressao": sigma, "F": F, "F_p_valor": f_sf(F, k, gl) if k > 0 and F == F else None,
        "sq_regressao": sqreg, "sq_residuos": sqres, "sq_total": sqt,
        "ajustados": fit, "residuos": res, "residuos_padronizados": stud, "alavancagem": hat, "distancia_cook": cook,
        "durbin_watson": dw, "numero_condicao": cond,
        "normalidade": {"jarque_bera": jb, "p_valor": chi2_sf(jb, 2), "assimetria": assim, "curtose": curt,
                        "pct_dentro_1dp": dentro_1dp, "pct_dentro_1_64dp": dentro_165, "pct_dentro_1_96dp": dentro_196},
        "heterocedasticidade_bp": bp, "heterocedasticidade_white": white, "robusto_hc3": hc3, "vif": vif,
        "tolerancia": {nome: 1 / valor for nome, valor in vif.items()},
        **({"_direcoes": direcoes, "_influencia": list(_influencia_externa(res, hat, sqres, gl, direcoes))} if influencia else {}),
        "_XtX_inv": XtX_inv,
    }


def _white(X: list[list[float]], res: list[float], n: int) -> dict | None:
    """Teste de White (LM = n·R² da regressão de e² sobre regressores, quadrados e produtos cruzados)."""
    p = len(X[0])
    if p - 1 > 8:  # muitos regressores: nº de termos explode; White não é calculado
        return None
    cols = [[X[r][i] * X[r][j] for r in range(n)] for i in range(1, p) for j in range(i, p)]
    aceitas, base = [], []  # base: vetores ortonormais (Gram–Schmidt) para detectar redundância pelo posto

    def tenta(c):
        v = list(c)
        for q in base:
            d = sum(a * b for a, b in zip(v, q))
            v = [a - d * b for a, b in zip(v, q)]
        nv = math.sqrt(sum(a * a for a in v)); n0 = math.sqrt(sum(a * a for a in c))
        if n0 == 0 or nv <= 1e-9 * n0:
            return False
        base.append([a / nv for a in v]); aceitas.append(list(c)); return True

    for i in range(p):
        tenta([X[r][i] for r in range(n)])
    for c in cols:
        if len(aceitas) >= n - 2:
            break
        tenta(c)
    gl = len(aceitas) - 1
    if gl < 1 or len(aceitas) >= n - 1:
        return None
    M = [[aceitas[j][r] for j in range(len(aceitas))] for r in range(n)]
    lm = n * regressao_simples_r2([e * e for e in res], M)
    return {"estatistica": lm, "gl": gl, "p_valor": chi2_sf(lm, gl)}


def regressao_simples_r2(y: list[float], X: list[list[float]]) -> float:
    """R² da regressão de y sobre X (X já com intercepto)."""
    n, p = len(y), len(X[0])
    b = _mqo_qr(X, y)[0]
    fit = [sum(X[r][c] * b[c] for c in range(p)) for r in range(n)]
    my = sum(y) / n
    sqt = sum((v - my) ** 2 for v in y)
    sqres = sum((y[r] - fit[r]) ** 2 for r in range(n))
    return 1.0 - sqres / sqt if sqt > 0 else 0.0


def predizer(modelo: dict, x0: dict[str, float], nivel_confianca: float | None = None) -> dict:
    """Estimativa pontual, IC da média e IP para um imóvel com valores `x0` (mesmas colunas do modelo)."""
    nomes = modelo["nomes"][1:]
    if set(x0) != set(nomes):
        raise ValueError(f"informe exatamente as variáveis do modelo: {nomes}")
    v = [1.0] + [float(x0[nm]) for nm in nomes]
    inv = modelo["_XtX_inv"]
    p = len(v)
    h0 = sum(v[i] * sum(inv[i][j] * v[j] for j in range(p)) for i in range(p))
    pontual = sum(b * x for b, x in zip(modelo["coeficientes"], v))
    sigma = modelo["erro_padrao_regressao"]
    nc = modelo["nivel_confianca"] if nivel_confianca is None else nivel_confianca
    if not 0 < nc < 1 or not all(map(math.isfinite, v)):
        raise ValueError("Nível de confiança ou valores de predição inválidos.")
    tcrit = t_ppf(1.0 - (1.0 - nc) / 2.0, modelo["gl_residuos"])
    me_ic, me_ip = tcrit * sigma * math.sqrt(h0), tcrit * sigma * math.sqrt(1.0 + h0)
    return {"estimativa": pontual, "alavancagem": h0, "nivel_confianca": nc,
            "ic": [pontual - me_ic, pontual + me_ic], "ip": [pontual - me_ip, pontual + me_ip],
            "amplitude_ic_relativa": (2 * me_ic / pontual) if pontual else None,
            "amplitude_ip_relativa": (2 * me_ip / pontual) if pontual else None}


def extrapolacao(colunas: dict[str, Sequence[float]], x0: dict[str, float]) -> dict[str, dict]:
    """Verifica se o imóvel avaliando está dentro do intervalo amostral de cada variável."""
    out = {}
    for nm, col in colunas.items():
        lo, hi = min(col), max(col)
        out[nm] = {"minimo": lo, "maximo": hi, "valor": x0.get(nm), "dentro": (lo <= x0[nm] <= hi) if nm in x0 else None}
    return out


# ---------------------------------------------------------------------------------------------
# Suficiência amostral — NBR 14653-2:2011 (modelos de regressão linear)
# ---------------------------------------------------------------------------------------------

# Item 1 da tabela de fundamentação para regressão: número mínimo de dados de mercado efetivamente utilizados.
MULTIPLICADOR_GRAU = {"I": 3, "II": 4, "III": 6}
# Item de precisão: amplitude do IC de 80% em torno do valor central.
AMPLITUDE_MAX_PRECISAO = {"III": 0.30, "II": 0.40, "I": 0.50}


def suficiencia(n_coletados: int, n_utilizaveis: int, k: int, n_ausentes: int = 0) -> dict:
    """Quantidade mínima por grau em função de k (variáveis independentes). Atender ao mínimo é condição
    necessária, não suficiente, para o grau de fundamentação."""
    if k < 0:
        raise ValueError("k não pode ser negativo")
    minimos = {g: m * (k + 1) for g, m in MULTIPLICADOR_GRAU.items()}
    deficit = {g: max(0, minimos[g] - n_utilizaveis) for g in minimos}
    grau = next((g for g in ("III", "II", "I") if n_utilizaveis >= minimos[g]), None)
    alertas = []
    if n_utilizaveis < minimos["I"]:
        alertas.append(f"Micronumerosidade: {n_utilizaveis} dado(s) para k={k} (mínimo de 3·(k+1) = {minimos['I']}).")
    if n_utilizaveis <= k + 1:
        alertas.append("Não há graus de liberdade para estimar o modelo.")
    if n_ausentes:
        alertas.append(f"{n_ausentes} dado(s) com informação ausente reduzem a amostra efetivamente utilizável.")
    return {"coletados": n_coletados, "utilizaveis": n_utilizaveis, "k": k, "minimos": minimos, "deficit": deficit,
            "grau_quantitativo_maximo": grau, "alertas": alertas,
            "aviso": "A quantidade mínima, isoladamente, não determina o grau de fundamentação; os demais itens da norma "
                     "(variáveis, extrapolação, significância, etc.) também precisam ser atendidos."}


def grau_precisao(amplitude_ic80_relativa: float | None) -> str | None:
    if amplitude_ic80_relativa is None:
        return None
    for g in ("III", "II", "I"):
        if amplitude_ic80_relativa <= AMPLITUDE_MAX_PRECISAO[g]:
            return g
    return None


def validacao_cruzada(y: Sequence[float], colunas: dict[str, Sequence[float]], k: int = 5, repeticoes: int = 1, semente: int = 0) -> dict:
    """Validação cruzada k-fold repetida do modelo linear com intercepto.

    Embaralha com semente fixa, ajusta em k-1 partes e prediz a parte retida. Mede o erro FORA da amostra, na escala de `y`
    (se y for ln(preço), o erro está em ln; converta antes de interpretar em reais). Dobra cujo ajuste fica singular ou sem
    graus de liberdade é descartada e listada, nunca preenchida. Não substitui os testes da NBR 14653."""
    import random
    n, nomes = len(y), list(colunas)
    if not isinstance(k, int) or isinstance(k, bool) or not 2 <= k <= n:
        raise ValueError("k deve ser inteiro entre 2 e o número de observações.")
    if not isinstance(repeticoes, int) or isinstance(repeticoes, bool) or not 1 <= repeticoes <= 50:
        raise ValueError("repetições deve ser inteiro de 1 a 50.")
    if any(len(c) != n for c in colunas.values()):
        raise ValueError("colunas com tamanhos diferentes")
    if n * repeticoes > 250_000:      # ~15 s medidos no plano gratuito; acima disso a rota travaria o servidor
        raise ValueError("Carga excessiva: observações × repetições deve ser até 250.000.")
    erros, descartadas, dobras = [], [], []
    for rep in range(repeticoes):
        idx = list(range(n)); random.Random(semente + rep).shuffle(idx)
        partes = [idx[i::k] for i in range(k)]
        for f, teste in enumerate(partes):
            ts = set(teste); treino = [i for i in idx if i not in ts]
            try:
                m = regressao([y[i] for i in treino], {nm: [colunas[nm][i] for i in treino] for nm in nomes}, _vif=False)
            except (ModeloSingular, ValueError) as e:
                descartadas.append({"repeticao": rep, "dobra": f, "motivo": str(e)[:120]}); continue
            for i in sorted(teste):
                p = m["coeficientes"][0] + sum(b * float(colunas[nm][i]) for b, nm in zip(m["coeficientes"][1:], nomes))
                erros.append((rep, i, y[i] - p))
            dobras.append({"repeticao": rep, "dobra": f, "teste": sorted(teste)})
    if not erros:
        raise ValueError("Nenhuma dobra pôde ser ajustada (dados insuficientes ou colineares).")
    e = [x[2] for x in erros]
    yb = sum(y) / n
    rmse = math.sqrt(sum(x * x for x in e) / len(e))
    sst = sum((v - yb) ** 2 for v in y) / n
    return {"k": k, "repeticoes": repeticoes, "semente": semente, "n_predicoes": len(e), "rmse": rmse, "mae": sum(abs(x) for x in e) / len(e),
            "r2_fora_da_amostra": (1 - rmse ** 2 / sst) if sst > 0 else None, "dobras_descartadas": descartadas, "dobras": dobras,
            "erros": [{"repeticao": r, "indice": i, "erro": x} for r, i, x in erros],
            "nota": "Erro fora da amostra na escala de y. Dobras descartadas não entram nas médias."}


def bootstrap_coeficientes(y: Sequence[float], colunas: dict[str, Sequence[float]], b: int = 1000, nivel: float = 0.95, semente: int = 0) -> dict:
    """Bootstrap de pares: intervalo percentílico de cada coeficiente. Réplicas singulares são descartadas e contadas."""
    import random
    n, nomes = len(y), list(colunas)
    if not isinstance(b, int) or isinstance(b, bool) or not 100 <= b <= 5000:
        raise ValueError("b deve ser inteiro de 100 a 5000.")
    if not 0 < nivel < 1:
        raise ValueError("nível inválido.")
    if n * b > 1_000_000:             # 500 obs × 1.000 réplicas levou ~7 s; 1 milhão é o teto de ~14 s
        raise ValueError("Carga excessiva: observações × réplicas deve ser até 1.000.000.")
    rng, amostras = random.Random(semente), []
    descartadas = 0
    for _ in range(b):
        ix = [rng.randrange(n) for _ in range(n)]
        try:
            m = regressao([y[i] for i in ix], {nm: [colunas[nm][i] for i in ix] for nm in nomes}, _vif=False)
        except (ModeloSingular, ValueError):
            descartadas += 1; continue
        amostras.append(m["coeficientes"])
    if len(amostras) < 0.8 * b:
        raise ValueError("Mais de 20% das réplicas ficaram singulares: o modelo é instável para este tamanho de amostra.")
    a = (1 - nivel) / 2
    out = {}
    for j, nm in enumerate(["(Intercepto)"] + nomes):
        col = sorted(r[j] for r in amostras)
        out[nm] = {"inferior": percentil(col, a * 100), "superior": percentil(col, (1 - a) * 100)}
    return {"b": b, "validas": len(amostras), "descartadas": descartadas, "nivel": nivel, "semente": semente, "intervalos": out,
            "nota": "Percentílico, sem correção de viés. Em amostras pequenas pode ser estreito demais."}
