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
  IE.revisaoUrbana = function(root,R,P) {
    const nb=R.nbr14653_2;
    if(!nb || !root) return;
    function checks(list,name) {
      return list.map(label=>'<label style="display:block;padding:7px 0"><input type="checkbox" name="'+name+'"> '+label+'</label>').join("");
    }
    const key=JSON.stringify([R.matriz.assinatura,P.avaliando,R.modelo.nivel_confianca]);
    const last=(P.revisoesUrbanas||[]).slice(-1)[0];
    root.innerHTML='<h3>Conferência de fundamentação</h3><p>Regressão urbana · Tabelas 1 e 2 da Parte 2 (2011). Use somente no caso geral. Amostras homogêneas com modelo nulo exigem análise específica.</p>'+
      '<div class="grid2"><label class="f">1 · Caracterização do avaliando<select id="u1"><option value="">Pendente</option><option value="0">Insuficiente</option><option value="1">I · Situação paradigma</option><option value="2">II · Variáveis usadas</option><option value="3">III · Todas analisadas</option></select></label>'+
      '<label class="f">3 · Identificação dos comparáveis<select id="u3"><option value="">Pendente</option><option value="0">Insuficiente</option><option value="1">I · Dados e variáveis usados</option><option value="2">II · Todos os analisados</option><option value="3">III · Fotos e vistoria</option></select></label></div>'+
      '<small>Item 3, grau III · todos os dados e variáveis analisados, com fotografia e características verificadas no local pelo autor.</small><details><summary>Condições adicionais do grau III · 9.2.1.1</summary>'+checks(requirements,"iii")+'</details>'+
      '<details><summary>Revisão do laudo completo · Parte 1, seção 9 e Parte 2, 10.1</summary>'+checks(documents,"doc")+
      '<p>Se houver arbítrio, registre a influência omitida, a insuficiência dos dados e a justificativa do ajuste. Se ±15% forem insuficientes, o modelo não alcança a fundamentação mínima (8.2.1.5). O limite de arredondamento de 1% é independente (Parte 1, 6.8.1).</p></details>'+
      '<label class="f">Evidências e ressalvas<textarea id="evid" rows="3" placeholder="Páginas, fichas, fotos, fontes e justificativas"></textarea></label>'+
      '<div id="score" aria-live="polite"></div><button type="button" class="btn" id="record">Registrar revisão no projeto</button><p class="note" id="reviewStatus"></p>';
    const get=id=>root.querySelector("#"+id);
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
      get("score").innerHTML='<p><b>'+(state.pending?"Subtotal":"Soma")+' · '+state.total+' de 18 pontos</b> · '+docs.filter(Boolean).length+' de 8 grupos documentais revisados</p>'+
        '<p>Itens 1 a 6 · '+items.map(x=>x===null?"pendente":x).join(" / ")+'</p>'+
        state.gaps.map((g,i)=>'<p><b>'+levels[i]+' · '+[6,10,16][i]+' pontos</b> — '+(g.length?g.join(", "):"condições conferidas no painel, sujeitas à revisão profissional")+'</p>').join("")+
        '<p>Simulação parcial. Nenhum grau final atribuído. A precisão depende do IC de 80% e não soma pontos.</p>';
      return {key,items,flags,docs,evidence,total:state.total};
    }
    if(last && last.key===key){
      ["u1","u3"].forEach((id,i)=>get(id).value=last.items[i*2]??"");
      ["iii","doc"].forEach((name,j)=>root.querySelectorAll("[name="+name+"]").forEach((e,i)=>e.checked=(j?last.docs:last.flags)[i]));
      get("evid").value=last.evidence;
      get("reviewStatus").textContent="Último registro recuperado. Confira se as evidências permanecem válidas.";
    } else if(last) get("reviewStatus").textContent="Há uma revisão anterior com outros dados. Faça nova conferência.";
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
})(window.IE);
