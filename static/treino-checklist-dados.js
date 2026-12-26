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
 idade:{nome:"Idade",tipo:"continua",unidade:"anos",hip:"desce",ajuda:"Prédio mais velho costuma valer menos."},
 andar:{nome:"Andar",tipo:"discreta",unidade:"un",hip:"sobe"},
 padrao:{nome:"Padrão alto",tipo:"dicotomica",unidade:"0/1",hip:"sobe"},
 beira_mar:{nome:"Quadra do mar",tipo:"dicotomica",unidade:"0/1",hip:"sobe"},
 piscina:{nome:"Piscina",tipo:"dicotomica",unidade:"0/1",hip:"sobe"}
};
const FONTES=["Anúncio com telefone do corretor","Anúncio em portal, conferido por telefone","Placa no prédio e ligação para a imobiliária","Venda informada pelo corretor"];
const FICHAS=["Fotos e área conferem com o anúncio.","Unidade habitada, em bom estado.","Corretor confirmou área e preço.","Anúncio recente, sem divergência.","Prédio visitado por fora, sem ressalva."];
/* monta n imóveis: f devolve características e preço por m² sem erro; g aplica o erro */
function base(r,n,f,g,de=1){const e=erros(r,n);return Array.from({length:n},(_,i)=>{const c=f(i,r),u=g(c,e[i]);return{...c,id:de+i,valor_total:mil(u*c.area_privativa),ficha:FICHAS[int(r,0,4)],fonte:FONTES[int(r,0,3)],motivo:null}})}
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
  Object.assign(p,{certo:{valor_total:p.valor_total},motivo:"erro",ficha:`O anúncio original traz R$ ${p.valor_total.toLocaleString("pt-BR")}. A planilha está com um zero a mais.`,valor_total:p.valor_total*10});return{d,alvo:{area_privativa:85,padrao:0,beira_mar:1},u}}}
];
const SEMENTES={"leque":[3,4,6,7,8,9,10,11],"digitacao":[2,5,6,8,9,10,12,13],"mercado":[3,4,5,6,7,8,11,12],"curva":[1,2,3,4,5,6,7,8],"excesso":[4,5,6,7,9,14,16,17],"repetida":[2,3,5,8,11,19,21,25],"esquecida":[1,2,4,5,7,8,9,11],"raras":[2,3,4,5,6,7,11,12],"fora":[1,4,5,7,8,10,11,12],"sinal":[5,7,8,9,14,16,17,18],"saudavel":[1,2,4,5,6,7,9,11],"dois":[2,3,4,6,7,8,9,10]};
const caso=id=>CASOS.find(c=>c.id===id);
function abrir(id,s){const c=caso(id),q=c.gera(rng(s));q.verdade=q.u(q.alvo)*q.alvo.area_privativa;delete q.u;return q}
const inicio=c=>({y:"nenhuma",vars:{...c.ini},fora:[],certo:[],coleta:false});
const vistos=(q,e)=>[...q.d,...(e.coleta?q.extra||[]:[])];
/* todas as características que aparecem na planilha podem entrar no modelo */
const candidatas=q=>Object.keys(V).filter(k=>k in q.d[0]);
const T={nenhuma:x=>x,ln:x=>Math.log(x),raiz:x=>Math.sqrt(x),inversa:x=>1/x};
function pedido(q,e){
 const registros=vistos(q,e).map(p=>{const v={...p,...(e.certo.includes(p.id)?p.certo:{})},o={id:p.id,valor_total:v.valor_total,valor_unitario:v.valor_total/v.area_privativa};candidatas(q).forEach(k=>o[k]=v[k]);return o});
 const variaveis=[{nome:"Preço unitário",campo:"valor_unitario",tipo:"continua",papel:"dependente",unidade:"R$/m²",transformacao:e.y},...Object.entries(e.vars).map(([k,t])=>({nome:V[k].nome,campo:k,tipo:V[k].tipo,papel:"independente",unidade:V[k].unidade,transformacao:t}))];
 return{registros,variaveis,ids_usados:registros.map(p=>p.id).filter(i=>!e.fora.includes(i)),avaliando:Object.fromEntries(Object.entries(e.vars).map(([k,t])=>[V[k].nome,T[t](q.alvo[k])])),nivel_confianca:.8,graficos:true}}
/* aplica o caminho de referência ao estado inicial */
function resolver(c,q){const e=inicio(c),s=c.sol;if(s.y)e.y=s.y;Object.assign(e.vars,s.x||{});(s.tira||[]).forEach(k=>delete e.vars[k]);(s.poe||[]).forEach(k=>e.vars[k]="nenhuma");
 if(s.corrige)e.certo=q.d.filter(p=>p.motivo==="erro").map(p=>p.id);if(s.exclui)e.fora=q.d.filter(p=>p.motivo==="outro").map(p=>p.id);if(s.coleta)e.coleta=true;return e}
const hipoteses=()=>Object.fromEntries(Object.values(V).map(v=>[v.nome,v.hip]));
return{CASOS,V,SEMENTES,caso,abrir,inicio,vistos,candidatas,pedido,resolver,hipoteses};
});
