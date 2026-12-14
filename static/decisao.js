(function(){
"use strict";
const fmt = v => Number.isFinite(v)?v.toLocaleString("pt-BR",{maximumFractionDigits:Math.abs(v)<1?4:2}):"indisponível";
const tick = v => v.toLocaleString("pt-BR",{notation:"compact",maximumSignificantDigits:4});
const extent = values => values.reduce(([a,b],x)=>[Math.min(a,x),Math.max(b,x)],[Infinity,-Infinity]);
const span = values => {const [a,b]=extent(values),margin=Math.max(1,Math.abs(a)*0.05);return a===b?[a-margin,b+margin]:[a,b]};
const option = (sel,text,value)=>sel.add(new Option(text,value));
window.painelGraficos = function(root,R,describe,area=null){
  const m=R.modelo, data=R.observacoes, dep=R.matriz.dependente;
  const curves=R.curvas||{}, loo=m.validacao_loo, unit=R.unidade_y||"";
  const scale=dep.nome+" · "+(dep.transformacao==="nenhuma"?(unit||"escala original"):dep.transformacao+" (escala ajustada)");
  const modes=["Efeito e elasticidade","Influência","Previsão sem o imóvel","Observado × ajustado","Resíduos","Escala × localização","Cook","Alavancagem","DFFITS","DFBETAS","Studentizado externo","Regressão parcial","Impacto da retirada","Resíduos no mapa"];
  root.className="decisao";
  root.innerHTML='<h3>Investigar o modelo</h3><div class="modes"></div><div class="opts"></div><div class="insight"></div><div class="key"></div><div class="plot"></div><div class="detail"></div><div class="key foot"></div>';
  const q=s=>root.querySelector("."+s);
  let selected=null,term=1,partialIndex=1;
  let mode=Object.values(curves).some(g=>g.length)?0:1;
  function select(label){
    const l=document.createElement("label"),s=document.createElement("select");
    l.textContent=label;l.append(s);q("opts").append(l);return s;
  }
  function note(title,body){
    const b=document.createElement("b");b.textContent=title;
    q("insight").replaceChildren(b,document.createElement("br"),body);
  }
  function chart(points,kind,index,change,discrete=false,limit=null){
    const identity=kind===2||kind===3,equal=identity||kind===13,order=(kind>=6&&kind<=10)||kind===12;
    const W=Math.max(190,Math.min(equal?590:1280,q("plot").clientWidth)),L=W<450?63:84,E=W-20,T=17,H=equal?E-L+46:W<450?235:300,B=H-29;
    const ref=kind===6?4/m.n:kind===7?2*(m.k+1)/m.n:0;
    const range=identity?span(points.flatMap(p=>[p.x,p.y])):null;
    let [xmin,xmax]=range||span(points.map(p=>p.x).concat(kind===1?[0,2*(m.k+1)/m.n]:[]));
    let [ymin,ymax]=range||span(points.flatMap(p=>[p.y,p.lo,p.hi].filter(Number.isFinite)).concat(kind===1?[-2.3,2.3]:limit!==null?[-limit,limit]:kind>=4?[0,ref]:[]));
    if(kind===11){
      const fit=x=>m.coeficientes[partialIndex]*x;
      [ymin,ymax]=span([ymin,ymax,fit(xmin),fit(xmax)]);
    }
    if(kind===13){
      const extent=points.reduce((a,p)=>Math.max(a,Math.abs(p.x),Math.abs(p.y)),0)*1.12;
      xmax=ymax=extent;xmin=ymin=-extent;
    }
    if(limit!==null){
      ymax=Math.max(Math.abs(ymin),Math.abs(ymax))*1.08;
      ymin=-ymax;
    }
    const X=x=>L+(x-xmin)/(xmax-xmin||1)*(E-L), Y=y=>B-(y-ymin)/(ymax-ymin||1)*(B-T);
    const pos=p=>X(p.x)+","+Y(p.y);
    const line=(a,b,c,d,color="currentColor",opacity=".16",dash="")=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+color+'" opacity="'+opacity+'" stroke-dasharray="'+dash+'"/>';
    let svg='<svg role="img" aria-label="'+modes[kind]+'" viewBox="0 0 '+W+' '+H+'">';
    for(let i=0;i<=4;i++){
      const y=limit!==null&&i===2?0:ymin+(ymax-ymin)*i/4;
      svg+=line(L,Y(y),E,Y(y))+'<text x="'+(L-7)+'" y="'+(Y(y)+4)+'" fill="currentColor" text-anchor="end">'+tick(y)+'</text>';
    }
    const count=Math.min(W<480?2:5,order?xmax-xmin:Infinity);
    for(let i=0;i<=count;i++){
      const posX=xmin+(xmax-xmin)*i/count;
      const x=order?Math.round(posX):posX;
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
    }else if(limit!==null){
      svg+=line(L,Y(0),E,Y(0),"currentColor",".45");
      for(const y of [-limit,limit])svg+=line(L,Y(y),E,Y(y),"var(--coral)",".85","5 4");
    }else if(kind===11){
      const b=m.coeficientes[partialIndex];
      svg+=line(L,Y(xmin*b),E,Y(xmax*b),"currentColor",".8");
    }else if(kind===13){
      svg+=line(X(0),T,X(0),B);
    }else if(kind>=4)svg+=line(L,Y(ref),E,Y(ref),"var(--coral)",".9","5 4");
    else svg+=line(L,B,E,T,"var(--ink)",".7","6 4");
    if(kind||discrete) points.forEach(p=>{svg+='<circle cx="'+X(p.x)+'" cy="'+Y(p.y)+'" r="'+(p.flag?5:3.6)+'" fill="'+(p.flag?"var(--coral)":"var(--ink)")+'" opacity=".76"/>'});
    svg+='<circle class="marker" r="7" stroke="var(--coral)" stroke-width="3" fill="white"/></svg>';
    q("plot").innerHTML=svg; q("plot").firstChild.style.maxWidth=W+"px";
    const marker=q("marker");
    function focus(i){
      const pt=points[i];
      if(pt.o){
        selected=pt.o.id;
        root.dispatchEvent(new CustomEvent("comparavel",{detail:selected}));
      }
      marker.setAttribute("cx",X(pt.x));marker.setAttribute("cy",Y(pt.y));change(i);
    }
    const picture=q("plot").querySelector("svg");
    picture.onclick=e=>{
      const matrix=picture.getScreenCTM();
      if(!matrix)return;
      let best=-1,limit=e.pointerType==="touch"?22:10;
      points.forEach((p,i)=>{
        const loc=new DOMPoint(X(p.x),Y(p.y)).matrixTransform(matrix);
        const d=Math.hypot(loc.x-e.clientX,loc.y-e.clientY);
        if(d<limit){best=i;limit=d}
      });
      if(best>=0)focus(best);
    };
    const tools=document.createElement("div");
    tools.className="plot-tools";
    const action=(label,fn)=>{
      const button=document.createElement("button");button.type="button";button.textContent=label;
      button.onclick=fn;tools.append(button);return button;
    };
    action("Ampliar",async()=>{
      try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()}
      catch{root.classList.toggle("wide-chart")}
    }).textContent=document.fullscreenElement===root||root.classList.contains("wide-chart")?"Reduzir":"Ampliar";
    const save=(blob,ext)=>{
      const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="grafico-"+kind+"."+ext;
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    };
    function exportPlot(png){
      const clone=picture.cloneNode(true),style=getComputedStyle(root);
      clone.setAttribute("xmlns","http://www.w3.org/2000/svg");
      clone.setAttribute("width",W);clone.setAttribute("height",H+94);
      clone.setAttribute("viewBox","0 0 "+W+" "+(H+94));
      clone.style.cssText="font:12px sans-serif;background:"+style.backgroundColor+";color:"+style.color;
      const lines=[modes[kind],...q("key").textContent.match(new RegExp(".{1,"+Math.floor(W/7)+"}(?:\\s|$)","g"))||[]];
      lines.forEach((s,i)=>{
        const text=document.createElementNS(clone.namespaceURI,"text");text.setAttribute("x",4);text.setAttribute("y",H+17+i*16);
        text.setAttribute("fill","currentColor");text.textContent=s;clone.append(text);
      });
      const blob=new Blob([new XMLSerializer().serializeToString(clone).replaceAll("var(--ink)",style.getPropertyValue("--ink")).replaceAll("var(--coral)",style.getPropertyValue("--coral"))],{type:"image/svg+xml;charset=utf-8"});
      if(!png)return save(blob,"svg");
      const img=new Image(),canvas=document.createElement("canvas");
      img.onload=()=>{
        canvas.width=W*2;canvas.height=(H+94)*2;
        canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);URL.revokeObjectURL(img.src);
        canvas.toBlob(b=>{if(b)save(b,"png");else tools.append("Falha ao converter. Use SVG.")});
      };
      img.onerror=()=>{URL.revokeObjectURL(img.src);tools.append("Falha ao converter. Use SVG.")};
      img.src=URL.createObjectURL(blob);
    }
    action("SVG",()=>exportPlot(false));action("PNG",()=>exportPlot(true));
    const rows=document.createElement("details");
    rows.innerHTML="<summary>Dados do gráfico ("+points.length+")</summary>";
    rows.ontoggle=()=>{
      if(!rows.open||rows.querySelector("table"))return;
      const table=document.createElement("table");
      table.innerHTML="<thead><tr><th>"+(kind?"Imóvel":"Ponto")+"</th><th>Horizontal</th><th>Vertical</th>"+(kind?"":"<th>IC inf.</th><th>IC sup.</th>")+"</tr></thead>";
      const body=table.createTBody();
      points.forEach((p,i)=>{
        const tr=body.insertRow(),button=document.createElement("button");
        button.textContent="#"+(p.o?.id??i+1);button.onclick=()=>focus(i);
        tr.insertCell().append(button);
        for(const x of kind?[p.x,p.y]:[p.x,p.y,p.lo,p.hi])tr.insertCell().textContent=fmt(x);
      });
      rows.append(table);
    };
    q("plot").append(tools,rows);
    const prior=points.findIndex(p=>p.o&&p.o.id===selected);
    focus(prior<0?index:prior);return focus;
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
    if(mode>=11){
      const partial=mode===11,impact=mode===12;
      const base=R.estimativa?.escala_original.estimativa;
      let variable;
      if(partial){
        variable=select("Regressor");
        m.nomes.slice(1).forEach((n,j)=>option(variable,n,j+1));
        variable.value=String(partialIndex);
        variable.onchange=()=>{partialIndex=+variable.value;render()};
      }
      const sel=select("Imóvel");
      function render(){
        let ps=[];
        const j=partialIndex;
        if(partial){
          ps=data.filter(o=>Number.isFinite(o.x_parcial?.[j-1])).map(o=>{
            const x=o.x_parcial[j-1],y=o.residuo+m.coeficientes[j]*x;
            return {o,x,y,flag:Math.abs(o.padronizado)>2};
          });
          q("key").textContent="Horizontal · "+m.nomes[j]+" residual / Vertical · resposta residual · "+scale;
          q("foot").textContent="Os dois eixos descontam o intercepto e os demais regressores. A inclinação da reta é o coeficiente no modelo. Laranja indica |studentizado interno| > 2. Investigue pontos extremos e a codificação. A associação não implica causalidade.";
        }else if(impact){
          if(!Number.isFinite(base)){note("Estimativa ausente","Preencha os atributos do avaliando e refaça o ajuste.");return}
          ps=data.map((o,i)=>({o,x:i+1,y:Number.isFinite(o.sem_linha)?o.sem_linha-base:null})).filter(p=>Number.isFinite(p.y)).sort((a,b)=>Math.abs(b.y)-Math.abs(a.y));
          if(ps.length)ps[0].flag=true;
          q("key").textContent="Horizontal · ordem na amostra / Vertical · mudança no ajuste central ("+(unit||dep.nome)+")";
          q("foot").textContent="Estimativa sem a linha menos a original. Laranja destaca a maior variação absoluta. A codificação permanece fixa. Compare a ficha antes de decidir. "+(data.length-ps.length)+" retirada(s) sem estimativa válida. A inversa do ajuste transformado pode diferir da média.";
        }else{
          const valid=data.filter(o=>o.geo);
          if(valid.length<2){note("Localização insuficiente",valid.length+" de "+data.length+" com coordenadas. Informe latitude e longitude em pelo menos dois comparáveis.");return}
          const center=k=>valid.reduce((s,o)=>s+o.geo[k],0)/valid.length;
          const lat=center(0),lon=center(1),km=6371*Math.PI/180;
          ps=valid.map(o=>({o,x:(o.geo[1]-lon)*km*Math.cos(lat*Math.PI/180),y:(o.geo[0]-lat)*km,flag:o.residuo>0}));
          if(ps.every(p=>p.x===ps[0].x&&p.y===ps[0].y)){note("Localização única","Confira as coordenadas repetidas na base.");return}
          q("key").textContent="Leste e norte em km a partir do centro da amostra georreferenciada. Laranja · resíduo positivo. Azul · zero ou negativo.";
          q("foot").textContent="Projeção local aproximada para áreas urbanas. Procure agrupamentos de erros de mesmo sinal e investigue atributos de localização. O desenho não testa autocorrelação espacial. Pontos coincidentes podem ser selecionados pela lista.";
        }
        if(!ps.length){note("Sem dados válidos","Revise a especificação e o posto da matriz.");return}
        sel.replaceChildren();
        ps.forEach((p,i)=>option(sel,"#"+p.o.id+" · "+fmt(impact?p.y:p.o.residuo),i));
        q("detail").innerHTML='<output class="read" aria-live="polite"></output>';
        const focus=chart(ps,mode,0,i=>{
          const p=ps[i],o=p.o;sel.selectedIndex=i;
          if(partial)note(m.nomes[j]+" · coeficiente "+fmt(m.coeficientes[j]),"#"+o.id+" · X residual "+fmt(p.x)+" · Y residual "+fmt(p.y)+" · resíduo "+fmt(o.residuo));
          else if(impact)note("#"+o.id+" · "+fmt(p.y)+" "+unit+(base>0?" ("+fmt(100*p.y/base)+"%)":""),"Original "+fmt(base)+" · sem o imóvel "+fmt(o.sem_linha)+" "+unit+(area>0?" · impacto total de R$ "+fmt(area*p.y):"")+". Maior mudança absoluta em #"+ps[0].o.id+".");
          else note("#"+o.id+" · resíduo "+fmt(o.residuo)+" · "+scale,ps.length+" de "+data.length+" localizados. "+ps.filter(p=>p.flag).length+" com observado acima do ajuste. Coordenadas "+o.geo.join(", ")+".");
          q("read").textContent=describe(o.id);
        });
        sel.onchange=()=>focus(sel.selectedIndex);
      }
      render();return;
    }
    if(mode>=8){
      const metric=mode===8?"DFFITS":mode===9?"DFBETAS":"Resíduo studentizado externo";
      const threshold=mode===8?2*Math.sqrt((m.k+1)/m.n):mode===9?2/Math.sqrt(m.n):2;
      const coefficient=mode===9?select("Coeficiente investigado"):null;
      if(coefficient){
        m.nomes.forEach((name,i)=>option(coefficient,name,i));
        coefficient.selectedIndex=term;
        coefficient.onchange=()=>{term=coefficient.selectedIndex;renderInfluence()};
      }
      const sel=select("Comparável · maior módulo primeiro");
      function renderInfluence(){
        sel.replaceChildren();
        q("plot").replaceChildren();
        const label=metric+(coefficient?" · "+m.nomes[term]:"");
        const ps=data.map((o,i)=>{
          const diag=o.influencia_externa;
          const y=mode===8?diag?.dffits:mode===9?diag?.dfbetas?.[term]:diag?.studentizado_externo;
          return {o,x:i+1,y,flag:Math.abs(y)>threshold};
        }).filter(p=>Number.isFinite(p.y)).sort((a,b)=>Math.abs(b.y)-Math.abs(a.y));
        q("foot").textContent="Linhas em ±"+fmt(threshold)+" ("+["2√(p/n), com intercepto","2/√n","2"][mode-8]+"). Triagem exploratória, sem enquadramento normativo. Confira a fonte e a especificação antes de decidir.";
        if(ps.length!==data.length)q("foot").textContent+=" Indisponível para "+(data.length-ps.length)+" imóvel(is). Verifique graus de liberdade, perda de posto ou variância residual próxima de zero após retirada.";
        if(!ps.length){note("Diagnóstico indisponível","Não há valores válidos neste ajuste.");return}
        ps.forEach((p,i)=>option(sel,"#"+p.o.id+" · "+fmt(p.y),i));
        q("key").textContent="Horizontal · ordem na amostra / Vertical · "+label+" (adimensional). Laranja indica valores fora das linhas.";
        q("detail").innerHTML='<output class="read" aria-live="polite"></output>';
        const count=ps.filter(p=>p.flag).length;
        const focus=chart(ps,mode,0,i=>{
          const p=ps[i];sel.selectedIndex=i;
          const what=mode===8?"ajuste no próprio imóvel":mode===9?"coeficiente de "+m.nomes[term]:"valor observado";
          const against=(p.y===0?"ao ":"do ")+(mode===10?"previsto sem a linha":"obtido sem a linha");
          const direction=p.y>0?"acima":p.y<0?"abaixo":"igual";
          note("#"+p.o.id+" · "+label+" "+fmt(p.y),count+" de "+ps.length+" acima do limite em módulo. O "+what+" fica "+direction+" "+against+".");
          q("read").textContent=describe(p.o.id)+" · "+["Mede a mudança padronizada na previsão desta linha.","Compara o coeficiente completo e o recalculado sem este imóvel.","Compara o resíduo com o erro estimado sem esta linha."][mode-8];
        },false,threshold);
        sel.onchange=()=>focus(sel.selectedIndex);
      }
      renderInfluence();return;
    }
    if(mode>=3){
      const specs=[
        ["Observado","Ajustado",o=>o.y,o=>o.ajustado,"A diagonal representa ajuste exato. Verifique desvios nos extremos e compare com a previsão por retirada."],
        ["Ajustado","Resíduo",o=>o.ajustado,o=>o.y-o.ajustado,"Busque curvatura ou dispersão crescente em torno do zero. Confira a especificação antes de alterar variáveis."],
        ["Ajustado","√|studentizado interno|",o=>o.ajustado,o=>Math.sqrt(Math.abs(o.padronizado)),"Uma tendência crescente merece investigação da variância. A figura isolada não confirma heterocedasticidade."],
        ["Ordem na amostra","Distância de Cook",(_,i)=>i+1,o=>o.cook,"A linha em 4/n é uma referência de triagem. Confira a origem dos dados e simule a retirada antes de decidir."],
        ["Ordem na amostra","Alavancagem",(_,i)=>i+1,o=>o.alavancagem,"Perfis raros podem ter alta alavancagem. Compare os atributos com os demais imóveis. A linha indica 2p/n."]
      ];
      const [xname,yname,x,y,guide]=specs[mode-3];
      const ps=data.map((o,i)=>({o,x:x(o,i),y:y(o,i),flag:mode===6?o.cook>4/m.n:mode===7?o.alavancagem>2*(m.k+1)/m.n:Math.abs(o.padronizado)>2}));
      if(!ps.length||ps.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||([5,6].includes(mode)&&p.o.alavancagem>=1-1e-10))){
        note("Diagnóstico indisponível","Confira dados ausentes e alavancagem unitária.");return;
      }
      const sel=select("Selecionar comparável");
      ps.forEach(({o},i)=>option(sel,"#"+o.id,i));
      q("key").textContent="Horizontal · "+xname+" / Vertical · "+yname+" · "+scale;
      q("foot").textContent=guide+" Laranja indica "+(mode>=6?"valor acima da linha de referência.":"|resíduo studentizado interno| > 2.");
      q("detail").innerHTML='<output class="read"></output>';
      const focus=chart(ps,mode,0,i=>{
        const p=ps[i];sel.selectedIndex=i;
        note("#"+p.o.id+" · "+yname+" "+fmt(p.y),xname+" "+fmt(p.x)+" · "+ps.filter(pt=>pt.flag).length+" de "+ps.length+" para conferir pela triagem.");
        q("read").textContent=describe(p.o.id);
      });
      sel.onchange=()=>focus(sel.selectedIndex);return;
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
