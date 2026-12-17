/* Avaliações práticas das 6 aulas de Normas, legislação e ética (AV02).
   Mesmo formato das demais: 2 cálculos (números novos por semente), 2 múltipla escolha, 2 verdadeiro ou falso.
   Só usa o que as próprias aulas afirmam (limites de 1% e 15%, ART pela Lei 6.496/1977, taxonomia de quatro tipos).
   Treino: o gabarito fica no navegador. Revisão por especialista habilitado: PENDENTE. Conferir sempre a edição vigente da norma. */
(()=>{
"use strict";
const AP=typeof module!=="undefined"?require("./avaliacao-pratica.js"):window.AvaliacaoPratica;
const {C,M,V,int,pick,br}=AP.H;
const R=(x,d=0)=>br(x,d);
const emb=(r,l)=>{const a=l.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* n0: afirmações com o tipo de cada uma (conforme a taxonomia da aula) */
const POOL={
 R:["Informar a data de referência do valor","Justificar a escolha do método","Apresentar a memória de cálculo","Identificar o responsável técnico no laudo","Declarar o objetivo e a finalidade da avaliação"],
 P:["Só liberar o módulo seguinte do curso com nota acima de 7","Exportar o laudo em PDF com a logomarca da empresa contratante","Exigir foto de fachada em todo anúncio coletado","Bloquear o botão de enviar enquanto houver campo em branco na ficha"],
 B:["Olhar o gráfico de resíduos antes de excluir um dado","Conferir a distância de Cook de cada observação","Comparar média e mediana das ofertas"]};
const ITENS=["pedido (quem solicitou e para quê)","identificação do imóvel","dados técnicos e documentais","método escolhido e por quê","dados usados e tratamentos","memória de cálculo","resultado","data de referência","identificação do responsável"];
const AULAS=[
/* 0 · Quatro tipos de afirmação */
r=>{const nR=int(r,1,3),nP=int(r,1,3),nB=int(r,0,2),n=nR+nP+nB;
 const lista=emb(r,[...emb(r,POOL.R).slice(0,nR),...emb(r,POOL.P).slice(0,nP),...emb(r,POOL.B).slice(0,nB)]);
 const txt=lista.map((x,k)=>(k+1)+") "+x).join("; ")+".";return[
 C("Você está revisando a lista de regras de um sistema de avaliação. São "+n+" afirmações: "+txt+" Classifique pelos quatro tipos da aula (requisito normativo, recomendação técnica, boa prática estatística, decisão de produto ou de contrato). Aqui, as de requisito normativo são as que o laudo precisa mostrar; as de boa prática são diagnósticos estatísticos; as demais são regras do produto ou do contrato.","Quantas são requisitos normativos?",nR,
  ["Itens que o laudo precisa mostrar (data de referência, método justificado, memória de cálculo, responsável, objetivo): requisitos normativos.","Regras de curso, logomarca, foto, bloqueio de botão: decisão de produto ou de contrato.","Olhar resíduos, Cook e comparar média com mediana: boa prática estatística.","Total de requisitos normativos na lista: "+nR+"."],{tolAbs:0.001,dec:0}),
 C("Na mesma lista de "+n+" afirmações ("+txt+")","Que porcentagem delas é decisão de produto ou de contrato?",nP/n*100,
  ["Contando as regras do sistema ou do contratante: "+nP+".","Porcentagem = "+nP+" ÷ "+n+" × 100 = "+R(nP/n*100,2)+"%.","Chamar essas regras de “exigência da norma” passa ao cliente uma obrigação que não existe."],{tol:0.005,formula:"% = parte ÷ total × 100"}),
 M("A empresa que contratou o laudo exige foto da fachada em todo anúncio usado. Como classificar essa regra?",[
  ["Decisão de contrato: é uma exigência de quem contratou o serviço, sem origem na norma.",true,"Quem contrata pode pedir mais do que a norma pede. Isso vale para aquele contrato."],
  ["Requisito normativo, porque toda foto é prova.",false,"A norma não fixa foto de fachada em todo anúncio."],
  ["Boa prática estatística, porque foto melhora o R².",false,"Foto não é diagnóstico estatístico."],
  ["Recomendação técnica obrigatória para todo avaliador.",false,"Exigência de um contratante não vira obrigação geral."]]),
 M("Antes de excluir um comparável, você olha o gráfico de resíduos e a distância de Cook. De que tipo é essa conduta?",[
  ["Boa prática estatística: um diagnóstico que ajuda a decidir, sem ser exigência da norma por si só.",true,"Ajuda a tomar a decisão com critério, e a exclusão ainda precisa ser justificada."],
  ["Requisito normativo, porque a norma manda usar Cook.",false,"A aula trata o Cook como ferramenta disponível, não como exigência em si."],
  ["Decisão de produto, porque o app calcula.",false,"O app calcula, mas a utilidade vem da estatística."],
  ["Nenhum tipo: é opcional e sem importância.",false,"É importante para não excluir dado por palpite."]]),
 V("Tudo o que aparece na tela de um aplicativo de avaliação é exigência da norma.",false,"Muita coisa na tela é decisão de produto. Tratá-la como norma passa ao leitor uma obrigação inexistente."),
 V("Tratar como opcional algo que a norma exige deixa o laudo frágil.",true,"O erro vale nos dois sentidos: inventar exigência e ignorar exigência real.")]},
/* 1 · O que o laudo precisa mostrar */
r=>{const n=ITENS.length,faltam=int(r,1,5),ord=emb(r,ITENS),ausentes=ord.slice(0,faltam),pres=ITENS.filter(x=>!ausentes.includes(x));return[
 C("Um laudo chegou para revisão com estes elementos: "+pres.join("; ")+".","A aula lista 9 elementos que o laudo deve mostrar. Quantos estão FALTANDO?",faltam,
  ["Os 9 elementos: "+ITENS.join("; ")+".","Presentes: "+pres.length+". Faltam: 9 − "+pres.length+" = "+faltam+".","Ausentes: "+ausentes.join("; ")+"."],{tolAbs:0.001,dec:0,formula:"faltam = 9 − presentes"}),
 C("O mesmo laudo tem "+pres.length+" dos 9 elementos.","Que porcentagem dos elementos está presente?",pres.length/n*100,
  ["Porcentagem = "+pres.length+" ÷ 9 × 100 = "+R(pres.length/n*100,2)+"%.","Isso é só uma contagem para organizar a revisão. Não declara que o laudo atende à norma."],{tol:0.005,formula:"% = presentes ÷ 9 × 100"}),
 M("Um laudo traz valor, tabela de comparáveis e assinatura, sem data de referência e sem explicar por que escolheu o método. O que você diz ao colega?",[
  ["Faltam elementos que a norma espera: data de referência e justificativa do método. Sem eles o valor não pode ser situado no tempo nem reproduzido.",true,"Esses elementos fazem parte do que o laudo deve mostrar."],
  ["Está completo, valor e assinatura bastam.",false,"Valor e assinatura não permitem reproduzir o raciocínio."],
  ["Só falta formatação.",false,"São falhas de conteúdo, não de forma."],
  ["Basta o colega dizer a data de referência por telefone.",false,"O que não está no laudo não existe para o leitor."]]),
 M("O app mostra “conferência concluída” nos nove grupos do checklist de um laudo. Posso escrever no laudo que ele atende integralmente à NBR 14653?",[
  ["Não. A conferência ajuda a lembrar os elementos, mas não declara atendimento à norma. A responsabilidade é do avaliador.",true,"A própria aula avisa que o checklist não certifica atendimento integral."],
  ["Sim, o app é a prova de conformidade.",false,"O app não certifica conformidade."],
  ["Sim, se o cliente concordar.",false,"A concordância do cliente não altera o que a norma exige."],
  ["Sim, desde que o R² seja alto.",false,"R² não tem relação com a completude do laudo."]]),
 V("Faltar a data de referência é só um detalhe de forma, sem efeito no resultado.",false,"Sem data de referência o valor não tem a que momento se refere."),
 V("O laudo deve permitir que outro profissional entenda e reproduza o raciocínio.",true,"É o propósito de mostrar método, dados, tratamentos e memória de cálculo.")]},
/* 2 · Arredondar e arbitrar */
r=>{const E=int(r,30,90)*10000+int(r,0,9)*100,q=int(r,2,9),Y=Math.round(E*(1+q/100)/100)*100,dq=(Y-E)/E*100;return[
 C("A estimativa do modelo deu R$ "+R(E)+". O cliente quer ver publicado R$ "+R(Y)+", “um número mais redondo”.","De quantos por cento é a diferença entre o valor pedido e a estimativa?",dq,
  ["Diferença = "+R(Y)+" − "+R(E)+" = "+R(Y-E)+".","Em %: "+R(Y-E)+" ÷ "+R(E)+" × 100 = "+R(dq,2)+"%.","A margem de arredondamento conferida é de até 1%. Esta diferença "+(dq<=1?"cabe nela.":"passa de 1%: não é arredondamento.")],{tolAbs:0.01,formula:"diferença % = (pedido − estimativa) ÷ estimativa × 100"}),
 C("A estimativa é R$ "+R(E)+".","Qual o maior valor que ainda pode ser tratado como ARREDONDAMENTO (1% acima da estimativa), em R$?",E*1.01,
  ["1% de "+R(E)+" = "+R(E*0.01,2)+".","Teto = "+R(E)+" + "+R(E*0.01,2)+" = R$ "+R(E*1.01,2)+".","Acima disso, só como arbítrio (até 15%, com efeito omitido relevante e justificativa)."],{tol:0.0005,formula:"teto do arredondamento = estimativa × 1,01"}),
 M("A estimativa deu R$ 412.300 e você publica R$ 412.000, dizendo que é arredondamento. Isso se sustenta?",[
  ["Sim: a diferença é de cerca de 0,07%, dentro da margem de 1%. Convém conferir os valores antes e depois do arredondamento.",true,"(412.300 − 412.000) ÷ 412.300 ≈ 0,07%."],
  ["Não: qualquer diferença exige arbítrio.",false,"Arredondamento pequeno é permitido dentro de 1%."],
  ["Não: arredondar é proibido.",false,"É permitido dentro da margem pequena."],
  ["Sim, e poderia ir até 15%.",false,"15% é o campo de arbítrio, com condições. Não é arredondamento."]]),
 M("O modelo não captou uma piscina aquecida de alto padrão, que você demonstra ser relevante e que não está nos dados. Pode ajustar o valor?",[
  ["Pode, como arbítrio: há efeito relevante omitido pelo modelo. Preciso justificar, respeitar as condições e ficar dentro da faixa de até 15%.",true,"O arbítrio exige influência relevante omitida, condições de aplicação e justificativa."],
  ["Posso ajustar o quanto o cliente quiser.",false,"O ajuste não é livre e tem limite."],
  ["Posso, sem explicar, porque é detalhe de acabamento.",false,"Sem justificativa não há arbítrio."],
  ["Não: arbítrio nunca é permitido.",false,"É permitido nas condições descritas."]]),
 V("Com a concordância do cliente, o avaliador pode usar até 15% de arbítrio sem justificar.",false,"Arbítrio exige influência relevante omitida e justificativa. A concordância do cliente não substitui isso."),
 V("Arredondamento, arbítrio e intervalo de confiança são três coisas distintas.",true,"Arredondamento é uma margem pequena de apresentação; arbítrio é um afastamento justificado; o intervalo é um resultado estatístico.")]},
/* 3 · Responsabilidade técnica e ART */
r=>{const N=int(r,8,20),Mm=int(r,3,N-2);return[
 C("No mês você fechou "+N+" serviços de engenharia. Até agora, "+Mm+" têm a ART registrada.","Quantos serviços ainda precisam de ART?",N-Mm,
  ["Faltam "+N+" − "+Mm+" = "+(N-Mm)+".","Pela Lei 6.496/1977, o contrato de serviço de engenharia fica sujeito à ART. Procedimento e formulário vigentes: consulte o Crea do seu estado."],{tolAbs:0.001,dec:0,formula:"faltam = total − com ART"}),
 C("Dos "+N+" serviços do mês, "+Mm+" já têm ART.","Que porcentagem dos serviços está regularizada?",Mm/N*100,
  ["Porcentagem = "+Mm+" ÷ "+N+" × 100 = "+R(Mm/N*100,2)+"%.","Só 100% fecha o mês: a falta da ART tem consequência prevista na própria lei (multa)."],{tol:0.005,formula:"% = com ART ÷ total × 100"}),
 M("O cliente pede o laudo para amanhã e diz que a ART “a gente vê depois”. O que você faz?",[
  ["Trato a ART como parte do serviço: ela deve ser registrada para o contrato, pelo procedimento do Crea.",true,"A lei sujeita o contrato de serviço de engenharia à ART. Deixar para depois não muda a obrigação."],
  ["Entrego e emito se alguém cobrar.",false,"A obrigação existe independentemente de cobrança."],
  ["Peço uma declaração assinada dispensando a ART.",false,"O cliente não pode dispensar a ART por declaração."],
  ["Não faço ART, porque laudo não é serviço de engenharia.",false,"A aula trata o laudo de engenharia como serviço sujeito à ART."]]),
 M("Um colega de outra profissão, que também avalia imóveis, pergunta se segue a Lei 5.194/1966 como você. O que responder?",[
  ["Cada profissional segue o regime do seu próprio conselho. A aula cobre o engenheiro e não os outros casos.",true,"Profissionais de outras áreas seguem o regime do seu conselho."],
  ["Sim, todos seguem a mesma lei e o mesmo Crea.",false,"Outras profissões têm conselho e regime próprios."],
  ["Não precisa de nenhum registro.",false,"Não é o que a aula afirma."],
  ["Depende só da vontade do cliente.",false,"O regime vem da lei e do conselho, não do cliente."]]),
 V("A falta da ART tem consequência legal prevista na própria Lei 6.496/1977.",true,"A lei prevê multa para a falta da ART, conforme a aula."),
 V("O cliente pode dispensar a ART assinando uma declaração.",false,"A obrigação decorre da lei e não pode ser afastada por declaração do cliente.")]},
/* 4 · Independência e pressão sobre o valor */
r=>{const E=int(r,40,60)*10000,q=int(r,8,20),Y=E*(1+q/100);return[
 C("Os dados sustentam R$ "+R(E)+". O cliente diz que só aceita o laudo se o valor passar de R$ "+R(Y)+".","De quantos por cento a exigência do cliente está acima do valor sustentado pelos dados?",q,
  ["Diferença = "+R(Y)+" − "+R(E)+" = "+R(Y-E)+".","Em %: "+R(Y-E)+" ÷ "+R(E)+" × 100 = "+R(q,2)+"%.","Passa muito de 1% (arredondamento). Como arbítrio, exigiria influência relevante omitida e justificativa, não a preferência de quem paga."],{tol:0.005,formula:"% = (exigido − sustentado) ÷ sustentado × 100"}),
 C("Os dados sustentam R$ "+R(E)+". Suponha que você DEMONSTROU um efeito relevante omitido pelo modelo.","Qual o valor máximo possível pela faixa de arbítrio de até 15%, em R$?",E*1.15,
  ["15% de "+R(E)+" = "+R(E*0.15)+".","Teto = "+R(E)+" + "+R(E*0.15)+" = R$ "+R(E*1.15)+".","O teto existe só se houver evidência. A exigência do cliente de R$ "+R(Y)+" "+(Y<=E*1.15?"caberia numericamente, mas sem evidência não se justifica.":"nem caberia na faixa.")],{tol:0.005,dec:0,formula:"teto do arbítrio = estimativa × 1,15"}),
 M("Os dados sustentam cerca de R$ 450.000. O cliente só aceita o laudo se o valor passar de R$ 500.000. Qual a conduta adequada?",[
  ["Manter o valor que os dados sustentam, explicar a base e declarar as limitações. Se o cliente não aceitar, recusar o trabalho.",true,"O valor vem do mercado e dos dados, não de quem paga. O profissional pode recusar o serviço."],
  ["Descartar os comparáveis mais baixos até chegar a R$ 500.000.",false,"Escolher dados pelo resultado é erro crítico."],
  ["Entregar dois laudos, um com cada valor.",false,"Valores sob medida não são conduta técnica."],
  ["Subir 11% e chamar de arredondamento.",false,"Acima de 1% não é arredondamento."]]),
 M("A matrícula do imóvel está com pendência e o prazo é curto. O que fazer no laudo?",[
  ["Declarar a limitação, a premissa adotada e o que muda o resultado se a pendência se resolver de outro modo.",true,"Quando a documentação impede conclusão firme, o caminho profissional é declarar limitação e premissa."],
  ["Omitir a pendência para não assustar o cliente.",false,"Omitir pendência documental é erro crítico."],
  ["Ajustar o valor para cobrir o risco, sem dizer.",false,"Ajuste sem declaração esconde a limitação."],
  ["Assinar sem ler a matrícula.",false,"Sem a análise da documentação não há como declarar premissas."]]),
 V("Entregar dois laudos com valores diferentes e deixar o cliente escolher é conduta técnica aceitável.",false,"É valor sob medida. O valor sai dos dados, não da escolha de quem paga."),
 V("Quando não é possível concluir com firmeza, o certo é declarar limitações, premissas e o que muda o resultado.",true,"É a conduta descrita na aula, no lugar de ajustar números até chegar ao valor desejado.")]},
/* 5 · Limites desta plataforma */
r=>{const K=int(r,6,14),J=int(r,1,K-2);return[
 C("Um laudo real cita "+K+" limites numéricos. Você conferiu "+J+" deles na edição vigente da norma; os demais vieram da aula.","Quantos limites ainda precisam ser conferidos na norma vigente?",K-J,
  ["Faltam "+K+" − "+J+" = "+(K-J)+".","A aula é material didático e pode estar desatualizada em relação a erratas ou novas edições. A fonte é o texto vigente em cópia autorizada."],{tolAbs:0.001,dec:0,formula:"faltam = citados − conferidos"}),
 C("Dos "+K+" limites do laudo, "+J+" foram conferidos na norma.","Que porcentagem já foi conferida?",J/K*100,
  ["Porcentagem = "+J+" ÷ "+K+" × 100 = "+R(J/K*100,2)+"%.","Antes de assinar, o objetivo é chegar a 100%."],{tol:0.005,formula:"% = conferidos ÷ citados × 100"}),
 M("Um aluno copia um limite numérico da aula para um laudo real, sem abrir a norma. Qual é o problema?",[
  ["A aula é material didático: o limite deve ser conferido na edição vigente da norma, em cópia autorizada.",true,"A fonte é a norma vigente. A aula resume e pode ficar desatualizada."],
  ["Nenhum, a aula já foi conferida e basta citá-la.",false,"Citar a aula no lugar da norma não é fundamento."],
  ["Só de formatação da citação.",false,"O problema é de fonte, não de formato."],
  ["Nenhum, porque o aluno concluiu a aula.",false,"Concluir uma aula não substitui a conferência."]]),
 M("Você concluiu todos os casos integrais da plataforma. O que isso comprova?",[
  ["Que você treinou o raciocínio. Não comprova experiência, habilitação, nem substitui a revisão por profissional habilitado.",true,"A própria plataforma registra esse limite."],
  ["Que você está habilitado a assinar laudos.",false,"Habilitação vem do conselho profissional."],
  ["Que tem experiência comprovada de 420 horas.",false,"O tempo de estudo é carga de planejamento, não comprovação."],
  ["Que o curso é reconhecido pelo MEC.",false,"O curso é livre e não alega reconhecimento."]]),
 V("A Academia reproduz o texto integral das normas, por isso dispensa consultar a edição vigente.",false,"A plataforma não reproduz o texto das normas, que são protegidas e têm edições e erratas."),
 V("Normas de perícia, inspeção predial, desempenho, manutenção e reformas aparecem como conteúdo didático, sem verificação normativa automática.",true,"É o que a auditoria normativa do produto registra: essas normas não foram validadas.")]}
];
AP.bancos.normas=AULAS;
if(typeof module!=="undefined"){module.exports={AULAS};return}
})();
