import httpx
import os
import re
import json
from fastapi.responses import JSONResponse
from datetime import datetime
from typing import Optional
from fastapi import Body, FastAPI, Form, Request
from fastapi.responses import HTMLResponse, RedirectResponse, Response
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from app import conta, ia
from app.exporter import gerar_csv
from app.models import AmostraMercado, BuscaImovelInput
from app.normalizer import normalizar_registro_bruto
from app.qualidade import avaliar
from app.scrapers.chaves_mcp import ChavesNaMaoMCPScraper
from app.scrapers.olx import OLXScraper

from app.cub import router as boletins_router
from app.sinapi_caixa import router as caixa_router, sinapi as sinapi_router
from app.orca_xlsx import orca as orca_router
import app.orca_pdf  # noqa: F401  registra /api/orca/pdf e /api/orca/composicao no mesmo roteador
from app.laboratorio import router as laboratorio_router
from app.academia_correcao import router as academia_correcao_router

FONTES = {"olx": OLXScraper, "chaves": ChavesNaMaoMCPScraper}


async def coletar_fontes(params, fontes, ao_progredir=None, cancelado=None, chave_api=None):
    """Roda as fontes escolhidas em paralelo; uma fonte com falha não derruba as outras."""
    import asyncio
    escolhidas = [k for k in fontes if k in FONTES] or ["olx"]
    scrapers = [FONTES[k]() for k in escolhidas]
    for sc in scrapers:
        sc.chave_api = chave_api
    por_fonte: dict[str, list[dict]] = {}

    def mk(sc):
        def cb(pagina, lista):
            por_fonte[sc.nome_fonte] = lista
            if ao_progredir:
                ao_progredir(pagina, [i for l in por_fonte.values() for i in l])
        return cb

    resultados = await asyncio.gather(
        *[sc.buscar(params, ao_progredir=mk(sc), cancelado=cancelado) for sc in scrapers], return_exceptions=True
    )
    brutos, diag = [], []
    for sc, r in zip(scrapers, resultados):
        if isinstance(r, Exception):
            diag.append(f"{sc.nome_fonte}: não foi possível consultar agora ({type(r).__name__}).")
            continue
        brutos += r
        diag += [f"{sc.nome_fonte}: {d}" for d in sc.diagnostico]
        diag.append(f"{sc.nome_fonte}: {len(r)} anúncio(s) coletado(s).")
    return brutos, diag

app = FastAPI(title="Inferência Estatística", version="0.2.0")

# No proxy/CDN do Firebase, conteúdo dinâmico pode conter dados de um usuário.
# Não alteramos o comportamento de cache da instalação existente no Render.
if os.getenv("OBRAMATCH_FIREBASE_HOSTING") == "1":
    @app.middleware("http")
    async def sem_cache_dinamico(request: Request, call_next):
        response = await call_next(request)
        if not request.url.path.startswith("/static/"):
            response.headers["Cache-Control"] = "private, no-store"
        return response


@app.get("/healthz", include_in_schema=False)
async def healthz():
    return {"ok": True}

app.include_router(boletins_router)
app.include_router(caixa_router)
app.include_router(sinapi_router)
app.include_router(orca_router)
app.include_router(laboratorio_router)
app.include_router(academia_correcao_router)
from app.academia_lab import router as academia_lab_router  # noqa: E402
app.include_router(academia_lab_router)


def chave_valida(texto: str) -> str | None:
    """Aceita só o formato de um token (letras, números, - e _). Nunca é registrada em log."""
    t = (texto or "").strip()
    return t if re.fullmatch(r"[A-Za-z0-9_-]{16,80}", t) else None


@app.get("/canal")
async def canal():
    """Informa se o servidor já tem um canal de coleta próprio (sem precisar da chave da pessoa)."""
    return {"servidor": bool(("".join((os.getenv("OLX_FETCH_TEMPLATE") or "").split())) or os.getenv("OLX_PROXY_URL"))}


def usuario_da(request: Request | None) -> dict | None:
    return conta.ler_sessao(request.cookies.get(conta.COOKIE)) if request is not None else None


async def chave_do_pedido(request: Request, enviada: str = "") -> str | None:
    """Chave enviada pelo navegador ou, se a pessoa estiver logada, a guardada na conta dela."""
    c = chave_valida(enviada)
    if c:
        return c
    u = usuario_da(request)
    return await conta.buscar_chave(u["sub"]) if u else None


@app.get("/auth/config")
async def auth_config(request: Request):
    u = usuario_da(request)
    tem = bool(u and await conta.buscar_chave(u["sub"]))
    return {
        "login": conta.login_disponivel(), "client_id": conta.client_id() if conta.login_disponivel() else "",
        "cofre": conta.cofre_disponivel(), "ia_servidor": ia.disponivel(), "cofre_motivo": "ok" if conta.cofre_disponivel() else conta.motivo_sem_cofre(), "usuario": {"nome": u["nome"], "email": u["email"]} if u else None, "tem_chave": tem,
    }


@app.post("/auth/google")
async def auth_google(credential: str = Form("")):
    u = await conta.verificar_google(credential)
    if not u:
        return JSONResponse({"ok": False, "erro": "Não foi possível confirmar o login com o Google."}, status_code=401)
    resp = JSONResponse({"ok": True, "usuario": {"nome": u["nome"], "email": u["email"]}, "tem_chave": bool(await conta.buscar_chave(u["sub"]))})
    resp.set_cookie(conta.COOKIE, conta.criar_sessao(u), max_age=conta.DURACAO, httponly=True, secure=True, samesite="lax")
    return resp


@app.get("/auth/ia")
async def auth_ia_ler(request: Request):
    """Chave de IA do próprio usuário logado (cifrada em repouso; só volta para a sessão dele)."""
    u = usuario_da(request)
    if not u:
        return JSONResponse({"ok": False, "motivo": "sem_login"}, status_code=401)
    if not conta.cofre_disponivel():
        return {"ok": True, "cofre": False}
    d = await conta.buscar_extra(u["sub"])
    return JSONResponse({"ok": True, "cofre": True, "chave": d.get("ia_chave", ""), "modelo": d.get("ia_modelo", "")}, headers={"Cache-Control": "no-store"})


@app.post("/auth/ia")
async def auth_ia_gravar(request: Request, chave: str = Form(""), modelo: str = Form("")):
    u = usuario_da(request)
    if not u:
        return JSONResponse({"ok": False, "motivo": "sem_login"}, status_code=401)
    chave, modelo = chave.strip(), modelo.strip()[:60]
    if not (20 <= len(chave) <= 200) or " " in chave:
        return JSONResponse({"ok": False, "erro": "Chave com formato inesperado."}, status_code=422)
    campos = {"ia_chave_cifrada": conta.cifrar(chave)}
    if modelo:
        campos["ia_modelo"] = modelo
    return {"ok": await conta.guardar_extra(u["sub"], u["email"], campos)}


@app.post("/auth/ia/remover")
async def auth_ia_remover(request: Request):
    u = usuario_da(request)
    return {"ok": bool(u and await conta.remover_extra(u["sub"]))}


@app.post("/api/ia/extrair")
async def api_ia_extrair(request: Request, corpo: dict = Body(...)):
    """IA da plataforma para quem está logado e não tem chave própria. A chave do operador nunca é exposta."""
    u = usuario_da(request)
    if not u:
        return JSONResponse({"erro": "Entre com o Google para usar a IA da plataforma."}, status_code=401)
    if not ia.disponivel():
        return JSONResponse({"erro": "A IA da plataforma não está ativada neste servidor."}, status_code=503)
    texto = str(corpo.get("texto") or "").strip()
    if len(texto) < 10 or len(texto) > ia.MAX_TEXTO:
        return JSONResponse({"erro": f"Envie a descrição do anúncio (10 a {ia.MAX_TEXTO} caracteres)."}, status_code=422)
    limite = ia.limite_ok(u["sub"])
    if limite:
        return JSONResponse({"erro": limite}, status_code=429)
    try:
        itens, rej = await ia.extrair(texto)
    except RuntimeError as e:
        msg = "A cota gratuita da IA está esgotada no momento. Tente mais tarde." if str(e) == "cota" else "A IA não respondeu como esperado. Tente novamente."
        return JSONResponse({"erro": msg}, status_code=502)
    except Exception:  # noqa: BLE001
        return JSONResponse({"erro": "Falha de rede ao consultar a IA."}, status_code=502)
    return {"itens": itens, "rejeitados": rej, "modelo": ia.modelo()}


def _ia_porta(request: Request):
    """Login + chave do operador + limite por pessoa. Devolve (usuario, None) ou (None, resposta de erro)."""
    u = usuario_da(request)
    if not u:
        return None, JSONResponse({"erro": "Entre com o Google para usar a IA da plataforma."}, status_code=401)
    if not ia.disponivel():
        return None, JSONResponse({"erro": "A IA da plataforma não está ativada neste servidor."}, status_code=503)
    lim = ia.limite_ok(u["sub"])
    if lim:
        return None, JSONResponse({"erro": lim}, status_code=429)
    return u, None


def _ia_erro(e: Exception):
    if isinstance(e, RuntimeError):
        msg = "A cota gratuita da IA está esgotada no momento. Tente mais tarde." if str(e) == "cota" else "A IA não respondeu como esperado. Tente novamente."
    else:
        import logging
        logging.getLogger("uvicorn.error").warning("IA: %s: %s", type(e).__name__, str(e)[:200])
        msg = f"Falha ao consultar a IA ({type(e).__name__}). Tente de novo."
    return JSONResponse({"erro": msg}, status_code=502)


@app.get("/versao")
async def versao():
    """Commit em execução (o Render define RENDER_GIT_COMMIT): confirma que o site publicado corresponde ao código."""
    import os as _os
    return {"commit": (_os.getenv("RENDER_GIT_COMMIT") or _os.getenv("APP_GIT_COMMIT") or "desconhecido")[:40], "servico": _os.getenv("RENDER_SERVICE_NAME") or _os.getenv("K_SERVICE") or ""}


@app.post("/api/ia/fotos")
async def api_ia_fotos(request: Request, corpo: dict = Body(...)):
    """Lê até 3 fotos públicas de um anúncio e sugere conservação/padrão/piscina/varanda (tudo inferido)."""
    urls = [x for x in (corpo.get("fotos") or []) if isinstance(x, str) and x.startswith("https://")][:3]
    if not urls:
        return JSONResponse({"erro": "Esta amostra não tem fotos públicas (https) para analisar."}, status_code=422)
    u, erro = _ia_porta(request)
    if erro:
        return erro
    try:
        itens, obs, lidas = await ia.analisar_fotos(urls)
    except Exception as e:  # noqa: BLE001
        return _ia_erro(e)
    if not lidas:
        return JSONResponse({"erro": "Não consegui baixar as fotos deste anúncio (o site da foto pode bloquear leitores automáticos)."}, status_code=422)
    return {"itens": itens, "observacoes": obs, "fotos_lidas": lidas, "modelo": ia.modelo()}


@app.post("/api/ia/texto")
async def api_ia_texto(request: Request, corpo: dict = Body(...)):
    """Explica o modelo ou redige rascunho do laudo, a partir de NÚMEROS agregados (sem dados de cliente)."""
    tipo = corpo.get("tipo")
    dados = corpo.get("dados")
    if tipo not in ("professor", "explicar", "laudo", "parecer", "consultor", "conversa", "ficha", "custos_ajuda", "custos_relatorio") or not isinstance(dados, (dict, list)):
        return JSONResponse({"erro": "Pedido inválido."}, status_code=422)
    import json as _json
    if len(_json.dumps(dados, ensure_ascii=False)) > ia.MAX_DADOS:
        return JSONResponse({"erro": "Dados grandes demais para enviar."}, status_code=422)
    u, erro = _ia_porta(request)
    if erro:
        return erro
    try:
        texto, fora = await ia.gerar_texto(tipo, dados)
    except Exception as e:  # noqa: BLE001
        return _ia_erro(e)
    return {"texto": texto, "numeros_fora": fora, "modelo": ia.modelo(), "provedor": ia.ULTIMO_PROVEDOR}


@app.post("/auth/sair")
async def auth_sair():
    resp = JSONResponse({"ok": True})
    resp.delete_cookie(conta.COOKIE)
    return resp


@app.post("/chave/remover")
async def remover_chave_conta(request: Request):
    u = usuario_da(request)
    return {"ok": await conta.remover_chave(u["sub"]) if u else False}


@app.post("/chave/validar")
async def validar_chave(request: Request, chave: str = Form("")):
    """Testa a chave do ScrapingAnt consultando só o saldo de créditos. Não guarda nada no servidor."""
    c = chave_valida(chave)
    if not c:
        return {"ok": False, "erro": "Isto não parece uma chave do ScrapingAnt. Copie o campo “API token” do painel."}
    try:
        async with httpx.AsyncClient(timeout=15.0) as cli:
            r = await cli.get("https://api.scrapingant.com/v2/usage", params={"x-api-key": c})
    except Exception:
        return {"ok": False, "incerto": True, "erro": "Não consegui falar com o ScrapingAnt agora. Tente de novo em instantes."}
    if r.status_code in (401, 403, 422):
        return {"ok": False, "erro": "O ScrapingAnt não reconheceu esta chave. Confira se copiou o token inteiro."}
    if r.status_code != 200:
        return {"ok": False, "incerto": True, "erro": "O ScrapingAnt não respondeu como esperado. Tente de novo em instantes."}
    try:
        j = r.json()
    except ValueError:
        j = {}
    u = usuario_da(request)
    guardada = await conta.guardar_chave(u["sub"], u["email"], c) if u else False
    return {"ok": True, "restantes": j.get("remained_credits"), "total": j.get("plan_total_credits"), "na_conta": guardada}
templates = Jinja2Templates(directory=str(__import__("pathlib").Path(__file__).resolve().parent.parent / "templates"))
app.mount("/static", StaticFiles(directory=str(__import__("pathlib").Path(__file__).resolve().parent.parent / "static")), name="static")


def _brl(v) -> str:
    """1234567.0 -> '1.234.567' (sem casas decimais; valores monetários inteiros em reais)."""
    try:
        return f"{round(float(v)):,}".replace(",", ".")
    except (TypeError, ValueError):
        return "–"


def _num(v) -> str:
    """98.0 -> '98'; 52.68 -> '52,68'."""
    try:
        f = float(v)
    except (TypeError, ValueError):
        return "–"
    return (f"{f:.2f}".rstrip("0").rstrip(".")).replace(".", ",")


templates.env.filters["brl"] = _brl
templates.env.filters["num"] = _num

ULTIMA_COLETA: list[AmostraMercado] = []
ULTIMA_META: dict = {}  # parâmetros e metadados da coleta que gerou ULTIMA_COLETA (nunca mostrar amostras sem eles)


def avaliar_grau_nbr14653(total_validas: int) -> str:
    if total_validas >= 15:
        return "Atinge mínimo amostral para Grau III (≥ 15 dados, verificar relação com nº de variáveis)."
    if total_validas >= 10:
        return "Atinge mínimo amostral para Grau II (≥ 10 dados)."
    if total_validas >= 5:
        return "Atinge mínimo amostral para Grau I (≥ 5 dados)."
    return "Abaixo do mínimo de 5 dados da NBR 14653-2. Amplie o raio ou páginas de busca."


def normalizar_lista(brutos: list[dict], params: BuscaImovelInput) -> list[AmostraMercado]:
    normalizados: list[AmostraMercado] = []
    vistos_assinatura: set[tuple] = set()
    for item in brutos:
        amostra = normalizar_registro_bruto(
            idx=len(normalizados) + 1,
            raw=item,
            uf=params.uf,
            cidade=item.get("_cidade") or params.cidade,
            tipo_imovel=params.tipo_imovel,
            finalidade=params.finalidade,
        )
        amostra.fora_filtros, amostra.motivos, amostra.completude = avaliar(
            amostra, params, f"{item.get('titulo', '')} {item.get('detalhes', '')}"
        )
        # Duplicidade: mesmo endereço do anúncio, ou mesma combinação bairro+área+preço+quartos (só quando há área e preço)
        chaves_dup = []
        if amostra.url_anuncio:
            chaves_dup.append(("url", amostra.url_anuncio.split("?")[0].rstrip("/")))
        if amostra.area_m2 and amostra.valor_oferta and amostra.bairro != "NAO_INFORMADO":
            chaves_dup.append(("sig", amostra.bairro.lower(), amostra.area_m2, amostra.valor_oferta, amostra.quartos))
        if any(k in vistos_assinatura for k in chaves_dup):
            continue
        vistos_assinatura.update(chaves_dup)
        normalizados.append(amostra)
    return normalizados


def _meta_coleta(inicio: float, fontes: list[str]) -> dict:
    import time as _time
    nomes = {"olx": "OLX", "chaves": "Chaves na Mão"}
    return {"quando": _time.strftime("%d/%m %H:%M", _time.gmtime(inicio - 3 * 3600)),  # horário de Brasília
            "fontes": " + ".join(nomes.get(f, f) for f in fontes)}


def _resposta_resultado(request: Request, normalizados, params, diagnostico, coleta_ativa=None, meta=None):
    validas = sum(1 for a in normalizados if a.alerta_saneamento == "OK")
    return templates.TemplateResponse(
        "index.html",
        {
            "request": request,
            "amostras": normalizados,
            "status_nbr": avaliar_grau_nbr14653(validas),
            "filtros": params.model_dump(),
            "diagnostico": diagnostico,
            "coleta_ativa": coleta_ativa,
            "meta": meta,
        },
    )


JOBS: dict[str, dict] = {}
MAX_LOCAIS = 12


def expandir_locais(cidade: str, bairro: str) -> list[tuple[str, str]]:
    """Cidades separadas por ';'. Bairros separados por ';' ou ','; um grupo 'Cidade: b1, b2' vale só para essa cidade,
    e bairros sem cidade valem para todas. Sem bairro, busca a cidade inteira."""
    cidades = [c.strip() for c in re.split(r"[;\n]", cidade or "") if c.strip()]
    chave = lambda t: re.sub(r"\s+", " ", t.strip().lower())
    por_cidade: dict[str, list[str]] = {}
    gerais: list[str] = []
    for grupo in re.split(r"[;\n]", bairro or ""):
        grupo = grupo.strip()
        if not grupo:
            continue
        if ":" in grupo:
            c, resto = grupo.split(":", 1)
            por_cidade.setdefault(chave(c), []).extend(b.strip() for b in resto.split(",") if b.strip())
        else:
            gerais.extend(b.strip() for b in grupo.split(",") if b.strip())
    saida: list[tuple[str, str]] = []
    for c in cidades:
        bs = por_cidade.get(chave(c), []) + gerais
        bs = list(dict.fromkeys(bs)) or [""]
        saida += [(c, b) for b in bs]
    return saida


async def _rodar_job(job_id: str):
    job = JOBS[job_id]

    def progresso(pagina: int, coletados: list[dict]):
        job["pagina"] = pagina
        job["encontrados"] = len(coletados)
        job["parcial"] = list(coletados)
        job["previa"] = [
            {"titulo": (c.get("titulo") or "")[:70], "preco": c.get("preco") or ""} for c in coletados[-5:]
        ]

    try:
        locais = expandir_locais(job["params"].cidade, job["params"].bairro or "")
        brutos, diag, acum = [], [], []
        for i, (cid, bai) in enumerate(locais, 1):
            if job["cancelar"]:
                break
            job["local"] = f"{cid}{' / ' + bai if bai else ''} ({i}/{len(locais)})"
            p_i = job["params"].model_copy(update={"cidade": cid, "bairro": bai})

            def prog_i(pagina, coletados, _c=cid, _b=bai):
                progresso(pagina, acum + [dict(x, _cidade=_c) for x in coletados])

            b_i, d_i = await coletar_fontes(p_i, job["fontes"], ao_progredir=prog_i, cancelado=lambda: job["cancelar"], chave_api=job.get("chave"))
            b_i = [dict(x, _cidade=cid) for x in b_i]
            acum += b_i
            brutos += b_i
            rotulo = f"[{cid}{' / ' + bai if bai else ''}] " if len(locais) > 1 else ""
            diag += [rotulo + d for d in d_i]
        job["resultado"] = normalizar_lista(brutos, job["params"])
        job["diagnostico"] = diag
        job["estado"] = "interrompida" if job["cancelar"] else "concluida"
    except Exception as exc:  # noqa: BLE001
        job["estado"] = "erro"
        job["erro"] = f"Falha na coleta ({type(exc).__name__}). Tente novamente."


@app.post("/coleta")
async def iniciar_coleta(
    request: Request,
    uf: str = Form(...), cidade: str = Form(...), bairro: str = Form(""), finalidade: str = Form("VENDA"),
    tipo_imovel: str = Form("APARTAMENTO"), area_min: Optional[str] = Form(None), area_max: Optional[str] = Form(None),
    quartos_min: Optional[str] = Form(None), preco_min: Optional[str] = Form(None), preco_max: Optional[str] = Form(None),
    limite_paginas: int = Form(2),
    fontes: list[str] = Form(default=["olx", "chaves"]),
    chave: str = Form(""),
):
    import asyncio
    import time
    import uuid

    try:
        params = BuscaImovelInput(
            uf=uf, cidade=cidade, bairro=bairro, finalidade=finalidade, tipo_imovel=tipo_imovel,  # type: ignore
            area_min=float(area_min) if area_min else None, area_max=float(area_max) if area_max else None,
            quartos_min=int(quartos_min) if quartos_min else None,
            preco_min=float(preco_min) if preco_min else None, preco_max=float(preco_max) if preco_max else None,
            limite_paginas=limite_paginas,
        )
    except Exception:
        return JSONResponse({"erro": "Confira os campos informados (UF com 2 letras e cidade)."}, status_code=422)
    if len(expandir_locais(cidade, bairro)) > MAX_LOCAIS:
        return JSONResponse({"erro": f"Muitos locais: no máximo {MAX_LOCAIS} combinações de cidade e bairro por coleta."}, status_code=422)
    for antigo in [k for k, j in JOBS.items() if time.time() - j["inicio"] > 3600]:
        JOBS.pop(antigo, None)
    job_id = uuid.uuid4().hex[:12]
    JOBS[job_id] = {
        "params": params, "fontes": fontes, "estado": "rodando", "pagina": 0, "encontrados": 0,
        "chave": await chave_do_pedido(request, chave), "previa": [], "parcial": [], "cancelar": False, "resultado": None, "diagnostico": [], "erro": "", "inicio": time.time(),
    }
    JOBS[job_id]["tarefa"] = asyncio.create_task(_rodar_job(job_id))
    return {"id": job_id}


@app.get("/coleta/{job_id}")
async def status_coleta(job_id: str):
    j = JOBS.get(job_id)
    if not j:
        return JSONResponse({"erro": "Coleta não encontrada (o servidor pode ter reiniciado)."}, status_code=404)
    import time
    return {
        "estado": j["estado"], "pagina": j["pagina"], "paginas": j["params"].limite_paginas,
        "encontrados": j["encontrados"], "fontes": len(j["fontes"]), "previa": j["previa"], "erro": j["erro"],
        "segundos": int(time.time() - j["inicio"]), "local": j.get("local", ""),
    }


@app.post("/coleta/{job_id}/cancelar")
async def cancelar_coleta(job_id: str):
    j = JOBS.get(job_id)
    if j:
        j["cancelar"] = True
    return {"ok": bool(j)}


@app.get("/coleta/{job_id}/resultado", response_class=HTMLResponse)
async def resultado_coleta(request: Request, job_id: str, legado: int = 0):
    global ULTIMA_COLETA
    j = JOBS.get(job_id)
    # A coleta fica na memória do servidor, que o Render gratuito zera ao hibernar/reiniciar. Em vez de
    # redirecionar para a página inicial, entrega a estação: ela reabre o projeto salvo neste navegador
    # (chave coleta_id) ou informa com clareza que a coleta não está mais no servidor.
    if not j or (j["resultado"] is None and not j["parcial"]):
        return templates.TemplateResponse("base.html", {"request": request, "boot": {"coleta_id": job_id}})
    if j["resultado"] is not None:
        ULTIMA_COLETA = j["resultado"]
        diag, ativa = j["diagnostico"], None
    else:
        ULTIMA_COLETA = normalizar_lista(list(j["parcial"]), j["params"])
        diag, ativa = [], {"id": job_id, "n": j["encontrados"]}
    meta = _meta_coleta(j["inicio"], j["fontes"])
    ULTIMA_META.clear()
    ULTIMA_META.update({"params": j["params"].model_dump(), "meta": meta})
    if not legado:
        return templates.TemplateResponse("base.html", {"request": request, "boot": {"coleta_id": job_id}})
    return _resposta_resultado(request, ULTIMA_COLETA, j["params"], diag, ativa, meta)


@app.get("/base", response_class=HTMLResponse)
async def estacao_base(request: Request):
    return templates.TemplateResponse("base.html", {"request": request, "boot": {"coleta_id": None}})


@app.post("/api/exportar/xlsx")
async def api_exportar_xlsx(corpo: dict = Body(...)):
    from fastapi.responses import Response
    from app.xlsx_min import gerar_xlsx
    abas = corpo.get("abas") or []
    if not isinstance(abas, list) or not abas or len(abas) > 10:
        return JSONResponse({"erro": "abas inválidas"}, status_code=422)
    dados = gerar_xlsx(abas)
    return Response(dados, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    headers={"Content-Disposition": 'attachment; filename="amostras.xlsx"'})


@app.get("/", response_class=HTMLResponse)
async def home(request: Request, legado: int = 0):
    # A entrada principal usa a mesma estação dos resultados. O fluxo antigo
    # continua acessível explicitamente para preservar a compatibilidade.
    if not legado:
        return await estacao_base(request)
    return templates.TemplateResponse(
        "index.html",
        {
            "request": request,
            "amostras": ULTIMA_COLETA,
            "status_nbr": avaliar_grau_nbr14653(
                sum(1 for a in ULTIMA_COLETA if a.alerta_saneamento == "OK")
            )
            if ULTIMA_COLETA
            else None,
            # amostras sempre acompanhadas dos parâmetros da coleta que as gerou (antes: filtros vazios)
            "filtros": ULTIMA_META.get("params", {}) if ULTIMA_COLETA else {},
            "meta": ULTIMA_META.get("meta") if ULTIMA_COLETA else None,
        },
    )


@app.get("/debug-olx")
async def debug_olx(
    request: Request,
    uf: str = "PE",
    cidade: str = "Recife",
    bairro: str = "",
    tipo_imovel: str = "APARTAMENTO",
    finalidade: str = "VENDA",
):
    """Diagnóstico medido (JSON): código HTTP, tempo, bytes, dados estruturados e sinais de bloqueio.
    Faz 1 requisição por canal, sem retentativas. Se a pessoa estiver logada com chave guardada, compara os canais."""
    from app.diagnostico import diagnosticar

    params = BuscaImovelInput(
        uf=uf, cidade=cidade, bairro=bairro,
        finalidade=finalidade,  # type: ignore
        tipo_imovel=tipo_imovel,  # type: ignore
        limite_paginas=1,
    )
    return JSONResponse(await diagnosticar(params, await chave_do_pedido(request)))


_DIAG_FONTES = {"t": 0.0, "res": None}


@app.get("/diagnostico-fontes")
async def diagnostico_fontes(uf: str = "PE", cidade: str = "Recife", tipo_imovel: str = "APARTAMENTO", finalidade: str = "VENDA"):
    """Diagnóstico de fontes (somente leitura): mede, deste servidor, o que cada fonte devolve e quanto custa em memória/CPU.
    Uma requisição por recurso, sem proxy e sem disfarce; respeita o robots.txt. Resultado guardado por 2 minutos para não
    repetir pedidos às fontes."""
    import time as _t
    from app.diag_fontes import diagnosticar_fontes

    if not re.fullmatch(r"[A-Za-z]{2}", uf) or not (2 <= len(cidade) <= 60) or tipo_imovel not in ("APARTAMENTO", "CASA", "TERRENO", "COMERCIAL") or finalidade not in ("VENDA", "LOCACAO"):
        return JSONResponse({"erro": "parâmetros inválidos"}, status_code=400)
    chave = (uf.upper(), cidade.strip().lower(), tipo_imovel, finalidade)
    agora = _t.time()
    c = _DIAG_FONTES
    if c["res"] is not None and c.get("chave") == chave and agora - c["t"] < 120:
        return JSONResponse({**c["res"], "do_cache_ha_segundos": int(agora - c["t"])})
    if agora - c["t"] < 20:
        return JSONResponse({"erro": "aguarde alguns segundos entre diagnósticos"}, status_code=429)
    c["t"] = agora
    params = BuscaImovelInput(uf=uf.upper(), cidade=cidade.strip(), bairro="", finalidade=finalidade,  # type: ignore
                              tipo_imovel=tipo_imovel, limite_paginas=1)  # type: ignore
    res = await diagnosticar_fontes(params)
    c.update({"res": res, "chave": chave, "t": _t.time()})
    return JSONResponse(res)


_VALIDACAO: dict = {"estado": "ocioso"}


@app.get("/validacao-nacional")
async def validacao_nacional(iniciar: int = 0, cidades: str = "", tipo_imovel: str = "APARTAMENTO", finalidade: str = "VENDA", paginas: int = 2):
    """Validação medida em várias cidades (fonte Chaves na Mão via MCP oficial). `?iniciar=1` dispara em segundo plano;
    sem parâmetro mostra o andamento/resultado. Formato de `cidades`: "Manaus-AM;Recife-PE"."""
    import asyncio
    import time as _t
    from app.validacao import CIDADES_PADRAO, validar

    if iniciar:
        if _VALIDACAO.get("estado") == "rodando":
            return JSONResponse({**{k: v for k, v in _VALIDACAO.items() if k != "tarefa"}, "aviso": "já em andamento"})
        if _VALIDACAO.get("estado") == "concluido" and _t.time() - _VALIDACAO.get("inicio", 0) < 300:
            return JSONResponse({**{k: v for k, v in _VALIDACAO.items() if k != "tarefa"}, "aviso": "resultado recente mantido por 5 minutos"})
        lista = []
        if cidades.strip():
            for par in cidades.split(";"):
                nome, _, uf = par.strip().rpartition("-")
                if re.fullmatch(r"[A-Za-z]{2}", uf) and 2 <= len(nome) <= 60:
                    lista.append((uf.upper(), nome.strip()))
        lista = (lista or CIDADES_PADRAO)[:14]
        if tipo_imovel not in ("APARTAMENTO", "CASA", "TERRENO", "COMERCIAL") or finalidade not in ("VENDA", "LOCACAO"):
            return JSONResponse({"erro": "parâmetros inválidos"}, status_code=400)
        _VALIDACAO.clear()
        _VALIDACAO.update({"estado": "rodando", "inicio": _t.time(), "concluidas": 0, "total": len(lista), "cidades": []})
        _VALIDACAO["tarefa"] = asyncio.create_task(validar(_VALIDACAO, lista, tipo_imovel, finalidade, max(1, min(paginas, 5))))
    return JSONResponse({k: v for k, v in _VALIDACAO.items() if k != "tarefa"})


@app.get("/buscar")
async def buscar_get(legado: int = 0):
    destino = "/?legado=1" if legado else "/base#pesquisa"
    return RedirectResponse(url=destino, status_code=303)


@app.post("/buscar", response_class=HTMLResponse)
async def executar_busca(
    request: Request,
    uf: str = Form(...),
    cidade: str = Form(...),
    bairro: str = Form(""),
    finalidade: str = Form("VENDA"),
    tipo_imovel: str = Form("APARTAMENTO"),
    area_min: Optional[str] = Form(None),
    area_max: Optional[str] = Form(None),
    quartos_min: Optional[str] = Form(None),
    preco_min: Optional[str] = Form(None),
    preco_max: Optional[str] = Form(None),
    limite_paginas: int = Form(2),
    fontes: list[str] = Form(default=["olx", "chaves"]),
):
    global ULTIMA_COLETA

    params = BuscaImovelInput(
        uf=uf,
        cidade=cidade,
        bairro=bairro,
        finalidade=finalidade,  # type: ignore
        tipo_imovel=tipo_imovel,  # type: ignore
        area_min=float(area_min) if area_min else None,
        area_max=float(area_max) if area_max else None,
        quartos_min=int(quartos_min) if quartos_min else None,
        preco_min=float(preco_min) if preco_min else None,
        preco_max=float(preco_max) if preco_max else None,
        limite_paginas=limite_paginas,
    )

    import time as _t
    brutos, diag = await coletar_fontes(params, fontes)
    ULTIMA_COLETA = normalizar_lista(brutos, params)
    meta = _meta_coleta(_t.time(), fontes)
    ULTIMA_META.clear()
    ULTIMA_META.update({"params": params.model_dump(), "meta": meta})
    return _resposta_resultado(request, ULTIMA_COLETA, params, diag, None, meta)


# ---------------------------------------------------------------------------------------------
# API da estação de trabalho (cálculo sem estado: o servidor não guarda nada; o projeto fica com o usuário)
# ---------------------------------------------------------------------------------------------

def _registros_de(amostras) -> list[dict]:
    from app.modelagem import registro_de_amostra
    return [registro_de_amostra(a) for a in amostras]


@app.get("/coleta/{job_id}/amostras.json")
async def amostras_json(job_id: str):
    j = JOBS.get(job_id)
    if not j:
        return JSONResponse({"erro": "Coleta não encontrada (o servidor reinicia e esquece coletas antigas; exporte o projeto para guardá-la)."}, status_code=404)
    lista = j["resultado"] if j["resultado"] is not None else normalizar_lista(list(j["parcial"]), j["params"])
    return {"id": job_id, "parametros": j["params"].model_dump(), "meta": _meta_coleta(j["inicio"], j["fontes"]), "estado": j["estado"],
            "amostras": _registros_de(lista), "diagnostico": j.get("diagnostico", [])}


@app.get("/api/amostras-atuais")
async def amostras_atuais():
    return {"parametros": ULTIMA_META.get("params", {}), "meta": ULTIMA_META.get("meta"), "amostras": _registros_de(ULTIMA_COLETA)}


def _json_corpo(corpo) -> dict:
    return corpo if isinstance(corpo, dict) else {}


@app.post("/api/matriz")
async def api_matriz(corpo: dict = Body(...)):
    from app.modelagem import EspecificacaoInvalida, montar_matriz
    try:
        return montar_matriz(corpo.get("registros") or [], corpo.get("variaveis") or [], corpo.get("ids_usados"))
    except EspecificacaoInvalida as e:
        return JSONResponse({"erro": str(e)}, status_code=422)


@app.post("/api/modelo")
async def api_modelo(corpo: dict = Body(...)):
    from app.modelagem import EspecificacaoInvalida, ajustar_modelo
    try:
        return ajustar_modelo(corpo.get("registros") or [], corpo.get("variaveis") or [], corpo.get("ids_usados"),
                              corpo.get("avaliando"), float(corpo.get("nivel_confianca", 0.80)), graficos=corpo.get("graficos") is True)
    except (EspecificacaoInvalida, ValueError, TypeError, OverflowError) as e:
        return JSONResponse({"erro": str(e)}, status_code=422)


@app.post("/api/simulacoes")
async def api_simulacoes(corpo: dict = Body(...)):
    from app.modelagem import EspecificacaoInvalida
    from app.simulacoes import simular
    try:
        return simular(corpo.get("registros") or [], corpo.get("variaveis") or [], corpo.get("ids_usados"))
    except (EspecificacaoInvalida, ValueError) as e:
        return JSONResponse({"erro": str(e)}, status_code=422)


@app.post("/api/fatores")
async def api_fatores(corpo: dict = Body(...)):
    from app.fatores import homogeneizar
    try:
        return homogeneizar(corpo.get("registros") or [], corpo.get("ids_usados"), corpo.get("config") or {})
    except ValueError as e:
        return JSONResponse({"erro": str(e)}, status_code=422)


@app.get("/api/nbr12721/projetos")
async def api_12721_projetos(tipo: str, pavimentos: int | None = None, dormitorios: int | None = None):
    from app.nbr12721 import sugerir_projeto
    return {"candidatos": sugerir_projeto(tipo, pavimentos, dormitorios)[:3],
            "nota": "Sugestão pela Tabela 1 da NBR 12721. O padrão B/N/A se decide pelos acabamentos (8.2.1); o enquadramento é do avaliador."}


@app.post("/api/nbr12721/custo-unitario")
async def api_12721_custo(corpo: dict = Body(...)):
    from app.nbr12721 import custo_unitario_construcao
    try:
        c = custo_unitario_construcao(**{k: float(v) for k, v in corpo.items() if v not in (None, "")})
    except (TypeError, ValueError) as e:
        return JSONResponse({"erro": str(e)}, status_code=422)
    return {"custo_unitario": c, "formula": "C = [CUB + (OE + OI + (OFe − OFd))/S]·(1+A)(1+F)(1+L) — NBR 14653-2:2011, 8.3.1.1.3"}


@app.post("/api/custos/evolutivo")
async def api_evolutivo(corpo: dict = Body(...)):
    from app.custos import evolutivo
    try:
        return evolutivo(corpo)
    except ValueError as e:
        return JSONResponse({"erro": str(e)}, status_code=422)


@app.post("/api/custos/involutivo")
async def api_involutivo(corpo: dict = Body(...)):
    from app.custos import involutivo
    try:
        return involutivo(corpo)
    except ValueError as e:
        return JSONResponse({"erro": str(e)}, status_code=422)


_LOG_CUSTOS: list = []


def _log_custos(fonte: str, uf: str, ok: bool, detalhe: str):
    """Registra tentativas de busca de custos (memória + arquivo), para diagnóstico."""
    reg = {"quando": datetime.utcnow().isoformat(timespec="seconds") + "Z", "fonte": fonte, "uf": uf, "ok": ok, "detalhe": detalhe[:1500]}
    _LOG_CUSTOS.append(reg)
    del _LOG_CUSTOS[:-200]
    try:
        with open(os.path.join(os.environ.get("TMPDIR", "/tmp"), "custos_busca.log"), "a", encoding="utf-8") as f:
            f.write(json.dumps(reg, ensure_ascii=False) + "\n")
    except OSError:
        pass


@app.get("/api/custos/log")
async def api_custos_log():
    return {"registros": _LOG_CUSTOS[-100:][::-1]}


_UF_IBGE = {"RO": 11, "AC": 12, "AM": 13, "RR": 14, "PA": 15, "AP": 16, "TO": 17, "MA": 21, "PI": 22, "CE": 23, "RN": 24, "PB": 25, "PE": 26, "AL": 27, "SE": 28, "BA": 29, "MG": 31, "ES": 32, "RJ": 33, "SP": 35, "PR": 41, "SC": 42, "RS": 43, "MS": 50, "MT": 51, "GO": 52, "DF": 53}
_MESES_PT = ["", "janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]
_CACHE_SINAPI: dict = {}


def selecionar_custo(d, competencia="", projeto=""):
    """Filtra exclusivamente as referências disponíveis, inclusive no cache."""
    import re
    if competencia and not re.fullmatch(r"[0-9]{4}-(0[1-9]|1[0-2])", competencia):
        return JSONResponse({"erro": "Informe a competência em AAAA-MM."}, status_code=422)
    if "meses" in d:
        meses = [m for m in d["meses"] if not competencia or m["mes"] == competencia]
        if meses:
            return {**d, "meses": meses}
    elif not competencia or competencia == d.get("mes"):
        codigo = projeto.strip().upper()
        if not codigo:
            return d
        if codigo in d["projetos"]:
            return {**d, "projetos": {codigo: d["projetos"][codigo]}}
    return JSONResponse({"erro": "Referência indisponível nesta consulta. Confira competência e projeto."}, status_code=404)


@app.get("/api/custos/sinapi")
async def api_custos_sinapi(uf: str = "", competencia: str = ""):
    """Custo médio SINAPI (R$/m²) por UF, direto da API oficial do IBGE (SIDRA, tabela 2296)."""
    import time
    uf = uf.strip().upper()
    if uf not in _UF_IBGE:
        return JSONResponse({"erro": "Informe a sigla da UF (ex.: PE)."}, status_code=422)
    def selecionar(d):
        return selecionar_custo(d, competencia)
    c = _CACHE_SINAPI.get(uf)
    if c and time.time() - c[0] < 6 * 3600:
        return selecionar(c[1])
    url = f"https://apisidra.ibge.gov.br/values/t/2296/n3/{_UF_IBGE[uf]}/v/48/p/last%2012/f/c"
    try:
        async with httpx.AsyncClient(timeout=20.0) as cli:
            r = await cli.get(url)
            r.raise_for_status()
            dados = r.json()[1:]
    except Exception as e:
        _log_custos("SINAPI-IBGE", uf, False, type(e).__name__ + ": " + str(e))
        return JSONResponse({"erro": "Não consegui consultar o IBGE agora. Digite o valor manualmente ou tente de novo mais tarde."}, status_code=503)
    meses = []
    for d in dados:
        try:
            v, p = float(d["V"]), str(d["D3C"])
            if not (len(p) == 6 and p.isdigit() and 1 <= int(p[4:]) <= 12 and 0 < v < float("inf")):
                continue
            meses.append({"mes": f"{p[:4]}-{p[4:6]}", "nome": f"{_MESES_PT[int(p[4:6])]} {p[:4]}", "valor": v})
        except (KeyError, ValueError, TypeError, IndexError):
            continue
    meses.sort(key=lambda m: m["mes"])
    if not meses:
        return JSONResponse({"erro": "O IBGE não retornou valores para esta UF."}, status_code=404)
    _log_custos("SINAPI-IBGE", uf, True, f"{len(meses)} meses, último {meses[-1]['mes']} = {meses[-1]['valor']}")
    res = {"tipo": "indicador_m2", "url": url, "uf": uf, "fonte": "IBGE/SIDRA, tabela 2296 (SINAPI), custo médio por m²", "meses": meses}
    _CACHE_SINAPI[uf] = (time.time(), res)
    return selecionar(res)


_MES_ABREV = {"jan": 1, "fev": 2, "mar": 3, "abr": 4, "mai": 5, "jun": 6, "jul": 7, "ago": 8, "set": 9, "out": 10, "nov": 11, "dez": 12}
_CACHE_CUB: dict = {}


_ESTADO_CUB: dict = {}


_COMPLEMENTO: dict = {}


def _agendar_complemento(uf: str, mes_atual: str) -> None:
    """Em segundo plano (o usuário não espera): tenta ler da fonte um boletim mais novo que o coletado pelo robô.
    Serve para UFs cujo site recusa o executor do GitHub, mas atende o servidor do app (ex.: Sinduscon-SE)."""
    import asyncio
    import time
    if time.time() - _COMPLEMENTO.get(uf, 0) < 6 * 3600:
        return
    _COMPLEMENTO[uf] = time.time()

    async def completar():
        from app import cub
        try:
            res = await asyncio.wait_for(cub.buscar(uf, lambda d: _log_custos("CUB", uf, False, d), _ESTADO_CUB), 120)
        except Exception as e:  # noqa: BLE001
            _log_custos("CUB", uf, False, "complemento: " + type(e).__name__)
            return
        mes = res.get("competencia") or res.get("mes") or ""
        if res.get("nao_oficial") or not res.get("projetos") or mes <= mes_atual:
            return
        _CACHE_CUB[uf] = (time.time(), {**res, "mes": mes, "obtido": res.get("obtido") or __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat(timespec="seconds")})
        _log_custos("CUB", uf, True, f"complemento: {mes} lido pelo servidor")
    asyncio.create_task(completar())


@app.get("/api/pncp/painel")
async def painel_pncp():
    from app import pncp_dados
    dados = await pncp_dados.carregar()
    if not dados:
        return JSONResponse({"erro": "Amostra indisponível."}, status_code=503)
    return pncp_dados.painel(dados)


@app.get("/api/pncp/uso")
async def api_pncp_uso(uf: str = "", codigo: str = ""):
    """Em quantas contratações do PNCP cada código SINAPI aparece (total e na UF). Dado pré-coletado."""
    from app import pncp_dados
    uf, codigo = uf.strip().upper(), codigo.strip()
    if (uf and uf not in _UF_IBGE) or (codigo and not re.fullmatch(r"\d{3,7}", codigo)):
        return JSONResponse({"erro": "UF ou código inválido."}, status_code=422)
    dados = await pncp_dados.carregar()
    if not dados:
        return JSONResponse({"erro": "Indicadores do PNCP indisponíveis no momento."}, status_code=503)
    return pncp_dados.resumo(dados, uf, codigo)


@app.get("/api/custos/cub")
async def api_custos_cub(uf: str = "", projeto: str = "", competencia: str = ""):
    """CUB/m² de todos os projetos-padrão da UF, lido do boletim oficial do Sinduscon; o R8-N cai para o agregador se o boletim falhar."""
    import time
    from app import cub
    uf = uf.strip().upper()
    if uf not in _UF_IBGE:
        return JSONResponse({"erro": "Informe a sigla da UF (ex.: AL)."}, status_code=422)
    def selecionar(d):
        return selecionar_custo(d, competencia, projeto)
    if competencia and not re.fullmatch(r"20\d\d-(0[1-9]|1[0-2])", competencia):
        return JSONResponse({"erro": "Informe a competência em AAAA-MM."}, status_code=422)
    # 1º: boletim oficial já coletado pelo robô diário (resposta imediata, sem consultar sites agora)
    from app import cub_dados
    pronto = await cub_dados.obter(uf, competencia)
    if uf == "AL" and pronto and pronto.get("arquivo_historico"):
        if not competencia:
            c = _CACHE_CUB.get(uf)
            if c and c[1].get("mes", "") > pronto["mes"]:
                return selecionar(c[1])
            _agendar_complemento(uf, pronto["mes"])
        return selecionar(pronto)
    if pronto and pronto.get("coletado_automaticamente"):
        if not competencia:
            c = _CACHE_CUB.get(uf)
            if c and c[1].get("mes", "") > pronto["mes"]:
                # o servidor já completou sozinho um boletim mais novo que o do robô
                return selecionar({**cub_dados.montar({**c[1], "verificado_em": c[1].get("obtido", "")}), "via": "servidor"})
            falhou = uf in ((cub_dados._cache.get("dados") or {}).get("falhas") or {})
            if pronto["defasagem_meses"] > 0 or falhou:
                _agendar_complemento(uf, pronto["mes"])
        return selecionar(pronto)
    if competencia:
        from app.cub_adaptadores import DIRETAS
        if uf in DIRETAS or uf == "MG":
            return selecionar(await cub.boletins(uf, competencia))
    c = _CACHE_CUB.get(uf)
    if c and time.time() - c[0] < 6 * 3600:
        return selecionar(c[1])
    motivo = ""
    try:
        res = await cub.buscar(uf, lambda d: _log_custos("CUB", uf, False, d), _ESTADO_CUB)
        _log_custos("CUB", uf, True, f"{res['mes']}: {len(res['projetos'])} projetos de {res['url']}")
        _CACHE_CUB[uf] = (time.time(), res)
        return selecionar(res)
    except LookupError as e:
        motivo = {"sem_fonte": "este estado não publica no portal da CBIC e o site do Sinduscon local ainda não está ligado ao app", "boletim_nao_encontrado": "não achei o boletim mais recente no site do Sinduscon", "tabela_nao_reconhecida": "abri o boletim, mas não reconheci a tabela"}.get(str(e), str(e))
        _log_custos("CUB", uf, False, motivo)
    except Exception as e:  # noqa: BLE001
        motivo = "o site do Sinduscon não respondeu"
        _log_custos("CUB", uf, False, type(e).__name__ + ": " + str(e)[:200])
    if c:
        return selecionar({**c[1], "desatualizado": True})
    from app import cub_arquivo
    guardado = cub_arquivo.obter(uf)
    if guardado:
        return selecionar(guardado)
    explica = {
        "TO": "O Sinduscon-TO ainda não publica valores oficiais no site (só registros demonstrativos) e a CBIC não traz o Tocantins. Informe o valor do boletim manualmente, com a fonte.",
        "AL": "O site do Sinduscon-AL exige verificação de navegador e bloqueia leitura automática. Abra o site, baixe o boletim e use 'Tenho o PDF do sindicato' em Boletins CUB: o app confere o PDF.",
    }
    if uf in explica:
        from app.cub_adaptadores import FONTES_OFICIAIS
        return JSONResponse({"erro": explica[uf], "motivo": motivo, "link_oficial": FONTES_OFICIAIS.get(uf)}, status_code=503)
    return JSONResponse({"erro": f"Não consegui o CUB de {uf}: {motivo}. Tente de novo mais tarde.", "motivo": motivo}, status_code=503)


@app.get("/api/custos/estados")
async def api_custos_estados():
    from app.custos import HEIDECKE
    return {"estados": [{"codigo": k, "nome": n, "coef": c} for k, (n, c) in HEIDECKE.items()]}


@app.post("/api/exploratoria")
async def api_exploratoria(corpo: dict = Body(...)):
    from app.modelagem import exploratoria
    return exploratoria(corpo.get("registros") or [], corpo.get("numericas") or [], corpo.get("categoricas") or [])


@app.get("/api/suficiencia")
async def api_suficiencia(n_coletados: int = 0, n_utilizaveis: int = 0, k: int = 0, n_ausentes: int = 0):
    from app.estatistica import suficiencia
    if min(n_coletados, n_utilizaveis, k, n_ausentes) < 0 or k > 100:
        return JSONResponse({"erro": "valores inválidos"}, status_code=422)
    return suficiencia(n_coletados, n_utilizaveis, k, n_ausentes)


FOTOS_CACHE: dict[int, list[str]] = {}


@app.get("/fotos/{id_amostra}")
async def fotos_amostra(id_amostra: int, request: Request):
    """Carrega a galeria completa de um anúncio sob demanda (com cache; não bloqueia a coleta)."""
    amostra = next((a for a in ULTIMA_COLETA if a.id_amostra == id_amostra), None)
    if amostra is None:
        return JSONResponse({"fotos": [], "erro": "Amostra não encontrada."}, status_code=404)
    if id_amostra in FOTOS_CACHE:
        return {"fotos": FOTOS_CACHE[id_amostra], "cache": True}
    try:
        fotos = await OLXScraper(await chave_do_pedido(request, request.headers.get("x-chave-api", ""))).fotos_do_anuncio(amostra.url_anuncio)
    except Exception:
        fotos = []
    if not fotos:
        return {"fotos": amostra.fotos, "aviso": "Não foi possível carregar mais fotos agora. Tente novamente em instantes."}
    FOTOS_CACHE[id_amostra] = fotos
    return {"fotos": fotos}


def aplicar_correcoes(amostras: list[AmostraMercado], bruto: str) -> None:
    """Aplica as correções feitas pelo avaliador na tela (valor, área, quartos) antes de exportar."""
    try:
        dados = json.loads(bruto) if bruto else {}
    except ValueError:
        return
    if not isinstance(dados, dict):
        return
    for a in amostras:
        c = dados.get(str(a.id_amostra))
        if not isinstance(c, dict):
            continue

        def num(x):
            return float(x) if isinstance(x, (int, float)) and not isinstance(x, bool) and x >= 0 else None

        if "valor" in c:
            a.valor_oferta = num(c["valor"])
        if "area" in c:
            a.area_m2 = num(c["area"])
        if "q" in c:
            q = num(c["q"])
            a.quartos = int(q) if q is not None else None
        a.valor_m2 = round(a.valor_oferta / a.area_m2, 2) if a.valor_oferta and a.area_m2 else None


@app.post("/exportar-csv")
async def exportar_csv(
    ids_selecionados: list[int] = Form(default=[]),
    modo: str = Form(default="completo"),
    correcoes: str = Form(default=""),
):
    selecionadas = [
        a.model_copy(deep=True)
        for a in ULTIMA_COLETA
        if not ids_selecionados or a.id_amostra in ids_selecionados
    ]
    aplicar_correcoes(selecionadas, correcoes)
    apenas_numericas = modo == "numerico"
    conteudo_csv = gerar_csv(selecionadas, apenas_numericas=apenas_numericas)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M")
    nome_arquivo = f"amostras_{modo}_{timestamp}.csv"

    return Response(
        content=conteudo_csv.encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{nome_arquivo}"'},
    )


def _num_lista(v, rot):
    if not isinstance(v, list) or any(isinstance(x, bool) or not isinstance(x, (int, float)) or x != x or abs(x) == float("inf") for x in v):
        raise ValueError(f"{rot}: lista numérica inválida.")
    return v


def _entrada_lab(corpo):
    y = _num_lista(corpo.get("y"), "y")
    cols = corpo.get("colunas")
    if not isinstance(cols, dict) or not cols or len(cols) > 15:
        raise ValueError("colunas: informe de 1 a 15 variáveis.")
    if len(y) > 5000:
        raise ValueError("Limite de 5.000 observações.")
    return y, {str(k): _num_lista(v, str(k)) for k, v in cols.items()}


@app.post("/api/laboratorio/validacao-cruzada")
async def api_validacao_cruzada(corpo: dict = Body(...)):
    from app.estatistica import validacao_cruzada
    try:
        y, c = _entrada_lab(corpo)
        return validacao_cruzada(y, c, corpo.get("k", 5), corpo.get("repeticoes", 1), corpo.get("semente", 0))
    except (ValueError, TypeError) as e:
        return JSONResponse({"erro": str(e)}, status_code=422)


@app.post("/api/laboratorio/bootstrap")
async def api_bootstrap(corpo: dict = Body(...)):
    from app.estatistica import bootstrap_coeficientes
    try:
        y, c = _entrada_lab(corpo)
        return bootstrap_coeficientes(y, c, corpo.get("b", 1000), corpo.get("nivel", 0.95), corpo.get("semente", 0))
    except (ValueError, TypeError) as e:
        return JSONResponse({"erro": str(e)}, status_code=422)


@app.post("/api/custos/rural")
async def api_rural(corpo: dict = Body(...)):
    import math
    from app import nbr14653_3 as rural

    def numero(chave, inteiro=False):
        v = corpo.get(chave)
        if (type(v) not in (float, int) or not 0 <= v <= 1e15
                or not math.isfinite(v) or (inteiro and (type(v) != int or v < 1))):
            raise ValueError(f"Confira {chave}. Preencha todos os campos e use zero apenas quando justificado.")
        return v

    try:
        modo = corpo.get("modo")
        if modo == "amostra":
            n, k = numero("n", True), numero("k", True)
            return {"grau_item": rural.grau_item2_regressao(n, k),
                    "avisos": rural.micronumerosidade(n, k)}
        if modo not in ("vti", "vtn"):
            raise ValueError("Escolha o cálculo rural.")
        parcelas = [numero(i) for i in ("base", "vbr", "vbnr", "aa", "pa")]
        valor = (rural.vti if modo == "vti" else rural.vtn)(*parcelas)
        return {"valor": valor, "avisos": ["Resultado negativo. Revise as parcelas e o escopo."] if valor < 0 else []}
    except ValueError as exc:
        return JSONResponse({"erro": str(exc)}, status_code=422)


@app.post("/auth/professor")
async def acesso_professor(request: Request):
    headers = {"Cache-Control": "private, no-store", "Vary": "Cookie"}
    usuario = usuario_da(request)
    if not usuario:
        return JSONResponse({"erro": "Entre com Google."}, status_code=401, headers=headers)
    return JSONResponse({**conta.acesso_professor(usuario["sub"]), "nome": usuario["nome"]},
                        headers=headers)


@app.api_route("/auth/professor/caderno", methods=["GET", "PUT"])
async def caderno_professor(request: Request):
    """Documento privado por sessão. A pré-condição do Firestore evita sobrescrita concorrente."""
    def reply(status, **data):
        return JSONResponse(data, status_code=status,
                            headers={"Cache-Control": "private, no-store", "Vary": "Cookie"})

    u = usuario_da(request)
    if not u:
        return reply(401)
    sub = u["sub"]
    if request.headers.get("x-caderno") != conta.acesso_professor(sub)["id"]:
        return reply(403)
    if not conta.cofre_disponivel():
        return reply(503)
    gravar = request.method == "PUT"
    if gravar:
        raw = bytearray()
        async for chunk in request.stream():
            if len(raw) + len(chunk) > 950000:
                return reply(413)
            raw.extend(chunk)
        try:
            payload = json.loads(raw)
            versao, registro = payload["versao"], payload["registro"]
            if not isinstance(versao, str) or len(versao) > 40 or not isinstance(registro, str):
                return reply(422)
            envelope = json.loads(registro)
            if set(envelope) != {"v", "salt", "iv", "cipher"} or envelope["v"] != 1:
                return reply(422)
            for field, size in (("salt", 16), ("iv", 12), ("cipher", None)):
                value = envelope[field]
                if not isinstance(value, str) or re.search("[^0-9,]", value):
                    return reply(422)
                n = value.count(",") + 1
                if (size and n != size) or (not size and n < 17):
                    return reply(422)
                if any(not part or len(part) > 3 or int(part) > 255 for part in value.split(",")):
                    return reply(422)
        except (TypeError, ValueError, KeyError, RecursionError):
            return reply(422)
        params = {"currentDocument.updateTime": versao} if versao else {"currentDocument.exists": "false"}
    try:
        if gravar:
            r = await conta._chamar("PATCH", sub, {"fields": {"registro": {"stringValue": registro}}},
                                    params=params, professor=True)
        else:
            r = await conta._chamar("GET", sub, professor=True)
        if r is None:
            return reply(503)
        if not gravar and r.status_code == 404:
            return reply(200, versao="", registro=None)
        if gravar and (r.status_code in (404, 409, 412) or
                       (r.status_code == 400 and r.json().get("error", {}).get("status") == "FAILED_PRECONDITION")):
            return reply(409)
        if r.status_code == 200:
            doc = r.json()
            return reply(200, versao=doc["updateTime"], registro=doc["fields"]["registro"]["stringValue"])
    except (httpx.HTTPError, ValueError, KeyError, TypeError, RuntimeError):
        pass
    return reply(503)


from app import projetos_sync
app.include_router(projetos_sync.router)
