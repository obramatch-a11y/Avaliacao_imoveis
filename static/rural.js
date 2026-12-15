// Entradas locais por projeto. Resultados recalculados pelo motor do servidor.
window.painelRural = (root, projeto) => {
  const painel = document.createElement("details");
  painel.className = "card";
  painel.id = "rural";
  painel.innerHTML = `<summary><b>Imóveis rurais · valor e amostra</b></summary>
    <p class="note">Conferência parcial conforme o motor da NBR 14653-3:2019. Documente os valores na mesma data e evite contabilizar uma parcela duas vezes.</p>
    <label class="f">Calcular<select id="modoRural"><option value="vti">Valor total do imóvel (VTI)</option>
    <option value="vtn">Valor da terra nua (VTN)</option><option value="amostra">Quantidade de dados na regressão</option></select></label>
    <p class="note" id="regraRural"></p><form><div class="grid2"></div><button>Conferir cálculo rural</button></form>
    <p role="status" aria-live="polite"></p>`;
  root.append(painel);
  const estado = projeto.ruralV1 ??= {};
  const modo = painel.querySelector("select"), form = painel.querySelector("form");
  const saida = painel.querySelector('[role="status"]');
  let revisao = 0;
  if (["vtn","vti","amostra"].includes(estado.modo)) modo.value = estado.modo;
  function montar() {
    revisao++;
    saida.textContent = "";
    const amostra = modo.value === "amostra", total = modo.value === "vti";
    painel.querySelector("#regraRural").textContent = amostra ?
      "Tabela 2, item 2 e Anexo A.2. Apenas a contagem global é verificada. Confira as categorias e demais critérios separadamente." :
      (total ? "VTI = VTN + VBR + VBNR + AA − PA" : "VTN = VTI − VBR − VBNR − AA + PA") +
      " · Item 8.4. Valores em reais. Informe zero apenas para parcelas comprovadamente nulas.";
    const campos = amostra ? {n:"Dados efetivos (n)", k:"Variáveis independentes (k)"} :
      {base:total?"Terra nua (VTN)":"Imóvel completo (VTI)",vbr:"Benfeitorias reprodutivas (VBR)",
       vbnr:"Benfeitorias não reprodutivas (VBNR)",aa:"Ativo ambiental (AA)",pa:"Passivo ambiental (PA)"};
    const grid = form.querySelector("div");
    grid.replaceChildren();
    for (const [name, titulo] of Object.entries(campos)) {
      const chave = name === "base" ? "base_" + modo.value : name;
      const label = document.createElement("label"), input = document.createElement("input");
      label.className = "f";
      label.textContent = titulo;
      Object.assign(input,{name,type:"number",required:true,min:amostra?"1":"0",step:amostra?"1":"any",value:estado[chave]??""});
      input.oninput = () => {
        revisao++;
        saida.textContent = "";
        estado[chave] = input.value;
        IE.salvar(true);
      };
      label.append(input);
      grid.append(label);
    }
  }
  modo.onchange = () => { estado.modo = modo.value; montar(); IE.salvar(true); };
  form.onsubmit = async event => {
    event.preventDefault();
    const id = ++revisao, dados = {modo:modo.value};
    for (const campo of form.querySelectorAll("input")) dados[campo.name] = campo.valueAsNumber;
    saida.textContent = "Calculando…";
    try {
      const res = await fetch("/api/custos/rural",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(dados)});
      const r = await res.json();
      if (id !== revisao) return;
      if (!res.ok) throw Error(r.erro || "Confira os dados informados.");
      const texto = modo.value === "amostra" ?
        "Tabela 2, item 2 · " + (r.grau_item ? "grau " + r.grau_item : "sem grau") +
        ". " + (r.avisos.length ? "" : "Contagem global atendida. ") + "O grau global permanece em análise." :
        modo.value.toUpperCase() + " = " + r.valor.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
      saida.textContent = [texto,...r.avisos].join(" ");
    } catch (e) {
      if (id === revisao) saida.textContent = "Cálculo indisponível. " + e.message;
    }
  };
  montar();
};
