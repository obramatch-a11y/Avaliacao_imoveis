/* Normalizar o modelo · casos simulados. Só gera dados e monta o pedido de cálculo; o ajuste e o checklist vêm do motor do app (/api/modelo).
   As sementes foram conferidas em tests/test_treino_checklist.py: o caso começa com o problema e o caminho de referência resolve. */
(function(raiz,fab){const x=fab();if(typeof module!=="undefined"&&module.exports)module.exports=x;else raiz.TreinoChecklistDados=x})(typeof window!=="undefined"?window:globalThis,function(){
"use strict";
const rng=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const z=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r()),int=(r,a,b)=>a+Math.floor(r()*(b-a+1)),mil=v=>Math.round(v/1000)*1000;
/* erros com média zero, espalhados como a curva normal, em ordem sorteada: o defeito do caso vem do caso, não do acaso */
const qn=p=>{let a=-8,b=8;const f=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),q=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-q:q};for(let i=0;i<60;i++){const m=(a+b)/2;f(m)<p?a=m:b=m}return(a+b)/2};
const erros=(r,n)=>{const v=Array.from({length:n},(_,i)=>qn((i+.5)/n)+.12*z(r));for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[v[i],v[j]]=[v[j],v[i]]}return v};
const V={
 area_privativa:{nome:"Área privativa",tipo:"continua",unidade:"m²",hip:"desce",forma:1,ajuda:"Imóvel maior costuma ter preço por m² menor."},
 quartos:{nome:"Quartos",tipo:"discreta",unidade:"un",hip:"sobe"},
 vagas:{nome:"Vagas",tipo:"discreta",unidade:"un",hip:"sobe"},
 banheiros:{nome:"Banheiros",tipo:"discreta",unidade:"un",hip:"sobe"},
 idade:{nome:"Idade",tipo:"continua",unidade:"anos",hip:"desce",forma:1,ajuda:"Prédio mais velho costuma valer menos."},
 andar:{nome:"Andar",tipo:"discreta",unidade:"un",hip:"sobe"},
 padrao:{nome:"Padrão alto",tipo:"dicotomica",unidade:"0/1",hip:"sobe"},
 beira_mar:{nome:"Quadra do mar",tipo:"dicotomica",unidade:"0/1",hip:"sobe"},
 piscina:{nome:"Piscina",tipo:"dicotomica",unidade:"0/1",hip:"sobe"},
 area_terreno:{nome:"Área do terreno",tipo:"continua",unidade:"m²",hip:"sobe",forma:1},
 frente:{nome:"Frente",tipo:"continua",unidade:"m",hip:"sobe",forma:1},
 distancia:{nome:"Distância ao centro",tipo:"continua",unidade:"km",hip:"desce",forma:1},
 esquina:{nome:"Esquina",tipo:"dicotomica",unidade:"0/1",hip:"sobe"},
 condominio:{nome:"Condomínio fechado",tipo:"dicotomica",unidade:"0/1",hip:"sobe"},
 reformada:{nome:"Reformada",tipo:"dicotomica",unidade:"0/1",hip:"sobe"},
 principal:{nome:"Rua principal",tipo:"dicotomica",unidade:"0/1",hip:"sobe"},
 rodovia:{nome:"Beira da rodovia",tipo:"dicotomica",unidade:"0/1",hip:"sobe"},
 mobiliado:{nome:"Mobiliado",tipo:"dicotomica",unidade:"0/1",hip:"sobe"}
};
/* tipo de imóvel do caso: muda o nome da área que divide o preço e o arredondamento do valor */
const GRUPOS={ap:{nome:"Apartamentos",area:"Área privativa"},casa:{nome:"Casas",area:"Área construída"},lote:{nome:"Lotes",area:"Área do lote"},com:{nome:"Salas, lojas e galpões",area:"Área útil"},alug:{nome:"Aluguel",area:"Área privativa",mes:1}};
const grupo=c=>GRUPOS[c.g||"ap"],nome=(c,k)=>k==="area_privativa"?grupo(c).area:V[k].nome;
const FONTES=["Anúncio com telefone do corretor","Anúncio em portal, conferido por telefone","Placa no prédio e ligação para a imobiliária","Venda informada pelo corretor"];
const FICHAS=["Fotos e área conferem com o anúncio.","Unidade habitada, em bom estado.","Corretor confirmou área e preço.","Anúncio recente, sem divergência.","Prédio visitado por fora, sem ressalva."];
/* monta n imóveis: f devolve características e preço por m² sem erro; g aplica o erro */
function base(r,n,f,g,de=1,passo=1000){const e=erros(r,n);return Array.from({length:n},(_,i)=>{const c=f(i,r),u=g(c,e[i]);return{...c,id:de+i,valor_total:Math.round(u*c.area_privativa/passo)*passo,ficha:FICHAS[int(r,0,4)],fonte:FONTES[int(r,0,3)],motivo:null}})}
const cid=(n,i)=>i%n;
const CASOS=[
{id:"leque",titulo:"Apartamentos na orla",local:"Bairro de praia, 40 anúncios",ini:{area_privativa:"nenhuma",padrao:"nenhuma",beira_mar:"nenhuma"},quer:["homocedasticidade"],um:0,
 pedido:"A amostra mistura prédios simples e de alto padrão, dentro e fora da quadra do mar. O modelo já está ajustado. Veja se ele pode ir para o laudo.",
 sol:{y:"ln"},problema:"O erro cresce junto com o preço",
 passos:["No gráfico de resíduos, a nuvem abre nos imóveis caros ou faz curva: o erro depende do valor estimado.","Padrão e quadra do mar multiplicam o preço, não somam. A reta em R$/m² não consegue contar isso.","Trabalhar com uma transformação do preço (ln, raiz ou inversa) aproxima o erro de um percentual constante.","Depois de ajustar, volte o valor para R$/m² e confira a equação na forma direta."],
 cuidado:"O curso recomenda evitar ln no preço em laudo de credenciamento. É orientação prática, não proibição da norma. Se a raiz ou a inversa resolverem, compare as três.",
 gera(r){const f=i=>({area_privativa:int(r,45,150),padrao:+(cid(2,i)===1),beira_mar:+(cid(4,i)>1)}),u=c=>3400*1.95**c.padrao*1.7**c.beira_mar*(c.area_privativa/90)**-.18;
  return{d:base(r,40,f,(c,e)=>u(c)*Math.exp(.12*e)),alvo:{area_privativa:92,padrao:1,beira_mar:1},u}}},
{id:"digitacao",titulo:"Apartamentos perto do parque",local:"Bairro residencial, 30 anúncios",ini:{area_privativa:"nenhuma",vagas:"nenhuma",idade:"nenhuma"},quer:["normalidade","relativos"],um:0,
 pedido:"Uma estagiária montou a planilha ontem à noite. O modelo saiu, mas o cliente quer saber se dá para confiar.",
 sol:{corrige:"erro"},problema:"Um preço foi digitado com um zero a menos",
 passos:["Um ponto fica isolado, longe de todos, nos gráficos de resíduos, de Cook e de aderência.","A ficha mostra que o anúncio original tem outro preço.","Corrija pela fonte e registre a mudança. Não troque pelo valor que a reta sugere.","Ajuste de novo e refaça o checklist inteiro: um dado errado contamina todos os itens."],
 gera(r){const f=i=>({area_privativa:int(r,50,130),vagas:1+cid(3,i),idade:int(r,1,35)}),u=c=>6900-9*(c.area_privativa-85)+520*c.vagas-55*c.idade,d=base(r,30,f,(c,e)=>u(c)+330*e),k=int(r,4,25),p=d[k];
  Object.assign(p,{valor_total:Math.round(p.valor_total/10),certo:{valor_total:p.valor_total},motivo:"erro",ficha:`O anúncio original traz R$ ${p.valor_total.toLocaleString("pt-BR")}. Na planilha está dez vezes menos.`});return{d,alvo:{area_privativa:85,vagas:2,idade:10},u}}},
{id:"mercado",titulo:"Apartamentos no centro",local:"Região central, 28 anúncios",ini:{area_privativa:"nenhuma",vagas:"nenhuma",padrao:"nenhuma"},quer:["normalidade","relativos"],um:0,
 pedido:"O banco pediu o valor de mercado de um apartamento comum. A coleta juntou tudo o que apareceu na região.",
 sol:{exclui:"outro"},problema:"Um dos imóveis não é venda de mercado",
 passos:["Um imóvel tem preço muito abaixo do que o modelo espera.","A ficha explica: é leilão judicial, com ocupante. O preço não resulta de negociação livre.","Retirar é correto porque o motivo está na ficha, não porque o ponto atrapalha.","Registre a justificativa e ajuste de novo."],
 gera(r){const f=i=>({area_privativa:int(r,40,120),vagas:cid(3,i),padrao:+(cid(2,i)===0)}),u=c=>5200-8*(c.area_privativa-75)+430*c.vagas+1300*c.padrao,d=base(r,28,f,(c,e)=>u(c)+270*e),p=d[int(r,3,24)];
  Object.assign(p,{valor_total:mil(p.valor_total*.42),motivo:"outro",ficha:"Leilão judicial. O edital informa que o imóvel está ocupado e que a desocupação fica por conta do comprador.",fonte:"Edital de leilão"});return{d,alvo:{area_privativa:78,vagas:1,padrao:0},u}}},
{id:"curva",titulo:"De quitinetes a coberturas",local:"Bairro nobre, 36 anúncios",ini:{area_privativa:"nenhuma",vagas:"nenhuma"},quer:["maximos"],um:1,
 pedido:"A amostra vai de unidades muito pequenas a muito grandes. O R² está razoável e o colega disse que já dá para fechar.",
 sol:{x:{area_privativa:"inversa"}},problema:"A reta não acompanha a queda do preço por m² com a área",
 passos:["Os resíduos fazem um arco. Na curva do valor total, o modelo diz que a partir de certo tamanho um imóvel maior vale menos no total. O mercado não funciona assim.","O preço por m² cai rápido nas unidades pequenas e devagar nas grandes. Isso é curva, não reta.","Teste a área com inversa ou ln. A variável continua a mesma, só muda a forma.","Confira de novo o item de máximos e mínimos: a curva do total precisa subir do começo ao fim."],
 gera(r){const f=i=>({area_privativa:Math.round(28+(i*i)/4.6+int(r,0,6)),vagas:1+cid(2,i)+ +(i>24)}),u=c=>3900+205000/c.area_privativa+260*c.vagas;
  return{d:base(r,36,f,(c,e)=>u(c)+260*e),alvo:{area_privativa:110,vagas:2},u}}},
{id:"excesso",titulo:"Poucos dados, muitas perguntas",local:"Bairro pequeno, 20 anúncios",ini:{area_privativa:"nenhuma",vagas:"nenhuma",idade:"nenhuma",andar:"nenhuma",banheiros:"nenhuma",piscina:"nenhuma"},quer:["quantidade","regressores"],um:0,
 pedido:"O avaliador anterior colocou tudo o que tinha na planilha para o R² ficar bonito. A meta do contrato é o Grau II.",
 sol:{tira:["andar","banheiros","piscina"]},problema:"Há variáveis demais para a quantidade de dados",
 passos:["Com seis variáveis, o Grau II pede 28 imóveis. A amostra tem 20.","As variáveis com significância acima de 20% não provam efeito nesta amostra.","Retire uma de cada vez, sempre a mais fraca, e olhe o que acontece com as outras.","O R² cai um pouco e o modelo fica mais defensável. O R² ajustado é o que vale para comparar."],
 gera(r){const f=i=>({area_privativa:int(r,50,120),vagas:1+cid(2,i),idade:int(r,1,30),andar:int(r,1,14),banheiros:int(r,1,3),piscina:+(cid(4,i)===0)}),u=c=>6100-14*(c.area_privativa-80)+900*c.vagas-62*c.idade;
  return{d:base(r,20,f,(c,e)=>u(c)+260*e),alvo:{area_privativa:82,vagas:2,idade:8,andar:6,banheiros:2,piscina:0},u}}},
{id:"repetida",titulo:"Quartos ou metros?",local:"Bairro familiar, 36 anúncios",ini:{area_privativa:"nenhuma",banheiros:"nenhuma",quartos:"nenhuma",idade:"nenhuma"},quer:["correlacoes","regressores"],um:1,
 pedido:"Área, quartos e banheiros são importantes para quem compra. O modelo usa os três, e o revisor devolveu com uma dúvida sobre as variáveis.",
 sol:{tira:["quartos","banheiros"]},problema:"Duas variáveis repetem a informação da área",
 passos:["No quadro de correlações, área, quartos e banheiros andam juntos, acima de 0,80.","Quando duas variáveis dizem a mesma coisa, o modelo não sabe a quem dar o crédito. O sinal pode inverter e a significância some.","Fique com a que melhor explica o mercado, quase sempre a área, e retire a repetida.","A norma pede atenção acima de 0,80. Não é proibição, mas manter exige justificar que o avaliando segue a mesma relação."],
 gera(r){const f=()=>{const a=int(r,40,170),q=Math.max(1,Math.round(a/42+.25*z(r)));return{area_privativa:a,quartos:q,banheiros:Math.max(1,Math.round(a/50+.3*z(r))),idade:int(r,1,30)}},u=c=>7400-15*(c.area_privativa-95)-58*c.idade;
  return{d:base(r,36,f,(c,e)=>u(c)+380*e),alvo:{area_privativa:98,quartos:2,banheiros:2,idade:12},u}}},
{id:"esquecida",titulo:"Dois prédios, dois mundos",local:"Avenida em transformação, 32 anúncios",ini:{area_privativa:"nenhuma",vagas:"nenhuma"},quer:["normalidade","r2"],um:1,
 pedido:"Nesta avenida convivem prédios antigos simples e lançamentos de luxo. O modelo usa área e vagas.",
 sol:{poe:["padrao"]},problema:"Falta uma variável que separa dois grupos de imóveis",
 passos:["O histograma dos resíduos tem dois montes, e no meio quase não há imóveis.","Dois montes indicam dois grupos misturados. O enunciado e as fichas mostram qual é a diferença: o padrão.","Inclua a variável que falta, com critério escrito de enquadramento.","Transformar o preço ou excluir pontos aqui só esconderia o problema."],
 gera(r){const f=i=>({area_privativa:int(r,50,130),vagas:1+cid(3,i),padrao:+(cid(2,i)===0)}),u=c=>4600-10*(c.area_privativa-85)+380*c.vagas+2700*c.padrao;
  return{d:base(r,32,f,(c,e)=>u(c)+260*e).map(p=>({...p,ficha:p.padrao?"Lançamento com lazer completo e acabamento de luxo.":"Prédio antigo, sem lazer, acabamento simples."})),alvo:{area_privativa:80,vagas:2,padrao:1},u}}},
{id:"raras",titulo:"Só dois com piscina",local:"Bairro de classe média, 28 anúncios",ini:{area_privativa:"nenhuma",vagas:"nenhuma",piscina:"nenhuma"},quer:["micronumerosidade"],um:0,
 pedido:"O avaliando tem piscina no condomínio, e o cliente faz questão de que isso conte. Dá para pedir mais uma semana de coleta.",
 sol:{coleta:1},problema:"A categoria piscina tem poucos imóveis",
 passos:["São só dois imóveis com piscina. O efeito que o modelo calcula depende de dois anúncios.","Até 30 dados, a norma pede pelo menos três imóveis em cada categoria.","Como há prazo e o avaliando tem piscina, o melhor é coletar mais imóveis com essa característica.","Sem prazo, a saída é retirar a variável e explicar no laudo o que ficou fora."],
 gera(r){const f=i=>({area_privativa:int(r,50,115),vagas:1+cid(2,i),piscina:+(i===5||i===16)}),u=c=>5400-11*(c.area_privativa-80)+520*c.vagas+950*c.piscina,d=base(r,28,f,(c,e)=>u(c)+230*e);
  return{d,extra:base(r,12,i=>({area_privativa:int(r,55,110),vagas:1+cid(2,i),piscina:+(i<10)}),(c,e)=>u(c)+230*e,29),alvo:{area_privativa:78,vagas:1,piscina:1},u}}},
{id:"fora",titulo:"O maior da rua",local:"Bairro tradicional, 28 anúncios",ini:{area_privativa:"ln",vagas:"nenhuma"},quer:["extrapolacao"],um:0,
 pedido:"O avaliando tem 230 m². A coleta foi feita com o filtro padrão do portal. O modelo está bonito, com R² alto.",
 sol:{coleta:1},problema:"O avaliando está fora do intervalo da amostra",
 passos:["O maior imóvel da amostra é bem menor que o avaliando. O modelo está adivinhando além do que viu.","O R² não avisa isso: ele só fala da amostra, não do avaliando.","Coletar imóveis maiores resolve na origem.","Sem coleta, a norma limita o grau e exige conferir a variação do valor na fronteira."],
 gera(r){const f=i=>({area_privativa:int(r,55,140),vagas:1+cid(3,i)}),u=c=>9800-900*Math.log(c.area_privativa)+350*c.vagas,d=base(r,28,f,(c,e)=>u(c)+190*e);
  return{d,extra:base(r,10,i=>({area_privativa:i<2?int(r,245,270):int(r,150,240),vagas:1+cid(3,i)}),(c,e)=>u(c)+190*e,29),alvo:{area_privativa:230,vagas:3},u}}},
{id:"sinal",titulo:"Quanto mais velho, mais caro?",local:"Orla antiga, 32 anúncios",ini:{area_privativa:"nenhuma",idade:"nenhuma"},quer:["hipoteses"],um:1,
 pedido:"O modelo diz que cada ano a mais de idade aumenta o preço. O cliente achou ótimo, porque o prédio dele é antigo.",
 sol:{poe:["beira_mar"]},problema:"A idade está ocupando o lugar da localização",
 passos:["O gráfico da idade sobe, e a hipótese do mercado é que desça.","As fichas mostram que os prédios antigos ficam na quadra do mar. O modelo confundiu idade com localização.","Inclua a localização. A idade volta a reduzir o preço.","Excluir a idade tiraria o sintoma, mas o erro de localização continuaria no valor."],
 gera(r){const f=i=>{const b=+(cid(2,i)===0);return{area_privativa:int(r,55,130),idade:b?int(r,18,42):int(r,2,26),beira_mar:b}},u=c=>5600-9*(c.area_privativa-85)-48*c.idade+3300*c.beira_mar;
  return{d:base(r,32,f,(c,e)=>u(c)+300*e).map(p=>({...p,ficha:p.beira_mar?"Fica na quadra do mar.":"Fica a quatro quadras do mar."})),alvo:{area_privativa:90,idade:30,beira_mar:0},u}}},
{id:"saudavel",titulo:"Apartamentos no bairro novo",local:"Loteamento recente, 34 anúncios",ini:{area_privativa:"nenhuma",vagas:"nenhuma",idade:"nenhuma"},quer:[],um:0,
 pedido:"O modelo chegou pronto. O gerente sugeriu tirar uns pontos para o R² subir mais um pouco antes de enviar.",
 sol:{},problema:"Nenhum. O modelo já atende",
 passos:["Todos os itens calculados passam. Resíduos maiores e menores existem em qualquer amostra real.","Excluir ponto sem motivo na ficha é maquiagem e derruba o laudo numa perícia.","Saber parar também é técnica: registre a conferência e siga para o laudo."],
 gera(r){const f=i=>({area_privativa:int(r,50,130),vagas:1+cid(3,i),idade:int(r,1,14)}),u=c=>6300-13*(c.area_privativa-85)+640*c.vagas-85*c.idade;
  return{d:base(r,34,f,(c,e)=>u(c)+270*e),alvo:{area_privativa:88,vagas:2,idade:6},u}}},
{id:"dois",titulo:"Encomenda com pressa",local:"Orla e arredores, 40 anúncios",ini:{area_privativa:"nenhuma",padrao:"nenhuma",beira_mar:"nenhuma"},quer:["normalidade","relativos"],um:1,
 pedido:"O laudo é para amanhã. O modelo está ruim em vários itens, e o colega já tentou mudar uma coisa só, sem sucesso.",
 sol:{corrige:"erro",y:"ln"},problema:"São dois problemas ao mesmo tempo: um dado errado e um erro que cresce com o preço",
 passos:["Comece pelos dados. Enquanto houver um preço errado, nenhum gráfico é confiável.","Corrija pela fonte e ajuste de novo. Vários itens melhoram, mas os resíduos ainda abrem.","Agora sim, trate a forma: teste transformações do preço.","A ordem importa: dado, depois variáveis, depois forma. Transformar primeiro esconderia o erro de digitação."],
 gera(r){const f=i=>({area_privativa:int(r,45,150),padrao:+(cid(2,i)===1),beira_mar:+(cid(4,i)>1)}),u=c=>3600*1.9**c.padrao*1.65**c.beira_mar*(c.area_privativa/90)**-.15,d=base(r,40,f,(c,e)=>u(c)*Math.exp(.11*e)),p=d[int(r,5,34)];
  Object.assign(p,{certo:{valor_total:p.valor_total},motivo:"erro",ficha:`O anúncio original traz R$ ${p.valor_total.toLocaleString("pt-BR")}. A planilha está com um zero a mais.`,valor_total:p.valor_total*10});return{d,alvo:{area_privativa:85,padrao:0,beira_mar:1},u}}},
/* ---- apartamentos ---- */
{id:"duplicado",titulo:"Três portais, uma planilha",local:"Bairro residencial, 34 anúncios",ini:{area_privativa:"nenhuma",vagas:"nenhuma",idade:"nenhuma"},quer:[],um:0,
 pedido:"A amostra foi montada juntando anúncios de três portais. Os números do modelo estão bons, e ninguém ainda leu as fichas.",
 sol:{exclui:"outro"},problema:"O mesmo apartamento entrou duas vezes na amostra",
 passos:["O checklist passa inteiro. Ele confere contas, não a origem dos dados.","Na planilha, dois imóveis têm as mesmas características e preços quase iguais. A ficha confirma: é o mesmo apartamento, em duas imobiliárias.","Fique com um só. Dado repetido faz a amostra parecer maior do que é.","O valor quase não muda, mas um dado repetido achado pelo assistente técnico derruba a confiança no laudo inteiro."],
 gera(r){const f=i=>({area_privativa:int(r,50,130),vagas:1+cid(3,i),idade:int(r,1,20)}),u=c=>6400-12*(c.area_privativa-85)+600*c.vagas-70*c.idade,d=base(r,33,f,(c,e)=>u(c)+270*e),p=d[int(r,3,20)];
  d.push({...p,id:34,valor_total:mil(p.valor_total*1.015),motivo:"outro",ficha:`Mesmo prédio, mesmo andar e mesmas fotos do imóvel ${p.id}. É o mesmo apartamento, anunciado por outra imobiliária.`,fonte:"Anúncio em portal, conferido por telefone"});return{d,alvo:{area_privativa:84,vagas:2,idade:8},u}}},
{id:"idade",titulo:"Do lançamento ao prédio de 45 anos",local:"Bairro central, 36 anúncios",ini:{area_privativa:"nenhuma",idade:"nenhuma"},quer:["homocedasticidade"],um:0,
 pedido:"O bairro tem prédios de todas as idades. O modelo desconta o mesmo valor por ano, do primeiro ao quadragésimo quinto.",
 sol:{x:{idade:"ln"}},problema:"O preço cai rápido nos primeiros anos e devagar depois",
 passos:["Os resíduos fazem um arco: o modelo erra para o mesmo lado nos prédios novos e nos muito antigos.","A perda de valor é grande no começo da vida do prédio e pequena depois. Uma reta não conta isso.","Mantenha a variável idade e mude só a forma dela. O ln acompanha a queda que vai perdendo força.","Confira de novo os resíduos: a nuvem precisa ficar sem desenho."],
 gera(r){const f=i=>({area_privativa:int(r,50,120),idade:1+Math.floor(i*i/29)}),u=c=>9300-9*(c.area_privativa-80)-1250*Math.log(c.idade);
  return{d:base(r,36,f,(c,e)=>u(c)+260*e),alvo:{area_privativa:76,idade:12},u}}},
{id:"tresfrentes",titulo:"Herdado de outro escritório",local:"Avenida em mudança, 36 anúncios",ini:{area_privativa:"nenhuma",vagas:"nenhuma"},quer:["normalidade","relativos"],um:1,
 pedido:"O contrato mudou de mãos e o modelo veio junto. O avaliador anterior deixou um recado: “está quase pronto”.",
 sol:{corrige:"erro",poe:["padrao"]},problema:"Há um preço digitado errado e falta uma variável importante",
 passos:["Primeiro o dado: um ponto isolado, e a ficha mostra que o anúncio tem outro preço. Corrija pela fonte.","Ajuste de novo. O ponto volta ao lugar, mas a explicação do modelo continua fraca.","As fichas separam prédios simples e prédios de luxo. Inclua o padrão.","Corrigir só uma das coisas deixaria a outra escondida. Refaça o checklist depois de cada passo."],
 gera(r){const f=i=>({area_privativa:int(r,50,130),vagas:1+cid(3,i),padrao:+(cid(2,i)===0)}),u=c=>4700-10*(c.area_privativa-85)+400*c.vagas+2600*c.padrao;
  const d=base(r,36,f,(c,e)=>u(c)+260*e).map(p=>({...p,ficha:p.padrao?"Lançamento com lazer completo e acabamento de luxo.":"Prédio antigo, sem lazer, acabamento simples."})),p=d[int(r,5,30)];
  Object.assign(p,{certo:{valor_total:p.valor_total},motivo:"erro",ficha:`O anúncio original traz R$ ${p.valor_total.toLocaleString("pt-BR")}. A planilha está com um zero a mais.`,valor_total:p.valor_total*10});return{d,alvo:{area_privativa:82,vagas:2,padrao:0},u}}},
/* ---- casas ---- */
{id:"casaarea",g:"casa",titulo:"Casas em bairro tranquilo",local:"Bairro residencial, 30 casas",ini:{area_privativa:"nenhuma",area_terreno:"nenhuma",idade:"nenhuma"},quer:["normalidade","relativos"],um:0,
 pedido:"Uma das casas parece ter o metro quadrado mais caro da cidade. O colega quer apagá-la da planilha.",
 sol:{corrige:"erro"},problema:"A área de uma casa foi digitada errada",
 passos:["Um imóvel aparece longe de todos nos gráficos de resíduos.","O preço dele é normal. O que está errado é a área, que divide o preço e estoura o valor por m².","A ficha traz a área certa. Corrija, em vez de apagar: o dado é bom, a digitação é que não era.","Ajuste de novo e confira o checklist inteiro."],
 gera(r){const f=i=>({area_privativa:int(r,80,240),area_terreno:int(r,200,520),idade:int(r,1,35)}),u=c=>4300-6*(c.area_privativa-160)+3.2*(c.area_terreno-360)-42*c.idade,d=base(r,30,f,(c,e)=>u(c)+210*e),p=d[int(r,3,26)],a=p.area_privativa;
  Object.assign(p,{certo:{area_privativa:a},motivo:"erro",ficha:`A planta mostra ${a} m² construídos. Na planilha a área está em ${Math.round(a/3)} m².`,area_privativa:Math.round(a/3)});return{d,alvo:{area_privativa:150,area_terreno:360,idade:12},u}}},
{id:"casaterreno",g:"casa",titulo:"Casas de mesmo tamanho, preços diferentes",local:"Bairro de casas, 32 anúncios",ini:{area_privativa:"nenhuma",idade:"nenhuma"},quer:["r2"],um:0,
 pedido:"Há casas de área construída parecida com preços muito distantes. O modelo usa a área construída e a idade.",
 sol:{poe:["area_terreno"]},problema:"Falta o tamanho do terreno no modelo",
 passos:["O modelo explica pouco: casas iguais no modelo têm preços bem diferentes no mercado.","Na planilha, as mais caras por m² construído estão em terrenos maiores.","Quem compra casa compra também o terreno. Inclua a área do terreno.","Veja o R² ajustado, os sinais e os resíduos depois de incluir. Não basta o R² subir."],
 gera(r){const f=i=>({area_privativa:int(r,90,220),area_terreno:int(r,180,800),idade:int(r,1,25)}),u=c=>4100-7*(c.area_privativa-150)+4.4*(c.area_terreno-450)-34*c.idade;
  return{d:base(r,32,f,(c,e)=>u(c)+230*e),alvo:{area_privativa:145,area_terreno:420,idade:10},u}}},
{id:"casaok",g:"casa",titulo:"Casas no loteamento antigo",local:"Loteamento consolidado, 36 casas",ini:{area_privativa:"nenhuma",area_terreno:"nenhuma",idade:"nenhuma"},quer:[],um:0,
 pedido:"O revisor escreveu: “há imóveis com erro de 15%, favor retirar os piores”.",
 sol:{},problema:"Nenhum. O modelo já atende",
 passos:["Todos os itens calculados passam. Erro de 15% em alguns imóveis é comum num mercado real.","As fichas não mostram motivo para tirar ninguém.","Responda ao revisor com o checklist: resíduos espalhados, dentro das faixas, sem imóvel mandando no modelo.","Retirar os piores daria um modelo mais bonito e um intervalo falso, estreito demais."],
 gera(r){const f=i=>({area_privativa:int(r,80,240),area_terreno:int(r,200,600),idade:int(r,1,40)}),u=c=>4600-6.5*(c.area_privativa-160)+3.1*(c.area_terreno-400)-39*c.idade;
  return{d:base(r,36,f,(c,e)=>u(c)+230*e),alvo:{area_privativa:158,area_terreno:390,idade:18},u}}},
{id:"casafamilia",g:"casa",titulo:"Uma pechincha na amostra",local:"Bairro familiar, 30 casas",ini:{area_privativa:"nenhuma",area_terreno:"nenhuma",vagas:"nenhuma"},quer:["normalidade","relativos"],um:0,
 pedido:"Uma das casas foi vendida por menos da metade do esperado. O cliente quer mantê-la, porque interessa a ele um valor baixo.",
 sol:{exclui:"outro"},problema:"Uma das vendas foi entre pai e filho",
 passos:["Um imóvel fica muito abaixo do que o modelo espera.","A ficha explica: foi venda de pai para filho, com preço combinado em família.","Valor de mercado pede partes independentes. Esse negócio não serve, e o motivo precisa ir para o laudo.","O interesse do cliente não entra na conta. O que decide é a natureza da transação."],
 gera(r){const f=i=>({area_privativa:int(r,80,220),area_terreno:int(r,200,520),vagas:1+cid(3,i)}),u=c=>3900-6*(c.area_privativa-150)+3*(c.area_terreno-360)+330*c.vagas,d=base(r,30,f,(c,e)=>u(c)+210*e),p=d[int(r,3,26)];
  Object.assign(p,{valor_total:mil(p.valor_total*.4),motivo:"outro",ficha:"A escritura mostra venda de pai para filho. O filho confirmou que o preço foi combinado em família.",fonte:"Escritura no cartório"});return{d,alvo:{area_privativa:140,area_terreno:350,vagas:2},u}}},
{id:"casacondo",g:"casa",titulo:"A casa fora do condomínio",local:"Região de condomínios, 28 casas",ini:{area_privativa:"nenhuma",area_terreno:"nenhuma",condominio:"nenhuma"},quer:["micronumerosidade"],um:0,
 pedido:"O avaliando fica em rua aberta. Quase toda a amostra veio de condomínios fechados, que têm mais anúncios. Há prazo para nova coleta.",
 sol:{coleta:1},problema:"Há poucas casas de rua aberta, que é justamente o caso do avaliando",
 passos:["Só duas casas ficam fora de condomínio. A regra de quantidade vale para os dois lados da variável: quem tem e quem não tem.","A diferença entre rua aberta e condomínio está sendo medida com dois anúncios.","O avaliando é de rua aberta, então é desse grupo que você mais precisa.","Colete mais casas de rua aberta e refaça o modelo."],
 gera(r){const f=i=>({area_privativa:int(r,100,230),area_terreno:int(r,220,520),condominio:+!(i===6||i===19)}),u=c=>3700-6*(c.area_privativa-160)+2.8*(c.area_terreno-360)+1150*c.condominio,d=base(r,28,f,(c,e)=>u(c)+200*e);
  return{d,extra:base(r,12,i=>({area_privativa:int(r,105,220),area_terreno:int(r,230,500),condominio:+(i>9)}),(c,e)=>u(c)+200*e,29),alvo:{area_privativa:150,area_terreno:340,condominio:0},u}}},
{id:"casajuntas",g:"casa",titulo:"Casa grande, terreno grande",local:"Bairro planejado, 36 casas",ini:{area_privativa:"nenhuma",area_terreno:"nenhuma",idade:"nenhuma"},quer:["correlacoes"],um:0,
 pedido:"No bairro, quase toda casa ocupa metade do lote. O modelo usa a área construída e a área do terreno, e o revisor pediu para olhar de novo.",
 sol:{tira:["area_terreno"]},problema:"Área construída e terreno contam a mesma história neste bairro",
 passos:["No quadro de correlações, as duas áreas passam de 0,80. Quando uma cresce, a outra cresce junto.","Com as duas no modelo, não dá para saber quanto do preço vem de cada uma.","Fique com a que explica melhor e escreva no laudo que o avaliando segue a mesma proporção.","Se o avaliando fosse uma casa pequena num lote enorme, a saída seria outra: buscar dados com proporções diferentes."],
 gera(r){const f=()=>{const a=int(r,80,260);return{area_privativa:a,area_terreno:Math.round(2*a+22*z(r)),idade:int(r,1,30)}},u=c=>5600-9*(c.area_privativa-165)-46*c.idade;
  return{d:base(r,36,f,(c,e)=>u(c)+230*e),alvo:{area_privativa:160,area_terreno:320,idade:12},u}}},
{id:"casareforma",g:"casa",titulo:"As casas antigas valem mais?",local:"Bairro histórico, 34 casas",ini:{area_privativa:"nenhuma",idade:"nenhuma"},quer:["hipoteses"],um:1,
 pedido:"No modelo, quanto mais velha a casa, mais caro o m². Alguém já escreveu no laudo que “o mercado valoriza o charme da idade”.",
 sol:{poe:["reformada"]},problema:"As casas antigas da amostra foram reformadas, e o modelo não sabe disso",
 passos:["O gráfico da idade sobe. Antes de inventar uma explicação, procure o que as casas antigas têm em comum.","As fichas mostram: a maior parte delas foi reformada por inteiro.","Inclua a reforma como variável. A idade volta a descer, como se espera.","Uma casa antiga sem reforma teria saído cara demais no modelo recebido."],
 gera(r){const f=i=>{const b=+(cid(2,i)===0);return{area_privativa:int(r,90,220),idade:b?int(r,26,55):int(r,3,34),reformada:b}},u=c=>4300-6*(c.area_privativa-150)-34*c.idade+2300*c.reformada;
  return{d:base(r,34,f,(c,e)=>u(c)+230*e).map(p=>({...p,ficha:p.reformada?"Reformada por inteiro há menos de três anos.":"Sem reforma recente, conservação normal."})),alvo:{area_privativa:140,idade:32,reformada:0},u}}},
{id:"casapoucas",g:"casa",titulo:"Treze casas e um prazo",local:"Cidade pequena, 13 casas",ini:{area_privativa:"nenhuma",area_terreno:"nenhuma",idade:"nenhuma"},quer:["quantidade"],um:0,
 pedido:"A busca do primeiro dia trouxe 13 casas. O modelo com três variáveis tem R² alto. O contrato pede Grau II, e o cliente aceita esperar uma semana.",
 sol:{coleta:1},problema:"Faltam dados para três variáveis",
 passos:["Com três variáveis, o Grau II pede 16 imóveis. A amostra tem 13.","R² alto com poucos dados não prova nada: sobra pouca informação para medir o erro.","Há prazo. Colete mais, em vez de cortar uma variável que funciona.","Sem prazo, seria preciso usar menos variáveis ou declarar o grau menor."],
 gera(r){const f=i=>({area_privativa:int(r,80,200),area_terreno:int(r,200,480),idade:int(r,1,30)}),u=c=>3600-6*(c.area_privativa-140)+3*(c.area_terreno-340)-40*c.idade,d=base(r,13,f,(c,e)=>u(c)+170*e);
  return{d,extra:base(r,15,f,(c,e)=>u(c)+170*e,14),alvo:{area_privativa:135,area_terreno:330,idade:14},u}}},
{id:"casadupla",g:"casa",titulo:"A mansão do fim da rua",local:"Bairro nobre, 30 casas",ini:{area_privativa:"ln",vagas:"nenhuma"},quer:["extrapolacao","relativos"],um:0,
 pedido:"O avaliando é uma casa de 520 m². A amostra tem casas bem menores e uma venda que chamou a atenção pelo preço baixo.",
 sol:{exclui:"outro",coleta:1},problema:"Há uma venda que não é de mercado e o avaliando está fora da amostra",
 passos:["São dois problemas sem relação entre si: um na amostra, outro no avaliando.","A ficha do imóvel barato mostra uma venda em leilão. Retire e registre o motivo.","Mesmo com a amostra limpa, a maior casa é bem menor que o avaliando. Colete casas grandes.","Resolver só um dos dois deixa o laudo frágil."],
 gera(r){const f=i=>({area_privativa:int(r,140,330),vagas:2+cid(3,i)}),u=c=>17500-2050*Math.log(c.area_privativa)+350*c.vagas,d=base(r,30,f,(c,e)=>u(c)+260*e),p=d[int(r,3,26)];
  Object.assign(p,{valor_total:mil(p.valor_total*.4),motivo:"outro",ficha:"Arrematada em leilão judicial, com o antigo dono ainda morando nela.",fonte:"Edital de leilão"});
  return{d,extra:base(r,10,i=>({area_privativa:i<3?int(r,540,600):int(r,350,530),vagas:2+cid(3,i)}),(c,e)=>u(c)+260*e,31),alvo:{area_privativa:520,vagas:4},u}}},
/* ---- lotes ---- */
{id:"lotecurva",g:"lote",titulo:"De lotes pequenos a áreas grandes",local:"Zona de expansão, 36 lotes",ini:{area_privativa:"nenhuma",esquina:"nenhuma"},quer:["homocedasticidade"],um:0,
 pedido:"A amostra vai de lotes comuns a áreas de quase 3.000 m². O modelo trata todos com a mesma reta.",
 sol:{x:{area_privativa:"inversa"}},problema:"O preço por m² cai depressa nos lotes pequenos e quase para de cair nos grandes",
 passos:["Os resíduos fazem uma curva: a reta erra para o mesmo lado nas duas pontas.","Lote pequeno tem m² caro porque há muito comprador para ele. Em áreas grandes a queda perde força.","Mude só a forma da área. A inversa acompanha esse desenho.","Confira os resíduos e a curva do valor total antes de aceitar."],
 gera(r){const f=i=>({area_privativa:Math.round(180+2.1*i*i+int(r,0,20)),esquina:+(cid(4,i)===1)}),u=c=>240+125000/c.area_privativa+75*c.esquina;
  return{d:base(r,36,f,(c,e)=>u(c)+30*e),alvo:{area_privativa:450,esquina:0},u}}},
{id:"lotedist",g:"lote",titulo:"Lotes por toda a cidade",local:"Cidade média, 32 lotes",ini:{area_privativa:"nenhuma",esquina:"nenhuma"},quer:["r2"],um:0,
 pedido:"Os lotes ficam em bairros diferentes, do centro à saída da cidade. O modelo usa a área e se o lote é de esquina.",
 sol:{poe:["distancia"]},problema:"Falta dizer ao modelo onde o lote fica",
 passos:["O modelo quase não explica o preço. Lotes parecidos têm valores muito diferentes.","Na planilha, os mais caros estão perto do centro. A localização ficou de fora.","Inclua a distância ao centro e veja se o sinal é de queda.","Em terreno, a localização costuma pesar mais que qualquer outra característica."],
 gera(r){const f=i=>({area_privativa:int(r,240,600),esquina:+(cid(4,i)===1),distancia:+(1+r()*9).toFixed(1)}),u=c=>840-.35*(c.area_privativa-400)+70*c.esquina-52*c.distancia;
  return{d:base(r,32,f,(c,e)=>u(c)+34*e),alvo:{area_privativa:360,esquina:0,distancia:4.5},u}}},
{id:"loteesquina",g:"lote",titulo:"O lote de esquina",local:"Bairro novo, 28 lotes",ini:{area_privativa:"nenhuma",distancia:"nenhuma",esquina:"nenhuma"},quer:["micronumerosidade"],um:0,
 pedido:"O avaliando é de esquina, e o dono diz que isso vale 20% a mais. Só dois lotes da amostra são de esquina. Dá para voltar a campo.",
 sol:{coleta:1},problema:"Só dois lotes de esquina sustentam o efeito da esquina",
 passos:["Com até 30 dados, cada categoria precisa de pelo menos três imóveis. Há dois de esquina.","O percentual que o dono alega não é dado. Quem responde é a amostra, quando ela tem esquinas suficientes.","Colete mais lotes de esquina e refaça.","Com a amostra completa, leia o efeito no modelo e compare com o que o dono falou."],
 gera(r){const f=i=>({area_privativa:int(r,240,560),distancia:+(1+r()*7).toFixed(1),esquina:+(i===7||i===18)}),u=c=>760-.32*(c.area_privativa-400)-42*c.distancia+85*c.esquina,d=base(r,28,f,(c,e)=>u(c)+26*e);
  return{d,extra:base(r,12,i=>({area_privativa:int(r,250,540),distancia:+(1.5+r()*6).toFixed(1),esquina:+(i<10)}),(c,e)=>u(c)+26*e,29),alvo:{area_privativa:380,distancia:3.5,esquina:1},u}}},
{id:"lotelonge",g:"lote",titulo:"Quanto pesa cada quilômetro?",local:"Do centro à rodovia, 36 lotes",ini:{area_privativa:"nenhuma",distancia:"nenhuma"},quer:["homocedasticidade"],um:0,
 pedido:"O modelo desconta o mesmo valor a cada quilômetro. Um corretor antigo comentou que “do centro até o anel viário cai muito, depois tanto faz”.",
 sol:{x:{distancia:"inversa"}},problema:"O efeito da distância não é igual em todo o trajeto",
 passos:["Os resíduos fazem curva. O modelo erra para o mesmo lado perto do centro e longe dele.","A fala do corretor é uma hipótese de mercado: a queda é forte no começo e fraca depois.","Teste a distância com inversa ou ln e compare os resíduos.","A hipótese veio de quem conhece o lugar, e os dados confirmaram. É assim que se justifica uma transformação."],
 gera(r){const f=i=>({area_privativa:int(r,240,600),distancia:+(1+i*i/88+r()*.3).toFixed(1)}),u=c=>330-.25*(c.area_privativa-400)+900/c.distancia;
  return{d:base(r,36,f,(c,e)=>u(c)+30*e),alvo:{area_privativa:360,distancia:4},u}}},
{id:"lotefrente",g:"lote",titulo:"Frente, área ou as duas?",local:"Loteamento regular, 34 lotes",ini:{area_privativa:"nenhuma",frente:"nenhuma",distancia:"nenhuma"},quer:["correlacoes"],um:0,
 pedido:"Todos os lotes têm perto de 30 m de fundo. O modelo usa a área e a frente, porque “as duas importam”.",
 sol:{tira:["frente"]},problema:"Com o fundo quase fixo, a frente repete a área",
 passos:["O quadro de correlações mostra frente e área quase coladas.","Se todos os lotes têm o mesmo fundo, saber a frente já é saber a área.","Retire a frente e fique com a área. O modelo perde muito pouco.","Num bairro com fundos variados, a frente poderia trazer informação nova. A decisão depende da amostra."],
 gera(r){const f=()=>{const w=int(r,8,24);return{area_privativa:Math.round(w*(30+.9*z(r))),frente:w,distancia:+(1+r()*7).toFixed(1)}},u=c=>720-.42*(c.area_privativa-450)-41*c.distancia;
  return{d:base(r,34,f,(c,e)=>u(c)+27*e),alvo:{area_privativa:420,frente:14,distancia:3},u}}},
{id:"loteapp",g:"lote",titulo:"Um lote barato demais",local:"Bairro perto do rio, 30 lotes",ini:{area_privativa:"nenhuma",distancia:"nenhuma"},quer:["normalidade","relativos"],um:0,
 pedido:"Um dos lotes custa menos da metade dos vizinhos. O avaliando não tem nenhuma restrição.",
 sol:{exclui:"outro"},problema:"Um lote tem quase toda a área em preservação permanente",
 passos:["O ponto isolado chama a atenção, mas quem decide é a ficha.","O lote tem 80% da área em preservação permanente. Quase não se pode construir nele.","Ele é outro tipo de bem. Comparar com o avaliando, que é livre, distorce o valor.","Se o avaliando também tivesse restrição, você precisaria de mais lotes assim, e não de retirar este."],
 gera(r){const f=i=>({area_privativa:int(r,240,600),distancia:+(1+r()*7).toFixed(1)}),u=c=>740-.35*(c.area_privativa-400)-42*c.distancia,d=base(r,30,f,(c,e)=>u(c)+29*e),p=d[int(r,3,26)];
  Object.assign(p,{valor_total:mil(p.valor_total*.38),motivo:"outro",ficha:"O mapa da prefeitura mostra 80% do lote em área de preservação permanente.",fonte:"Consulta à prefeitura"});return{d,alvo:{area_privativa:390,distancia:3.6},u}}},
/* ---- salas, lojas e galpões ---- */
{id:"salamenor",g:"com",titulo:"A sala de 15 m²",local:"Centro comercial, 28 salas",ini:{area_privativa:"ln",vagas:"nenhuma"},quer:["extrapolacao"],um:0,
 pedido:"O avaliando é uma sala de 15 m². A amostra veio de prédios com salas maiores.",
 sol:{coleta:1},problema:"O avaliando é menor que toda a amostra",
 passos:["A menor sala da amostra tem quase o dobro da área do avaliando.","Fora da faixa também vale para baixo. O m² sobe rápido em salas pequenas, e o erro fica grande.","Procure salas pequenas, mesmo em prédios vizinhos.","Sem elas, o grau cai e a variação do valor na fronteira precisa ser verificada."],
 gera(r){const f=i=>({area_privativa:i<2?28+i:int(r,30,90),vagas:cid(3,i)}),u=c=>16500-2650*Math.log(c.area_privativa)+420*c.vagas,d=base(r,28,f,(c,e)=>u(c)+260*e);
  return{d,extra:base(r,10,i=>({area_privativa:i<3?int(r,12,14):int(r,15,27),vagas:cid(3,i)}),(c,e)=>u(c)+260*e,29),alvo:{area_privativa:15,vagas:0},u}}},
{id:"salaexcesso",g:"com",titulo:"Tudo o que o anúncio dizia",local:"Prédios comerciais, 22 salas",ini:{area_privativa:"nenhuma",vagas:"nenhuma",idade:"nenhuma",andar:"nenhuma",banheiros:"nenhuma",mobiliado:"nenhuma"},quer:["quantidade","regressores"],um:0,
 pedido:"O modelo usa todos os campos do anúncio. O contrato pede Grau II.",
 sol:{tira:["andar","banheiros","mobiliado"]},problema:"Há variáveis que não provam efeito e consomem dados",
 passos:["Seis variáveis pedem 28 salas no Grau II. Há 22.","Olhe a significância de cada variável. Algumas passam muito de 20%.","Retire uma por vez, começando pela mais fraca, e refaça.","Pare quando as que restarem fizerem sentido no mercado e a quantidade de dados bastar."],
 gera(r){const f=i=>({area_privativa:int(r,28,95),vagas:cid(3,i),idade:int(r,1,35),andar:int(r,1,16),banheiros:int(r,1,3),mobiliado:+(cid(3,i)===1)}),u=c=>7900-21*(c.area_privativa-60)+780*c.vagas-72*c.idade;
  return{d:base(r,22,f,(c,e)=>u(c)+300*e),alvo:{area_privativa:58,vagas:1,idade:12,andar:7,banheiros:1,mobiliado:0},u}}},
{id:"lojarua",g:"com",titulo:"Duas calçadas, dois preços",local:"Centro comercial, 32 lojas",ini:{area_privativa:"nenhuma",idade:"nenhuma"},quer:["normalidade","r2"],um:1,
 pedido:"Lojas de área e idade parecidas têm preços bem diferentes. O modelo usa só essas duas características.",
 sol:{poe:["principal"]},problema:"Falta separar as lojas da rua principal das demais",
 passos:["O modelo explica pouco, e os resíduos se separam em dois grupos.","As fichas mostram a diferença: algumas lojas ficam na rua principal, com muita gente passando.","Inclua a posição como variável, com um critério escrito de quais ruas contam como principais.","Em loja, o movimento da calçada costuma decidir o preço."],
 gera(r){const f=i=>({area_privativa:int(r,40,180),idade:int(r,2,40),principal:+(cid(2,i)===0)}),u=c=>6100-11*(c.area_privativa-110)-35*c.idade+3300*c.principal;
  return{d:base(r,32,f,(c,e)=>u(c)+320*e).map(p=>({...p,ficha:p.principal?"Fica na rua principal, com movimento o dia todo.":"Fica em rua lateral, com pouco movimento."})),alvo:{area_privativa:95,idade:15,principal:1},u}}},
{id:"lojasinal",g:"com",titulo:"Loja maior, m² mais caro?",local:"Avenida e transversais, 34 lojas",ini:{area_privativa:"nenhuma",idade:"nenhuma"},quer:["hipoteses"],um:1,
 pedido:"O modelo diz que o m² sobe quando a loja é maior. O sócio achou estranho, mas o R² está bom.",
 sol:{poe:["principal"]},problema:"As lojas grandes da amostra estão na avenida principal",
 passos:["O esperado é o m² cair com a área. No modelo ele sobe.","As fichas mostram que as lojas grandes ficam na avenida. O modelo deu à área o crédito da localização.","Inclua a posição na rua principal. A área volta a ter o sinal esperado.","Não justifique um sinal estranho só porque o R² é bom."],
 gera(r){const f=i=>{const b=+(cid(2,i)===0);return{area_privativa:b?int(r,110,260):int(r,40,170),idade:int(r,2,35),principal:b}},u=c=>5900-9*(c.area_privativa-140)-32*c.idade+3900*c.principal;
  return{d:base(r,34,f,(c,e)=>u(c)+330*e).map(p=>({...p,ficha:p.principal?"Fica na avenida principal, com movimento o dia todo.":"Fica em rua lateral, com pouco movimento."})),alvo:{area_privativa:130,idade:12,principal:0},u}}},
{id:"galpaoleque",g:"com",titulo:"Galpões simples e logísticos",local:"Eixo da rodovia, 40 galpões",ini:{area_privativa:"nenhuma",padrao:"nenhuma",rodovia:"nenhuma"},quer:["homocedasticidade"],um:0,
 pedido:"A amostra vai do galpão simples ao centro logístico na beira da rodovia. O modelo está ajustado em R$/m².",
 sol:{y:"ln"},problema:"Os erros crescem junto com o preço",
 passos:["Nos galpões caros os resíduos são maiores, ou a nuvem faz curva.","Padrão e rodovia multiplicam o preço. Somados numa reta, eles não funcionam bem nos dois extremos.","Teste transformações do preço e compare os resíduos de cada uma.","Volte o resultado para R$/m² antes de escrever o valor."],
 cuidado:"O curso recomenda evitar ln no preço em laudo de credenciamento. É orientação prática, não proibição da norma. Se a raiz ou a inversa resolverem, compare as três.",
 gera(r){const f=i=>({area_privativa:int(r,300,2500),padrao:+(cid(2,i)===1),rodovia:+(cid(4,i)>1)}),u=c=>1450*1.95**c.padrao*1.7**c.rodovia*(c.area_privativa/1200)**-.16;
  return{d:base(r,40,f,(c,e)=>u(c)*Math.exp(.12*e)),alvo:{area_privativa:1100,padrao:0,rodovia:1},u}}},
{id:"galpaocurva",g:"com",titulo:"De 200 a 6.000 m²",local:"Distrito industrial, 36 galpões",ini:{area_privativa:"nenhuma",padrao:"nenhuma"},quer:["homocedasticidade"],um:0,
 pedido:"A amostra tem galpões de todos os tamanhos. O R² está alto e o gerente quer fechar hoje.",
 sol:{x:{area_privativa:"ln"}},problema:"A queda do m² com a área é uma curva, não uma reta",
 passos:["O R² alto não mostra o problema. O gráfico de resíduos mostra: ele faz um arco.","O m² cai rápido de 200 para 1.000 m² e devagar de 4.000 para 5.000 m².","Teste a área com ln. A variável é a mesma, muda só a forma.","Compare o valor do avaliando antes e depois para saber quanto o erro custaria."],
 gera(r){const f=i=>({area_privativa:Math.round(200+4.7*i*i+int(r,0,40)),padrao:+(cid(3,i)===1)}),u=c=>5900-530*Math.log(c.area_privativa)+420*c.padrao;
  return{d:base(r,36,f,(c,e)=>u(c)+115*e),alvo:{area_privativa:900,padrao:0},u}}},
/* ---- aluguel ---- */
{id:"alugmob",g:"alug",titulo:"Aluguel: com ou sem móveis",local:"Bairro universitário, 32 aluguéis",ini:{area_privativa:"nenhuma",vagas:"nenhuma"},quer:["normalidade","r2"],um:1,
 pedido:"O cliente quer saber por quanto alugar um apartamento vazio. Os anúncios têm aluguéis muito diferentes para o mesmo tamanho.",
 sol:{poe:["mobiliado"]},problema:"A amostra mistura apartamentos mobiliados e vazios",
 passos:["O modelo explica pouco e os resíduos se dividem em dois grupos.","As fichas mostram que metade dos apartamentos é mobiliada.","Inclua essa característica. O avaliando é vazio, e sem ela o aluguel sairia alto demais.","Confira também se todos os anúncios trazem só o aluguel, sem condomínio."],
 gera(r){const f=i=>({area_privativa:int(r,30,100),vagas:cid(2,i>15?i+1:i),mobiliado:+(cid(2,i)===0)}),u=c=>33-.12*(c.area_privativa-65)+3*c.vagas+17*c.mobiliado;
  return{d:base(r,32,f,(c,e)=>u(c)+1.6*e,1,10).map(p=>({...p,ficha:p.mobiliado?"Mobiliado, com eletrodomésticos.":"Entregue vazio, sem armários."})),alvo:{area_privativa:62,vagas:1,mobiliado:0},u}}},
{id:"alugcond",g:"alug",titulo:"Um aluguel fora da curva",local:"Bairro residencial, 30 aluguéis",ini:{area_privativa:"nenhuma",vagas:"nenhuma",idade:"nenhuma"},quer:["normalidade","relativos"],um:1,
 pedido:"Um dos aluguéis está bem acima dos outros. O dono do avaliando quer usar justamente esse como referência.",
 sol:{corrige:"erro"},problema:"Um dos valores inclui condomínio e IPTU",
 passos:["Um ponto fica muito acima do que o modelo espera.","A ficha explica: o anúncio soma aluguel, condomínio e IPTU. Os outros trazem só o aluguel.","Use o valor do aluguel puro, que está no próprio anúncio.","Todos os dados precisam medir a mesma coisa. Registre a correção."],
 gera(r){const f=i=>({area_privativa:int(r,40,120),vagas:cid(3,i),idade:int(r,1,30)}),u=c=>38-.11*(c.area_privativa-80)+3.2*c.vagas-.32*c.idade,d=base(r,30,f,(c,e)=>u(c)+1.6*e,1,10),p=d[int(r,3,26)],v=p.valor_total;
  Object.assign(p,{certo:{valor_total:v},motivo:"erro",ficha:`O valor lançado é o total do boleto, com condomínio e IPTU. O aluguel no anúncio é R$ ${v.toLocaleString("pt-BR")}.`,valor_total:Math.round(v*1.85/10)*10});return{d,alvo:{area_privativa:76,vagas:1,idade:10},u}}},
{id:"alugok",g:"alug",titulo:"Aluguel de salas comerciais",local:"Centro empresarial, 34 aluguéis",ini:{area_privativa:"nenhuma",vagas:"nenhuma",idade:"nenhuma"},quer:[],um:0,
 pedido:"O modelo passou por você no fim do dia. O estagiário sugeriu “testar mais umas transformações para ver se melhora”.",
 sol:{},problema:"Nenhum. O modelo já atende",
 passos:["Os itens calculados passam e os sinais batem com o mercado.","Transformar sem um defeito para corrigir só deixa o modelo mais difícil de explicar.","Escolher a forma que dá o valor mais agradável, depois de testar várias, é um risco ético.","Registre a conferência e siga para o laudo."],
 gera(r){const f=i=>({area_privativa:int(r,28,110),vagas:cid(3,i),idade:int(r,1,30)}),u=c=>52-.16*(c.area_privativa-65)+4.6*c.vagas-.48*c.idade;
  return{d:base(r,34,f,(c,e)=>u(c)+2.1*e,1,10),alvo:{area_privativa:60,vagas:1,idade:9},u}}},
{id:"alugdois",g:"alug",titulo:"Aluguel perto da praia",local:"Bairro de praia, 32 aluguéis",ini:{area_privativa:"nenhuma",vagas:"nenhuma",beira_mar:"nenhuma"},quer:["normalidade","relativos"],um:1,
 pedido:"O contrato é de aluguel comum, de 30 meses. A coleta foi feita em dezembro, com muitos anúncios de temporada no ar.",
 sol:{corrige:"erro",exclui:"outro"},problema:"Há um aluguel de temporada e um valor digitado errado",
 passos:["Dois pontos ficam longe dos demais, por motivos diferentes. Leia a ficha de cada um.","Um é aluguel de temporada. É outro mercado: retire e registre.","O outro foi digitado errado, e o anúncio traz o valor certo: corrija.","Retirar os dois sem ler jogaria fora um dado bom."],
 gera(r){const f=i=>({area_privativa:int(r,40,120),vagas:cid(3,i),beira_mar:+(cid(2,i)===0)}),u=c=>36-.12*(c.area_privativa-80)+3*c.vagas+12*c.beira_mar,d=base(r,32,f,(c,e)=>u(c)+1.7*e,1,10),i=int(r,2,14),j=int(r,17,29),p=d[i],q=d[j],v=q.valor_total;
  Object.assign(p,{valor_total:Math.round(p.valor_total*2.6/10)*10,motivo:"outro",ficha:"Aluguel de temporada, só para janeiro e fevereiro, com roupa de cama e limpeza."});
  Object.assign(q,{certo:{valor_total:v},motivo:"erro",ficha:`O anúncio original traz R$ ${v.toLocaleString("pt-BR")} por mês. Na planilha está dez vezes menos.`,valor_total:Math.round(v/10)});return{d,alvo:{area_privativa:74,vagas:1,beira_mar:0},u}}}
];
const SEMENTES={"leque":[3,4,6,7,8,9,10,11],"digitacao":[2,5,6,8,9,10,12,13],"mercado":[3,4,5,6,7,8,11,12],"curva":[1,2,3,4,5,6,7,8],"excesso":[4,5,6,7,9,14,16,17],"repetida":[2,3,5,8,11,19,21,25],"esquecida":[1,2,4,5,7,8,9,11],"raras":[2,3,4,5,6,7,11,12],"fora":[1,4,5,7,8,10,11,12],"sinal":[5,7,8,9,14,16,17,18],"saudavel":[1,2,4,5,6,7,9,11],"dois":[2,3,4,6,7,8,9,10],"duplicado":[1,2,4,8,11,12,13,14],"idade":[1,2,3,4,6,7,9,11],"tresfrentes":[1,2,3,4,5,6,7,8],"casaarea":[1,2,3,4,5,6,7,9],"casaterreno":[1,2,4,5,9,10,11,12],"casaok":[1,5,6,7,9,10,11,12],"casafamilia":[1,2,4,5,6,10,13,14],"casacondo":[1,2,3,4,5,7,9,11],"casajuntas":[3,5,7,12,18,21,28,31],"casareforma":[5,6,8,9,11,13,14,15],"casapoucas":[2,7,8,9,10,13,14,15],"casadupla":[1,2,3,5,6,7,8,9],"lotecurva":[1,2,3,4,5,6,8,9],"lotedist":[1,3,5,6,7,8,9,11],"loteesquina":[1,2,3,4,5,6,8,9],"lotelonge":[1,2,3,4,5,6,7,9],"lotefrente":[3,4,7,9,12,19,20,21],"loteapp":[4,5,6,7,9,11,12,13],"salamenor":[2,5,7,8,11,12,13,15],"salaexcesso":[2,3,5,7,9,11,12,13],"lojarua":[3,4,5,6,7,8,9,10],"lojasinal":[1,2,3,4,5,6,7,8],"galpaoleque":[1,2,3,4,6,8,9,10],"galpaocurva":[1,2,4,5,6,7,8,12],"alugmob":[1,2,3,5,6,7,8,9],"alugcond":[1,5,6,7,8,9,10,12],"alugok":[1,2,4,5,6,7,8,9],"alugdois":[1,2,4,5,7,8,9,11]};
const caso=id=>CASOS.find(c=>c.id===id);
function abrir(id,s){const c=caso(id),q=c.gera(rng(s));q.c=c;q.verdade=q.u(q.alvo)*q.alvo.area_privativa;delete q.u;return q}
const inicio=c=>({y:"nenhuma",vars:{...c.ini},fora:[],certo:[],coleta:false});
const vistos=(q,e)=>[...q.d,...(e.coleta?q.extra||[]:[])];
/* todas as características que aparecem na planilha podem entrar no modelo */
const candidatas=q=>Object.keys(V).filter(k=>k in q.d[0]);
const T={nenhuma:x=>x,ln:x=>Math.log(x),raiz:x=>Math.sqrt(x),inversa:x=>1/x};
function pedido(q,e){
 const registros=vistos(q,e).map(p=>{const v={...p,...(e.certo.includes(p.id)?p.certo:{})},o={id:p.id,valor_total:v.valor_total,valor_unitario:v.valor_total/v.area_privativa};candidatas(q).forEach(k=>o[k]=v[k]);return o});
 const variaveis=[{nome:"Preço unitário",campo:"valor_unitario",tipo:"continua",papel:"dependente",unidade:"R$/m²",transformacao:e.y},...Object.entries(e.vars).map(([k,t])=>({nome:nome(q.c,k),campo:k,tipo:V[k].tipo,papel:"independente",unidade:V[k].unidade,transformacao:t}))];
 return{registros,variaveis,ids_usados:registros.map(p=>p.id).filter(i=>!e.fora.includes(i)),avaliando:Object.fromEntries(Object.entries(e.vars).map(([k,t])=>[nome(q.c,k),T[t](q.alvo[k])])),nivel_confianca:.8,graficos:true}}
/* aplica o caminho de referência ao estado inicial */
function resolver(c,q){const e=inicio(c),s=c.sol;if(s.y)e.y=s.y;Object.assign(e.vars,s.x||{});(s.tira||[]).forEach(k=>delete e.vars[k]);(s.poe||[]).forEach(k=>e.vars[k]="nenhuma");
 if(s.corrige)e.certo=q.d.filter(p=>p.motivo==="erro").map(p=>p.id);if(s.exclui)e.fora=q.d.filter(p=>p.motivo==="outro").map(p=>p.id);if(s.coleta)e.coleta=true;return e}
const hipoteses=()=>({...Object.fromEntries(Object.values(V).map(v=>[v.nome,v.hip])),...Object.fromEntries(Object.values(GRUPOS).map(g=>[g.area,"desce"]))});
return{CASOS,V,GRUPOS,grupo,nome,SEMENTES,caso,abrir,inicio,vistos,candidatas,pedido,resolver,hipoteses};
});
