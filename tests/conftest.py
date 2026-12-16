import pytest


@pytest.fixture(autouse=True)
def _sem_ponte_sinapi(monkeypatch):
    """Nenhum teste fala com a ponte real; tests/test_sinapi_ponte.py liga uma ponte simulada."""
    from app import sinapi_caixa
    monkeypatch.setattr(sinapi_caixa, "PONTE_URL", "")
    sinapi_caixa._ponte["ate"] = 0.0
