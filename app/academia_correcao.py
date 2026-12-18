"""Correção no servidor dos dez casos integrais da Academia.

O gabarito mora só em app/casos_integrais.json e nunca é enviado ao navegador.
Os dados dos casos são FICTÍCIOS. A nota não é certificado nem comprova habilitação.
"""
import copy
import io
import json
import re
import threading
import time
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query, Request, Response
from pydantic import BaseModel, Field

router = APIRouter()
_DADOS = json.loads((Path(__file__).with_name("casos_integrais.json")).read_text(encoding="utf-8"))
CASOS = _DADOS["casos"]
_NUM = re.compile(r"^(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$")
TOLERANCIA = 0.05
MINIMO_TEXTO = 80
# limite simples por IP: frear tentativa em massa de descobrir o gabarito
_JANELA, _MAXIMO = 600.0, 40
_usos: dict[str, list[float]] = {}
_trava = threading.Lock()


# Três níveis. Guiado: base padrão, dicas e planilha com o passo a passo; não vale aprovação.
# Supervisionado: base padrão, devolutiva completa depois de corrigir. Independente: base com valores
# monetários em outra escala (semente do aluno), sem dicas nem consequências na devolutiva.
NIVEIS = ("guiado", "supervisionado", "independente")
FATORES = (1.04, 1.06, 1.08, 1.10, 1.12, 0.92, 0.94, 0.96)
_TOKEN = re.compile(r"\{\{([mn]):([\d.]+)\}\}")


def fator(semente: int) -> float:
    """Semente 0 é a base padrão (fator 1). Semente ≥ 1 escolhe um dos oito fatores de escala monetária."""
    return 1.0 if semente == 0 else FATORES[(semente - 1) % len(FATORES)]


def _fmt(x: float, milhar: bool) -> str:
    x = round(x, 2)
    if x == int(x):
        return f"{int(x):,}".replace(",", ".") if milhar else str(int(x))
    txt = f"{x:,.2f}" if milhar else f"{x:.2f}"
    txt = txt.rstrip("0")
    return txt.replace(",", "X").replace(".", ",").replace("X", ".")


def render(obj, f: float):
    """Aplica o fator às células {"m": x} e às marcas {{m:x}} / {{n:x}} de texto (m com separador de milhar)."""
    if isinstance(obj, dict):
        if set(obj) == {"m"}:
            v = round(obj["m"] * f, 2)
            return int(v) if v == int(v) else v
        return {k: render(v, f) for k, v in obj.items()}
    if isinstance(obj, list):
        return [render(v, f) for v in obj]
    if isinstance(obj, str):
        return _TOKEN.sub(lambda m: _fmt(float(m[2]) * f, m[1] == "m"), obj)
    return obj


def caso_renderizado(i: int, semente: int = 0) -> dict:
    return render(copy.deepcopy(CASOS[i]), fator(semente))


def numero(texto) -> float:
    """Formato brasileiro: 1.234,56 · R$ e % opcionais. Inválido devolve NaN."""
    s = str("" if texto is None else texto).strip()
    s = re.sub(r"^R\$\s*", "", s)
    s = re.sub(r"\s*%$", "", s)
    if not _NUM.match(s):
        return float("nan")
    return float(s.replace(".", "").replace(",", "."))


def corrigir(i: int, resposta: dict, nivel: str = "supervisionado", semente: int = 0) -> dict:
    f = fator(semente)
    c = caso_renderizado(i, semente)
    if (len((resposta.get("justification") or "").strip()) < MINIMO_TEXTO
            or len((resposta.get("defense") or "").strip()) < MINIMO_TEXTO):
        return {"complete": False,
                "message": "Entrega incompleta. Escreva a justificativa e a defesa com pelo menos 80 caracteres cada."}
    cego = nivel == "independente"
    pontos, critico, erros = 0, False, []
    numeros = resposta.get("numbers") or []
    for k, n in enumerate(c["numeros"]):
        esperado = CASOS[i]["numeros"][k]["esperado"] * (f if n.get("escala") else 1)
        v = numero(numeros[k]) if k < len(numeros) else float("nan")
        if v == v and abs(v - esperado) <= TOLERANCIA:
            pontos += 2
        else:
            erros.append(n["rotulo"] if cego else f'{n["rotulo"]} · {n["dica"]}')
    decisoes = resposta.get("decisions") or []
    for k, d in enumerate(c["decisoes"]):
        escolha = decisoes[k] if k < len(decisoes) else None
        if escolha == d["correta"]:
            pontos += 2
        else:
            critico = critico or d["critica"]
            tem = isinstance(escolha, int) and 0 <= escolha < len(d["opcoes"])
            erros.append(d["pergunta"] if cego else f'{d["pergunta"]} · ' + (d["opcoes"][escolha]["consequencia"] if tem else "Sem resposta."))
    aprovado = pontos > 7 and not critico
    saida = {"complete": True, "points": pontos, "critical": critico, "pass": aprovado, "errors": erros,
             "level": nivel, "counts": nivel != "guiado"}
    if aprovado and not cego:  # resultado de referência só depois de aprovado e nunca no nível independente
        saida["reference"] = [[n["rotulo"], round(n["esperado"] * (f if n.get("escala") else 1), 2)] for n in CASOS[i]["numeros"]]
    return saida


def publico(c: dict) -> dict:
    """Parte de um caso que vai ao navegador: sem gabarito, sem consequências, sem alternativa correta."""
    return {
        "title": c["titulo"], "method": c["metodo"], "norm": c["norma"], "request": c["solicitacao"],
        "purpose": c["finalidade"], "docs": c["documentos"], "property": c["imovel"],
        "restrictions": c["restricoes"], "sketch": c["croqui"], "columns": c["colunas"], "rows": c["linhas"],
        "problem": c["problema"],
        "numbers": [[n["rotulo"], n["dica"]] for n in c["numeros"]],
        "decisions": [{"q": d["pergunta"], "options": [o["texto"] for o in d["opcoes"]]} for d in c["decisoes"]],
    }


def variante(i: int, semente: int) -> dict:
    """Caso na escala da semente (0 = base padrão). Não contém gabarito."""
    return publico(caso_renderizado(i, semente))


class RespostaCaso(BaseModel):
    level: str = "supervisionado"
    seed: int = Field(0, ge=0, le=999999)
    numbers: list[str | None] = Field(default_factory=list, max_length=5)
    decisions: list[int | None] = Field(default_factory=list, max_length=5)
    justification: str = Field("", max_length=8000)
    defense: str = Field("", max_length=8000)


def _limitar(ip: str):
    agora = time.monotonic()
    with _trava:
        usos = [t for t in _usos.get(ip, []) if agora - t < _JANELA]
        if len(usos) >= _MAXIMO:
            _usos[ip] = usos
            return False
        usos.append(agora)
        _usos[ip] = usos
        if len(_usos) > 5000:
            for k in [k for k, v in _usos.items() if not v or agora - v[-1] >= _JANELA]:
                _usos.pop(k, None)
        return True


@router.post("/api/academia/casos/{i}/corrigir")
def corrigir_caso(i: int, corpo: RespostaCaso, request: Request):
    if not 0 <= i < len(CASOS):
        raise HTTPException(404, "Caso inexistente.")
    ip = (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "?")).split(",")[0].strip()
    if not _limitar(ip):
        raise HTTPException(429, "Muitas correções em pouco tempo. Aguarde alguns minutos e tente de novo.")
    _nivel(corpo.level, corpo.seed)
    return corrigir(i, corpo.model_dump(), corpo.level, corpo.seed)


def _nivel(nivel: str, semente: int):
    """Guiado e supervisionado usam a base padrão (semente 0). Independente exige semente ≥ 1."""
    if nivel not in NIVEIS:
        raise HTTPException(422, "Nível inválido.")
    if (nivel == "independente") != (semente >= 1):
        raise HTTPException(422, "O nível independente exige semente ≥ 1; os demais usam a base padrão (semente 0).")


@router.get("/api/academia/casos/{i}/variante")
def variante_caso(i: int, semente: int = Query(1, ge=1, le=999999)):
    if not 0 <= i < len(CASOS):
        raise HTTPException(404, "Caso inexistente.")
    return variante(i, semente)


@router.get("/api/academia/casos/{i}/planilha")
def planilha_caso(i: int, nivel: str = "supervisionado", semente: int = Query(0, ge=0, le=999999)):
    if not 0 <= i < len(CASOS):
        raise HTTPException(404, "Caso inexistente.")
    _nivel(nivel, semente)
    if nivel == "guiado" and semente:
        raise HTTPException(422, "A planilha guiada só existe para a base padrão.")
    from .academia_planilhas import gerar
    return Response(gerar(i, nivel, semente), media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    headers={"Content-Disposition": f'attachment; filename="caso-{i + 1}-{nivel}-ficticio.xlsx"'})


@router.get("/api/academia/professor/{aula}/planilha")
def planilha_professor(aula: str, resolvida: bool = False):
    from .professor_planilhas import MODELOS, gerar
    if aula not in MODELOS:
        raise HTTPException(404, "Aula inexistente.")
    estado = "resolvida" if resolvida else "inicial"
    return Response(gerar(aula, resolvida), media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    headers={"Content-Disposition": f'attachment; filename="professor-{aula}-{estado}-simulado.xlsx"'})
