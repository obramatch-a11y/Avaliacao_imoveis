(() => {
  const IE=window.IE;
  const clean=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  IE.registrar("licitacoes","Licitações · PNCP",async view=>{
    view.innerHTML=`<div class="page oficina pncp">
      <a href="#projetos">← Projetos</a>
      <h1>Licitações públicas</h1>
      <p>Consulte os órgãos da amostra do PNCP ou veja quais composições SINAPI aparecem mais nas planilhas.</p>
      <div class="pn-body" role="status">Carregando a amostra…</div>
      <details><summary>De onde vêm esses dados?</summary>
      <p>O coletor lê anexos de contratações públicas e procura referências ao SINAPI. Conta cada contratação uma vez por código. O Orça usa a frequência como ajuda para ordenar sugestões.</p>
      <p>A amostra é parcial e pode incluir processos encerrados. O histórico mantém as contagens por código separadas dos registros dos órgãos. Para conferir um edital, use o número de controle no Portal Nacional de Contratações Públicas.</p></details>
    </div>`;
    const box=view.querySelector(".pn-body");
    try {
      const res=await fetch("/api/pncp/painel");
      if(!res.ok) throw Error();
      const data=await res.json(), rows=data.compras, services=data.servicos;
      if(!box.isConnected)return;
      box.removeAttribute("role");
      box.innerHTML=`<div class="study-banner"><strong></strong><p></p></div>
        <div class="learning-nav"><button>Órgãos e CNPJ</button><button>Serviços SINAPI</button></div>
        <div class="pn-filters"><label>UF<select><option value="">Brasil</option></select></label>
        <label><span></span><input type="search"></label></div>
        <p class="pn-info"></p><strong role="status"></strong><section></section><button class="more">Mostrar mais</button>`;
      const q=s=>box.querySelector(s), uf=q("select"), search=q("input"), list=q("section");
      q(".study-banner strong").textContent=rows.length+" contratações · "+services.length+" códigos SINAPI";
      q(".study-banner p").textContent="Amostra nacional · "+(data.catalogo||"SINAPI")+(data.atualizado?" · Atualizada em "+new Date(data.atualizado).toLocaleDateString("pt-BR",{timeZone:"America/Recife"}):"");
      for(const u of [...new Set(rows.map(r=>r.uf))].sort())uf.add(new Option(u,u));
      let byCode=false,limit=15;
      function render(reset=true){
        if(reset)limit=15;
        const term=clean(search.value),digits=term.replace(/\D/g,"");
        const count=r=>uf.value?r.ufs[uf.value]||0:r.total;
        const matches=byCode?services.filter(r=>count(r)>0&&term.split(/\s+/).every(t=>clean(r.codigo+" "+r.nome).includes(t)))
          .sort((a,b)=>count(b)-count(a)||a.codigo.localeCompare(b.codigo)):
          rows.filter(r=>(!uf.value||r.uf===uf.value)&&(!term||clean(r.controle).includes(term)||
            (digits&&!/[a-z]/.test(term)&&r.cnpj.includes(digits)))).sort((a,b)=>b.mes.localeCompare(a.mes));
        q("[role=status]").textContent=matches.length?matches.length+" "+(byCode?"serviços":"contratações")+" na seleção":"Nenhum resultado nesta amostra. Confira a UF ou limpe a busca.";
        list.replaceChildren();
        for(const r of matches.slice(0,limit)){
          const item=document.createElement("article"),head=document.createElement("strong"),note=document.createElement("div");
          head.textContent=byCode?r.codigo+" · "+count(r)+" contratação(ões)":r.uf+" · "+r.mes+" · "+r.quantidade+" códigos SINAPI";
          note.textContent=byCode?r.nome+" · "+r.unidade:"CNPJ "+(r.cnpj||"indisponível")+" · Controle "+r.controle;
          item.append(head,note);list.append(item);
        }
        q(".more").hidden=limit>=matches.length;
      }
      q(".more").onclick=()=>{limit+=15;render(false)};
      search.oninput=uf.onchange=()=>render();
      const tabs=box.querySelectorAll(".learning-nav button");
      tabs.forEach((btn,i)=>btn.onclick=()=>{
        byCode=!!i;
        tabs.forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
        q("label span").textContent=byCode?"Código ou descrição do serviço":"CNPJ do órgão ou número de controle";
        q(".pn-info").textContent=byCode?"Frequência por contratação na UF selecionada. Não representa preços.":"O CNPJ identifica o órgão contratante. A lista não identifica empresas vencedoras.";
        search.value="";render();
      });
      tabs[0].click();
    } catch {
      box.innerHTML='<p>A amostra está indisponível no momento.</p><button>Tentar novamente</button>';
      box.querySelector("button").onclick=()=>IE.render();
    }
  });
})();
