import io
import json
import zipfile

import httpx
import pytest

from scripts import pncp_coleta_anexos as pa

CAT = {"87529": ("MASSA ÚNICA, PARA RECEBIMENTO DE PINTURA, EM ARGAMASSA TRAÇO 1:2:8 ... AF_06/2014", "M2"),
       "88489": ("PINTURA LÁTEX ACRÍLICA PREMIUM, APLICAÇÃO MANUAL EM PAREDES, DUAS DEMÃOS. AF_04/2023", "M2"),
       "94965": ("CONCRETO FCK = 25MPA, TRAÇO 1:2,3:2,7 ... AF_05/2021", "M3")}

ORC = """ITEM  BANCO   CÓDIGO  DESCRIÇÃO                                        UND   QUANT    UNIT     TOTAL
1.1   SINAPI  88489   Pintura acrílica nas paredes internas, 2 demãos   M2    350,00   18,40    6.440,00
1.2   SINAPI  87529   Reboco paulista em parede interna                 m²    280,00   35,20    9.856,00
1.3   ORSE    88489   Outro serviço do banco estadual                   UN    12,00    10,00    120,00
1.4   SINAPI  94965   Concreto fck 25 para pilares                      M2    10,00    500,00   5.000,00
1.5   SINAPI  99999   Código inexistente                                M2    10,00    5,00     50,00
1.6   SINAPI  87529   Reboco sem quantidade                             M2
1.7   SINAPI/ORSE 88489  Pintura ajustada pelo banco estadual          M2    5,00     9,00     45,00
"""


def test_acha_so_sinapi_com_codigo_unidade_e_quantidade():
    itens, mot, banco = pa.achar_itens([ORC], CAT)
    assert not banco
    assert [(i["codigo"], i["descricao"]) for i in itens] == [
        ("88489", "Pintura acrílica nas paredes internas, 2 demãos"),
        ("87529", "Reboco paulista em parede interna")]           # m² = M2
    # a linha ORSE sem "SINAPI" nem entra; a que cita SINAPI e ORSE é descartada como outro_banco
    assert mot == {"outro_banco": 1, "codigo_fora_do_catalogo": 1, "unidade_divergente": 1, "sem_quantidade": 1}


def test_banco_de_custos_anexado_e_descartado():
    linhas = "\n".join(f"SINAPI  88489  PINTURA LATEX  M2" for _ in range(250))
    itens, _, banco = pa.achar_itens([linhas + "\n1.1 SINAPI 87529 Reboco M2 10,00 3,00 30,00"], CAT)
    assert banco and itens == []


def test_prioridade_e_triagem():
    assert pa.prioridade({"tipoDocumentoNome": "Outros", "titulo": "Planilha Orçamentária.pdf"}) == 100
    assert pa.prioridade({"tipoDocumentoNome": "Estudo Técnico Preliminar", "titulo": "ETP.pdf"}) is None
    assert pa.prioridade({"tipoDocumentoNome": "Aviso de Contratação Direta", "titulo": "aviso.pdf"}) is None
    assert pa.interessa({"objetoCompra": "EXECUÇÃO DA OBRA DE CONSTRUÇÃO DO CENTRO DE FEIRAS"})
    assert not pa.interessa({"objetoCompra": "Aquisição de gêneros alimentícios"})


def test_zip_com_caminho_perigoso_e_xlsx():
    import openpyxl
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(["1.1", "SINAPI", "87529", "Reboco na fachada", "M2", 100.0, 30.0, 3000.0])
    b = io.BytesIO(); wb.save(b)
    z = io.BytesIO()
    with zipfile.ZipFile(z, "w") as f:
        f.writestr("../fora.xlsx", b.getvalue())
        f.writestr("orc/planilha.xlsx", b.getvalue())
        f.writestr("leia.txt", "x")
    docs = pa.documentos(z.getvalue(), "anexo.zip")
    assert [n for n, _ in docs] == ["anexo.zip!orc/planilha.xlsx"]
    itens, _, _ = pa.achar_itens(docs[0][1], CAT)
    assert [(i["codigo"], i["descricao"]) for i in itens] == [("87529", "Reboco na fachada")]


def _cli(handler, limite=50):
    return pa.Cliente(limite=limite, pausa=0, http=httpx.Client(transport=httpx.MockTransport(handler)))


def _xlsx(linhas):
    import openpyxl
    wb = openpyxl.Workbook()
    for l in linhas:
        wb.active.append(l)
    b = io.BytesIO(); wb.save(b)
    return b.getvalue()


def test_coleta_paginada_usa_url_devolvida_e_respeita_429():
    chamadas, falhou = [], {"n": 0}
    planilha = _xlsx([["1", "SINAPI", "87529", "Emboço em parede", "M2", 10.0, 20.0, 200.0]])

    def h(req):
        u = str(req.url)
        chamadas.append(u)
        if "/api/consulta/" in u:
            pag = int(req.url.params["pagina"])
            dados = [{"objetoCompra": f"Obra de reforma {pag}", "anoCompra": 2026, "sequencialCompra": pag,
                      "numeroControlePNCP": f"x-{pag}", "orgaoEntidade": {"cnpj": "11"}},
                     {"objetoCompra": "Compra de café", "anoCompra": 2026, "sequencialCompra": 99,
                      "orgaoEntidade": {"cnpj": "11"}}]
            return httpx.Response(200, json={"data": dados, "totalPaginas": 2})
        if u.endswith("/arquivos"):
            seq = u.split("/")[-2]
            return httpx.Response(200, json=[
                {"tipoDocumentoNome": "Outros", "titulo": "planilha orcamentaria.xlsx", "statusAtivo": True,
                 "url": f"https://pncp.gov.br/pncp-api/v1/orgaos/11/compras/2026/{seq}/arquivos/1"},
                {"tipoDocumentoNome": "Estudo Técnico Preliminar", "titulo": "etp.pdf", "statusAtivo": True,
                 "url": f"https://pncp.gov.br/pncp-api/v1/orgaos/11/compras/2026/{seq}/arquivos/2"}])
        if "/pncp-api/" in u:
            if falhou["n"] == 0:
                falhou["n"] = 1
                return httpx.Response(429, headers={"Retry-After": "0"})
            return httpx.Response(200, content=planilha)
        return httpx.Response(404)

    itens, st = pa.coletar(_cli(h), CAT, "20261201", "20261210", modalidades=(4,), max_compras=5)
    assert st["compras_vistas"] == 4 and st["compras_triadas"] == 2
    assert not any(c.endswith("/arquivos/2") for c in chamadas)            # ETP não é baixado
    assert any("/pncp-api/v1/" in c for c in chamadas)                     # download pelo campo url
    assert len(itens) == 1                                                  # 2ª compra: mesmo arquivo (mesmo SHA)
    assert itens[0]["fonte"].startswith("https://pncp.gov.br/pncp-api/") and itens[0]["compra"] == "x-1"


def test_cliente_recusa_outro_host_e_limite():
    cli = _cli(lambda r: httpx.Response(200, json={}), limite=1)
    with pytest.raises(ValueError):
        cli.get("https://evil.test/x")
    cli.get("https://pncp.gov.br/a")
    with pytest.raises(RuntimeError):
        cli.get("https://pncp.gov.br/b")


def test_trecho_do_texto_oficial_nao_conta_como_descricao_humana():
    of = "APLICAÇÃO MANUAL DE GESSO SARRAFEADO (COM TALISCAS) EM PAREDES DE AMBIENTES DE ÁREA MAIOR QUE 10M2, ESPESSURA DE 1,0CM. AF_06/2014"
    assert pa.trecho_do_oficial("APLICAÇÃO MANUAL DE GESSO SARRAFEADO (COM TALISCAS) EM", of)
    assert pa.trecho_do_oficial("APLICAÇÃO MANUAL DE GESSO SARRAFEADO Revestimentos", of)   # sobra de outra coluna
    assert not pa.trecho_do_oficial("Revestimento em gesso nas paredes dos quartos", of)
    # começo igual ao oficial + sobra da coluna do caderno técnico
    assert pa.trecho_do_oficial("APLICAÇÃO MANUAL DE GESSO SARRAFEADO Livro SINAPI: Cálculos e Parâmetros de revestimento", of)
