"""Integridade estática do catálogo de videoaulas (não consulta o YouTube)."""
import json, re
from pathlib import Path

V = json.loads(Path("static/videoaulas.json").read_text(encoding="utf-8"))


def test_ids_urls_e_duplicidade():
    ids = [v["id"] for v in V]
    assert len(ids) == len(set(ids))
    for v in V:
        assert re.fullmatch(r"[A-Za-z0-9_-]{11}", v["id"]), v["id"]
        assert v["url"] == "https://www.youtube.com/watch?v=" + v["id"]
        assert 1 <= v["module"] <= 14, v["id"]


def test_trechos_dentro_da_duracao():
    for v in V:
        assert v["chapters"], v["id"]
        for c in v["chapters"]:
            assert 0 <= c["start"] < c["end"] <= v["duration"], (v["id"], c)


def test_revisao_com_data_valida_e_sem_aprovar_sem_trecho():
    for v in V:
        assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", v["reviewed"]) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", v["checked"]), v["id"]
        assert v["status"] == "trecho" and v["chapters"], v["id"]


def test_vinculos_apontam_para_atividades_conhecidas():
    cur = Path("static/curriculo.js").read_text(encoding="utf-8")
    for v in V:
        for l in v["links"]:
            if re.fullmatch(r"(m\d\d[ab]?|u\d|s\d|lab\d)", l):
                assert re.search(r"\b" + l + r"\b", cur), (v["id"], l)
