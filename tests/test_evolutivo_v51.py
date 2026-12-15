"""P05 · trava de dupla depreciação e sensibilidade do método evolutivo."""
import pytest
from fastapi.testclient import TestClient
from app.custos import evolutivo, ross_heidecke
from app.main import app


def cfg(**b):
    ben = dict(descricao="casa", area=100, custo_unitario=2000, residual_pct=20, idade=20, vida_util=40, estado="e", justificativa="CUB X")
    ben.update(b)
    return {"terreno": {"valor": 100000, "justificativa": "comparativo"}, "benfeitorias": [ben], "comercializacao": {"valor": 1.1, "justificativa": "mercado"}}


def test_custo_ja_depreciado_com_depreciacao_e_bloqueado():
    for extra in (dict(idade=20), dict(idade=0, estado="e"), dict(idade=0, estado="a", residual_pct=20)):
        with pytest.raises(ValueError, match="dupla depreciação"):
            evolutivo(cfg(origem_custo="ja_depreciado", **extra))


def test_custo_ja_depreciado_sem_nova_depreciacao_passa_e_nao_deprecia():
    r = evolutivo(cfg(origem_custo="ja_depreciado", idade=0, estado="a", residual_pct=0))
    b = r["benfeitorias"][0]
    assert b["depreciacao"] == 0 and b["custo_reedicao"] == pytest.approx(100 * 2000)
    assert r["valor"] == pytest.approx((100000 + 200000) * 1.1) and r["avisos"] == []


def test_custo_novo_depreciado_uma_vez_so_e_confere_com_calculo_direto():
    r = evolutivo(cfg(origem_custo="novo"))
    cn = 100 * 2000; cd = cn * 0.8
    d = ross_heidecke(20, 40, "e")
    assert d == pytest.approx(0.375 + 0.625 * 0.181)
    assert r["valor"] == pytest.approx((100000 + cn - d * cd) * 1.1) and r["avisos"] == []


def test_origem_nao_declarada_avisa_sem_assumir():
    r = evolutivo(cfg())
    assert len(r["avisos"]) == 1 and "dupla depreciação" in r["avisos"][0] and r["benfeitorias"][0]["origem_custo"] is None


def test_origem_invalida():
    with pytest.raises(ValueError, match="origem do custo inválida"):
        evolutivo(cfg(origem_custo="talvez"))


def test_sensibilidade_centro_igual_ao_valor_e_direcao_correta():
    r = evolutivo(cfg(origem_custo="novo")); s = r["sensibilidade"]
    assert s["variacoes_pct"] == [-20, -10, 0, 10, 20] and s["base"] == pytest.approx(r["valor"])
    por = {l["parametro"]: l for l in s["linhas"]}
    assert set(por) == {"terreno", "custo", "comercializacao", "vida_util"}
    for l in s["linhas"]:
        assert l["valores"][2] == pytest.approx(r["valor"]) and l["delta_pct"][2] == pytest.approx(0)
    for p in ("terreno", "custo", "comercializacao", "vida_util"):
        v = por[p]["valores"]
        assert v == sorted(v), p                          # mais terreno, custo, fator ou vida útil → valor não diminui
    # terreno ±10% muda o valor em 10% × terreno × fator, conferido à mão
    assert por["terreno"]["valores"][3] - r["valor"] == pytest.approx(0.10 * 100000 * 1.1)
    assert por["comercializacao"]["delta_pct"][3] == pytest.approx(10)


def test_sensibilidade_com_terreno_por_area_e_fracao_ideal():
    c = cfg(origem_custo="novo"); c["terreno"] = {"area": 300, "valor_unitario": 500, "fracao_ideal_pct": 50, "justificativa": "x"}
    r = evolutivo(c)
    por = {l["parametro"]: l for l in r["sensibilidade"]["linhas"]}
    assert por["terreno"]["valores"][3] - r["valor"] == pytest.approx(0.10 * 75000 * 1.1)


def test_api_devolve_avisos_e_sensibilidade_e_bloqueio_422():
    cli = TestClient(app)
    r = cli.post("/api/custos/evolutivo", json=cfg(origem_custo="novo"))
    assert r.status_code == 200 and "sensibilidade" in r.json() and r.json()["avisos"] == []
    r = cli.post("/api/custos/evolutivo", json=cfg(origem_custo="ja_depreciado"))
    assert r.status_code == 422 and "dupla depreciação" in str(r.json())


# ---- NBR 12721:2006, 8.3.5 e 5.7.3 ---------------------------------------------------------------------------------

def test_cub_puro_avisa_itens_fora_do_cub():
    r = evolutivo(cfg(origem_custo="novo", base_custo="cub"))
    assert any("8.3.5" in a and "elevadores" in a for a in r["avisos"])
    r2 = evolutivo(cfg(origem_custo="novo", base_custo="cub", parcelas_adicionais=True))
    assert not any("8.3.5" in a for a in r2["avisos"])
    r3 = evolutivo(cfg(origem_custo="novo", base_custo="orcamento"))
    assert r3["avisos"] == []


def test_base_custo_invalida():
    with pytest.raises(ValueError, match="base do custo"):
        evolutivo(cfg(origem_custo="novo", base_custo="chute"))


def test_coeficiente_fora_da_faixa_5_7_3_avisa_sem_bloquear():
    r = evolutivo(cfg(origem_custo="novo", coef_equiv=0.3, dependencia="garagem_subsolo"))
    assert any("5.7.3" in a for a in r["avisos"]) and r["benfeitorias"][0]["coef_equiv"] == 0.3
