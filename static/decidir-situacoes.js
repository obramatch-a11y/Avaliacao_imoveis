/* Decidir · situações do dia a dia. op: [escolha, 2 firme | 1 defensável | 0 frágil, o que acontece]. */
(()=>{
"use strict";
const SIT=[
/* Vistoria */
{id:"v1",g:"Vistoria",t:"O morador não abre a porta",c:"Você foi vistoriar um apartamento para um processo. O morador não deixou entrar, e o prazo termina amanhã.",p:"O que você faz?",op:[
 ["Vistorio por fora e nas áreas comuns, registro a tentativa e declaro o que supus sobre o interior.",2,"O juiz sabe o que foi visto e o que foi suposto. Se alguém abrir o imóvel depois, a parte suposta pode ser revista."],
 ["Uso as fotos de um anúncio recente e descrevo o interior normalmente.",0,"O morador mostra que o piso e a cozinha já foram trocados. A vistoria vira declaração falsa, e o laudo cai inteiro."],
 ["Devolvo o processo, porque sem entrar não há como avaliar.",0,"O juiz lembra que havia caminho: situação declarada, com ressalva. Você perde a nomeação e o prazo."]],
 l:"Não entrou? Diga que não entrou. Suposição declarada é técnica. Suposição escondida é falsidade."},
{id:"v2",g:"Vistoria",t:"Três áreas diferentes",c:"A matrícula diz 82 m² privativos. O IPTU diz 95 m². Você mediu 94 m²: a varanda foi fechada sem averbação.",p:"Qual área vai para o laudo?",op:[
 ["Informo as três e combino com o cliente a base do cálculo.",2,"O banco decide com clareza e pede a averbação. Seu laudo resolveu um problema em vez de criar outro."],
 ["Uso a que eu medi, porque é a que existe de verdade no local.",0,"O banco só aceita a área averbada. O valor está acima do que a garantia cobre, e ninguém foi avisado."],
 ["Uso a da matrícula, que é a oficial, e não entro no assunto das outras.",1,"O número é seguro, mas o comprador descobre a varanda irregular e pergunta por que você viu e não avisou."]],
 l:"Divergência de área é informação do laudo, não detalhe para resolver em silêncio."},
{id:"v3",g:"Vistoria",t:"Trinca na viga",c:"Na vistoria de uma casa você vê uma trinca inclinada grande perto de um pilar. O cliente só pediu o valor.",p:"O que você faz?",op:[
 ["Relato no laudo, recomendo inspeção estrutural e digo se o valor considera ou não o defeito.",2,"O cliente chama um especialista antes de fechar negócio. O valor ficou claro: vale para a casa sem o defeito, ou já com ele."],
 ["Não comento, porque fui contratado para dar valor, e não laudo estrutural.",0,"Meses depois a viga cede. Suas fotos mostram a trinca, e o texto não diz nada."],
 ["Desconto 30% do valor para cobrir o risco e sigo com o laudo.",0,"Ninguém sabe de onde saiu o 30%. O conserto custava bem menos, e a venda foi perdida."]],
 l:"Você não precisa resolver tudo o que vê, mas precisa contar o que viu e o que o valor considera."},
{id:"v4",g:"Vistoria",t:"Obra sem projeto aprovado",c:"O imóvel tem um segundo andar inteiro que não consta na prefeitura nem na matrícula.",p:"Como tratar esse andar?",op:[
 ["Separo o regular do irregular e combino como apresentar o valor.",2,"O cliente recebe o valor e o tamanho do problema. Consegue calcular quanto custa regularizar."],
 ["Somo tudo na área construída, porque o andar existe e está em uso.",0,"O banco recusa a garantia. O comprador diz que o laudo o fez pagar por algo que não pode registrar."],
 ["Avalio só a parte averbada e deixo o segundo andar fora do texto.",0,"Quem visita vê dois andares e lê um. O laudo parece feito para outro imóvel."]],
 l:"O que existe no local e o que existe no papel precisam aparecer, cada um no seu lugar."},
/* Pesquisa */
{id:"p1",g:"Pesquisa de mercado",t:"Cidade pequena, sete dados",c:"Você só encontrou sete casas à venda na cidade. O modelo precisa de três variáveis.",p:"Qual é o próximo passo?",op:[
 ["Amplio a pesquisa para cidades parecidas e coloco a localização como variável do modelo.",2,"Com 22 dados e a cidade no modelo, você mede a diferença entre elas em vez de fingir que não existe."],
 ["Aproveito os anúncios repetidos em outros portais para completar a conta.",0,"O revisor encontra as mesmas fotos em linhas diferentes. A partir daí ele desconfia de todas."],
 ["Rodo com os sete dados, já que são todos os que existem.",0,"O R² sai lindo, porque o modelo quase decora os pontos. Troque um dado e o valor muda muito."]],
 l:"Falta de dado se resolve com pesquisa, com outro método ou com ressalva. Nunca com repetição."},
{id:"p2",g:"Pesquisa de mercado",t:"O corretor não quer aparecer",c:"Um corretor passa por telefone o preço de uma venda, mas pede para não ser citado.",p:"Você usa o dado?",op:[
 ["Procuro outra fonte que confirme, e cito essa fonte.",2,"O anúncio antigo e a escritura batem com a informação. O dado entra com fonte que qualquer um pode conferir."],
 ["Uso o dado e escrevo na fonte “informação de mercado”.",0,"O revisor pergunta quem informou. Você não pode responder, e o dado sai da amostra."],
 ["Uso e registro no nome de outro corretor, para proteger o primeiro.",0,"O revisor liga para ele, que nunca ouviu falar do imóvel. O problema deixou de ser técnico."]],
 l:"Dado bom é o que outra pessoa consegue conferir."},
{id:"p3",g:"Pesquisa de mercado",t:"Anúncio parado há dois anos",c:"Um dos imóveis da amostra está anunciado pelo mesmo preço há dois anos. Os parecidos venderam em quatro meses.",p:"O que isso diz a você?",op:[
 ["Que o mercado pode ter recusado o preço. Vou investigar.",2,"O corretor confirma: o dono não aceita proposta e não tem pressa. Você exclui, com o motivo escrito."],
 ["Que é um anúncio ativo, e vale tanto quanto os outros da amostra.",1,"Ele puxa a estimativa para cima. Ninguém percebe até o revisor olhar a data do anúncio."],
 ["Que os vizinhos venderam barato demais, e o preço certo é o dele.",0,"Os outros venderam. O mercado respondeu a eles, e não ao que está parado."]],
 l:"Tempo de anúncio é pista. Preço que ninguém paga é pedido, não é mercado."},
{id:"p4",g:"Pesquisa de mercado",t:"Todas as amostras do mesmo prédio",c:"Você tem 18 apartamentos, todos do mesmo condomínio do avaliando. São quase iguais em tudo.",p:"Isso é bom?",op:[
 ["É bom, mas só uso as variáveis que mudam de um para outro.",2,"Andar e vagas variam, idade e localização não. Você tira as que não variam, e o modelo fica simples e firme."],
 ["É ótimo: com imóveis tão parecidos posso usar todas as variáveis.",0,"Idade é igual para todos. O programa acusa erro ou devolve um coeficiente sem sentido."],
 ["É ruim: preciso trocar por apartamentos de outros bairros.",0,"Você troca os melhores comparáveis por imóveis distantes e cria um problema que não tinha."]],
 l:"O modelo só mede o que varia na amostra."},
/* Modelo */
{id:"m1",g:"Modelo",t:"R² de 62%",c:"O modelo tem 38 dados, sinais coerentes, resíduos sem desenho e p-valores baixos. O R² ajustado é de 62%.",p:"O que você faz com ele?",op:[
 ["Aceito e explico no laudo o que o modelo não capta.",2,"O revisor vê um modelo honesto. O intervalo é mais largo, e o laudo diz por quê."],
 ["Tiro os imóveis mais distantes da reta até passar de 80%.",0,"Saíram nove imóveis bons. O R² subiu, e o revisor pergunta o motivo de cada um."],
 ["Descarto e recomeço, porque abaixo de 75% o modelo não vale.",0,"Não existe esse corte. Você joga fora um modelo útil e perde três dias."]],
 l:"R² mostra quanto da variação foi explicada. Não é nota de aprovação."},
{id:"m2",g:"Modelo",t:"Dois modelos, uma escolha",c:"O modelo A tem R² de 91%, mas nele o imóvel mais velho vale mais. O modelo B tem R² de 84% e todos os sinais fazem sentido.",p:"Qual você leva?",op:[
 ["O B, e investigo por que o sinal inverteu no A.",2,"No A, idade estava misturada com localização: os prédios antigos ficam na orla. O B conta a história certa."],
 ["O A, porque ele explica 7 pontos a mais da variação dos preços.",0,"O advogado pergunta se, segundo o laudo, deixar o prédio envelhecer aumenta o valor. Não há boa resposta."],
 ["O A, e deixo a tabela de coeficientes fora do laudo para não confundir.",0,"A tabela é a primeira coisa que o revisor pede. A omissão chama mais atenção que o sinal trocado."]],
 l:"Entre um modelo que acerta mais na conta e um que faz sentido, fique com o que você consegue defender."},
{id:"m3",g:"Modelo",t:"p-valor de 28%",c:"A variável vagas ficou com p-valor de 28%. O sinal é positivo, como se espera, e as outras estão abaixo de 5%. O contrato pede grau II.",p:"O que você faz com vagas?",op:[
 ["Testo o modelo sem ela, comparo as duas estimativas e registro a escolha no laudo.",2,"Sem vagas, a estimativa muda 0,6% e o modelo atende ao item. A decisão ficou documentada."],
 ["Deixo no modelo, porque o sinal está certo e faz sentido no mercado.",1,"O sinal ajuda, mas 28% só atende ao grau I nesse item. O contrato pedia II."],
 ["Troco alguns dados da amostra até o p-valor cair abaixo de 20%.",0,"Escolher dado para agradar ao teste inverte o trabalho. O p-valor deixa de significar alguma coisa."]],
 l:"O p-valor orienta, o mercado explica e o contrato define a exigência. Olhe os três."},
{id:"m4",g:"Modelo",t:"O avaliando é um pouco maior",c:"A maior casa da amostra tem 200 m². A sua tem 216 m², 8% a mais. As outras variáveis estão dentro da faixa. Não há mais casas grandes à venda.",p:"Dá para usar o modelo?",op:[
 ["Dá. Declaro a extrapolação e confiro o efeito no grau.",2,"O item de extrapolação deixa de ser grau III, e o laudo mostra isso. O valor continua sustentado pelos vizinhos."],
 ["Dá, e nem preciso comentar, porque 8% é uma diferença pequena.",0,"O revisor compara 216 com o máximo de 200 em segundos. Uma extrapolação aceitável virou omissão."],
 ["Não dá. Qualquer valor fora da faixa da amostra anula o laudo.",0,"A norma admite extrapolação limitada, com reflexo no grau. Recusar sem olhar a regra também é erro."]],
 l:"Extrapolar um pouco, às claras, é diferente de adivinhar longe dos dados."},
/* Valor */
{id:"a1",g:"Valor e laudo",t:"Valor menor que o de dois anos atrás",c:"O seu resultado saiu 8% abaixo do laudo que outro engenheiro fez há dois anos. O cliente está irritado.",p:"O que você responde?",op:[
 ["Mostro os dados de hoje e o que mudou no mercado.",2,"Três lançamentos vizinhos aumentaram a oferta. O cliente não gosta, mas entende."],
 ["Subo para o valor anterior, porque dois laudos não podem divergir.",0,"O banco compara com as vendas do ano e recusa. Agora são dois laudos sem sustentação."],
 ["Digo que o outro engenheiro errou e que o meu é o correto.",0,"Você não viu os dados dele. Se o mercado caiu, os dois podem estar certos, cada um na sua data."]],
 l:"Valor tem data. Laudo antigo é referência, não é piso."},
{id:"a2",g:"Valor e laudo",t:"O banco pede liquidação forçada",c:"O banco quer saber por quanto venderia o imóvel com pressa, em 60 dias, caso o cliente não pague.",p:"Como você entrega?",op:[
 ["Os dois valores separados, com o prazo e a conta usada.",2,"O banco vê os dois números e a razão da diferença. Usa cada um para o que serve."],
 ["Só o valor de liquidação, que foi o que o banco pediu.",0,"O dono descobre que o imóvel foi registrado bem abaixo do mercado, e ninguém explicou."],
 ["O valor de mercado menos 30%, que é o desconto que todos usam.",0,"O banco pergunta de onde saiu. “Todo mundo usa” não é fonte."]],
 l:"São respostas a perguntas diferentes. Dê nome a cada valor e mostre a conta."},
{id:"a3",g:"Valor e laudo",t:"Estimativa de R$ 487.312",c:"O modelo devolveu R$ 487.312,46. Você vai escrever o valor final.",p:"Como fica?",op:[
 ["R$ 487.000, com o arredondamento informado.",2,"A diferença é de 0,06%, dentro do limite de 1%. O leitor não acha que você mede centavos."],
 ["R$ 500.000, porque número redondo facilita a negociação.",0,"São 2,6% a mais, acima do limite de 1%. Virou aumento, e não arredondamento."],
 ["R$ 487.312,46, para mostrar a precisão do cálculo.",1,"Não está errado na conta, mas sugere uma certeza que nenhum modelo tem."]],
 l:"Arredonde até 1% e diga que arredondou."},
{id:"a4",g:"Valor e laudo",t:"“Qual é o valor exato?”",c:"O cliente vê o intervalo de R$ 460 mil a R$ 514 mil e reclama: “Contratei para saber o valor, não uma faixa.”",p:"O que você explica?",op:[
 ["Que o laudo adota um valor, e que a faixa mostra a incerteza dessa estimativa.",2,"Ele percebe que a faixa protege: se fechar por R$ 500 mil, não está fora da realidade."],
 ["Que há 80% de chance de o imóvel ser vendido dentro da faixa.",0,"Ele cobra quando a venda sai por R$ 530 mil. A faixa era da média, e não de uma venda."],
 ["Nada: tiro a faixa do laudo, para o cliente não se confundir.",0,"O revisor pede a precisão da estimativa, e ela não está lá."]],
 l:"Intervalo de confiança fala da média. Uma venda específica varia mais do que isso."},
/* Ética e cliente */
{id:"e1",g:"Ética e cliente",t:"Honorário por percentual",c:"O proprietário propõe: “Você recebe 1% do valor que colocar no laudo.”",p:"O que você responde?",op:[
 ["Recuso o percentual e proponho um honorário fixo.",2,"Se alguém questionar o valor, seu pagamento não depende dele. Isso vale muito numa audiência."],
 ["Aceito, porque vou calcular do mesmo jeito, com ou sem percentual.",0,"Pode até calcular direito. Mas a outra parte mostra o contrato ao juiz, e ninguém mais acredita."],
 ["Aceito, mas não menciono a forma de pagamento a ninguém.",0,"O recibo aparece no processo. Além do laudo, você responde pela omissão."]],
 l:"Seu ganho não pode subir junto com o valor que você calcula."},
{id:"e2",g:"Ética e cliente",t:"O dono é seu cunhado",c:"Você foi nomeado perito. Ao ler o processo, vê que uma das partes é seu cunhado.",p:"O que você faz?",op:[
 ["Aviso o juízo e peço para ser substituído.",2,"Outro perito assume. Você perde um trabalho e mantém o nome."],
 ["Sigo com a perícia, porque consigo separar as coisas e ser imparcial.",0,"A outra parte descobre o parentesco depois do laudo. A perícia é anulada, e o processo volta dois anos."],
 ["Sigo com a perícia e conto o parentesco só se alguém perguntar.",0,"Perguntaram. Agora a questão não é o parentesco, é por que você escondeu."]],
 l:"Imparcialidade precisa existir e precisa parecer. Na dúvida, declare antes."},
{id:"e3",g:"Ética e cliente",t:"Laudo para amanhã",c:"O banco oferece o dobro para receber o laudo amanhã, sem vistoria: “É só uma formalidade.”",p:"Qual é a sua resposta?",op:[
 ["Digo o que cabe no prazo e declaro o que ficar de fora.",2,"O banco aceita três dias. A vistoria mostra que o apartamento está destelhado por um vazamento."],
 ["Aceito e escrevo que vistoriei, já que é só uma formalidade.",0,"O imóvel estava interditado havia um mês. Seu laudo diz que ele está em bom estado."],
 ["Aceito e adapto um laudo antigo que fiz no mesmo prédio.",0,"O texto cita o número do outro apartamento. O banco percebe na segunda página."]],
 l:"Prazo se negocia. O que foi feito de verdade, não."},
{id:"e4",g:"Ética e cliente",t:"Erro depois de entregar",c:"Uma semana depois de entregar o laudo, você vê que digitou uma área errada. O valor muda 4%.",p:"O que você faz?",op:[
 ["Aviso o cliente e entrego uma versão corrigida, dizendo o que mudou e por quê.",2,"Ele não gosta, mas ainda não assinou nada. Meses depois, volta a contratar você."],
 ["Não falo nada, porque 4% está dentro da margem de qualquer avaliação.",0,"O assistente da outra parte acha o erro. Quatro por cento viram dúvida sobre os outros noventa e seis."],
 ["Mando o arquivo certo com o mesmo nome e peço para usar esse.",0,"Circulam dois laudos com valores diferentes e a mesma data. Ninguém sabe qual vale."]],
 l:"Erro corrigido às claras custa um dia. Erro escondido custa a carreira."},
/* Perícia */
{id:"j1",g:"Audiência e revisão",t:"Pergunta que você não sabe",c:"Na audiência, o advogado pergunta quanto o valor mudaria se a rua fosse pavimentada. Você não calculou isso.",p:"O que você responde?",op:[
 ["Que não calculei isso, e que posso responder por escrito se o juiz pedir.",2,"O juiz concede cinco dias. Sua resposta vem com conta, e não com palpite."],
 ["Que seria em torno de 10%, para não parecer despreparado.",0,"O número entra na ata. Depois a conta dá 17%, e o seu próprio depoimento contradiz o laudo."],
 ["Que não mudaria nada, porque a rua não influencia tanto assim.",0,"Ele lê em voz alta a página do laudo em que a pavimentação aparece como variável."]],
 l:"“Não calculei, posso calcular” é resposta de profissional. Palpite em ata não se apaga."},
{id:"j2",g:"Audiência e revisão",t:"O assistente achou um erro",c:"O assistente técnico da outra parte mostra que um dado da sua amostra está repetido. Ele tem razão.",p:"Como você reage?",op:[
 ["Reconheço, refaço sem o repetido e mostro o efeito.",2,"O valor muda 0,9%. O juiz vê que o laudo aguenta a correção, e que você também."],
 ["Defendo que um dado repetido não faz diferença no resultado final.",0,"Ele recalcula na frente de todos. A mudança era pequena, e a teimosia ficou grande."],
 ["Mudo o foco e aponto os erros que encontrei no parecer dele.",0,"Os erros dele podem existir. O seu continua sem resposta."]],
 l:"Reconhecer e medir o efeito encerra o assunto. Discutir o óbvio abre outros."},
{id:"j3",g:"Audiência e revisão",t:"O revisor quer outro método",c:"O revisor do banco pergunta por que você não usou o método evolutivo numa casa comum, com 40 casas parecidas à venda no bairro.",p:"O que você explica?",op:[
 ["Que havia dados de mercado suficientes para comparar direto.",2,"O revisor queria só o registro da escolha. Você acrescenta duas linhas e o laudo passa."],
 ["Que o método evolutivo está ultrapassado e quase ninguém mais usa.",0,"Não é. Ele resolve casos em que o comparativo não alcança, e o revisor sabe disso."],
 ["Nada: refaço tudo pelo evolutivo, já que foi o revisor que pediu.",0,"São quatro dias para chegar a um valor menos apoiado no mercado do que o que você já tinha."]],
 l:"Método se escolhe pela finalidade e pelos dados que existem. Escreva o motivo."},
{id:"j4",g:"Audiência e revisão",t:"“O programa calculou assim”",c:"O juiz pergunta por que a distância à avenida reduz o valor no seu modelo.",p:"Qual resposta você dá?",op:[
 ["Mostro que, na amostra, casas iguais e mais longe da avenida foram vendidas por menos.",2,"O juiz repete a frase na sentença. Ele entendeu, e por isso confiou."],
 ["Digo que foi esse o resultado que o programa calculou com os dados.",0,"Ele pergunta se o perito é você ou o programa."],
 ["Leio o coeficiente, o erro padrão e o p-valor da variável distância.",1,"Está tudo certo, e ninguém entendeu. A outra parte aproveita para dizer que o laudo é confuso."]],
 l:"Se você não explica sem a fórmula, ainda não terminou de entender o modelo."}
];
if(typeof module!=="undefined")module.exports=SIT;else window.DecidirSituacoes=SIT;
})();
