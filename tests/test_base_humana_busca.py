from scripts.base_humana_busca import juntar

OF = "EMBOÇO OU MASSA ÚNICA EM ARGAMASSA TRAÇO 1:2:8, PREPARO MECÂNICO, APLICADA COM PROJETOR EM PAREDES INTERNAS. AF_06/2014"


def doc(*pares, uf="PE"):
    return {"tipo": "om-busca-pares", "uf": uf, "competencia": "2026-11", "regime": "SD", "pares": list(pares)}


def p(q, cod="87529", of=OF, **k):
    return dict(consulta=q, esperado=cod, unidade="M2", descricao_oficial=of, **k)


def test_aceita_descricao_humana_e_descarta_copia_curta_e_duplicata():
    pares, d, conf = juntar([doc(p("reboco projetado nas paredes dos quartos", refinos=["projetor"]),
                                 p(OF), p("EMBOÇO OU MASSA ÚNICA EM ARGAMASSA sobra"), p("reboco"),
                                 p("Reboco projetado nas paredes dos quartos.")), {"x": 1}])
    assert [x["consulta"] for x in pares] == ["reboco projetado nas paredes dos quartos"]
    assert pares[0]["refinos"] == ["projetor"] and pares[0]["estilo"] == "humana"
    assert d == {"nao_e_arquivo_de_pares": 1, "texto_oficial": 2, "curta": 1, "duplicada": 1, "conflito_entre_confirmacoes": 0}


def test_mesmo_texto_com_codigos_diferentes_vira_conflito():
    pares, d, conf = juntar([doc(p("reboco das paredes internas")), doc(p("reboco das paredes internas", cod="87530"))])
    assert pares == [] and d["conflito_entre_confirmacoes"] == 2 and list(conf.values()) == [["87529", "87530"]]
