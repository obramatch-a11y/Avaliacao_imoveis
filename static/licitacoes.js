(() => {
  const IE=window.IE;
  const clean=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  IE.registrar("licitacoes","Serviços mais usados em obras públicas",async view=>{
    view.innerHTML=`<div class="page oficina pncp">
      ${IE.P?'<a href="#orca">← Orçamentos</a>':'<a href="#projetos">← Projetos</a>'}
      <h1>Serviços mais usados em obras públicas</h1>
      <p>Quando há vários códigos SINAPI parecidos, veja qual aparece mais em planilhas de obras públicas. Informe a quantidade da sua obra e envie para o orçamento. O preço vem da tabela da CAIXA.</p>
      <div class="pn-body" role="status">Carregando a amostra…</div>
      <details><summary>De onde vêm esses dados?</summary>
      <p>O coletor lê anexos de contratações públicas e procura referências ao SINAPI. Conta cada contratação uma vez por código. O Orça usa a frequência como ajuda para ordenar sugestões.</p>
      <p>A amostra é parcial e pode incluir processos encerrados. Registros mais antigos podem ter só a contagem de códigos até a coleta diária reler a lista no PNCP; a lista só é gravada quando reproduz a contagem guardada. Nas novas coletas, os códigos identificados ficam associados à contratação. Para conferir um edital, use o número de controle no Portal Nacional de Contratações Públicas.</p></details>
    </div>`;
    const box=view.querySelector(".pn-body");
    try {
      const res=await fetch("/api/pncp/painel");
      if(!res.ok) throw Error();
      const data=await res.json(), rows=data.compras, services=data.servicos;
      if(!box.isConnected)return;
      box.removeAttribute("role");
      box.innerHTML=`<div class="study-banner"><strong></strong><p></p></div>
        <div class="learning-nav"><button>Serviços SINAPI</button><button>De onde vieram</button></div>
        <div class="pn-filters"><label>UF<select><option value="">Brasil</option></select></label>
        <label><span></span><input type="search"></label></div>
        <p class="pn-info"></p><strong role="status"></strong><section></section><button class="more">Mostrar mais</button>`;
      const q=s=>box.querySelector(s), uf=q("select"), search=q("input"), list=q("section");
      q(".study-banner strong").textContent=rows.length+" contratações · "+services.length+" códigos SINAPI";
      q(".study-banner p").textContent="Amostra nacional · "+(data.catalogo||"SINAPI")+(data.atualizado?" · Atualizada em "+new Date(data.atualizado).toLocaleDateString("pt-BR",{timeZone:"America/Recife"}):"");
      for(const u of [...new Set(rows.map(r=>r.uf))].sort())uf.add(new Option(u,u));
      let byCode=false,limit=15,selected=null;
      function render(reset=true){
        if(reset)limit=15;
        const term=clean(search.value),digits=term.replace(/\D/g,"");
        const count=r=>uf.value?r.ufs[uf.value]||0:r.total;
        const matches=byCode?services.filter(r=>(!selected||selected.servicos.includes(r.codigo))&&count(r)>0&&term.split(/\s+/).every(t=>clean(r.codigo+" "+r.nome).includes(t)))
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
          if(byCode){
            const price=document.createElement("details");
            price.innerHTML=`<summary>Orçar este serviço</summary>
              <label>Quantidade da sua obra (${IE.u.esc(r.unidade)})<input inputmode="decimal" placeholder="Ex. 12,5"></label>
              <div class="pn-filters"><label>UF da obra<select class="state"></select></label>
              <label>Competência<input type="month"></label></div>
              <label>Encargos<select class="regime"><option value="SD">Sem desoneração</option><option value="CD">Com desoneração</option><option value="SE">Sem encargos sociais</option></select></label>
              <button class="quote">Consultar preço SINAPI</button><p role="status"></p><button hidden class="send"></button>`;
            const find=s=>price.querySelector(s), state=find(".state"),month=find("[type=month]"),regime=find(".regime");
            const project=IE.P,b=project?.oficina?.budget,qty=find("input"),send=find(".send"),quote=find(".quote"),status=find("p");
            for(const u of "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" "))state.add(new Option(u,u));
            state.value=b?.uf||uf.value||"PE";
            month.value=b?.month||data.catalogo?.match(/\d{4}-\d{2}/)?.[0]||"";
            regime.value=b?.caixa?.regime||"SD";
            send.textContent=project?"Adicionar ao Orça · "+project.nome:"Criar projeto e abrir no Orça";
            let revision=0;
            price.oninput=()=>{revision++;send.hidden=true;status.textContent=""};
            quote.onclick=async()=>{
              const version=++revision;
              send.hidden=true;
              const x=qty.value.trim().replace(".",",");
              if(!/^\d+(,\d+)?$/.test(x)||!(Number(x.replace(",","."))>0)||!month.value){
                status.textContent="Informe quantidade positiva sem milhar e a competência.";return;
              }
              quote.disabled=true;
              status.textContent="Consultando a tabela da CAIXA…";
              try{
                const {source,ref}=await window.precoPNCP(r,state.value,month.value,regime.value);
                if(revision!==version)return;
                const money=v=>v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
                status.textContent=ref.desc+" · "+money(ref.price)+"/"+ref.unit+" × "+x+" = "+money(ref.price*Number(x.replace(",",".")))+" sem BDI. Confira o escopo antes de confirmar no Orça. "+(source.notice||"");
                send.hidden=false;
                send.onclick=async()=>{
                  send.disabled=true;
                  try{await IE.orcarPNCP(r,x,source,ref,project)}
                  catch(err){status.textContent=err.message;send.disabled=false}
                };
              }catch(err){if(revision===version)status.textContent=err.message}
              finally{quote.disabled=false}
            };
            item.append(price);
          }else{
            if(r.servicos?.length){
              const show=document.createElement("button");
              show.textContent="Ver serviços deste edital";
              show.onclick=()=>{
                uf.value="";
                tabs[1].click();
                selected=r;
                q(".pn-info").textContent="Serviços identificados em "+r.controle+". A frequência é da amostra, não a quantidade da obra. ";
                const reset=document.createElement("button");
                reset.textContent="Ver todos os serviços";
                reset.onclick=()=>tabs[1].click();
                q(".pn-info").append(reset);render();
                q(".pn-info").scrollIntoView({block:"center"});
              };
              item.append(show);
            }else{
              const old=document.createElement("p");
              old.textContent="Registro antigo. Os códigos individuais não foram preservados.";
              item.append(old);
            }
            const copy=document.createElement("button"),portal=document.createElement("a");
            copy.textContent="Copiar número de controle";
            copy.onclick=async()=>{
              try{await navigator.clipboard.writeText(r.controle);copy.textContent="Número copiado"}
              catch{copy.textContent="Selecione o número acima para copiar"}
            };
            portal.href="https://pncp.gov.br/app/editais";portal.target="_blank";portal.rel="noopener";
            portal.textContent="Consultar editais no PNCP ↗";
            item.append(copy,document.createElement("br"),portal);
          }

        }
        q(".more").hidden=limit>=matches.length;
      }
      q(".more").onclick=()=>{limit+=15;render(false)};
      search.oninput=uf.onchange=()=>render();
      const tabs=[...box.querySelectorAll(".learning-nav button")].reverse();
      tabs.forEach((btn,i)=>btn.onclick=()=>{
        selected=null;byCode=!!i;
        tabs.forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
        q("label span").textContent=byCode?"Código ou descrição do serviço":"CNPJ do órgão ou número de controle";
        q(".pn-info").textContent=byCode?"A contagem indica uso nas planilhas da amostra. A UF da obra é escolhida na consulta de preço.":"O CNPJ identifica o órgão contratante. Confira o escopo e as quantidades nos documentos oficiais.";
        search.value="";render();
      });
      tabs[1].click();
    } catch {
      box.innerHTML='<p>A amostra está indisponível no momento.</p><button>Tentar novamente</button>';
      box.querySelector("button").onclick=()=>IE.render();
    }
  });
})();
