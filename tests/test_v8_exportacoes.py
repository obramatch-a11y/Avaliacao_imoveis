"""V8 fase 11 — geração real de PDF, Excel e CSV pelos endpoints, abertura dos arquivos e checagem de marca/idioma."""
import io
import re
import zipfile

import openpyxl
from fastapi.testclient import TestClient
from pypdf import PdfReader

from app.main import app
from tests.test_orca_pdf import corpo

C = TestClient(app)
PROIBIDO = re.compile("sis" + r"[\s_-]?" + "dea", re.I)


def test_xlsx_real_abre_e_nao_tem_marca_proibida():
    r = C.post("/api/orca/xlsx", json=corpo())
    assert r.status_code == 200, r.text[:200]
    assert r.content[:2] == b"PK"
    wb = openpyxl.load_workbook(io.BytesIO(r.content))
    assert wb.sheetnames
    brutos = b"".join(zipfile.ZipFile(io.BytesIO(r.content)).read(n) for n in zipfile.ZipFile(io.BytesIO(r.content)).namelist())
    assert not PROIBIDO.search(brutos.decode("utf-8", "ignore"))


def test_pdf_real_tem_paginas_texto_pt_br_e_sem_marca_proibida():
    r = C.post("/api/orca/pdf", json=corpo())
    assert r.status_code == 200 and r.content[:5] == b"%PDF-"
    rd = PdfReader(io.BytesIO(r.content)); assert len(rd.pages) >= 1
    t = "\n".join(p.extract_text() for p in rd.pages)
    assert "R$" in t and re.search(r"\d\.\d{3},\d{2}", t), "valores em formato brasileiro"
    assert not PROIBIDO.search(t)


def test_entrada_invalida_e_recusada_sem_arquivo_corrompido():
    assert C.post("/api/orca/xlsx", json={}).status_code in (400, 422)
    assert C.post("/api/orca/pdf", json={}).status_code in (400, 422)
