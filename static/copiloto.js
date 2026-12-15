/* Recomendações descritivas locais. Nenhuma escrita na amostra. */
(function (IE) {
  "use strict";
  const {num,esc,nf2} = IE.u;
  function distribution(rows,key) {
    const counts = new Map();
    for (const row of rows) {
      const label = String(key(row) || "").trim().toLocaleLowerCase("pt-BR");
      if (label) counts.set(label,(counts.get(label)||0)+1);
    }
    const ranked = [...counts].sort((a,b)=>b[1]-a[1]);
    const n = ranked.reduce((total,pair)=>total+pair[1],0);
    return n ? ranked.length+" grupo(s). Maior grupo · "+esc(ranked[0][0])+" ("+ranked[0][1]+" de "+n+"). Sem informação · "+(rows.length-n) : "Sem informação";
  }
  IE.copiloto = function (project) {
    const work=project.oficina, budget=work?.budget;
    let advice="";
    if(budget?.lines?.length){
      const pending=budget.lines.filter(l=>!l.accepted);
      const missing=pending.filter(l=>!l.options?.some(o=>o.price));
      advice+='<p><b>Orça · '+pending.length+' de '+budget.lines.length+' pendentes</b> · '+missing.length+' sem candidato com preço. '+
        (pending.length?'O subtotal confirmado não cobre o escopo. Corrija as especificações ou consulte outro recorte antes de usar o custo.':'Confira área equivalente, encargos e exclusões antes de transferir.')+
        ' <a href="#orca">Revisar serviços</a> · '+esc(budget.uf)+' '+esc(budget.month)+' · fonte informada pelo usuário, sem autenticação automática.</p>';
    }
    if(work?.reports?.length){
      advice+='<p><b>Inspeção · '+work.reports.length+' registro(s)</b> · As hipóteses ainda exigem investigação. Confronte cada reparo com a depreciação adotada para evitar dupla dedução. <a href="#diagnostico">Conferir evidências</a></p>';
    }
    const rows = project.amostras.filter(a=>a.usar);
    const lines = [];
    const av = project.avaliando || {};
    for (const [field,label,unit] of [["area_privativa","Área privativa"," m²"],["vagas","Vagas",""],["quartos","Quartos",""],["idade","Idade"," anos"]]) {
      const valid = x=>x!==null && Number.isFinite(x) && (field==="area_privativa"?x>0:x>=0);
      const values = rows.map(a=>num(a[field])).filter(valid).sort((a,b)=>a-b);
      const target = num(av[field]);
      if (!values.length) {
        if (valid(target)) lines.push(label+" · nenhum registro válido para comparar com "+nf2.format(target)+unit+".");
        continue;
      }
      const lo = values[0], hi = values[values.length-1];
      const span = label+" · "+nf2.format(lo)+" a "+nf2.format(hi)+unit+" em "+values.length+" registros. ";
      if (valid(target) && (target<lo || target>hi)) lines.push(span+"Avaliando fora dessa faixa. Pesquise imóveis próximos de "+nf2.format(target)+unit+" antes de extrapolar.");
      else if (lo===hi) lines.push(span+"Sem variação. Este atributo não permite estimar um efeito separado do intercepto.");
      else lines.push(span+(valid(target)?"Avaliando dentro da faixa individual.":"Preencha o atributo do avaliando para comparar."));
    }
    const incomplete = rows.filter(a=>IE.faltas(a).length);
    const invalid = rows.filter(a=>!(num(a.area_privativa)>0 && num(a.valor_total)>0));
    const dup = rows.filter(a=>a._dup!=null);
    const flags = [ [invalid,"Área ou preço ausente ou não positivo"], [dup,"Possível duplicidade na base"], [incomplete,"Ficha incompleta"] ];
    return '<section class="card audit-ols" id="copiloto"><h3>ObraMatch Copiloto · Cobertura da amostra</h3>'+advice+'<p>'+rows.length+' de '+project.amostras.length+' marcados para análise. O modelo ainda pode descartar linhas sem valores válidos.</p>'+
      (rows.length?flags.filter(([list])=>list.length).map(([list,title])=>'<p>'+title+' · '+list.length+'. Confira '+list.slice(0,5).map(a=>'#'+esc(String(a.id))).join(', ')+(list.length>5?' e outros':'')+'.</p>').join('')+
      lines.map(s=>'<p>'+s+'</p>').join('')+
      '<details><summary>Concentração e origem</summary>'+
      [["Fontes",a=>a.fonte],["Natureza declarada",a=>a.natureza],["Bairros",a=>a.bairro],["Mês de coleta",a=>/^\d{4}-\d{2}/.test(a.data_coleta)?a.data_coleta.slice(0,7):""]].map(([label,fn])=>'<p>'+label+' · '+distribution(rows,fn)+'</p>').join('')+
      '<p>Confira se anúncios repetidos ou uma única fonte dominam a pesquisa. Uma oferta pode divergir do preço transacionado. As faixas individuais não demonstram representatividade conjunta.</p></details>':'<a href="#base">Selecione imóveis na base para iniciar.</a>')+'</section>';
  };
})(window.IE);
