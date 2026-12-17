"""Correção no servidor dos dez casos integrais da Academia.

O gabarito mora só em app/casos_integrais.json e nunca é enviado ao navegador.
Os dados dos casos são FICTÍCIOS. A nota não é certificado nem comprova habilitação.
"""
import json
import re
import threading
import time
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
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


def numero(texto) -> float:
    """Formato brasileiro: 1.234,56 · R$ e % opcionais. Inválido devolve NaN."""
    s = str("" if texto is None else texto).strip()
    s = re.sub(r"^R\$\s*", "", s)
    s = re.sub(r"\s*%$", "", s)
    if not _NUM.match(s):
        return float("nan")
    return float(s.replace(".", "").replace(",", "."))


def corrigir(i: int, resposta: dict) -> dict:
    c = CASOS[i]
    if (len((resposta.get("justification") or "").strip()) < MINIMO_TEXTO
            or len((resposta.get("defense") or "").strip()) < MINIMO_TEXTO):
        return {"complete": False,
                "message": "Entrega incompleta. Escreva a justificativa e a defesa com pelo menos 80 caracteres cada."}
    pontos, critico, erros = 0, False, []
    numeros = resposta.get("numbers") or []
    for k, n in enumerate(c["numeros"]):
        v = numero(numeros[k]) if k < len(numeros) else float("nan")
        if v == v and abs(v - n["esperado"]) <= TOLERANCIA:
            pontos += 2
        else:
            erros.append(f'{n["rotulo"]} · {n["dica"]}')
    decisoes = resposta.get("decisions") or []
    for k, d in enumerate(c["decisoes"]):
        escolha = decisoes[k] if k < len(decisoes) else None
        if escolha == d["correta"]:
            pontos += 2
        else:
            critico = critico or d["critica"]
            tem = isinstance(escolha, int) and 0 <= escolha < len(d["opcoes"])
            erros.append(f'{d["pergunta"]} · ' + (d["opcoes"][escolha]["consequencia"] if tem else "Sem resposta."))
    aprovado = pontos > 7 and not critico
    saida = {"complete": True, "points": pontos, "critical": critico, "pass": aprovado, "errors": erros}
    if aprovado:  # resultado de referência só depois de aprovado
        saida["reference"] = [[n["rotulo"], n["esperado"]] for n in c["numeros"]]
    return saida


class RespostaCaso(BaseModel):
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
    return corrigir(i, corpo.model_dump())
