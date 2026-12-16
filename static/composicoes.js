/* Composições próprias e adaptadas do Orça (P04.c).
   O cálculo oficial é feito no servidor (/api/orca/composicao), em decimal exato.
   A referência SINAPI aceita na linha nunca é sobrescrita: a composição própria fica guardada à parte
   e só passa a valer no Excel e no PDF quando o engenheiro a vincula a um serviço. */
(function () {
  "use strict";
  const TIPOS = [
    ["material", "Material"],
    ["mao de obra", "Mão de obra"],
    ["equipamento", "Equipamento"],
    ["encargo", "Encargo"],
    ["auxiliar", "Composição auxiliar"],
    ["servico", "Serviço terceirizado"],
    ["outro", "Outro"],
  ];
  const brl = (x) =>
    x == null
      ? "—"
      : "R$ " +
        Number(x).toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
  const txt = (x) => (x == null ? "" : String(x).replace(".", ","));
  const uid = () => "cp" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* Funções puras, testadas em tests/composicoes.test.cjs */
  function entradaDoFormulario(f, linhas, base) {
    const itens = linhas.map((r) => ({
      tipo: r.tipo,
      codigo: r.codigo.trim(),
      descricao: r.descricao.trim(),
      unidade: r.unidade.trim(),
      coeficiente: r.coeficiente.trim().replace(/\./g, "").replace(",", ".") || null,
      custo_unitario: r.custo.trim() === "" ? null : r.custo.trim().replace(/\./g, "").replace(",", "."),
      fonte: r.fonte.trim(),
    }));
    const e = {
      origem: base ? "adaptada" : "propria",
      codigo: f.codigo.trim(),
      descricao: f.descricao.trim(),
      unidade: f.unidade.trim(),
      justificativa: f.justificativa.trim(),
      regra: f.regra || "truncar_parcela",
      itens,
    };
    if (base) e.base = base;
    return e;
  }
  // Coeficientes e custos com ponto decimal do SINAPI viram texto com vírgula, sem perder casas.
  function linhasDaBase(base) {
    return base.itens.map((i) => ({
      tipo: i.tipo,
      codigo: i.codigo || "",
      descricao: i.descricao,
      unidade: i.unidade,
      coeficiente: txt(i.coeficiente),
      custo: txt(i.custo_unitario),
      fonte: i.fonte || "",
    }));
  }
  // Monta o que vai ao Excel e ao PDF: só composições vinculadas, com o índice usado pelo servidor.
  function paraExportacao(lines, lista) {
    const usadas = [],
      pos = new Map();
    const servicos = lines.map((l) => {
      const c = l.composicao && lista.find((x) => x.id === l.composicao);
      if (!c?.resultado) return null;
      if (!pos.has(c.id)) {
        pos.set(c.id, usadas.length);
        usadas.push(c.entrada);
      }
      return {
        composicao: pos.get(c.id),
        custo_unitario: c.resultado.incompleta ? null : c.resultado.custo_unitario,
        codigo: c.entrada.codigo || "CP-" + (pos.get(c.id) + 1),
      };
    });
    return { servicos, composicoes: usadas };
  }
  const api = { entradaDoFormulario, linhasDaBase, paraExportacao };
  if (typeof module !== "undefined") module.exports = api;
  if (typeof window === "undefined" || typeof document === "undefined") return;
  window.composicoesOrca = api;

  window.composicoesProprias = (root, b, save) => {
    if (!b.lines?.length) return;
    const esc = window.IE?.u?.esc || ((s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"));
    const lista = (b.composicoes ??= []);
    const box = document.createElement("section");
    box.id = "composicoes-proprias";
    root.append(box);
    const aceitos = [...new Set(b.lines.map((l) => l.accepted).filter(Boolean))];
    box.innerHTML =
      '<details><summary>Composições próprias e adaptadas</summary>' +
      '<p class="nota">Use quando o serviço não existe no SINAPI (<b>própria</b>) ou quando a composição publicada não representa a obra (<b>adaptada</b>: troca de coeficiente, inclusão ou exclusão de item). ' +
      "A justificativa técnica é obrigatória e vai para o PDF, junto com a lista de alterações e a origem de cada preço. Custo em branco não vira zero: a composição fica incompleta.</p>" +
      '<div class="cp-acoes"><button type="button" id="cp-nova">Nova composição própria</button> ' +
      (aceitos.length && b.caixa?.hash
        ? '<label>Adaptar a partir de <select id="cp-base">' +
          aceitos.map((c) => "<option>" + esc(c) + "</option>").join("") +
          '</select></label> <button type="button" id="cp-adaptar">Carregar itens do SINAPI</button>'
        : "<span>Para adaptar, consulte a CAIXA e confirme serviços no Orça.</span>") +
      '</div><p role="status" id="cp-msg"></p><div id="cp-lista"></div><div id="cp-editor"></div></details>';
    const $ = (s) => box.querySelector(s),
      msg = $("#cp-msg");

    function renderLista() {
      const el = $("#cp-lista");
      el.innerHTML = lista.length
        ? "<h4>Composições deste orçamento</h4>"
        : "<p>Nenhuma composição própria ainda.</p>";
      lista.forEach((c) => {
        const r = c.resultado,
          usos = b.lines.filter((l) => l.composicao === c.id).length;
        const p = document.createElement("div");
        p.className = "cp-item";
        p.innerHTML =
          "<p><b>" + esc(c.entrada.codigo || "sem código") + " · " + esc(c.entrada.descricao) + "</b> (" + esc(c.entrada.unidade) + ") · " +
          (c.entrada.origem === "adaptada" ? "adaptada de " + esc(c.entrada.base.codigo) : "própria") +
          " · " + (r ? (r.incompleta ? "<b>incompleta</b>" : brl(r.custo_unitario)) : "não calculada") +
          " · em " + usos + " serviço(s)</p>" +
          '<label>Serviço <select class="cp-serv">' +
          b.lines.map((l, i) => '<option value="' + i + '">' + (i + 1) + " · " + esc(l.desc) + " (" + esc(l.unit) + ")" + (l.composicao === c.id ? " ✓" : "") + "</option>").join("") +
          '</select></label> <button type="button" class="cp-vincular">Usar nesse serviço</button> <button type="button" class="cp-desvincular">Desvincular</button> <button type="button" class="cp-editar">Editar</button> <button type="button" class="cp-remover">Remover</button>';
        const sel = p.querySelector(".cp-serv");
        p.querySelector(".cp-vincular").onclick = () => {
          const l = b.lines[sel.value];
          if (c.entrada.unidade.toLowerCase() !== String(l.unit || "").toLowerCase() &&
              !confirm("A unidade da composição (" + c.entrada.unidade + ") difere da do serviço (" + l.unit + "). Vincular mesmo assim?"))
            return;
          l.composicao = c.id;
          save();
          msg.textContent = "Vinculada ao serviço " + (Number(sel.value) + 1) + ". O Excel e o PDF passam a usar o custo da composição.";
          renderLista();
        };
        p.querySelector(".cp-desvincular").onclick = () => {
          const l = b.lines[sel.value];
          if (l.composicao === c.id) delete l.composicao;
          save();
          renderLista();
        };
        p.querySelector(".cp-editar").onclick = () => editor(c);
        p.querySelector(".cp-remover").onclick = () => {
          if (usos && !confirm("Ela está em " + usos + " serviço(s). Remover e desvincular?")) return;
          b.lines.forEach((l) => l.composicao === c.id && delete l.composicao);
          lista.splice(lista.indexOf(c), 1);
          save();
          renderLista();
        };
        el.append(p);
      });
    }

    function editor(atual, base) {
      const ed = $("#cp-editor"),
        e = atual?.entrada || {};
      base = base || e.base || null;
      let linhas = atual ? linhasDaBase(e) : base ? linhasDaBase(base) : [];
      if (!linhas.length) linhas.push({ tipo: "mao de obra", codigo: "", descricao: "", unidade: "H", coeficiente: "", custo: "", fonte: "" });
      ed.innerHTML =
        "<h4>" + (base ? "Adaptar SINAPI " + esc(base.codigo) + " · " + esc(base.descricao) : "Composição própria") + "</h4>" +
        (base ? "<p>Custo publicado " + brl(base.custo_publicado) + " · " + esc(base.competencia) + " " + esc(base.uf) + " " + esc(base.regime) + ". Altere só o necessário: cada mudança será listada no PDF.</p>" : "") +
        '<form class="cp-form"><div class="grid2"><label class="f">Código interno<input name="codigo" maxlength="40" value="' + esc(e.codigo || (base ? base.codigo + "-ADAPT" : "")) + '"></label>' +
        '<label class="f">Unidade<input name="unidade" required maxlength="12" value="' + esc(e.unidade || base?.unidade || "") + '"></label></div>' +
        '<label class="f">Descrição<input name="descricao" required maxlength="300" value="' + esc(e.descricao || base?.descricao || "") + '"></label>' +
        '<label class="f">Justificativa técnica <small>(por que a referência publicada não serve e de onde vêm coeficientes e preços)</small><textarea name="justificativa" required minlength="20" rows="3">' + esc(e.justificativa || "") + "</textarea></label>" +
        '<label class="f">Arredondamento<select name="regra"><option value="truncar_parcela">Truncar cada parcela a centavos (mesma regra do SINAPI)</option><option value="sem_arredondar">Sem arredondar parcelas</option></select></label>' +
        '<div class="cp-tabela" role="group" aria-label="Itens da composição"></div><button type="button" class="cp-mais">Adicionar item</button> ' +
        '<button>Calcular e salvar</button> <button type="button" class="cp-fechar">Fechar</button><p role="alert"></p><div class="cp-res"></div></form>';
      const f = ed.querySelector("form");
      f.elements.regra.value = e.regra || "truncar_parcela";
      const tab = ed.querySelector(".cp-tabela");
      function desenha() {
        tab.innerHTML = "";
        linhas.forEach((r, i) => {
          const d = document.createElement("div");
          d.className = "cp-linha";
          d.innerHTML =
            '<select aria-label="Tipo">' + TIPOS.map(([v, t]) => '<option value="' + v + '"' + (v === r.tipo ? " selected" : "") + ">" + t + "</option>").join("") + "</select>" +
            ["codigo:Código:8", "descricao:Descrição:30", "unidade:Und:4", "coeficiente:Coeficiente:8", "custo:Custo unit. (R$)", "fonte:Fonte do custo:16"]
              .map((k) => { const [n, t] = k.split(":"); return '<input aria-label="' + t + '" placeholder="' + t + '" data-k="' + n + '" value="' + esc(r[n]) + '"' + (n === "coeficiente" || n === "custo" ? ' inputmode="decimal"' : "") + ">"; })
              .join("") + '<button type="button" aria-label="Remover item">×</button>';
          d.querySelector("select").onchange = (ev) => (r.tipo = ev.target.value);
          d.querySelectorAll("input").forEach((inp) => (inp.oninput = () => (r[inp.dataset.k] = inp.value)));
          d.querySelector("button").onclick = () => { linhas.splice(i, 1); desenha(); };
          tab.append(d);
        });
      }
      desenha();
      ed.querySelector(".cp-mais").onclick = () => {
        linhas.push({ tipo: "material", codigo: "", descricao: "", unidade: "", coeficiente: "", custo: "", fonte: "" });
        desenha();
      };
      ed.querySelector(".cp-fechar").onclick = () => (ed.innerHTML = "");
      f.onsubmit = async (ev) => {
        ev.preventDefault();
        const alerta = f.querySelector("[role=alert]"),
          btn = f.querySelector("button:not([type])");
        alerta.textContent = "";
        btn.disabled = true;
        try {
          const entrada = entradaDoFormulario(Object.fromEntries(new FormData(f)), linhas, base);
          const res = await fetch("/api/orca/composicao", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(entrada),
          });
          const r = await res.json();
          if (!res.ok) throw Error(r.erro || "Revise a composição.");
          const alvo = atual || { id: uid() };
          Object.assign(alvo, { entrada, resultado: r, calculada: new Date().toISOString() });
          if (!atual) lista.push(alvo);
          atual = alvo;
          save();
          const rot = { incluido: "Incluído", excluido: "Excluído", coeficiente: "Coeficiente", custo: "Custo" };
          f.querySelector(".cp-res").innerHTML =
            "<p><b>Custo unitário: " + (r.incompleta ? "incompleta (" + esc(r.sem_custo.join(", ")) + " sem custo)" : brl(r.custo_unitario)) + "</b>" +
            (r.variacao_pct != null ? " · " + r.variacao_pct.toFixed(2).replace(".", ",") + " % frente à original recalculada" : "") + "</p>" +
            (r.alteracoes?.length ? "<p>Alterações: " + r.alteracoes.map((a) => esc(rot[a.tipo] + " " + a.item + (a.antes != null && a.depois != null ? " (" + a.antes + " → " + a.depois + ")" : ""))).join("; ") + "</p>" : "") +
            r.avisos.map((a) => '<p class="aviso">' + esc(a) + "</p>").join("") +
            "<p><small>Assinatura " + r.assinatura.slice(0, 16) + "… · Vincule a um serviço na lista acima.</small></p>";
          renderLista();
        } catch (err) {
          alerta.textContent = err.message;
        } finally {
          btn.disabled = false;
        }
      };
      ed.scrollIntoView?.({ block: "nearest" });
    }

    $("#cp-nova").onclick = () => editor(null, null);
    const ad = $("#cp-adaptar");
    if (ad)
      ad.onclick = async () => {
        ad.disabled = true;
        msg.textContent = "Lendo a composição analítica da mesma versão do SINAPI…";
        try {
          const base = await window.sinapiBaseComposicao(b, $("#cp-base").value);
          msg.textContent = base.itens.length + " itens carregados.";
          editor(null, base);
        } catch (err) {
          msg.textContent = err.message;
        } finally {
          ad.disabled = false;
        }
      };
    renderLista();
  };
})();
