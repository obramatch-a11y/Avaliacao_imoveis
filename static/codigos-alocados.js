/* Variáveis qualitativas: escala de códigos alocados (uma coluna no modelo) e índice proxy por categoria.
   Nada aqui aplica código sozinho: a sugestão só preenche a tela e o avaliador confere, justifica e salva. */
(function (root) {
  "use strict";
  var MAX = 10;
  function mediana(v) { var s = v.slice().sort(function (a, b) { return a - b; }), m = s.length >> 1; return !s.length ? null : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  /* Divide valores em ordem crescente em k grupos contíguos, com a menor soma de quadrados (mesmo critério de app/simulacoes.py). */
  function agrupar(v, k) {
    var n = v.length, S = [0], Q = [0], d = [], corte = [], i, j, g;
    v.forEach(function (x, t) { S.push(S[t] + x); Q.push(Q[t] + x * x); });
    function sse(a, b) { var s = S[b] - S[a]; return Math.max(0, Q[b] - Q[a] - s * s / (b - a)); }
    for (g = 0; g <= k; g++) { d.push(new Array(n + 1).fill(Infinity)); corte.push(new Array(n + 1).fill(0)); }
    d[0][0] = 0;
    for (g = 1; g <= k; g++) for (j = g; j <= n; j++) for (i = g - 1; i < j; i++) { var c = d[g - 1][i] + sse(i, j); if (c < d[g][j]) { d[g][j] = c; corte[g][j] = i; } }
    var rot = new Array(n); j = n;
    for (g = k; g > 0; g--) { i = corte[g][j]; for (var t = i; t < j; t++) rot[t] = g; j = i; }
    return rot;
  }
  /* dados: [{cat, y}] → [{cat, n, med}] em ordem alfabética */
  function categorias(dados) {
    var g = new Map();
    dados.forEach(function (d) { if (d.cat == null || d.cat === "") return; var c = String(d.cat); if (!g.has(c)) g.set(c, { cat: c, n: 0, y: [] }); var o = g.get(c); o.n++; if (Number.isFinite(d.y)) o.y.push(d.y); });
    return Array.from(g.values()).map(function (o) { return { cat: o.cat, n: o.n, med: mediana(o.y) }; }).sort(function (a, b) { return a.cat.localeCompare(b.cat, "pt-BR", { numeric: true }); });
  }
  function sugerir(cats, k) {
    var c = cats.filter(function (x) { return x.med != null; }).sort(function (a, b) { return a.med - b.med || a.cat.localeCompare(b.cat); });
    if (!c.length) return {};
    var r = agrupar(c.map(function (x) { return x.med; }), Math.min(k, c.length)), m = {};
    c.forEach(function (x, i) { m[x.cat] = r[i]; });
    return m;
  }
  /* Devolve a mensagem do primeiro problema, ou "" */
  function conferir(cats, mapa, just, proxy) {
    var sem = cats.filter(function (c) { return !Number.isFinite(mapa[c.cat]) && !c.livre; });
    if (sem.length) return (proxy ? "Falta o índice de: " : "Falta o código de: ") + sem.slice(0, 5).map(function (c) { return c.cat; }).join(", ") + (sem.length > 5 ? " e mais " + (sem.length - 5) : "") + ".";
    if (!proxy && cats.some(function (c) { var x = mapa[c.cat]; return x !== undefined && (!Number.isInteger(x) || x < 1); })) return "Use códigos inteiros a partir de 1.";
    var usados = new Set(cats.filter(function (c) { return c.n > 0; }).map(function (c) { return mapa[c.cat]; }));
    if (usados.size < 2) return "Todas as categorias da amostra ficaram iguais. Use pelo menos dois " + (proxy ? "índices" : "códigos") + " diferentes.";
    if (!String(just || "").trim()) return proxy ? "Informe a fonte do índice." : "Escreva o critério da escala. Ele vai para o relatório.";
    return "";
  }
  var puro = { agrupar: agrupar, categorias: categorias, sugerir: sugerir, conferir: conferir };
  if (typeof module !== "undefined" && module.exports) { module.exports = puro; return; }

  var IE = root.IE, esc = IE.u.esc, num = IE.u.num;
  function lerAvaliando(v) { var A = IE.P.avaliando || {}, r = v.campo in A ? A[v.campo] : (A.extras || {})[v.campo]; return r == null || r === "" ? "" : String(r); }
  function lista(v) {
    var dep = IE.P.variaveis.find(function (x) { return x.papel === "dependente"; });
    return categorias(IE.P.amostras.filter(function (a) { return a.usar; }).map(function (a) { return { cat: IE.valor(a, v.campo), y: dep ? num(IE.valor(a, dep.campo)) : null }; }));
  }
  function temMapa(v) { return !!v.mapa && Object.keys(v.mapa).length > 0; }
  /* Qual escala falta para a variável entrar no modelo como UMA coluna: "ordinal", "proxy" ou null */
  function falta(v) {
    if (v.tipo === "ordinal") return temMapa(v) ? null : "ordinal";
    if (v.tipo === "nominal") return v.indicadorasEscolhidas || lista(v).length <= 2 ? null : "ordinal";
    if ((v.tipo === "proxy" || v.tipo === "geografica") && !(v.tipo === "proxy" && temMapa(v))) {
      var c = lista(v);
      if (c.length && c.every(function (x) { return !Number.isFinite(Number(x.cat)); })) return v.tipo === "proxy" ? "proxy" : "ordinal";
    }
    return null;
  }
  function resumo(v) {
    if (!temMapa(v)) return "sem escala";
    var x = Object.values(v.mapa), n = new Set(x).size;
    return v.tipo === "proxy" ? x.length + " índices" : n + (n === 1 ? " código" : " códigos") + " · " + x.length + " categorias";
  }
  /* op: {tipo:"ordinal"|"proxy", salvo(), indicadoras(), cancelado()} */
  function abrir(v, op) {
    var proxy = op.tipo === "proxy", P = IE.P, cats = lista(v), av = lerAvaliando(v), velho = v.mapa || {}, fechado = false;
    var tem = new Set(cats.map(function (c) { return c.cat; }));
    if (av && !tem.has(av)) { cats.push({ cat: av, n: 0, med: null, avaliando: true }); tem.add(av); }
    Object.keys(velho).forEach(function (k) { if (!tem.has(k)) cats.push({ cat: k, n: 0, med: null, livre: true }); });
    var naAmostra = cats.filter(function (c) { return c.n > 0; }).length;
    if (!naAmostra) { IE.u.toast("Preencha " + v.nome + " nas amostras marcadas em Usar antes de definir a escala.", true); if (op.cancelado) op.cancelado(); return; }
    var mapa = {};
    cats.forEach(function (c) {
      var x = Number(velho[c.cat]);
      if (velho[c.cat] != null && Number.isFinite(x) && (proxy || (Number.isInteger(x) && x >= 1 && x <= MAX))) mapa[c.cat] = x;
      else if (!proxy && /^[1-9]\d?$/.test(c.cat) && +c.cat <= MAX) mapa[c.cat] = +c.cat; /* já veio codificada na coleta */
    });
    var niveis = Math.max(Math.min(3, naAmostra), 2, ...(proxy ? [] : Object.values(mapa)));
    var textos = Object.assign({}, v.niveis || {});
    var d = document.createElement("dialog");
    d.className = "escala"; d.setAttribute("aria-labelledby", "escT");
    d.innerHTML = '<form><h3 id="escT">' + (proxy ? "Índice por categoria · " : "Códigos alocados · ") + esc(v.nome) + '</h3><p class="note">' +
      (proxy ? "Cada categoria recebe um índice publicado por outra fonte (ex.: renda média do bairro). Não use os preços desta amostra. A variável entra no modelo como uma coluna só."
        : "Dê um código a cada categoria: 1 para a que menos valoriza o imóvel, 2 para a seguinte, e assim por diante. Categorias parecidas recebem o mesmo código. A variável entra no modelo como uma coluna só.") + "</p>" +
      (proxy ? "" : '<div class="esc-ops"><label>Códigos na escala <select id="escN">' + Array.from({ length: MAX - 1 }, function (_, i) { return "<option>" + (i + 2) + "</option>"; }).join("") + '</select></label><button type="button" class="btn sm" id="escSug">Sugerir pelo preço</button></div><p class="note" id="escAv" hidden>Sugestão montada com o preço mediano das suas próprias amostras. Confira se faz sentido no mercado e troque o que discordar.</p>') +
      '<div class="esc-lista"></div>' +
      (proxy ? "" : '<details class="esc-niveis"><summary>O que significa cada código (vai para o relatório)</summary><div></div></details>') +
      '<label class="f">' + (proxy ? "Fonte do índice" : "Critério da escala") + '<textarea id="escJ" rows="3" placeholder="' + (proxy ? "ex.: renda média por bairro, Censo IBGE 2022" : "ex.: bairros agrupados por infraestrutura e padrão das construções") + '">' + esc(v.justificativa || "") + "</textarea></label>" +
      '<p class="esc-erro" role="alert"></p><div class="esc-pe"><button type="button" class="btn" id="escX">Cancelar</button><button class="btn pri">Salvar escala</button></div>' +
      (op.indicadoras ? '<button type="button" class="esc-outra" id="escI">Prefiro uma variável por categoria (' + (naAmostra - 1) + " variáveis no modelo)</button>" : "") + "</form>";
    var q = function (s) { return d.querySelector(s); }, box = q(".esc-lista");
    function pintaLista() {
      box.innerHTML = cats.map(function (c, i) {
        var info = c.avaliando ? "imóvel avaliando, sem amostra igual" : c.livre ? "fora da amostra atual" : c.n + (c.n === 1 ? " amostra" : " amostras") + (c.med != null ? " · mediana " + IE.u.nf0.format(c.med) : "");
        var x = mapa[c.cat], campo = proxy ? '<input inputmode="decimal" data-i="' + i + '" value="' + (x == null ? "" : String(x).replace(".", ",")) + '" aria-label="Índice de ' + esc(c.cat) + '">'
          : '<select data-i="' + i + '" aria-label="Código de ' + esc(c.cat) + '"><option value="">–</option>' + Array.from({ length: niveis }, function (_, k) { return "<option" + (x === k + 1 ? " selected" : "") + ">" + (k + 1) + "</option>"; }).join("") + "</select>";
        return '<label class="esc-linha"><span><b>' + esc(c.cat) + "</b><small>" + info + "</small></span>" + campo + "</label>";
      }).join("");
    }
    function pintaNiveis() {
      if (proxy) return;
      q(".esc-niveis div").innerHTML = Array.from({ length: niveis }, function (_, k) { return '<label class="f">Código ' + (k + 1) + '<input data-nv="' + (k + 1) + '" value="' + esc(textos[k + 1] || "") + '" placeholder="' + (k === 0 ? "ex.: menos valorizado, pouca infraestrutura" : "") + '"></label>'; }).join("");
    }
    pintaLista(); pintaNiveis();
    if (!proxy) {
      q("#escN").value = String(niveis);
      q("#escN").onchange = function () { niveis = +this.value; Object.keys(mapa).forEach(function (k) { if (mapa[k] > niveis) delete mapa[k]; }); pintaLista(); pintaNiveis(); };
      q("#escSug").onclick = function () {
        var s = sugerir(cats, niveis);
        if (!Object.keys(s).length) { q(".esc-erro").textContent = "Sem preço nas amostras para sugerir."; return; }
        Object.assign(mapa, s); pintaLista(); q("#escAv").hidden = false; q(".esc-erro").textContent = "";
        if (!q("#escJ").value.trim()) q("#escJ").value = "Categorias de " + v.nome + " agrupadas em ordem crescente do preço mediano da amostra (1 = menor), conferidas pelo avaliador.";
      };
    }
    d.addEventListener("input", function (e) {
      var t = e.target;
      if (t.dataset.i != null) { var c = cats[+t.dataset.i].cat, x = t.value.trim() === "" ? null : proxy ? num(IE.u.parseNum(t.value)) : +t.value; if (x == null || !Number.isFinite(x)) delete mapa[c]; else mapa[c] = x; }
      if (t.dataset.nv) textos[t.dataset.nv] = t.value;
      q(".esc-erro").textContent = "";
    });
    function fecha(f) { if (fechado) return; fechado = true; d.close(); d.remove(); if (f) f(); }
    q("form").onsubmit = function (e) {
      e.preventDefault();
      if (IE.P !== P) return fecha();
      var erro = conferir(cats, mapa, q("#escJ").value, proxy);
      if (erro) { q(".esc-erro").textContent = erro; return; }
      v.tipo = proxy ? "proxy" : "ordinal"; v.mapa = Object.assign({}, mapa); v.justificativa = q("#escJ").value.trim();
      v.codificacao = proxy ? "indice_por_categoria" : "codigos_alocados"; v.referencia = ""; v.transformacao = proxy ? v.transformacao : "nenhuma"; delete v.indicadorasEscolhidas;
      delete v.niveis;
      if (!proxy) { var nv = {}; for (var k = 1; k <= niveis; k++) if ((textos[k] || "").trim()) nv[k] = textos[k].trim(); if (Object.keys(nv).length) v.niveis = nv; }
      P.historico_projeto.push({ t: IE.u.agora(), tipo: "variavel", nota: v.nome + ": " + (proxy ? "índice por categoria" : "códigos alocados") + " (" + resumo(v) + ")" });
      fecha(op.salvo);
    };
    q("#escX").onclick = function () { fecha(op.cancelado); };
    d.addEventListener("cancel", function (e) { e.preventDefault(); fecha(op.cancelado); });
    if (op.indicadoras) q("#escI").onclick = function () { v.tipo = "nominal"; v.codificacao = "indicadoras"; v.mapa = null; v.justificativa = ""; delete v.niveis; v.indicadorasEscolhidas = true; fecha(op.indicadoras); };
    document.body.appendChild(d); d.showModal();
  }
  IE.escala = Object.assign({ abrir: abrir, falta: falta, resumo: resumo, categorias_de: lista }, puro);
})(typeof window !== "undefined" ? window : globalThis);
