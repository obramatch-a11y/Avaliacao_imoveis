"""Reserva de um boletim público conferido. Nenhum arquivo de usuário é arquivado."""
from pathlib import Path
import hashlib
import os
import tempfile
from datetime import datetime, timezone

HASHES = {"2026-11": "a0cc876c6a202f5fa7d8ab9e0ab4aaaa0b3efe54fc74242ce0389eacaf4969c5"}
_FOLDER = tempfile.TemporaryDirectory(prefix="sinapi-conferido-")
BUILD = Path(__file__).parent / "boletins_verificados"


def corresponde(mes, dados):
    return mes in HASHES and hashlib.sha256(dados).hexdigest() == HASHES[mes]


def guardar(mes, dados):
    if not corresponde(mes, dados):
        return False
    destino = Path(_FOLDER.name) / mes
    if not destino.exists():
        with tempfile.NamedTemporaryFile(dir=_FOLDER.name, delete=False) as tmp:
            tmp.write(dados)
        os.replace(tmp.name, destino)
    return True


def ler(mes):
    if mes not in HASHES:
        return None
    for pasta in (Path(_FOLDER.name), BUILD):
        arquivo = pasta / mes
        try:
            dados = arquivo.read_bytes()
            if corresponde(mes, dados):
                return dados, datetime.fromtimestamp(arquivo.stat().st_mtime, timezone.utc).isoformat()
        except OSError:
            continue
    return None


if __name__ == "__main__":
    # A construção da imagem continua se o portal estiver indisponível.
    import httpx
    BUILD.mkdir(exist_ok=True)
    for mes in HASHES:
        try:
            url = f"https://www.caixa.gov.br/Downloads/sinapi-relatorios-mensais/SINAPI-{mes}-formato-xlsx.zip"
            with httpx.stream("GET", url, timeout=25, follow_redirects=False) as resposta:
                resposta.raise_for_status()
                dados = bytearray()
                for bloco in resposta.iter_bytes(65536):
                    dados.extend(bloco)
                    if len(dados) > 32 * 1024**2:
                        break
                if corresponde(mes, dados):
                    (BUILD / mes).write_bytes(dados)
                    print("Reserva conferida", mes)
                else:
                    print("Arquivo diferente do conferido. Verificar retificações.", mes)
        except httpx.HTTPError as erro:
            print("Reserva indisponível", mes, type(erro).__name__)
