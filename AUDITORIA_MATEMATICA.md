# Verificação independente • V4

O núcleo app/estatistica.py usa QR. Na base determinística de 12 observações, intercepto, x e x², com 9 graus de liberdade, comparar contra mínimos quadrados por NumPy. Para a covariância de referência usar s²(XᵀX)⁻¹ nesta pequena matriz de teste. A inversão não substitui o QR em produção. Testes bilaterais e intervalos centrais de 80% conferidos por SciPy. Reajustar 12 vezes, excluindo uma observação por vez, para conferir PRESS, DFFITS, DFBETAS e distância de Cook. Conferir também a diagonal da projeção. Tolerância devolvida como 1/VIF. Ver tests/test_v4_oficina.py para dados e tolerâncias.

No ensaio de depreciação, metade da vida útil implica Ross 0,375. Estado novo, custo 1.000 e residual de 20% dão depreciação de 300. Terreno 100 e FC de ensaio 1,1 geram 880. O terreno fica fora da depreciação. FC individual usa mercado dividido por terreno mais reedição, com dispersão amostral apenas para dois ou mais elementos. Não há adoção automática.

Cobertura limitada. Não extrapolar para estabilidade geral, matrizes quase singulares, todos os testes de resíduos, Box-Cox, validação espacial, seleção de modelos ou conformidade normativa.
