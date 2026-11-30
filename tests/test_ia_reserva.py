import asyncio
import httpx
import pytest
import app.ia as ia


class R:
    def __init__(self, code, texto="", corpo=None):
        self.status_code, self.text, self._c = code, corpo or "", None
        self._j = texto

    def json(self):
        return self._j


def gem(txt):
    return {"candidates": [{"content": {"parts": [{"text": txt}]}}]}


def oai(txt):
    return {"choices": [{"message": {"content": txt}}]}


@pytest.fixture(autouse=True)
def limpa(monkeypatch):
    ia._esfria.clear()
    for k in ("GEMINI_API_KEY", "GEMINI_API_KEYS", "GROQ_API_KEY", "OPENROUTER_API_KEY", "MISTRAL_API_KEY", "GEMINI_MODELS"):
        monkeypatch.delenv(k, raising=False)
    real = asyncio.sleep

    async def sem_espera(_):
        await real(0)
    monkeypatch.setattr(ia.asyncio, "sleep", sem_espera)


def roda(chamadas, monkeypatch, partes=None):
    visto = []

    async def falso(tt, p, j, t, m):
        visto.append(tt["nome"] + "|" + tt["chave"][-3:])
        return chamadas(tt)

    monkeypatch.setattr(ia, "_chamar", falso)
    return visto, asyncio.run(ia._gemini(partes or [{"text": "x"}], json_mode=False))


def test_gemini_cota_cai_para_modelo_leve(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k-aaa")
    v, txt = roda(lambda tt: R(429, corpo="PerDay") if tt["modelo"] == "gemini-flash-latest" else R(200, gem("ok")), monkeypatch)
    assert txt == "ok" and len(v) == 2


def test_segunda_chave_gemini(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k-aaa"); monkeypatch.setenv("GEMINI_API_KEYS", "k-bbb")
    v, txt = roda(lambda tt: R(429) if tt["chave"] == "k-aaa" else R(200, gem("da segunda")), monkeypatch)
    assert txt == "da segunda" and v[-1].endswith("bbb")


def test_groq_quando_gemini_esgota(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k-aaa"); monkeypatch.setenv("GROQ_API_KEY", "g-ggg")
    v, txt = roda(lambda tt: R(429) if tt["tipo"] == "gemini" else R(200, oai("resposta groq")), monkeypatch)
    assert txt == "resposta groq" and ia.ULTIMO_PROVEDOR == "Groq"


def test_tentativa_esgotada_fica_em_descanso(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k-aaa"); monkeypatch.setenv("GROQ_API_KEY", "g-ggg")
    roda(lambda tt: R(429) if tt["tipo"] == "gemini" else R(200, oai("a")), monkeypatch)
    v, _ = roda(lambda tt: R(200, oai("b")), monkeypatch)
    assert v == ["Groq|ggg"]  # Gemini pulado: não gasta tempo tentando de novo


def test_todos_esgotados_vira_cota(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k-aaa"); monkeypatch.setenv("GROQ_API_KEY", "g-ggg")
    with pytest.raises(RuntimeError, match="cota"):
        roda(lambda tt: R(429), monkeypatch)


def test_imagem_nao_vai_para_alternativos(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k-aaa"); monkeypatch.setenv("GROQ_API_KEY", "g-ggg")
    with pytest.raises(RuntimeError):
        roda(lambda tt: R(429), monkeypatch, partes=[{"text": "x"}, {"inline_data": {"mime_type": "image/jpeg", "data": "AA"}}])


def test_sem_nenhuma_chave():
    assert ia.disponivel() is False
    with pytest.raises(RuntimeError, match="sem_chave"):
        asyncio.run(ia._gemini([{"text": "x"}]))


def test_503_tenta_de_novo_e_alternativo_sem_chave_gemini(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "o-ooo")
    assert ia.disponivel() is True
    n = {"c": 0}

    def ch(tt):
        n["c"] += 1
        return R(503) if n["c"] == 1 else R(200, oai("ok"))
    _, txt = roda(ch, monkeypatch)
    assert txt == "ok"
