import asyncio
import hashlib
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app import cub

app = FastAPI()
app.include_router(cub.router)
client = TestClient(app)
path = "/api/custos/cub/boletins"


def test_arquivo():
    rows = client.get(path).json()["boletins"]
    assert len(rows) == 4
    for uf, mes, valor in [
        ("PE", "2026-01", 2116.15), ("PE", "2026-04", 2182.65),
        ("AL", "2026-01", 1957.77), ("AL", "2026-04", 1976.57)
    ]:
        row = client.get(path, params=dict(uf=uf,competencia=mes)).json()
        assert row["projetos"]["R8-N"] == valor
        assert row["mes"] == mes and row["uf"] == uf
        assert row["pagina"] == (1 if uf=="PE" else 4)
        assert set(row["projetos"]) == {"R8-B", "R8-N", "R8-A"}


@pytest.mark.parametrize("month,status",[("2026-13",422),("2025-02",404)])
def test_missing(month,status,monkeypatch):
    # AL agora tem série pela rede. Simular índice sem a competência pedida.
    from app.cub_adaptadores import Estadual
    async def indice(self, client):
        return {"2026-11": "https://sinduscon.fiea.com.br/nov.pdf"}
    monkeypatch.setattr(Estadual, "indice", indice)
    assert client.get(path,params=dict(uf="AL",competencia=month)).status_code==status


header="CUB/m² NBR 12.721 Abril/2026 sem desoneração"


def parse(text):
    return cub.auditar_pdf(text,b"amostra","PE","2026-04","Entidade de teste","https://example.org")


def test_trace():
    row=parse(header+"\fR8-N 1.234,56")
    assert row["paginas"] == {"R8-N":2}
    assert row["sha256"]==hashlib.sha256(b"amostra").hexdigest()


@pytest.mark.parametrize("text",[
    "", header+" R8 1.234,56", header+" R8-N 1.234,56 R8-N 1.235,46",
    header+" R8-N\n1.234,56", header.replace("Abril","Março")+" R8-N 1.234,56",
    header.replace("sem desoneração","desonerado")+" R8-N 1.234,56",
    header.replace("12.721","") + " R8-N 1.234,56"
])
def test_refuse(text):
    with pytest.raises(ValueError):
        parse(text)


def test_cbic_apenas_competencia_solicitada():
    from unittest.mock import patch
    from types import SimpleNamespace
    calls = []

    class Portal:
        async def get(self, url, **kwargs):
            return SimpleNamespace(text="""<input name='csrfmiddlewaretoken' value='local'/><select name="sinduscon"><option value="1">Sinduscon-PB</option></select>""")

        async def post(self, url, data, **kwargs):
            calls.append((data["ano"], data["mes"]))
            return SimpleNamespace(content=b"%PDF")

    with patch.object(cub, "pdf_texto", return_value=header+" Sinduscon-PB R8-N 1.234,56"):
        result = asyncio.run(cub._cbic(Portal(),"PB",lambda _: None,competencia="2026-04"))
    assert calls == [("2026", "4")]
    assert result["mes"] == "2026-04"
