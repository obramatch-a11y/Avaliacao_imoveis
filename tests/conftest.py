import pytest


@pytest.fixture(autouse=True)
def _sem_ponte_sinapi(monkeypatch):
    """Nenhum teste fala com a ponte real; tests/test_sinapi_ponte.py liga uma ponte simulada."""
    from app import sinapi_caixa
    monkeypatch.setattr(sinapi_caixa, "PONTE_URL", "")
    sinapi_caixa._ponte["ate"] = 0.0


@pytest.fixture(autouse=True)
def sem_cub_coletado(monkeypatch):
    """Nenhum teste lê o cub.json real do GitHub; quem precisa simula `carregar`."""
    from app import cub_dados

    async def nada(cliente=None):
        return None
    monkeypatch.setattr(cub_dados, "carregar", nada)


@pytest.fixture(autouse=True)
def sem_pncp_real(monkeypatch):
    from app import pncp_dados

    async def nada():
        return None
    monkeypatch.setattr(pncp_dados, "carregar", nada)


from app import sinapi_transcricao as _transcricao  # noqa: E402

if not hasattr(_transcricao, "_ler_original"):
    _transcricao._ler_original = _transcricao.ler


@pytest.fixture(autouse=True)
def sem_transcricao_real(monkeypatch):
    """A rota do SINAPI não lê a transcrição real do GitHub nos testes; tests/test_sinapi_transcricao.py religa."""
    async def nada(*a, **k):
        return None
    monkeypatch.setattr(_transcricao, "ler", nada)
