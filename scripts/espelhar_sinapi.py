"""Coleta os ZIPs mensais oficiais, valida e acrescenta ao manifesto. Roda no GitHub Actions.

Uso: python -m scripts.espelhar_sinapi PASTA   (PASTA já contém o manifesto.json anterior, se houver)
Grava na pasta os ZIPs novos (mês ou conteúdo inédito), a transcrição leve de cada versão (catálogo e preços em CSV
compactado, ~3 MB/mês) e o manifesto. O ZIP original fica só para os 2 meses mais recentes; os mais antigos saem da
pasta, mas o manifesto mantém o SHA-256 e o endereço oficial (prova de origem) e a transcrição conferida.

    python -m scripts.espelhar_sinapi PASTA --so-transcrever   (só transcreve o que falta, sem consultar a CAIXA)"""
import asyncio
import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from app import sinapi_caixa, sinapi_espelho, sinapi_transcricao

MESES = 6
ZIPS_MANTIDOS = 2


def transcrever_pendentes(pasta, lista):
    """Transcreve toda versão do manifesto que ainda não tem transcrição e cujo ZIP está na pasta."""
    for e in lista:
        if isinstance(e.get("transcricao"), dict):
            continue
        zipf = pasta / e["arquivo"]
        if not zipf.exists():
            continue
        dados = zipf.read_bytes()
        if hashlib.sha256(dados).hexdigest() != e["sha256"]:
            print(e["arquivo"], "SHA-256 não confere; não transcrito")
            continue
        cat, pre, cont = sinapi_transcricao.transcrever(dados, e["competencia"])
        base = e["arquivo"][:-4]
        (pasta / f"{base}.catalogo.csv.gz").write_bytes(cat)
        (pasta / f"{base}.precos.csv.gz").write_bytes(pre)
        e["transcricao"] = dict(catalogo=f"{base}.catalogo.csv.gz", catalogo_sha256=hashlib.sha256(cat).hexdigest(),
                                precos=f"{base}.precos.csv.gz", precos_sha256=hashlib.sha256(pre).hexdigest(),
                                itens=cont["itens"], regimes=list(sinapi_transcricao.REGIMES),
                                metodo="app.sinapi_caixa.extract, conferido célula a célula")
        print(e["competencia"], "transcrito", cont["itens"], "itens")


def podar_zips(pasta, lista):
    """Mantém o ZIP só dos meses mais recentes que já têm transcrição; os demais saem da pasta (não do histórico git)."""
    meses = sorted({e["competencia"] for e in lista}, reverse=True)[:ZIPS_MANTIDOS]
    for e in lista:
        if e["competencia"] in meses or not isinstance(e.get("transcricao"), dict):
            continue
        zipf = pasta / e["arquivo"]
        if zipf.exists():
            zipf.unlink()
            e["zip_na_pasta"] = False
            print(e["arquivo"], "removido da pasta (transcrição e SHA-256 mantidos)")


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
    if "--so-transcrever" in sys.argv:
        transcrever_pendentes(pasta, lista)
        podar_zips(pasta, lista)
        arquivo.write_text(json.dumps({"versao": 1, "arquivos": lista}, ensure_ascii=False, indent=1), encoding="utf-8")
        return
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
    transcrever_pendentes(pasta, lista)
    podar_zips(pasta, lista)
    arquivo.write_text(json.dumps({"versao": 1, "arquivos": lista}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"obtidos={obtidos} novos={novos} manifesto={len(lista)}")
    if not obtidos:
        sys.exit("A CAIXA não entregou nenhuma competência a este executor.")


if __name__ == "__main__":
    asyncio.run(main(Path(sys.argv[1])))
