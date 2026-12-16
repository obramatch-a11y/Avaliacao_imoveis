"""Espelho do ZIP oficial da CAIXA no branch sinapi-dados deste repositório (ver scripts/espelhar_sinapi.py).

Só é consultado quando a CAIXA recusa o servidor. O arquivo é o original, sem alteração, conferido por SHA-256
contra o manifesto. Nunca troca uma competência por outra."""
import hashlib
import json
import re
from urllib.parse import urljoin, urlparse

import httpx

BASE = "https://raw.githubusercontent.com/obramatch-a11y/Avaliacao_imoveis/sinapi-dados/"
MANIFESTO = BASE + "manifesto.json"
MAX_BYTES = 32 * 1024**2


def permitido(endereco):
    p = urlparse(endereco)
    return p.scheme == "https" and (p.hostname == "github.com" or (p.hostname or "").endswith(".githubusercontent.com"))


async def baixar(endereco, limite, transport=None):
    """Corpo do endereço, ou None. Segue no máximo 3 redirecionamentos e só dentro do GitHub."""
    try:
        async with httpx.AsyncClient(timeout=35, follow_redirects=False, transport=transport) as client:
            for _ in range(4):
                if not permitido(endereco):
                    return None
                async with client.stream("GET", endereco) as res:
                    if res.status_code in (301, 302, 303, 307, 308):
                        endereco = urljoin(endereco, res.headers.get("location", ""))
                        continue
                    if res.status_code != 200:
                        return None
                    corpo = bytearray()
                    async for bloco in res.aiter_bytes(65536):
                        corpo.extend(bloco)
                        if len(corpo) > limite:
                            return None
                    return bytes(corpo)
    except httpx.HTTPError:
        return None
    return None


def entradas(texto):
    """Entradas válidas do manifesto, na ordem de coleta (a última de cada competência é a vigente)."""
    try:
        lista = json.loads(texto)["arquivos"]
        return [e for e in lista
                if re.fullmatch(r"20\d\d-(0[1-9]|1[0-2])", e["competencia"])
                and re.fullmatch(r"[0-9a-f]{64}", e["sha256"])
                and e["arquivo"] == f"SINAPI-{e['competencia']}-{e['sha256'][:12]}.zip"]
    except (ValueError, KeyError, TypeError):
        return []


async def manifesto(transport=None):
    corpo = await baixar(MANIFESTO, 1024**2, transport)
    return entradas(corpo) if corpo else []


async def ler(mes, transport=None):
    """(bytes, entrada) da versão mais recente da competência, ou None."""
    versoes = [e for e in await manifesto(transport) if e["competencia"] == mes]
    if not versoes:
        return None
    atual = versoes[-1]
    dados = await baixar(BASE + atual["arquivo"], MAX_BYTES, transport)
    if not dados or hashlib.sha256(dados).hexdigest() != atual["sha256"]:
        return None
    return dados, dict(atual, versoes=len(versoes))
