from io import BytesIO
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from reportlab.pdfgen.canvas import Canvas

from app import cub_adaptadores as ad, main, ia, nbr14653 as norma


def pdf(uf="RN", regime="sem desoneração"):
    data = BytesIO()
    c = Canvas(data)
    for i, linha in enumerate([f"Sinduscon-{uf}", f"CUB NBR 12.721 Novembro/2026 {regime}", "R8-N 2.000,00"]):
        c.drawString(50, 700-i*25, linha)
    c.save()
    return data.getvalue()


def test_upload_pdf():
    client = TestClient(main.app)
    url = "/api/custos/cub/boletins/pdf?uf=RN&competencia=2026-11"
    def enviar(data):
        return client.post(url, content=data, headers={"Content-Type":"application/pdf"})
    res = enviar(pdf())
    assert res.status_code == 200 and res.json()["projetos"]["R8-N"] == 2000
    assert "usuário" in res.json()["fonte"]
    for dados in [pdf("PI"), pdf(regime="com desoneração"), b"<html>", pdf(regime="")]:
        assert enviar(dados).status_code == 422


def test_indices_sem_extrapolar():
    assert not ad.links_estaduais("PB", '<a href="https://outro.test/2026-11-Tabela-CUB.pdf">CUB</a>')
    assert not ad.links_estaduais("PB", '<a href="/2026-11-Tabela-CUB-Desonerado.pdf">CUB</a>')
    assert "2026-11" in ad.links_estaduais("SE", '<a href="/uploads/cub/cub_abc.pdf">CUB Novembro 2026 - Normal.pdf</a>')
    assert "2026-10" in ad.links_estaduais("PB", '<a href="/2026-10-Tabela-CUB.pdf">Setembro</a>')


def test_roteamento():
    async def buscar(uf, mes=""):
        return dict(uf=uf, mes=mes, projetos={"R8-N":2000})
    with patch.object(ad, "oficial", buscar):
        for url in ["/api/custos/cub", "/api/custos/cub/boletins"]:
            assert TestClient(main.app).get(url+"?uf=AP&competencia=2026-10").json()["mes"] == "2026-10"


def test_es_separa_total_de_componentes():
    l = ad.totais_es("Item Residenciais Normal\nR-1 PP-4 R-8 R-16\nMaterial 300,00\nTOTAL 3.513,90 3.278,27 2.856,83 2.772,43")
    assert l.projetos["R8-N"] == 2856.83


def test_professor_sem_login():
    r = TestClient(main.app).post("/api/ia/texto",json={"tipo":"professor","dados":{"aula":"M06"}})
    assert r.status_code == 401
    assert "professor de avaliações" in ia.montar_prompt_texto("professor", {})


@pytest.mark.parametrize("n,grau",[(24,"III"),(23,"II"),(16,"II"),(15,"I"),(12,"I"),(11,None)])
def test_limiares_amostra(n, grau):
    assert norma.grau_item2(n,3) == grau


@pytest.mark.parametrize("p,f,amplitude,grau",[(.1,.01,.3,"III"),(.2,.02,.4,"II"),(.3,.05,.5,"I"),(.301,.051,.501,None)])
def test_limiares_independentes(p,f,amplitude,grau):
    assert norma.grau_item5([.001,p]) == norma.grau_item6(f) == norma.grau_precisao(amplitude) == grau
