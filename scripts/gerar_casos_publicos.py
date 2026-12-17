"""Gera static/casos-integrais-dados.js a partir de app/casos_integrais.json.

A parte pública traz enunciado, base, rótulos e textos das opções. Gabarito, consequências,
alternativa correta e marca de erro crítico ficam só no servidor. Uso: python scripts/gerar_casos_publicos.py [--verificar]
"""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTE = RAIZ / "app" / "casos_integrais.json"
SAIDA = RAIZ / "static" / "casos-integrais-dados.js"


def publico(dados: dict) -> dict:
    sys.path.insert(0, str(RAIZ))
    from app.academia_correcao import caso_renderizado, publico as pub  # base padrão: fator 1
    return {"cases": [pub(caso_renderizado(i)) for i in range(len(dados["casos"]))], "laudo": dados["laudo"]}


def gerar() -> str:
    dados = publico(json.loads(FONTE.read_text(encoding="utf-8")))
    linhas = ["/* GERADO por scripts/gerar_casos_publicos.py a partir do arquivo-fonte do servidor. Não edite à mão.",
              "   Casos FICTÍCIOS. Sem gabarito: a correção acontece no servidor. */",
              "(()=>{", "const dados={", '"cases":['
              ]
    linhas.append(",\n".join(json.dumps(c, ensure_ascii=False) for c in dados["cases"]))
    linhas.append("],")
    linhas.append('"laudo":' + json.dumps(dados["laudo"], ensure_ascii=False))
    linhas += ["};", 'if(typeof module!=="undefined")module.exports=dados;else window.CasosIntegraisDados=dados;', "})();", ""]
    return "\n".join(linhas)


if __name__ == "__main__":
    texto = gerar()
    if "--verificar" in sys.argv:
        sys.exit(0 if SAIDA.exists() and SAIDA.read_text(encoding="utf-8") == texto else 1)
    SAIDA.write_text(texto, encoding="utf-8")
    print("gerado", SAIDA, len(texto), "bytes")
