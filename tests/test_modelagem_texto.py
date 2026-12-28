import pytest
from app import modelagem as M


def _base():
    bairros = ["A", "B", "C"]
    return [{"id": i, "valor_total": 100000 + 1000 * i + (5000 if bairros[i % 3] == "B" else 0), "area_privativa": 50 + i, "bairro": bairros[i % 3]} for i in range(30)]


def _vars(tipo_bairro, tipo_area="continua"):
    return [
        {"nome": "Preço", "campo": "valor_total", "tipo": "continua", "papel": "dependente"},
        {"nome": "Área", "campo": "area_privativa", "tipo": tipo_area, "papel": "independente"},
        {"nome": "Bairro", "campo": "bairro", "tipo": tipo_bairro, "papel": "independente"},
    ]


def test_bairro_nominal_vira_indicadoras_e_nao_exclui_amostras():
    m = M.montar_matriz(_base(), _vars("nominal"))
    assert m["n_usados"] == 30 and m["excluidos"] == []
    assert [c["nome"] for c in m["colunas"] if c["tipo"] == "indicadora"] == ["Bairro=B", "Bairro=C"]


@pytest.mark.parametrize("tipo", ["proxy", "geografica"])
def test_texto_sem_escala_nao_vira_uma_variavel_por_categoria(tipo):
    with pytest.raises(M.EspecificacaoInvalida, match="falta a escala"):
        M.montar_matriz(_base(), _vars(tipo))


def test_codigos_alocados_geram_uma_coluna_so():
    vs = _vars("ordinal")
    vs[2].update(mapa={"A": 1, "B": 3, "C": 2}, justificativa="padrão do bairro")
    m = M.montar_matriz(_base(), vs)
    assert [c["nome"] for c in m["colunas"]] == ["Área", "Bairro"]
    assert m["n_usados"] == 30 and [l["x"]["Bairro"] for l in m["linhas"][:3]] == [1, 3, 2]


def test_categoria_fora_da_escala_e_explicada():
    vs = _vars("ordinal")
    vs[2].update(mapa={"A": 1, "B": 2}, justificativa="padrão do bairro")
    m = M.montar_matriz(_base(), vs)
    assert len(m["excluidos"]) == 10 and "'C' não está na escala" in m["excluidos"][0]["motivos"][0]


def test_texto_em_variavel_numerica_falha_com_mensagem():
    with pytest.raises(M.EspecificacaoInvalida, match="apenas texto"):
        M.montar_matriz(_base(), _vars("continua"))


def test_retransformacao_inversa_mantem_ordem_do_intervalo():
    assert M._inverte_intervalo([0.01, 0.02], "inversa") == [50.0, 100.0]
    assert M._inverte_intervalo([-0.01, 0.02], "inversa") == [None, None]
    assert M._inverte_intervalo([1.0, 2.0], "ln")[0] < M._inverte_intervalo([1.0, 2.0], "ln")[1]
    assert M._inverte_intervalo([2.0, 3.0], "raiz") == [4.0, 9.0]


def test_xlsx_nan_e_inf_viram_celula_vazia():
    import io, zipfile
    from app.xlsx_min import gerar_xlsx
    z = zipfile.ZipFile(io.BytesIO(gerar_xlsx([{"nome": "a", "cabecalho": ["x", "y", "z"], "linhas": [[float("nan"), float("inf"), 1.5]]}])))
    xml = z.read("xl/worksheets/sheet1.xml").decode()
    assert "nan" not in xml and "inf" not in xml and "<v>1.5</v>" in xml
