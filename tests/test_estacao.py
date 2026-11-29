import io
import zipfile

from fastapi.testclient import TestClient

from app.main import app
from app.xlsx_min import gerar_xlsx

c = TestClient(app)


def test_estacao_base_serve_shell_e_estaticos():
    r = c.get("/base")
    assert r.status_code == 200 and "base-core.js" in r.text and "base-db.js" in r.text and 'id="view"' in r.text
    for f in ("base.css", "base-db.js", "base-core.js", "base-grid.js", "base-modules.js"):
        assert c.get(f"/static/{f}").status_code == 200


def test_entrada_principal_usa_estacao_e_preserva_legado():
    r = c.get("/", follow_redirects=False)
    assert r.status_code == 200 and 'id="view"' in r.text and "base-core.js" in r.text
    legado = c.get("/?legado=1", follow_redirects=False)
    assert legado.status_code == 200 and "base-core.js" not in legado.text


def test_buscar_abre_pesquisa_na_estacao():
    r = c.get("/buscar", follow_redirects=False)
    assert r.status_code == 303 and r.headers["location"] == "/base#pesquisa"
    legado = c.get("/buscar?legado=1", follow_redirects=False)
    assert legado.status_code == 303 and legado.headers["location"] == "/?legado=1"


def test_coleta_ausente_do_servidor_entrega_a_estacao():
    """Após reinício do servidor a coleta some da memória: a página não pode cair na inicial."""
    r = c.get("/coleta/naoexiste/resultado", follow_redirects=False)
    assert r.status_code == 200 and "naoexiste" in r.text and "IE_BOOT" in r.text


def test_xlsx_valido_e_escapado():
    dados = gerar_xlsx([{"nome": "A/B*?", "cabecalho": ["x", "y"], "linhas": [["<&>", 1.5], [None, True]]}])
    z = zipfile.ZipFile(io.BytesIO(dados))
    assert z.testzip() is None and "xl/worksheets/sheet1.xml" in z.namelist()
    assert "&lt;&amp;&gt;" in z.read("xl/worksheets/sheet1.xml").decode()
    r = c.post("/api/exportar/xlsx", json={"abas": [{"nome": "T", "cabecalho": ["a"], "linhas": [[1]]}]})
    assert r.status_code == 200 and r.content[:2] == b"PK"
    assert c.post("/api/exportar/xlsx", json={"abas": []}).status_code == 422


def test_zero_do_normalizador_nao_vira_valor_observado():
    from app.main import normalizar_lista
    from app.models import BuscaImovelInput
    from app.modelagem import registro_de_amostra
    p = BuscaImovelInput(uf="PE", cidade="Recife", bairro="", finalidade="VENDA", tipo_imovel="APARTAMENTO", limite_paginas=1)  # type: ignore
    a = normalizar_lista([{"titulo": "Apto", "preco": "R$ 500.000", "area": "80 m²", "quartos": "2"}], p)[0]
    r = registro_de_amostra(a)
    assert r["suites"] is None and r["elevador"] is None and r["piscina"] is None
