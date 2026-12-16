"""Coleta os ZIPs mensais oficiais, valida e acrescenta ao manifesto. Roda no GitHub Actions.

Uso: python -m scripts.espelhar_sinapi PASTA   (PASTA já contém o manifesto.json anterior, se houver)
Grava na pasta só os ZIPs novos (mês ou conteúdo inédito) e o manifesto atualizado. Nada é apagado."""
import asyncio
import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from app import sinapi_caixa, sinapi_espelho

MESES = 6


async def coletar(mes):
    log = []
    achado = await sinapi_caixa.resolver(mes, log)
    if not achado:
        print(mes, "não obtido:", sorted({e["motivo"] for e in log}))
        return None
    corpo, _ = await sinapi_caixa.com_retentativa(achado["url"], "zip", log)
    if not corpo:
        print(mes, "download falhou:", sorted({e["motivo"] for e in log}))
        return None
    return corpo, achado


async def main(pasta):
    pasta.mkdir(parents=True, exist_ok=True)
    arquivo = pasta / "manifesto.json"
    lista = sinapi_espelho.entradas(arquivo.read_bytes()) if arquivo.exists() else []
    obtidos = novos = 0
    for mes in sinapi_caixa._meses_recentes(MESES):
        try:
            item = await coletar(mes)
            if not item:
                continue
            corpo, achado = item
            obtidos += 1
            sha = hashlib.sha256(corpo).hexdigest()
            versoes = [e for e in lista if e["competencia"] == mes]
            if versoes and versoes[-1]["sha256"] == sha:
                print(mes, "sem mudança")
                continue
            # O leitor confere a competência impressa, o regime e o cabeçalho.
            registros = len(sinapi_caixa.extract(corpo, mes, "PE", "SD", "C"))
        except Exception as erro:  # um mês com defeito não impede os demais
            print(mes, "recusado:", type(erro).__name__, str(erro)[:160])
            continue
        nome = f"SINAPI-{mes}-{sha[:12]}.zip"
        (pasta / nome).write_bytes(corpo)
        lista.append(dict(competencia=mes, sha256=sha, bytes=len(corpo), arquivo=nome, url_oficial=achado["url"],
                          retificacao=achado["retificacao"], composicoes_pe_sd=registros,
                          obtido=datetime.now(timezone.utc).isoformat(timespec="seconds"), fonte="CAIXA · SINAPI"))
        novos += 1
        print(mes, "novo", sha, registros)
    arquivo.write_text(json.dumps({"versao": 1, "arquivos": lista}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"obtidos={obtidos} novos={novos} manifesto={len(lista)}")
    if not obtidos:
        sys.exit("A CAIXA não entregou nenhuma competência a este executor.")


if __name__ == "__main__":
    asyncio.run(main(Path(sys.argv[1])))
