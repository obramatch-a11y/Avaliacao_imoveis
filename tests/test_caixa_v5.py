import io
import zipfile
from fastapi.testclient import TestClient
import pytest
from app import sinapi_caixa as ca
from app.main import app

def test_ufs():
    assert len(set(ca.UFS)) == 27
    assert ca.price("0") is None and ca.price("-") is None
    assert ca.price("2.32")==2.32
    for value in ("NaN","inf","-57"):
        with pytest.raises(ValueError):
            ca.price(value)

def test_zip_inseguro():
    f=io.BytesIO()
    with zipfile.ZipFile(f,"w") as z:
        z.writestr("../arquivo","inseguro")
    with pytest.raises(ValueError):
        ca.archive(f.getvalue())

@pytest.mark.parametrize("key,value",[("competencia","2026-13"),("uf","ZZ"),("regime","?"),("tipo","Z")])
def test_filtro(key,value):
    args=dict(competencia="2026-11",uf="PE",regime="SD")
    args[key]=value
    assert TestClient(app).get("/api/custos/caixa/referencias",params=args).status_code==422

def test_etag_e_revisao(monkeypatch):
    raw=[b"original"]
    calls=[]
    async def download(month):
        return raw[0],"2026-12-15"
    def extract(*args):
        calls.append(args)
        return [["ENSAIO","Ensaio local","M","Teste",None]]
    monkeypatch.setattr(ca,"download",download)
    monkeypatch.setattr(ca,"extract",extract)
    c=TestClient(app)
    u="/api/custos/caixa/referencias?competencia=2026-11&uf=PE&regime=SD"
    first=c.get(u)
    assert first.status_code==200
    headers={"If-None-Match":first.headers["etag"]}
    assert c.get(u,headers=headers).status_code==304
    assert len(calls)==1
    raw[0]=b"retificado"
    assert c.get(u,headers=headers).json()["hash"]!=first.json()["hash"]
    assert len(calls)==2

def test_nao_autentica_manual():
    u="/api/custos/caixa/referencias?competencia=2026-11&uf=PE&regime=SD"
    assert TestClient(app).post(u,content=b"invalido").status_code==422
