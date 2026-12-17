(function (IE) {
  "use strict";
  const points = {III:3, II:2, I:1};
  const levels = ["I","II","III"];
  const requirements = [
    "Laudo completo", "Coerência com o mercado e elasticidades no ponto estimado documentadas",
    "Endereços completos e fontes dos comparáveis identificados", "Estimativa central adotada"
  ];
  const documents = [
    "Solicitante, objetivo e finalidade", "Caracterização, vistoria, documentos e limitações",
    "Diagnóstico de mercado, método e justificativa", "Dados, variáveis, codificação e memória de cálculo",
    "Preços observados versus estimados em gráfico", "Fundamentação e precisão tratadas separadamente",
    "Valor adotado, justificativa e data de referência", "Local, data, qualificação e assinatura do responsável"
  ];
  function assess(items, flags, evidence, blocked) {
    const total = items.reduce((sum,x)=>sum+(x||0),0);
    const pending = items.some(x=>x==null);
    const gaps = [6,10,16].map((threshold,index)=>{
      const issues=[];
      if(total<threshold) issues.push("faltam "+(threshold-total)+" pontos na soma atual");
      items.forEach((x,i)=>{
        const minimum = [0,2].includes(i)?Math.max(1,index):index+1;
        if(x==null) issues.push("item "+(i+1)+" pendente");
        else if(x<minimum) issues.push("item "+(i+1)+" abaixo de "+levels[minimum-1]);
      });
      if(index===2 && !flags.every(Boolean)) issues.push("rever requisitos de 9.2.1.1");
      if(!evidence) issues.push("indicar evidências");
      if(blocked) issues.push("rever condições da amostra e do ajuste");
      return issues;
    });
    return {total,pending,gaps};
  }
  function adoption(center, mode, amount, why="") {
    const issues = [];
    if (!Number.isFinite(center) || center <= 0)
      return {center:null, mode, issues:["Estimativa central positiva indisponível."]};
    const text = String(amount ?? "").trim();
    const value = mode === "central" ? center :
      /^\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(",",".")) : null;
    const limit = {central:0, arredondamento:0.01, arbitrio:0.15}[mode];
    if (!Number.isFinite(limit)) issues.push("Indique a forma de adoção.");
    if (!Number.isFinite(value) || value <= 0)
      return {center,mode,issues:[...issues,"Informe um valor positivo, sem separador de milhar."]};
    const delta = (value-center)/center;
    if (Math.abs(delta) > limit + 8*Number.EPSILON)
      issues.push(mode === "arbitrio" ? "Fora do campo de arbítrio. Reveja o modelo." : "Arredondamento acima de 1%.");
    if (mode === "arbitrio" && !why.trim()) issues.push("Justifique a influência omitida e o ajuste.");
    return {center,mode,value,delta,why:why.trim(),issues};
  }
  function published(range,low,high) {
    const input=[low,high].map(v=>String(v??"").trim());
    if (!input.some(Boolean)) return null;
    const checks=input.map((v,i)=>adoption(range?.[i],"arredondamento",v));
    const issues=checks.flatMap((c,i)=>c.issues.map(t=>(i?"Superior":"Inferior")+" · "+t));
    if(checks[0].value>checks[1].value) issues.push("Limites invertidos.");
    return {input,issues};
  }
  function admissible(decision, interval) {
    if (decision.issues.length || !Array.isArray(interval) || interval.length!==2 ||
        !interval.every(Number.isFinite) || interval[0]>decision.center || interval[1]<decision.center) return null;
    const {center,value,mode}=decision;
    const half=(interval[1]-interval[0])/2;
    const [low,high]=mode==="arbitrio"?[value-half,value+half]:interval;
    return [Math.max(low,center*0.85), Math.min(high,center*1.15)];
  }
  if (typeof module !== "undefined") {
    module.exports = {adoption, assess, admissible, published};
    return;
  }
  IE.revisaoUrbana = function(root,R,P) {
    const nb=R.nbr14653_2;
    if(!nb || !root) return;
    function checks(list,name) {
      return list.map(label=>'<label style="display:block;padding:7px 0"><input type="checkbox" name="'+name+'"> '+label+'</label>').join("");
    }
    const center=R.estimativa?.escala_original?.estimativa;
    const unit=R.unidade_y || R.matriz.dependente?.nome || "unidade do modelo";
    const key=JSON.stringify([R.matriz.assinatura,P.avaliando,R.modelo.nivel_confianca,P.data_ref,unit,center]);
    const last=(P.revisoesUrbanas||[]).slice(-1)[0];
    root.innerHTML='<h3>Conferência de fundamentação</h3><p>Regressão urbana · Tabelas 1 e 2 da Parte 2 (2011). Use somente no caso geral. Amostras homogêneas com modelo nulo exigem análise específica.</p>'+
      '<div class="grid2"><label class="f">1 · Caracterização do avaliando<select id="u1"><option value="">Pendente</option><option value="0">Insuficiente</option><option value="1">I · Situação paradigma</option><option value="2">II · Variáveis usadas</option><option value="3">III · Todas analisadas</option></select></label>'+
      '<label class="f">3 · Identificação dos comparáveis<select id="u3"><option value="">Pendente</option><option value="0">Insuficiente</option><option value="1">I · Dados e variáveis usados</option><option value="2">II · Todos os analisados</option><option value="3">III · Fotos e vistoria</option></select></label></div>'+
      '<small>Item 3, grau III · todos os dados e variáveis analisados, com fotografia e características verificadas no local pelo autor.</small><details><summary>Condições adicionais do grau III · 9.2.1.1</summary>'+checks(requirements,"iii")+'</details>'+
      '<details><summary>Revisão do laudo completo · Parte 1, seção 9 e Parte 2, 10.1</summary>'+checks(documents,"doc")+
      '<p>Se houver arbítrio, registre a influência omitida, a insuficiência dos dados e a justificativa do ajuste. Se ±15% forem insuficientes, o modelo não alcança a fundamentação mínima (8.2.1.5). O limite de arredondamento de 1% é independente (Parte 1, 6.8.1).</p></details>'+
      '<fieldset style="min-width:0"><legend>Valor adotado na unidade do modelo</legend><p id="central"></p>'+
      '<label class="f">Critério<select id="modoValor"><option value="">Pendente</option><option value="central">Estimativa central</option><option value="arredondamento">Arredondamento da estimativa</option><option value="arbitrio">Campo de arbítrio</option></select></label>'+
      '<label class="f">Valor adotado sem separador de milhar<input id="adotado" inputmode="decimal"></label>'+
      '<label class="f">Influência omitida, insuficiência dos dados e justificativa do ajuste<textarea id="juste"></textarea></label>'+
      '<p id="retornoValor" role="status"></p><label class="f">Avaliação intervalar solicitada<select id="intervalar"><option value="">Não solicitada</option><option value="ic">Valor de mercado · confiança de 80%</option><option value="ip">Preço · predição de 80%</option></select></label><p id="faixa"></p><div id="publicar" hidden><p>Confira o arredondamento dos dois limites em relação à faixa simulada. Opcional, sem separador de milhar.</p><label class="f">Inferior para publicação<input id="pubInf" inputmode="decimal"></label><label class="f">Superior para publicação<input id="pubSup" inputmode="decimal"></label><p id="checkPub" role="status"></p></div></fieldset>'+
      '<label class="f">Evidências e ressalvas<textarea id="evid" rows="3" placeholder="Páginas, fichas, fotos, fontes e justificativas"></textarea></label>'+
      '<div id="score" aria-live="polite"></div><button type="button" class="btn" id="record">Registrar revisão no projeto</button><p class="note" id="reviewStatus"></p>';
    const get=id=>root.querySelector("#"+id);
    const fmt=x=>x.toLocaleString("pt-BR",{maximumFractionDigits:6});
    get("central").textContent=Number.isFinite(center) ? "Estimativa central de "+fmt(center)+" "+unit+". Use essa mesma unidade na conferência." : "Sem estimativa central.";
    const read=name=>Array.from(root.querySelectorAll("[name="+name+"]"),e=>e.checked);
    const value=id=>get(id).value===""?null:Number(get(id).value);
    const automatic=g=>points[g]||0;
    if (nb.item4?.revisao_superior) {
      const warning=document.createElement("p");
      warning.className="warnbox";
      warning.textContent=nb.item4.motivo;
      root.prepend(warning);
    }
    function update(){
      const items=[value("u1"),automatic(nb.item2),value("u3"),nb.item4 && !nb.item4.revisao_superior ? automatic(nb.item4.grau):null,automatic(nb.item5),automatic(nb.item6)];
      const flags=read("iii"), docs=read("doc"), evidence=get("evid").value.trim();
      const state=assess(items,flags,evidence,nb.micronumerosidade_ni.length>0 || !R.estimativa || !nb.item4 || nb.item4.motivo);
      const mode=get("modoValor").value;
      get("adotado").disabled=!mode || mode==="central";
      get("juste").disabled=mode!=="arbitrio";
      const decision=adoption(center,mode,get("adotado").value,mode==="arbitrio"?get("juste").value:"");
      decision.interval=get("intervalar").value;
      const bounds=decision.interval==="ip"?R.estimativa?.ip80_original:R.estimativa?.ic80_original;
      decision.bounds=decision.interval?bounds:null;
      decision.range=decision.interval?admissible(decision,bounds):null;
      get("faixa").textContent=!decision.interval?"":decision.range?
        "Intervalo admissível simulado de "+decision.range.map(fmt).join(" a ")+" "+unit+
        ". Parte 2, A.10.1. "+(mode==="arbitrio"?"Amplitude estatística recentrada no valor arbitrado. ":"Limites estatísticos originais. ")+
        "Interseção com o campo de arbítrio da estimativa central, antes de arredondamentos.":
        "Intervalo indisponível. Confira o valor adotado e o domínio da transformação.";
      get("publicar").hidden=!decision.range;
      decision.publication=decision.range?published(decision.range,get("pubInf").value,get("pubSup").value):null;
      const pub=decision.publication;
      get("checkPub").textContent=pub?(pub.issues.join(" ")||"Os dois limites estão dentro da tolerância de 1%."):"";
      if(decision.interval && (!decision.range || pub?.issues.length))
        state.gaps.forEach(g=>g.push("rever intervalo solicitado"));
      if(mode==="arbitrio") state.gaps[2].push("o grau III exige adoção da tendência central");
      if(decision.issues.length) state.gaps.forEach(g=>g.push("rever valor adotado"));
      if(!docs.every(Boolean)) state.gaps[2].push("revisão documental incompleta");
      get("retornoValor").textContent=(Number.isFinite(decision.delta) ? "Variação de "+fmt(100*decision.delta)+"%. " : "")+
        (decision.issues.join(" ") || "Variação dentro do limite numérico. Confira a justificativa técnica.");
      get("score").innerHTML='<p><b>'+(state.pending?"Subtotal":"Soma")+' · '+state.total+' de 18 pontos</b> · '+docs.filter(Boolean).length+' de 8 grupos documentais revisados</p>'+
        '<p>Itens 1 a 6 · '+items.map(x=>x===null?"pendente":x).join(" / ")+'</p>'+
        state.gaps.map((g,i)=>'<p><b>'+levels[i]+' · '+[6,10,16][i]+' pontos</b> — '+(g.length?g.join(", "):"condições conferidas no painel, sujeitas à revisão profissional")+'</p>').join("")+
        '<p>Simulação parcial. Nenhum grau final atribuído. A precisão depende do IC de 80% e não soma pontos.</p>';
      return {key,items,flags,docs,evidence,total:state.total,decision,unit,gaps:state.gaps,reference:P.data_ref,signature:R.matriz.assinatura};
    }
    if(last && last.key===key){
      ["u1","u3"].forEach((id,i)=>get(id).value=last.items[i*2]??"");
      ["iii","doc"].forEach((name,j)=>root.querySelectorAll("[name="+name+"]").forEach((e,i)=>e.checked=(j?last.docs:last.flags)[i]));
      get("evid").value=last.evidence;
      [get("pubInf").value,get("pubSup").value]=last.decision?.publication?.input||["",""];
      get("intervalar").value=last.decision?.interval || "";
      get("modoValor").value=last.decision?.mode || "";
      get("adotado").value=last.decision?.mode==="central" ? "" : last.decision?.value ?? "";
      get("juste").value=last.decision?.why || "";
      get("reviewStatus").textContent="Último registro recuperado. Confira se as evidências permanecem válidas.";
    } else if(last) get("reviewStatus").textContent="Há uma revisão anterior com outros dados. Faça nova conferência.";
    const download=document.createElement("button");
    download.className="btn"; download.type="button"; download.textContent="Baixar conferência atual";
    get("record").after(download);
    download.onclick=()=>{
      const r=update(), d=r.decision;
      const lines=["CONFERÊNCIA URBANA · sem atribuição de grau final",P.nome,"Data de referência "+(r.reference||"pendente"),
        "Matriz "+r.signature,"Estimativa central "+(d.center??"ausente")+" "+unit,
        "Valor adotado "+(d.value??"pendente")+" "+unit,"Critério "+(d.mode||"pendente"),
        "Variação "+(Number.isFinite(d.delta)?fmt(100*d.delta)+"%":"pendente"),d.why||"",...d.issues,
        d.interval ? "Intervalo de referência "+d.interval.toUpperCase()+" 80% · "+(d.bounds?.join(" a ")||"pendente") : "Sem avaliação intervalar",
        d.interval ? "Faixa admissível simulada · "+(d.range?.join(" a ")||"pendente") : "",
        "Itens 1 a 6 · "+r.items.map(x=>x??"pendente").join(" / "),
        ...(d.publication?["Limites informados · "+d.publication.input.join(" a "),...d.publication.issues]:[]),
        ...r.gaps.map((g,i)=>levels[i]+" · "+(g.join(", ")||"conferir tecnicamente")),
        ...documents.map((x,i)=>(r.docs[i]?"[x] ":"[ ] ")+x),
        ...requirements.map((x,i)=>(r.flags[i]?"[x] ":"[ ] ")+x),r.evidence||"Sem evidências registradas"];
      const a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}));
      a.download="conferencia-urbana.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
    };
    root.oninput=()=>{update();get("reviewStatus").textContent="Alterações ainda não registradas."};
    get("record").onclick=()=>{
      if(IE.P!==P || !root.isConnected)return;
      const record=update();
      if(!record.evidence){get("reviewStatus").textContent="Indique a evidência ou explique a pendência.";return;}
      record.date=IE.u.agora();
      (P.revisoesUrbanas ||= []).push(record);
      P.historico_projeto.push({t:record.date,tipo:"revisão urbana",nota:R.matriz.assinatura+" · "+record.total+" pontos contabilizados, sem grau final"});
      IE.salvar(true,true);
      get("reviewStatus").textContent="Revisão adicionada ao projeto. Confira o indicador de salvamento.";
    };
    update();
  };
})(typeof window === "undefined" ? {} : window.IE);
