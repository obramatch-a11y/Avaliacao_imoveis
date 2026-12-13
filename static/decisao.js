(function(){
"use strict";
const fmt = v => Number.isFinite(v)?v.toLocaleString("pt-BR",{maximumFractionDigits:Math.abs(v)<1?4:2}):"indisponível";
const tick = v => v.toLocaleString("pt-BR",{notation:"compact",maximumSignificantDigits:4});
const span = values => values.reduce(([a,b],x)=>[Math.min(a,x),Math.max(b,x)],[Infinity,-Infinity]);
const option = (sel,text,value)=>sel.add(new Option(text,value));
window.painelGraficos = function(root,R,describe){
  const m=R.modelo, data=R.observacoes, dep=R.matriz.dependente;
  const curves=R.curvas||{}, loo=m.validacao_loo, unit=R.unidade_y||"";
  const scale=dep.nome+" · "+(dep.transformacao==="nenhuma"?(unit||"escala original"):dep.transformacao+" (escala ajustada)");
  const modes=["Efeito e elasticidade","Influência","Previsão sem o imóvel"];
  root.className="decisao";
  root.innerHTML='<h3>Investigar o modelo</h3><div class="modes"></div><div class="opts"></div><div class="insight"></div><div class="key"></div><div class="plot"></div><div class="detail"></div><div class="key foot"></div>';
  const q=s=>root.querySelector("."+s);
  let mode=Object.values(curves).some(g=>g.length)?0:1;
  function select(label){
    const l=document.createElement("label"),s=document.createElement("select");
    l.textContent=label;l.append(s);q("opts").append(l);return s;
  }
  function note(title,body){
    const b=document.createElement("b");b.textContent=title;
    q("insight").replaceChildren(b,document.createElement("br"),body);
  }
  function chart(points,kind,index,change,discrete=false){
    const W=Math.max(238,q("plot").clientWidth),H=W<450?235:282,L=W<450?61:84,T=17,B=H-29,E=W-26;
    const range=kind===2?span(points.flatMap(p=>[p.x,p.y])):null;
    const [xmin,xmax]=range||span(points.map(p=>p.x).concat(kind===1?[0,2*(m.k+1)/m.n]:[]));
    const [ymin,ymax]=range||span(points.flatMap(p=>[p.y,p.lo,p.hi].filter(Number.isFinite)).concat(kind===1?[-2.3,2.3]:[]));
    const X=x=>L+(x-xmin)/(xmax-xmin||1)*(E-L), Y=y=>B-(y-ymin)/(ymax-ymin||1)*(B-T);
    const pos=p=>X(p.x)+","+Y(p.y);
    const line=(a,b,c,d,color="currentColor",opacity=".16",dash="")=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+color+'" opacity="'+opacity+'" stroke-dasharray="'+dash+'"/>';
    let svg='<svg role="img" aria-label="'+modes[kind]+'" viewBox="0 0 '+W+' '+H+'">';
    for(let i=0;i<=4;i++){
      const y=ymin+(ymax-ymin)*i/4;
      svg+=line(L,Y(y),E,Y(y))+'<text x="'+(L-7)+'" y="'+(Y(y)+4)+'" fill="currentColor" text-anchor="end">'+tick(y)+'</text>';
    }
    const count=W<480?2:5;
    for(let i=0;i<=count;i++){
      const x=xmin+(xmax-xmin)*i/count;
      svg+='<text x="'+X(x)+'" y="'+(H-7)+'" fill="currentColor" text-anchor="'+(i===count?'end':i?'middle':'start')+'">'+tick(x)+'</text>';
    }
    if(kind===0){
      if(!discrete){
        if(points.every(p=>p.lo!=null&&p.hi!=null)){
          const edge=(ps,key)=>ps.map(p=>X(p.x)+","+Y(p[key])).join(" ");
          svg+='<polygon fill="var(--ink)" opacity=".13" points="'+edge(points,"lo")+' '+edge([...points].reverse(),"hi")+'"/>';
        }
        svg+='<polyline fill="none" stroke="var(--ink)" stroke-width="3" points="'+points.map(pos).join(" ")+'"/>';
      }else points.forEach(p=>{if(p.lo!=null&&p.hi!=null)svg+=line(X(p.x),Y(p.lo),X(p.x),Y(p.hi),"var(--ink)",".75")});
    }else if(kind===1){
      for(const y of [-2,2])svg+=line(L,Y(y),E,Y(y),"var(--coral)",".8","5 4");
      const h=X(2*(m.k+1)/m.n);svg+=line(h,T,h,B,"var(--coral)",".8","5 4")+line(L,Y(0),E,Y(0));
    }else svg+=line(L,B,E,T,"var(--ink)",".7","6 4");
    if(kind||discrete) points.forEach(p=>{svg+='<circle cx="'+X(p.x)+'" cy="'+Y(p.y)+'" r="'+(p.flag?5:3.6)+'" fill="'+(p.flag?"var(--coral)":"var(--ink)")+'" opacity=".76"/>'});
    svg+='<circle class="marker" r="7" stroke="var(--coral)" stroke-width="3" fill="white"/></svg>';
    q("plot").innerHTML=svg;
    const marker=q("marker");
    function focus(i){
      const pt=points[i];marker.setAttribute("cx",X(pt.x));marker.setAttribute("cy",Y(pt.y));change(i);
    }
    q("plot").querySelector("svg").onclick=e=>{
      const r=e.currentTarget.getBoundingClientRect();
      const d=p=>Math.hypot(X(p.x)-(e.clientX-r.left)*W/r.width,Y(p.y)-(e.clientY-r.top)*H/r.height);
      focus(points.reduce((best,p,i)=>d(p)<d(points[best])?i:best,0));
    };
    focus(index);return focus;
  }
  function draw(){
    Array.from(q("modes").children).forEach((b,i)=>b.setAttribute("aria-pressed",String(i===mode)));
    for(const s of ["opts","detail","plot","key","foot","insight"])q(s).replaceChildren();
    if(mode===0){
      const anchor=select("Manter as demais variáveis no perfil"),variable=select("Variável investigada");
      if(curves.avaliando?.length)option(anchor,"Imóvel avaliando","avaliando");
      if(curves.media?.length)option(anchor,"Média das colunas do modelo","media");
      if(!anchor.options.length){note("Curva indisponível","Confira o domínio das transformações e a presença de uma variável numérica compatível.");return;}
      function render(){
        const s=curves[anchor.value][variable.selectedIndex],ps=s.pontos.map(([x,y,lo,hi])=>({x,y,lo,hi}));
        const first=ps[0],last=ps[ps.length-1],delta=last.y-first.y;
        const idx=ps.reduce((b,p,i)=>Math.abs(p.x-s.referencia)<Math.abs(ps[b].x-s.referencia)?i:b,0);
        const other=anchor.value==="avaliando"?Object.entries(R.estimativa?.extrapolacao||{}).filter(([k,v])=>k!==s.nome && v.dentro===false).map(([k])=>k):[];
        const outside=s.referencia<first.x||s.referencia>last.x;
        note(s.nome+" de "+fmt(first.x)+" a "+fmt(last.x)+" "+s.unidade+" · "+(delta>0?"+":"")+fmt(delta)+" "+unit,
          outside?"Referência "+fmt(s.referencia)+" "+s.unidade+" fora da faixa. Pesquise comparáveis próximos antes de extrapolar.":
          s.elasticidade!=null?"Em "+fmt(s.referencia)+", um aumento local de 1% corresponde a aproximadamente "+fmt(s.elasticidade)+"% na resposta, mantidos os demais atributos.":"Diferença ajustada entre extremos. Compare a direção do efeito com o mercado.");
        const band=ps.every(p=>p.lo!=null&&p.hi!=null);
        q("key").textContent="Vertical · "+dep.nome+" "+unit+"   /   Horizontal · "+s.nome+" "+s.unidade+(band?"   /   IC pontual "+Math.round(m.nivel_confianca*100)+"%":"   /   IC incompleto");
        q("detail").innerHTML='<input aria-label="Percorrer curva" type="range" min="0" step="1"><output class="read"></output>';
        const slider=q("detail").querySelector("input");slider.max=ps.length-1;
        const focus=chart(ps,0,idx,i=>{
          slider.value=i;const p=ps[i];q("read").textContent=fmt(p.x)+" "+s.unidade+" → "+fmt(p.y)+" "+unit+" · IC de "+fmt(p.lo)+" a "+fmt(p.hi);
        },s.discreta);
        slider.oninput=()=>focus(Number(slider.value));
        q("foot").textContent=(other.length?"Fora da amostra em outras variáveis · "+other.join(", ")+". ":"")+"Associação condicional, sem interpretação causal. "+(dep.transformacao!=="nenhuma"?"Inversa do ajuste, sem correção para a média original. ":"")+"O intervalo é do ajuste central. Confirme se o perfil combinado é observado na amostra.";
      }
      function options(){variable.replaceChildren();curves[anchor.value].forEach((s,i)=>option(variable,s.nome,i));render()}
      anchor.onchange=options;variable.onchange=render;options();return;
    }
    const influence=mode===1;
    if(influence && data.some(d=>d.alavancagem>=1-1e-10)){note("Influência não identificável","Há alavancagem unitária. Confira categorias com um único imóvel antes de interpretar Cook.");return;}
    if(!influence&&!loo){note("Previsão indisponível","Uma retirada pode tornar o modelo singular. Verifique categorias com uma única observação.");return;}
    const cut=2*(m.k+1)/m.n;
    const ps=data.map((o,i)=>influence?{o,x:o.alavancagem,y:o.padronizado,rank:o.cook,flag:o.cook>4/m.n}:{o,x:o.y,y:o.y-loo.residuos[i],rank:Math.abs(loo.residuos[i])}).sort((a,b)=>b.rank-a.rank);
    if(!influence)ps[0].flag=true;
    const sel=select(influence?"Imóveis por distância de Cook":"Imóveis por erro absoluto");
    ps.forEach((p,i)=>option(sel,"#"+p.o.id+" · "+(influence?"Cook ":"|erro| ")+fmt(p.rank),i));
    q("key").textContent=influence?"Vertical · resíduo studentizado interno / Horizontal · alavancagem. Laranja indica Cook > "+fmt(4/m.n)+".":"Vertical · previsto sem a linha / Horizontal · observado. Diagonal indica previsão exata. "+scale;
    q("detail").innerHTML='<output class="read"></output>';
    const focus=chart(ps,mode,0,i=>{
      const p=ps[i],o=p.o;sel.selectedIndex=i;
      const flags=[Math.abs(o.padronizado)>2?"resíduo elevado":"",o.alavancagem>cut?"alta alavancagem":"",o.cook>4/m.n?"influência elevada":""].filter(Boolean);
      note("#"+o.id+" · "+(influence?flags.join(", ")||"abaixo dos limites de triagem":p.y>p.x?"superestimação":p.y<p.x?"subestimação":"previsão exata"),
        influence?(o.alavancagem>cut?"Confira características raras e procure imóveis semelhantes. ":"")+(Math.abs(o.padronizado)>2?"Confira o preço e a unidade de área. ":"")+(o.cook>4/m.n?"Simule a retirada e compare a estimativa antes de decidir.":"Confira a fonte em conjunto com os demais diagnósticos."):"Observado "+fmt(p.x)+" · previsto "+fmt(p.y)+" · erro absoluto "+fmt(p.rank)+". Compare com o MAE de "+fmt(loo.mae)+".");
      q("read").textContent=describe(o.id)+(influence?" · h "+fmt(p.x)+" · resíduo "+fmt(p.y)+" · Cook "+fmt(o.cook):"");
    });
    sel.onchange=()=>focus(sel.selectedIndex);
    q("foot").textContent=influence?"Linhas de triagem em ±2 e h = 2p/n. Cook > 4/n é uma heurística. Nenhum ponto é excluído.":"Previsão por exclusão individual com especificação fixa. Dependência espacial e anúncios repetidos podem mascarar erros.";
  }
  modes.forEach((label,i)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>{mode=i;draw()};q("modes").append(b)});
  draw();
  let width=root.clientWidth;
  const observer=new ResizeObserver(()=>{if(!root.isConnected){observer.disconnect();return}if(root.clientWidth!==width){width=root.clientWidth;draw()}});
  observer.observe(root);
};
})();
