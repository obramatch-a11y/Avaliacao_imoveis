"""Endereço dos arquivos estáticos com versão calculada pelo conteúdo.

As páginas citam /static/arquivo?v=N. Ao servir a página, N é trocado pelo resumo do arquivo, e só esses endereços recebem
cache longo: o navegador baixa uma vez e não volta a perguntar até o conteúdo mudar. Os demais seguem com revalidação.
"""
from __future__ import annotations

import hashlib
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent / "static"
_REF = re.compile(r"(/static/([\w./-]+))\?v=[\w.-]+")
_cache: dict[str, tuple[float, str]] = {}


def resumo(nome: str) -> str | None:
    p = (RAIZ / nome).resolve()
    if RAIZ not in p.parents or not p.is_file():
        return None
    m = p.stat().st_mtime
    if _cache.get(nome, (None,))[0] != m:
        _cache[nome] = (m, hashlib.sha256(p.read_bytes()).hexdigest()[:12])
    return _cache[nome][1]


def aplicar(html: str) -> str:
    return _REF.sub(lambda r: f"{r[1]}?v=h{h}" if (h := resumo(r[2])) else r[0], html)


def instalar(app, templates) -> None:
    original = templates.env.loader.get_source

    def get_source(ambiente, nome):
        fonte, arquivo, atual = original(ambiente, nome)
        return aplicar(fonte), arquivo, atual

    templates.env.loader.get_source = get_source

    @app.middleware("http")
    async def cache_estatico(request, chamar):
        r = await chamar(request)
        if request.url.path.startswith("/static/") and r.status_code in (200, 304):
            v = request.query_params.get("v", "")
            certo = v.startswith("h") and v[1:] == resumo(request.url.path[len("/static/"):])
            r.headers["Cache-Control"] = "public, max-age=31536000, immutable" if certo else "no-cache"
        return r
