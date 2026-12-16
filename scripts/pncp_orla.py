"""Reproduz o recorte da planilha da orla em Santa Maria da Boa Vista, PE.
Uso: python scripts/pncp_orla.py > /tmp/orla.json (requer pdftotext).
O layout e as linhas revisadas são específicos deste documento.
"""
import hashlib
import json
import re
import subprocess
from pathlib import Path
from urllib.request import urlopen

BASE = "https://pncp.gov.br/pncp-api/v1/orgaos/10358182000120/compras/2026/18/arquivos/"
# Página, item, linhas de descrição acima e abaixo do código e limite da coluna.
LINHAS = [(1,"2.4",1,1,85),(2,"4.2",2,2,82),(2,"5.3",1,1,82),
          (8,"13.5.1",1,1,81),(8,"13.6.2",2,2,81),(9,"15.6",1,1,78)]


def extrair(pdf, codigos):
    paginas = subprocess.run(["pdftotext", "-layout", "-", "-"], input=pdf,
                             stdout=subprocess.PIPE, check=True, timeout=30).stdout.decode().split("\f")
    itens = []
    for pagina, item, antes, depois, fim in LINHAS:
        linhas = paginas[pagina-1].splitlines()
        [(i, codigo)] = [(i, m[1]) for i, linha in enumerate(linhas)
                         if (m := re.match(r"^\s*"+re.escape(item)+r"\s+(\d{5,6})\s", linha))]
        if codigo not in codigos:
            raise ValueError(f"Revisar código {codigo} no item {item}")
        descricao = " ".join(" ".join(l[23:fim] for l in linhas[i-antes:i+depois+1]).split())
        if not re.search(r"AF_\d\d/\d{4}$", descricao):
            raise ValueError("Layout alterado. Conferir item "+item)
        itens.append(dict(pagina=pagina, item=item, codigo=codigo, descricao=descricao))
    return itens


def coletar(ler):
    arquivos = {n: ler(n) for n in (4, 7, 18)}
    refs = json.loads((Path(__file__).resolve().parents[1]/"tests/fixtures/busca_ouro.json").read_text())
    return dict(uf="PE", competencia_documento="2026-03", regime_documento="não desonerado",
                situacao="triagem documental sem validação humana ou confirmação de equivalência",
                fontes=[dict(url=BASE+str(n), sha256=hashlib.sha256(pdf).hexdigest()) for n,pdf in arquivos.items()],
                planilha=BASE+"18", itens=extrair(arquivos[18], {p["esperado"] for p in refs["pares"]}))


def baixar(n):
    with urlopen(BASE+str(n), timeout=45) as res:
        pdf = res.read(16_000_001)
    if len(pdf)>16_000_000 or not pdf.startswith(b"%PDF-"):
        raise ValueError("Documento inválido ou acima de 16 MB")
    return pdf


if __name__ == "__main__":
    print(json.dumps(coletar(baixar), ensure_ascii=False, indent=2))
