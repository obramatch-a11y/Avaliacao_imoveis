"""Projetos privados. Manifesto e blocos são gravados no mesmo commit do Firestore."""
import asyncio
import hashlib
import hmac
import re

import httpx
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from app import conta

router = APIRouter(prefix="/auth/projetos")
BLOCO = 800_000
LIMITE = 8_000_000
ID = re.compile(r"[a-zA-Z0-9_-]{6,80}")


def resposta(status=200, **dados):
    return JSONResponse(dados, status_code=status, headers={"Cache-Control":"private, no-store", "Vary":"Cookie"})


def sessao(request):
    u = conta.ler_sessao(request.cookies.get(conta.COOKIE))
    if u and str(u["sub"]).isdigit():
        return u["sub"]


def identidade(sub):
    return hashlib.sha256(("avaliacoes/v1/" + sub).encode()).hexdigest()


@router.post("/acesso")
async def acesso(request: Request):
    sub = sessao(request)
    if not sub:
        return resposta(401)
    chave = hmac.new(conta._segredo(), ("projetos/v1/" + sub).encode(), hashlib.sha256)
    return resposta(conta=identidade(sub), chave=chave.hexdigest(), ativo=conta.cofre_disponivel())


def escritas(nome, versao, dados, anteriores):
    partes = [dados[i:i+BLOCO] for i in range(0, len(dados), BLOCO)]
    ops = []
    for i, parte in enumerate(partes):
        campos = {"bloco":{"stringValue":parte}}
        doc = nome if not i else f"{nome}/blocos/{i}"
        op = {"update":{"name":doc, "fields":campos}}
        if not i:
            campos["quantidade"] = {"integerValue":str(len(partes))}
            op["currentDocument"] = {"updateTime":versao} if versao else {"exists":False}
        ops.append(op)
    for i in range(len(partes), anteriores):
        ops.append({"delete":f"{nome}/blocos/{i}"})
    return ops


async def listar(cli, url):
    itens = []
    params = {"pageSize":100, "mask.fieldPaths":"quantidade"}
    while True:
        r = await cli.get(url, params=params)
        r.raise_for_status()
        pagina = r.json()
        for doc in pagina.get("documents", []):
            pid = doc["name"].split("/")[-1]
            if ID.fullmatch(pid):
                itens.append({"id":pid, "versao":doc["updateTime"]})
        if not pagina.get("nextPageToken"):
            return resposta(projetos=itens)
        params["pageToken"] = pagina["nextPageToken"]


async def documento(cli, raiz, nome, request):
    url = "https://firestore.googleapis.com/v1/" + nome
    r = await cli.get(url)
    versao, n = "", 0
    if r.status_code != 404:
        r.raise_for_status()
        doc = r.json()
        versao = doc["updateTime"]
        n = int(doc["fields"]["quantidade"]["integerValue"])
        if not 1 <= n <= LIMITE // BLOCO:
            return resposta(503)
    if request.method == "GET":
        if not versao:
            return resposta(404)
        async def ler(i):
            parte = await cli.get(f"{url}/blocos/{i}")
            parte.raise_for_status()
            return parte.json()["fields"]["bloco"]["stringValue"]
        partes = await asyncio.gather(*(ler(i) for i in range(1, n)))
        return resposta(versao=versao, dados=doc["fields"]["bloco"]["stringValue"]+"".join(partes))
    if request.headers.get("x-versao", "") != versao:
        return resposta(409)
    bruto = bytearray()
    async for chunk in request.stream():
        if len(bruto)+len(chunk) > LIMITE:
            return resposta(413)
        bruto.extend(chunk)
    if len(bruto)<40 or not re.fullmatch(rb"[A-Za-z0-9+/]+={0,2}", bruto):
        return resposta(422)
    ops = escritas(nome, versao, bruto.decode("ascii"), n)
    r = await cli.post(raiz+":commit", json={"writes":ops})
    if r.status_code in (409,412) or (r.status_code == 400 and
            r.json().get("error",{}).get("status") == "FAILED_PRECONDITION"):
        return resposta(409)
    r.raise_for_status()
    return resposta(versao=r.json()["writeResults"][0]["updateTime"])


@router.get("")
@router.api_route("/{pid}", methods=["GET","PUT"])
async def projetos(request: Request, pid: str = ""):
    sub = sessao(request)
    if not sub:
        return resposta(401)
    if request.headers.get("x-conta") != identidade(sub):
        return resposta(403)
    if pid and not ID.fullmatch(pid):
        return resposta(422)
    d = conta._conta_servico()
    if not d:
        return resposta(503)
    try:
        async with httpx.AsyncClient(timeout=25) as cli:
            token = await conta._token_acesso(cli, d)
            if not token:
                return resposta(503)
            cli.headers["Authorization"] = "Bearer " + token
            base = f"projects/{d['project_id']}/databases/(default)/documents"
            raiz = "https://firestore.googleapis.com/v1/" + base
            colecao = f"/chaves_usuario/{sub}/avaliacoes"
            if not pid:
                return await listar(cli, raiz+colecao)
            return await documento(cli, raiz, base+colecao+"/"+pid, request)
    except (httpx.HTTPError, KeyError, ValueError, TypeError, IndexError, RuntimeError):
        return resposta(503)
