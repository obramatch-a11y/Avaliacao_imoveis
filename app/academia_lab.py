"""Laboratório de dados livres da Academia: o aluno edita os dados e o servidor calcula a regressão com o motor
do próprio app (app.estatistica), mais uma planilha Excel de conferência com fórmulas nativas (LINEST etc.).

Dados do aluno são tratados como exercício: nada é gravado no servidor. Limites: 6 a 60 linhas, 1 a 4 regressoras.
"""
import math
import re
import threading
import time

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

from . import estatistica
from .xlsx_min import Formula, gerar_xlsx

router = APIRouter()
MIN_N, MAX_N, MAX_K = 6, 60, 4
_usos: dict[str, list[float]] = {}
_trava = threading.Lock()


class DadosLab(BaseModel):
    y: list[float] = Field(..., min_length=MIN_N, max_length=MAX_N)
    nome_y: str = Field("Preço", max_length=40)
    colunas: dict[str, list[float]]
    nivel: float = Field(0.80, ge=0.5, le=0.99)


def _nome(t: str, padrao: str) -> str:
    t = re.sub(r"[^\w .²%/-]", "", str(t), flags=re.UNICODE).strip()[:40]
    return t or padrao


def validar(d: DadosLab):
    """Devolve (nome_y, y, {nome: coluna}) já limpos ou levanta 422 com mensagem em português."""
    n = len(d.y)
    if not 1 <= len(d.colunas) <= MAX_K:
        raise HTTPException(422, f"Use de 1 a {MAX_K} variáveis explicativas.")
    cols = {}
    for k, (nome, v) in enumerate(d.colunas.items()):
        nome = _nome(nome, f"X{k + 1}")
        if nome in cols:
            raise HTTPException(422, f"Nome repetido: {nome}.")
        if len(v) != n:
            raise HTTPException(422, f"A coluna {nome} tem {len(v)} valores e a resposta tem {n}.")
        cols[nome] = v
    if any(not math.isfinite(x) for x in d.y) or any(not math.isfinite(x) for v in cols.values() for x in v):
        raise HTTPException(422, "Há valor vazio ou inválido. Complete a tabela ou apague a linha.")
    if n - len(cols) - 1 < 3:
        raise HTTPException(422, f"Poucos dados: com {len(cols)} variável(is) explicativa(s) são necessárias ao menos {len(cols) + 4} linhas.")
    if len(set(d.y)) < 2:
        raise HTTPException(422, "A resposta não varia: todos os valores são iguais.")
    for nome, v in cols.items():
        if len(set(v)) < 2:
            raise HTTPException(422, f"A coluna {nome} não varia, então não explica nada.")
    return _nome(d.nome_y, "Preço"), list(d.y), cols


def calcular(d: DadosLab) -> dict:
    nome_y, y, cols = validar(d)
    try:
        r = estatistica.regressao(y, cols, d.nivel)
    except Exception:
        raise HTTPException(422, "Não foi possível ajustar: as variáveis podem ser cópias umas das outras (colinearidade perfeita).")
    if not r or "coeficientes" not in r:
        raise HTTPException(422, "Não foi possível ajustar o modelo com estes dados.")
    k = r["k"]
    nomes = r["nomes"]
    coef = [{"nome": nomes[j], "valor": r["coeficientes"][j], "erro": r["erros_padrao"][j], "t": r["t"][j], "p": r["p_valores"][j],
             "ic": r["intervalos_confianca"][j]} for j in range(len(nomes))]
    cook = r.get("distancia_cook") or []
    imax = max(range(len(cook)), key=lambda i: cook[i]) if cook else None
    norm = r.get("normalidade") or {}
    return {
        "aviso": "Exercício com dados informados por você. Não valida modelo nem valor de mercado.",
        "n": r["n"], "k": k, "gl": r["gl_residuos"], "nome_y": nome_y,
        "r2": r["r2"], "r2_ajustado": r["r2_ajustado"], "F": r["F"], "F_p": r["F_p_valor"], "erro_padrao": r["erro_padrao_regressao"],
        "sq": {"regressao": r["sq_regressao"], "residuos": r["sq_residuos"], "total": r["sq_total"]},
        "coeficientes": coef, "vif": r.get("vif") or {}, "durbin_watson": r.get("durbin_watson"),
        "shapiro_p": (norm.get("shapiro_wilk") or {}).get("p_valor"),
        "cook_max": {"linha": imax + 1, "valor": cook[imax]} if imax is not None else None,
        "press": (r.get("validacao_loo") or {}).get("press"), "rmse_loo": (r.get("validacao_loo") or {}).get("rmse"),
        "residuos": r["residuos"], "ajustados": r["ajustados"], "nivel": d.nivel,
    }


def _limitar(ip: str) -> bool:
    agora = time.monotonic()
    with _trava:
        usos = [t for t in _usos.get(ip, []) if agora - t < 600]
        if len(usos) >= 120:
            _usos[ip] = usos
            return False
        usos.append(agora)
        _usos[ip] = usos
        if len(_usos) > 5000:
            for kk in [kk for kk, v in _usos.items() if not v or agora - v[-1] >= 600]:
                _usos.pop(kk, None)
        return True


def _col(j: int) -> str:  # 0 -> A
    s = ""
    j += 1
    while j:
        j, m = divmod(j - 1, 26)
        s = chr(65 + m) + s
    return s


def planilha(d: DadosLab) -> bytes:
    """Aba Dados (y na coluna A, X nas seguintes) e aba Conferência com LINEST/INDEX, para o aluno comparar com o app."""
    nome_y, y, cols = validar(d)
    n, k = len(y), len(cols)
    nomes = list(cols)
    linhas = [[y[i]] + [cols[c][i] for c in nomes] for i in range(n)]
    Y = f"Dados!$A$2:$A${n + 1}"
    X = f"Dados!$B$2:${_col(k)}${n + 1}"
    L = f"LINEST({Y},{X},TRUE,TRUE)"
    ix = lambda r, c: Formula(f"INDEX({L},{r},{c})")  # noqa: E731
    conf = [["Indicador", "Valor no Excel", "Como foi obtido"],
            ["R²", ix(3, 1), "INDEX(LINEST(...);3;1)"],
            ["R² ajustado", Formula(f"1-(1-B2)*({n}-1)/({n}-{k}-1)"), "1-(1-R²)*(n-1)/(n-k-1)"],
            ["Erro-padrão da regressão", ix(3, 2), "INDEX(LINEST(...);3;2)"],
            ["F", ix(4, 1), "INDEX(LINEST(...);4;1)"],
            ["Graus de liberdade dos resíduos", ix(4, 2), "INDEX(LINEST(...);4;2)"],
            ["p-valor de F", Formula(f"FDIST(B5,{k},B6)"), "DIST.F.CD(F;k;gl)"],
            ["SQ regressão", ix(5, 1), "INDEX(LINEST(...);5;1)"],
            ["SQ resíduos", ix(5, 2), "INDEX(LINEST(...);5;2)"],
            [], ["Coeficiente", "Valor", "Erro-padrão", "t", "p-valor"]]
    # LINEST devolve os coeficientes em ordem invertida: último X primeiro, intercepto por último.
    for pos, nome in enumerate(["(Intercepto)"] + nomes):
        c = (k + 1) if pos == 0 else (k - pos + 1)
        r = len(conf) + 1
        conf.append([nome, ix(1, c), ix(2, c), Formula(f"B{r}/C{r}"), Formula(f"TDIST(ABS(D{r}),$B$6,2)")])
    conf += [[], ["DADOS DE ESTUDO informados por você. Compare com o app; diferenças pequenas de arredondamento são normais."]]
    return gerar_xlsx([{"nome": "Dados", "cabecalho": [nome_y] + nomes, "linhas": linhas},
                       {"nome": "Conferência", "cabecalho": conf[0], "linhas": conf[1:]}])


@router.post("/api/academia/lab/regressao")
def lab_regressao(corpo: DadosLab, request: Request):
    if not _limitar(request.client.host if request.client else "?"):
        raise HTTPException(429, "Muitas tentativas em pouco tempo. Aguarde alguns minutos.")
    return calcular(corpo)


@router.post("/api/academia/lab/planilha")
def lab_planilha(corpo: DadosLab, request: Request):
    if not _limitar(request.client.host if request.client else "?"):
        raise HTTPException(429, "Muitas tentativas em pouco tempo. Aguarde alguns minutos.")
    return Response(planilha(corpo), media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    headers={"Content-Disposition": 'attachment; filename="laboratorio-conferencia-ficticio.xlsx"'})
