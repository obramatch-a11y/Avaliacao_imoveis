/* AV02 · Normas, legislação e ética. Seis mini-aulas com exercício de treino.
   Texto próprio, sem reproduzir normas. Cada aula diz o que foi conferido e onde.
   As afirmações sobre a NBR 14653 vêm da conferência de 15–16/12/2026 registrada em VALIDACAO_NORMAS.md e AUDITORIA_NORMATIVA.md.
   As leis e a resolução foram conferidas em fonte pública em 17/12/2026. Revisão por especialista habilitado: PENDENTE.
   Exercícios de treino: o gabarito está aqui de propósito e não vale como avaliação independente. */
(()=>{
"use strict";
const LEIS={
  l5194:"Lei 5.194/1966, que regula o exercício das profissões de engenheiro, arquiteto e engenheiro-agrônomo",
  l6496:"Lei 6.496/1977, que institui a Anotação de Responsabilidade Técnica (ART)",
  r1002:"Resolução Confea 1.002/2002, que adota o Código de Ética Profissional"
};
const lessons=[
{id:"n0",title:"Quatro tipos de afirmação",
 conferido:"Taxonomia usada na matriz normativa deste produto (AUDITORIA_NORMATIVA.md, matriz V5.2).",
 text:["Nem tudo que aparece numa aula ou numa tela é exigência da norma. Separe quatro tipos: requisito normativo (a norma exige), recomendação técnica (prática aceita, sem força de exigência), boa prática estatística (diagnóstico que ajuda a decidir) e decisão de produto ou de contrato (regra de quem criou o sistema ou de quem contratou o serviço).",
  "Por que isso importa: se você chama de exigência da norma uma regra que é só do produto, passa ao cliente e ao leitor do laudo uma obrigação que não existe. O inverso também vale: tratar como opcional algo que a norma exige deixa o laudo frágil."],
 q:"Uma plataforma de estudo só libera o módulo seguinte com nota acima de 7. Como classificar essa regra?",
 options:["Requisito normativo, porque a norma fixa nota mínima para aprender","Decisão de produto: é um critério de quem montou o curso, sem origem na norma","Boa prática estatística, porque nota é um número"],
 right:1,why:"A nota mínima do curso é critério do produto. A norma de avaliações trata do laudo e de seus requisitos, não da aprovação de alunos."},
{id:"n1",title:"O que o laudo precisa mostrar",
 conferido:"Conferido nas cópias de trabalho: NBR 14653-1:2019, seção 9, e NBR 14653-2:2011, item 10.1 (checklist agrupado do app; não certifica atendimento integral).",
 text:["A norma pede que o laudo permita a outro profissional entender e reproduzir o raciocínio. Em linhas gerais: quem pediu e para quê, identificação do imóvel, dados técnicos e documentais, método escolhido e por quê, dados usados e tratamentos, memória de cálculo, resultado, data de referência e a identificação do responsável.",
  "Ausência de um desses elementos não é detalhe de forma. Sem a data de referência, por exemplo, o valor não tem a que momento se refere. Sem a justificativa do método, o leitor não sabe se a escolha foi técnica ou conveniente.",
  "O app oferece uma conferência por grupos de itens. Ela ajuda a lembrar, mas não declara que o laudo atende à norma."],
 q:"Um laudo traz o valor, a tabela de comparáveis e a assinatura, sem data de referência e sem explicar a escolha do método. O que se pode dizer?",
 options:["Está completo: valor, dados e assinatura bastam","Faltam elementos que a norma espera de um laudo: data de referência e justificativa do método","Só falta formatação, o conteúdo técnico está correto"],
 right:1,why:"Data de referência e justificativa do método fazem parte do que o laudo deve mostrar. Sem eles o resultado não pode ser reproduzido nem situado no tempo."},
{id:"n2",title:"Arredondar e arbitrar: dois limites diferentes",
 conferido:"Conferido nas cópias de trabalho: NBR 14653-1:2019, 6.8.1 (arredondamento, até 1%), e NBR 14653-2:2011, 8.2.1.5 (campo de arbítrio, até 15% sob condições).",
 text:["Arredondar o resultado final é permitido dentro de uma margem pequena: a regra conferida aqui é de até 1% de diferença em relação à estimativa, e vale também para os limites de um intervalo. Conferir os valores antes e depois do arredondamento é parte do trabalho.",
  "Arbítrio é outra coisa. É o campo em que o avaliador pode se afastar da estimativa quando há efeitos relevantes que o modelo não captou, com justificativa. A faixa conferida é de até 15% e depende dessas condições. Não é livre, e se ela não bastar, não se alcança a fundamentação mínima.",
  "Os dois não se misturam com o intervalo de confiança, que é um resultado estatístico. Arredondamento não é arbítrio, e arbítrio não é intervalo."],
 q:"A estimativa deu R$ 412.300. O avaliador quer publicar R$ 430.000 (cerca de 4% acima) dizendo que é arredondamento. Isso se sustenta?",
 options:["Sim, arredondar para o número redondo mais próximo é sempre livre","Não como arredondamento: passa de 1%. Só poderia ser tratado como arbítrio, com efeitos omitidos e justificativa","Sim, desde que o cliente concorde com o valor"],
 right:1,why:"Uma diferença de 4% excede a margem de arredondamento conferida (1%). Se houver razão técnica para se afastar da estimativa, ela deve ser declarada como arbítrio e justificada."},
{id:"n3",title:"Responsabilidade técnica e ART",
 conferido:"Conferido em fonte pública em 17/12/2026: "+LEIS.l5194+"; "+LEIS.l6496+" (art. 1º: contrato para serviços de engenharia fica sujeito à ART; art. 3º: a falta da ART gera multa). Procedimento e formulário vigentes: consultar o Crea do estado.",
 text:["Quem assina um laudo responde por ele. Para serviços de engenharia, a Lei 6.496/1977 sujeita o contrato à Anotação de Responsabilidade Técnica, que identifica quem é o responsável técnico pelo trabalho. A falta da ART tem consequência legal prevista na própria lei.",
  "O exercício da profissão de engenheiro é regulado pela Lei 5.194/1966: só profissionais habilitados podem assinar o que é privativo da profissão. Habilitação, atribuições e o modo de registrar a ART são tratados pelo conselho regional (Crea). Confira sempre o procedimento atual no seu Crea.",
  "Profissionais de outras áreas que avaliam imóveis seguem o regime do seu próprio conselho. Esta aula não os cobre."],
 q:"Um cliente pede o laudo para amanhã e diz que a ART \"a gente vê depois\". O que um engenheiro deve fazer?",
 options:["Entregar e emitir a ART se alguém cobrar","Tratar a ART como parte do serviço: ela deve ser registrada para o contrato, e o procedimento é o do Crea","Pedir ao cliente que assine uma declaração dispensando a ART"],
 right:1,why:"A lei sujeita o contrato de serviço de engenharia à ART. Cliente não pode dispensá-la por declaração, e deixar para depois não muda a obrigação."},
{id:"n4",title:"Independência e pressão sobre o valor",
 conferido:"Conferido em fonte pública em 17/12/2026: existência e finalidade da "+LEIS.r1002+". Artigos específicos não foram transcritos aqui: leia o texto vigente no Confea.",
 text:["O Código de Ética Profissional adotado pela Resolução Confea 1.002/2002 enuncia fundamentos e condutas para a boa e honesta prática da profissão. Para quem avalia, isso aparece em situações concretas: o cliente que quer um valor, o banco que quer um teto, o parente que quer um piso.",
  "O valor do laudo vem do mercado e dos dados, não de quem paga. Quando a finalidade, a documentação ou os prazos impedem uma conclusão firme, o caminho profissional é declarar a limitação, a premissa e o que muda o resultado, e não ajustar números até chegar ao valor desejado.",
  "Essa lógica aparece nos casos integrais: omitir pendência documental e escolher dados pelo resultado são erros críticos."],
 q:"O cliente diz que só aceita o laudo se o valor passar de R$ 500.000, e os dados sustentam cerca de R$ 450.000. Qual a conduta adequada?",
 options:["Descartar os comparáveis mais baixos até chegar a R$ 500.000","Manter o valor que os dados sustentam, explicar a base e declarar as limitações; se o cliente não aceitar, recusar o trabalho","Entregar dois laudos, um com cada valor, e deixar o cliente escolher"],
 right:1,why:"Escolher dados pelo resultado e entregar valores sob medida não é conduta técnica. O profissional sustenta o que os dados mostram e pode recusar o serviço."},
{id:"n5",title:"Limites desta plataforma e como conferir",
 conferido:"Registro de limites em AUDITORIA_NORMATIVA.md: NBR 13752, 16747, 15575, 5674 e 16280 não foram validadas; revisão independente por responsável habilitado segue pendente.",
 text:["A Academia ensina o raciocínio e usa dados fictícios. Ela não reproduz o texto das normas, que são protegidas e têm edições, erratas e versões corrigidas. Antes de usar qualquer item em trabalho real, confira a edição vigente em cópia autorizada.",
  "O app registra o que foi conferido e o que não foi. Por exemplo, normas de perícia, inspeção predial, desempenho, manutenção e reformas aparecem como conteúdo didático, sem verificação normativa automática.",
  "Concluir uma aula ou um caso não comprova experiência, habilitação nem substitui a revisão por um profissional habilitado."],
 q:"Um aluno copia um limite numérico da aula para um laudo real, sem abrir a norma. Qual é o problema?",
 options:["Nenhum, a aula já foi conferida e basta citá-la","A aula é material didático: o limite deve ser conferido na edição vigente da norma, em cópia autorizada","O problema é só de formatação da citação"],
 right:1,why:"O texto vigente e autorizado da norma é a fonte. A aula resume e pode ficar desatualizada em relação a erratas ou novas edições."}
];
function grade(i,choice){const l=lessons[i];return {ok:choice===l.right,why:l.why}}
const api={lessons,grade,LEIS};
if(typeof module!=="undefined"){module.exports=api;return}
window.NormasEtica=api;
const root=document.querySelector("#normasEtica");
if(!root)return;
const key="obramatch.academia.normas.v1";
let state={i:0,answers:{},result:{}},locked=false;
try{const s=JSON.parse(localStorage.getItem(key));if(s&&s.result&&lessons[s.i])state={i:s.i,answers:s.answers||{},result:s.result,pratica:s.pratica||{}}}catch{locked=true}
const save=()=>{try{if(locked)throw 0;localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}};
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
function render(){
  const i=state.i,l=lessons[i],done=Object.values(state.result).filter(Boolean).length;
  root.replaceChildren(el("h2","Normas, legislação e ética · AV02"),
    el("p","Seis aulas curtas. Exercícios de treino, com dados e situações fictícios. Não é consultoria jurídica nem substitui a norma vigente."));
  const sel=el("select");sel.setAttribute("aria-label","Aula de normas e ética");
  lessons.forEach((x,k)=>sel.add(new Option((state.result[k]?"✓ ":"")+(k+1)+" · "+x.title,k,false,k===i)));
  sel.onchange=()=>{state.i=+sel.value;save();render()};
  root.append(el("p",done+" de "+lessons.length+" exercícios corretos"),sel,el("h3",l.title));
  l.text.forEach(t=>root.append(el("p",t)));
  root.append(el("small","Conferência: "+l.conferido));
  const AP=window.AvaliacaoPratica;
  if(AP&&AP.bancos&&AP.bancos.normas){
    const nav=el("div",null,"resultado");nav.setAttribute("role","status");
    const proxima=()=>{nav.replaceChildren();if(state.result[i]&&i<lessons.length-1){const n=el("button","Próxima aula");n.type="button";n.onclick=()=>{state.i=i+1;save();render();root.scrollIntoView()};nav.append(n)}};
    const box=AP.montar(root,i,state,save,()=>{state.result[i]=true;state.answers[i]=l.right;const ok=save();sel.options[i].textContent="✓ "+(i+1)+" · "+l.title;
      proxima();if(!ok)nav.append(el("p","Não foi possível salvar neste navegador."));document.dispatchEvent(new Event("academia:progresso"))},"normas");
    root.append(box,nav);proxima();
  }else{
  const f=el("form"),fs=el("fieldset");fs.append(el("legend",l.q));
  /* ordem exibida varia por aula, para a posição não entregar a resposta */
  l.options.map((_,n)=>(n+i)%3).forEach(j=>{const lab=el("label",null,"opcao"),r=el("input");r.type="radio";r.name="q";r.value=j;r.checked=state.answers[i]===j;
    r.onchange=()=>{state.answers[i]=j;save()};lab.append(r,document.createTextNode(l.options[j]));fs.append(lab)});
  const out=el("div",null,"resultado");out.setAttribute("role","status");
  const go=el("button","Verificar","primary");go.type="submit";
  f.onsubmit=ev=>{ev.preventDefault();
    if(!Number.isInteger(state.answers[i])){out.textContent="Escolha uma resposta.";return}
    const g=grade(i,state.answers[i]);state.result[i]=g.ok;const ok=save();
    out.replaceChildren(el("strong",g.ok?"Correto.":"Ainda não."),el("p",g.why));
    if(!g.ok)out.append(el("p","Releia a aula e tente de novo."));
    else if(i<lessons.length-1){const n=el("button","Próxima aula");n.type="button";n.onclick=()=>{state.i=i+1;save();render();root.scrollIntoView()};out.append(n)}
    if(!ok)out.append(el("p","Não foi possível salvar neste navegador."));
    sel.options[i].textContent=(g.ok?"✓ ":"")+(i+1)+" · "+l.title;
    document.dispatchEvent(new Event("academia:progresso"));
  };
  f.append(fs,go,out);root.append(f);
  }
  root.append(el("small","Revisão por especialista habilitado: pendente. Leis e resolução conferidas em fonte pública em 17/12/2026."));
}
render();
})();
