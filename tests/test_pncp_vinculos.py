"""Auditoria e recuperação da lista de serviços SINAPI das contratações antigas do PNCP."""
import copy

from scripts import pncp_indicadores as pi
from scripts.auditar_pncp import auditar

CID = lambda n: f"0123456700012{n}-1-00000{n}/2026"  # noqa: E731


def base_antiga():
    cod = lambda c, ufs, meses: {"descricao": "x", "unidade": "M2", "compras": sum(ufs.values()), "ufs": ufs, "meses": meses}  # noqa: E731
    return {"compras": {CID(1): {"uf": "PE", "mes": "2026-12", "codigos": 2},
                        CID(2): {"uf": "SP", "mes": "2026-12", "codigos": 1},
                        CID(3): {"uf": "PE", "mes": "2026-12", "codigos": 1, "servicos": ["87878"]}},
            "codigos": {"87878": cod("87878", {"PE": 2, "SP": 1}, {"2026-12": 3}),
                        "88489": cod("88489", {"PE": 1}, {"2026-12": 1})}}


def test_auditoria_coerente_e_conta_lacunas():
    r = auditar(base_antiga())
    assert r["coerente"], r["erros"]
    assert (r["com_lista"], r["sem_lista"], r["pares_sem_lista"]) == (1, 2, 3)
    assert r["sem_lista_por_uf"] == {"PE": 1, "SP": 1}


def test_auditoria_acusa_contagem_que_nao_fecha():
    b = base_antiga(); b["codigos"]["88489"]["compras"] = 2; b["codigos"]["88489"]["ufs"]["PE"] = 2; b["codigos"]["88489"]["meses"]["2026-12"] = 2
    assert not auditar(b)["coerente"]
    b = base_antiga(); b["compras"][CID(3)]["codigos"] = 5
    assert any("difere da lista" in e for e in auditar(b)["erros"])
    b = base_antiga(); b["codigos"]["87878"]["ufs"] = {"PE": 1, "SP": 1}
    assert any("87878" in e for e in auditar(b)["erros"])
    b = base_antiga(); b["compras"][CID(1)]["codigos"] = 0
    assert not auditar(b)["coerente"]


def item(cid, *cods):
    return [{"codigo": c, "compra": cid} for c in cods]


def usa(monkeypatch, tabela):
    chamadas = []

    def falso(cli, cat, c, stats, vistos, max_docs=2, log=print):
        chamadas.append(c["numeroControlePNCP"])
        r = tabela[c["numeroControlePNCP"]]
        if isinstance(r, Exception):
            raise r
        return r
    monkeypatch.setattr(pi, "itens_da_compra", falso)
    return chamadas


def test_vincula_so_quando_reproduz_a_contagem_e_nao_mexe_nos_agregados(monkeypatch):
    b = base_antiga(); antes = copy.deepcopy(b["codigos"])
    usa(monkeypatch, {CID(1): item(CID(1), "87878", "88489", "87878"), CID(2): item(CID(2), "87878", "88489")})
    r = pi.vincular_antigas(b, None, {}, 10)
    assert b["compras"][CID(1)]["servicos"] == ["87878", "88489"]
    assert "servicos" not in b["compras"][CID(2)]  # achou 2, esperava 1
    assert b["auditoria_vinculos"][CID(2)]["situacao"] == "divergente" and b["auditoria_vinculos"][CID(2)]["achado"] == 2
    assert b["auditoria_vinculos"][CID(2)]["tentativas"] == 1
    assert (r["vinculadas"], r["divergentes"]) == (1, 1)
    assert b["codigos"] == antes
    assert auditar(b)["coerente"]


def test_nao_reler_vinculada_e_respeita_maximo(monkeypatch):
    b = base_antiga()
    chamadas = usa(monkeypatch, {CID(1): item(CID(1), "87878", "88489"), CID(2): item(CID(2), "87878")})
    pi.vincular_antigas(b, None, {}, 1)
    assert chamadas == [CID(1)]
    pi.vincular_antigas(b, None, {}, 10)
    assert chamadas == [CID(1), CID(2)]
    pi.vincular_antigas(b, None, {}, 10)
    assert len(chamadas) == 2


def test_leitura_vazia_e_repetida_ate_tres_vezes_e_depois_recupera(monkeypatch):
    b = base_antiga()
    tabela = {CID(1): item(CID(1), "87878", "88489"), CID(2): []}  # falha transitória no segundo
    chamadas = usa(monkeypatch, tabela)
    r = pi.vincular_antigas(b, None, {}, 10)
    assert r["sem_leitura"] == 1 and b["auditoria_vinculos"][CID(2)]["situacao"] == "sem_leitura"
    tabela[CID(2)] = item(CID(2), "87878")  # PNCP volta
    pi.vincular_antigas(b, None, {}, 10)
    assert b["compras"][CID(2)]["servicos"] == ["87878"] and chamadas.count(CID(2)) == 2
    b2 = base_antiga(); tab2 = {CID(1): [], CID(2): []}; ch2 = usa(monkeypatch, tab2)
    for _ in range(5):
        pi.vincular_antigas(b2, None, {}, 10)
    assert ch2.count(CID(1)) == 3 and b2["auditoria_vinculos"][CID(1)]["tentativas"] == 3


def test_limite_de_requisicoes_interrompe_sem_gravar(monkeypatch):
    b = base_antiga()
    usa(monkeypatch, {CID(1): RuntimeError("limite"), CID(2): []})
    r = pi.vincular_antigas(b, None, {}, 10)
    assert r["interrompida"] and not b["auditoria_vinculos"] and "servicos" not in b["compras"][CID(1)]


def test_codigo_fora_do_catalogo_agregado_nao_vincula(monkeypatch):
    b = base_antiga()
    usa(monkeypatch, {CID(1): item(CID(1), "87878", "99999"), CID(2): item(CID(2), "87878")})
    pi.vincular_antigas(b, None, {}, 10)
    assert "servicos" not in b["compras"][CID(1)] and b["compras"][CID(2)]["servicos"] == ["87878"]
