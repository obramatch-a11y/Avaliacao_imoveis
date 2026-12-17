import json

from app.ia import montar_prompt_texto


def test_professor_prioriza_duvida_sem_alterar_caderno():
    dados = {"pergunta": "A vistoria pode ocorrer depois da data-base?", "orientacao": "Introduza o conceito"}
    tarefa, material = montar_prompt_texto("professor", dados).split("\n\nDADOS:\n")
    assert "Responda diretamente ao campo pergunta" in tarefa
    assert "apenas quando pertinentes" in tarefa
    assert "glossario" not in dados
    contexto = json.loads(material)
    assert contexto["pergunta"] == dados["pergunta"]
    assert "data_vistoria" in contexto["glossario"]
    assert "glossario" not in montar_prompt_texto("parecer", dados)
