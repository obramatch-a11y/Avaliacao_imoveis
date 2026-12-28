/* Base amostral — módulos: projetos, imóvel avaliando, pesquisa, variáveis, exploratória, matriz, modelo, geografia, exportação, banco, IA. */
(function (IE) {
  "use strict";
  var u = IE.u, $ = u.$, $$ = u.$$, esc = u.esc, num = u.num, nf0 = u.nf0, nf2 = u.nf2, nf4 = u.nf4, dataBR = u.dataBR;
  function api(url, corpo) { return fetch(url, corpo ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) } : undefined).then(function (r) { return r.text().then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { throw new Error("servidor reiniciando: resposta em página em vez de dados (HTTP " + r.status + ")"); } return { ok: r.ok, j: j }; }); }); }
  function baixa(nome, conteudo, tipo) { var b = new Blob([conteudo], { type: tipo || "text/plain" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function pagina(v, html) { v.innerHTML = '<div class="page">' + html + "</div>"; return v.firstChild; }
  var ROT = { dependente: "Dependente", independente: "Independente", ignorar: "Fora do modelo" };
  /* Rótulos visíveis em português; os identificadores internos (valores) não mudam. */
  var TIPO_ROT = { continua: "contínua", discreta: "discreta", dicotomica: "dicotômica", nominal: "texto (uma variável por categoria)", ordinal: "códigos alocados", derivada: "derivada", proxy: "proxy", geografica: "geográfica" };
  var GRUPOS_TIPO = [["Quantitativa", [["continua", "Contínua"], ["discreta", "Discreta"], ["derivada", "Derivada (conta entre colunas)"], ["geografica", "Geográfica (distância)"]]],
    ["Qualitativa", [["ordinal", "Códigos alocados (1, 2, 3…)"], ["dicotomica", "Dicotômica (sim ou não)"], ["proxy", "Proxy (índice de outra fonte)"], ["nominal", "Uma variável por categoria"]]]];
  var optTipos = function (atual) { return GRUPOS_TIPO.map(function (g) { return '<optgroup label="' + g[0] + '">' + g[1].map(function (t) { return '<option value="' + t[0] + '"' + (atual === t[0] ? " selected" : "") + ">" + t[1] + "</option>"; }).join("") + "</optgroup>"; }).join(""); };
  /* Coluna "Codificação": mostra a escala, o que falta e quantas variáveis a escolha gera. */
  function celulaCodigo(x) {
    var f = x.papel === "ignorar" ? null : IE.escala.falta(x);
    if (x.tipo === "ordinal" || x.tipo === "proxy") return (f ? '<span class="cod-alerta">Falta definir</span>' : "") + '<button class="btn sm" data-o="mapa">' + (x.mapa && Object.keys(x.mapa).length ? esc(IE.escala.resumo(x)) + " · editar" : x.tipo === "proxy" ? "Definir índices" : "Definir códigos") + "</button>";
    if (x.tipo === "geografica" && f) return '<span class="cod-alerta">Tem texto</span><button class="btn sm" data-o="mapa">Usar códigos alocados</button>';
    if (x.tipo !== "nominal") return "—";
    var n = IE.escala.categorias_de(x).length, muitas = n > 2;
    return ((muitas && x.papel === "independente" ? '<span class="cod-alerta">Gera ' + (n - 1) + " variáveis</span>" : "") + (muitas ? '<button class="btn sm" data-o="mapa">Usar códigos alocados</button> ' : "") + (x.papel === "independente" ? '<input data-f="referencia" placeholder="categoria ref." value="' + esc(x.referencia) + '" style="width:110px" title="Categoria de referência (vazio = a mais frequente)">' : "")) || "—";
  }
  /* Abre a escala; "feito" roda depois de salvar ou de escolher indicadoras, "desfeito" se cancelar. */
  function pedirEscala(x, tipo, feito, desfeito) {
    IE.escala.abrir(x, { tipo: tipo, salvo: function () { u.toast(x.nome + ": uma variável no modelo"); feito(); }, indicadoras: tipo === "ordinal" ? feito : null, cancelado: desfeito });
  }
  var TRANS_ROT = { nenhuma: "nenhuma", ln: "ln (logaritmo natural)", raiz: "raiz quadrada", inversa: "inversa (1/x)", quadrado: "quadrado" };
  var optT = function (t, atual, rot) { return '<option value="' + t + '"' + (atual === t ? " selected" : "") + ">" + (rot[t] || t) + "</option>"; };

  /* ---------------- gráficos SVG ---------------- */
  function comoMelhorar(m, nb, R) {
    var out = [], pf2 = function (x) { return x == null ? "–" : (x < 0.0001 ? "< 0,0001" : nf4.format(x)); }, k = m.k, n = m.n;
    var vars = m.nomes.map(function (nm, i) { return { nm: nm, p: m.p_valores[i] }; }).slice(1).sort(function (a, b) { return b.p - a.p; });
    var fracas = vars.filter(function (x) { return x.p > 0.30; }), fortes = vars.slice().reverse().filter(function (x) { return x.p <= 0.10; });
    var obs = (R.observacoes || []).slice().sort(function (a, b) { return Math.abs(b.padronizado) - Math.abs(a.padronizado); }), top = obs.filter(function (o) { return Math.abs(o.padronizado) > 2 || (R.observacoes_influentes || []).indexOf(o.id) >= 0; }).slice(0, 6);
    var li = function (a) { return "<ul style='margin:4px 0 0 18px'>" + a.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>"; };
    var cab = function (t, alvo) { return "<details" + (alvo ? " open" : "") + " style='margin-top:6px'><summary style='cursor:pointer;font-weight:700;color:#17357f'>" + t + "</summary><div style='background:#eef3ff;border-left:3px solid #17357f;padding:8px 10px;margin:4px 0;line-height:1.5'>"; };
    if (nb.item6 !== "III") {
      var alvo6 = nb.item6 ? "Grau III (p ≤ 0,01)" : "Grau I (p ≤ 0,05)";
      var acoes = [];
      acoes.push("<b>Veja os pontos fora do padrão</b>" + (top.length ? " (" + top.map(function (o) { return "#" + o.id; }).join(", ") + ", nos gráficos acima)" : "") + ". Preços muito acima ou abaixo dos demais, por erro de anúncio ou imóvel diferente, derrubam o teste. Confira cada um; se for erro, retire com justificativa.");
      acoes.push("<b>Teste uma transformação do preço</b> (logaritmo ou Box–Cox). Quando os preços têm cauda longa, isso costuma melhorar muito o ajuste. No <b>Relatório completo</b> o assistente simula e mostra o resultado com botão Aplicar.");
      if (fracas.length) acoes.push("<b>Troque ou retire variáveis fracas:</b> " + fracas.slice(0, 5).map(function (x) { return esc(x.nm) + " (p " + pf2(x.p) + ")"; }).join("; ") + ". Elas não ajudam a explicar o preço e só ocupam espaço do modelo.");
      acoes.push("<b>Procure uma variável que explique mais:</b> " + (fortes.length ? "hoje as mais úteis são " + fortes.slice(0, 3).map(function (x) { return esc(x.nm); }).join(", ") + ". " : "nenhuma variável se destaca hoje. ") + "Pense no que realmente muda o preço desse tipo de imóvel (padrão, vagas, andar, idade, localização) e inclua se tiver o dado em todas as amostras.");
      acoes.push("<b>Trate a localização do jeito certo:</b> se o bairro entrou como muitas variáveis, use proxy (índice de valor por bairro) ou códigos alocados, que agrupam bairros parecidos.");
      acoes.push("<b>Dados mais parecidos entre si:</b> misturar tipos, padrões ou regiões muito diferentes enfraquece o modelo. Filtrar para um grupo mais homogêneo ajuda mais do que aumentar a quantidade.");
      out.push(cab("Como melhorar o Teste F (item 6)", !nb.item6) + "<p style='margin:0'>O teste F verifica se as variáveis, juntas, explicam o preço melhor que a média. Aqui p = <b>" + pf2(m.F_p_valor) + "</b> e R² ajustado = <b>" + nf2.format(m.r2_ajustado) + "</b>. Meta: " + alvo6 + ". Quanto mais alto o p, menos o modelo explica. Experimente, nesta ordem:</p>" + li(acoes) + "</div></details>");
    }
    if (nb.item5 !== "III" && vars.length) {
      var pior = vars[0], alvo5 = nb.item5 ? "Grau III (todas com p ≤ 0,10)" : "Grau I (todas com p ≤ 0,30)";
      var lista = vars.filter(function (x) { return x.p > (nb.item5 ? 0.10 : 0.30); }).slice(0, 6);
      out.push(cab("Como melhorar a significância dos regressores (item 5)", !nb.item5) + "<p style='margin:0'>Cada variável precisa justificar sua presença, e basta <b>uma</b> fraca para o item cair. A pior hoje é <b>" + esc(pior.nm) + "</b> (p = " + pf2(pior.p) + "). Meta: " + alvo5 + ".</p>" + li(["<b>Variáveis acima do limite:</b> " + lista.map(function (x) { return esc(x.nm) + " (p " + pf2(x.p) + ")"; }).join("; ") + ".", "<b>Retire a pior</b> (com justificativa) e veja se as demais melhoram; repita uma por vez, sempre pela mais fraca.", "Se for uma categoria de bairro ou de tipologia, <b>agrupe com outra parecida</b> ou use proxy/códigos alocados.", "Se a variável é importante tecnicamente mas aparece fraca, pode faltar variação nos dados: <b>colete amostras</b> em que ela seja diferente."]) + "</div></details>");
    }
    if (nb.item2 !== "III") {
      var kIII = Math.floor(n / 6) - 1, kII = Math.floor(n / 4) - 1;
      out.push(cab("Como melhorar a quantidade mínima de dados (item 2)", !nb.item2) + "<p style='margin:0'>Você tem n = <b>" + n + "</b> amostras e k = <b>" + k + "</b> variáveis. Para Grau III é preciso n ≥ 6(k+1) = " + 6 * (k + 1) + ".</p>" + li(["<b>Tire variáveis:</b> com n = " + n + ", até " + Math.max(kIII, 0) + " variável(is) permite(m) Grau III e até " + Math.max(kII, 0) + " permite(m) Grau II.", "<b>Ou colete mais amostras:</b> faltam " + Math.max(6 * (k + 1) - n, 0) + " para o Grau III com as variáveis atuais.", "Cada categoria de bairro ou de tipologia conta como uma variável: agrupar categorias reduz k."]) + "</div></details>");
    }
    var it4 = nb.item4; if (it4 && it4.extrapoladas && (it4.extrapoladas || []).length) out.push(cab("Como melhorar a extrapolação (item 4)", true) + "<p style='margin:0'>O imóvel avaliando tem valor fora do que existe nas amostras em: <b>" + it4.extrapoladas.map(esc).join(", ") + "</b>.</p>" + li(["<b>Confira os dados do avaliando:</b> um número digitado errado (ex.: área ou idade) causa isso.", "<b>Colete amostras</b> com valor parecido ao do avaliando nessas variáveis.", "Se não houver como, a norma limita o grau; documente a limitação no relatório."]) + "</div></details>");
    return out.length ? '<div style="margin-top:8px"><b>O que fazer para melhorar</b> <span class="note">(toque para abrir)</span>' + out.join("") + "</div>" : "";
  }
  function valoresOriginais(R) {
    var P = IE.P, yv = P.variaveis.filter(function (o) { return o.papel === "dependente"; })[0], yk = yv ? yv.campo : "valor_unitario", ids = {}; R.observacoes.forEach(function (o) { ids[o.id] = 1; });
    return IE.registrosAnalise(false).filter(function (r) { return ids[r.id] && r[yk] != null && isFinite(r[yk]); }).map(function (r) { return +r[yk]; });
  }
  function painelDecisao(R) {
    var m = R.modelo, nb = R.nbr14653_2, g = function (x) { return x ? { c: x === 3 || x === "III" ? "ok" : "me", v: "Grau " + x } : { c: "ru", v: "não atende" }; }, it = [];
    it.push({ n: "R² ajustado", v: nf2.format(m.r2_ajustado), c: "", t: "Ajuste na amostra, penalizado pelo número de regressores. Confira também o erro de previsão." });
    if (nb) { var a = g(nb.item2), b = g(nb.item5), c = g(nb.item6); it.push({ n: "Quantidade (item 2)", v: a.v, c: a.c }); it.push({ n: "Significância (item 5)", v: b.v, c: b.c }); it.push({ n: "Teste F (item 6)", v: c.v, c: c.c }); }
    it.push({ n: "Normalidade", v: m.normalidade.p_valor >= 0.05 ? "não rejeitada" : "rejeitada", c: m.normalidade.p_valor > 0.05 ? "ok" : "me", t: "Jarque–Bera" });
    it.push({ n: "Homocedasticidade", v: !m.heterocedasticidade_bp ? "sem teste" : m.heterocedasticidade_bp.p_valor < 0.05 ? "rejeitada" : "não rejeitada", c: !m.heterocedasticidade_bp ? "me" : m.heterocedasticidade_bp.p_valor < 0.05 ? "ru" : "ok", t: "Breusch–Pagan" });
    it.push({ n: "Revisar por Cook ou alavancagem", v: String(R.observacoes_influentes.length), c: R.observacoes_influentes.length ? "me" : "ok" });
    return IE.G.painel(it);
  }
  function fmtOrig(R) { var t = R.matriz && R.matriz.dependente && R.matriz.dependente.transformacao, f = { ln: Math.exp, raiz: function (v) { return v * v; }, inversa: function (v) { return v ? 1 / v : NaN; }, quadrado: function (v) { return v >= 0 ? Math.sqrt(v) : NaN; } }[t];
    return f ? function (v) { var x = f(v); return isFinite(x) ? nf0.format(x) : ""; } : null; }
  function graficosModelo(R, doc) {
    var m = R.modelo, G = IE.G, est = R.estimativa, h = painelDecisao(R), un = (R.dependente && R.dependente.nome) || (R.matriz.dependente && R.matriz.dependente.nome) || "";
    if (est) h += G.estimativa(valoresOriginais(R), est.escala_original, un);
    h += G.importancia(m.nomes, m.t, m.p_valores, m.gl_residuos) + "<div class=\"gpair\">" + G.obsAjust(R.observacoes, infoPt, fmtOrig(R), un) + G.qq(R.observacoes) + "</div>" + G.cook(R.observacoes, m.n, m.k + 1, infoPt);
    return h;
  }
  function infoPt(id) {
    var a = (IE.P.amostras || []).filter(function (x) { return String(x.id) === String(id); })[0]; if (!a) return "#" + id;
    var g = function (k) { var v = IE.valor(a, k); return v == null || v === "" ? null : v; }, p = ["#" + id];
    if (g("bairro")) p.push(g("bairro")); if (g("area_privativa") != null) p.push(nf2.format(g("area_privativa")) + " m²"); if (g("valor_total") != null) p.push("R$ " + nf0.format(g("valor_total"))); if (g("valor_unitario") != null) p.push("R$ " + nf0.format(g("valor_unitario")) + "/m²");
    return p.join(" · ");
  }
  document.addEventListener("click", function (e) {
    var c = e.target.closest && e.target.closest("circle[data-id]"); if (!c) return;
    var box = c.closest(".card"); box = box && box.querySelector(".infoPt"); if (!box) return;
    box.innerHTML = "<b>" + esc(c.dataset.info) + "</b>" + (c.dataset.nota ? " — " + esc(c.dataset.nota) : "") + " <span class='note'>(toque em outro ponto para trocar)</span>"; box.style.display = "block";
  });
  var C = IE.charts = {
    hist: function (vals, titulo, un) {
      var v = vals.filter(function (x) { return x != null; }).sort(function (a, b) { return a - b; }); if (v.length < 2) return '<p class="note">Dados insuficientes.</p>';
      var k = Math.max(4, Math.ceil(1 + Math.log2(v.length))), mn = v[0], mx = v[v.length - 1], w = (mx - mn) / k || 1, cont = new Array(k).fill(0); v.forEach(function (x) { cont[Math.min(k - 1, Math.floor((x - mn) / w))]++; });
      var M = Math.max.apply(null, cont), W = 420, H = 190, L = 34, B = 24, bw = (W - L - 8) / k, med = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2, s = "";
      cont.forEach(function (c, i) { var h = (H - B - 10) * c / M; s += '<rect class="bar" x="' + (L + i * bw + 1) + '" y="' + (H - B - h) + '" width="' + (bw - 2) + '" height="' + h + '"><title>' + nf2.format(mn + i * w) + " a " + nf2.format(mn + (i + 1) * w) + ": " + c + "</title></rect>"; });
      var xm = L + (med - mn) / (mx - mn || 1) * (W - L - 8); s += '<line class="ln" x1="' + xm + '" x2="' + xm + '" y1="8" y2="' + (H - B) + '" stroke-dasharray="4 3"/><text x="' + (xm + 3) + '" y="16">mediana</text>';
      s += '<line class="ax" x1="' + L + '" x2="' + (W - 8) + '" y1="' + (H - B) + '" y2="' + (H - B) + '"/><text x="' + L + '" y="' + (H - 8) + '">' + nf2.format(mn) + '</text><text x="' + (W - 8) + '" y="' + (H - 8) + '" text-anchor="end">' + nf2.format(mx) + '</text><text x="4" y="14">' + M + "</text>";
      return '<svg class="ch" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Histograma de ' + esc(titulo) + '">' + s + "</svg>";
    },
    box: function (grupos, un) { // grupos: [[nome, valores]]
      var G = grupos.filter(function (g) { return g[1].length >= 3; }); if (!G.length) return '<p class="note">Categorias com menos de 3 dados não geram boxplot.</p>';
      var all = [].concat.apply([], G.map(function (g) { return g[1]; })), mn = Math.min.apply(null, all), mx = Math.max.apply(null, all), W = 460, rh = 26, H = G.length * rh + 24, L = 118, sc = function (x) { return L + (x - mn) / (mx - mn || 1) * (W - L - 14); }, s = "";
      function q(a, p) { var i = (a.length - 1) * p, f = Math.floor(i), c = Math.min(f + 1, a.length - 1); return a[f] + (a[c] - a[f]) * (i - f); }
      G.forEach(function (g, i) { var a = g[1].slice().sort(function (x, y) { return x - y; }), y = 8 + i * rh + rh / 2, q1 = q(a, .25), md = q(a, .5), q3 = q(a, .75), iq = q3 - q1, lo = Math.max(a[0], q1 - 1.5 * iq), hi = Math.min(a[a.length - 1], q3 + 1.5 * iq);
        s += '<text x="' + (L - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + esc(String(g[0]).slice(0, 18)) + " (" + a.length + ')</text><line class="ax" x1="' + sc(lo) + '" x2="' + sc(hi) + '" y1="' + y + '" y2="' + y + '"/><rect class="box" x="' + sc(q1) + '" y="' + (y - 7) + '" width="' + Math.max(1, sc(q3) - sc(q1)) + '" height="14"/><line class="ln" x1="' + sc(md) + '" x2="' + sc(md) + '" y1="' + (y - 7) + '" y2="' + (y + 7) + '"/>';
        a.forEach(function (x) { if (x < lo || x > hi) s += '<circle cx="' + sc(x) + '" cy="' + y + '" r="2.4" fill="#c2410c"><title>valor atípico (sinalizado, não removido): ' + nf2.format(x) + "</title></circle>"; }); });
      s += '<text x="' + L + '" y="' + (H - 4) + '">' + nf0.format(mn) + '</text><text x="' + (W - 14) + '" y="' + (H - 4) + '" text-anchor="end">' + nf0.format(mx) + "</text>";
      return '<svg class="ch" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Boxplot por grupo">' + s + "</svg>";
    },
    disp: function (pts, nx, ny, W, H) { // pts: [[x,y,id]]
      var P = pts.filter(function (p) { return p[0] != null && p[1] != null; }); if (P.length < 2) return '<p class="note">Dados insuficientes.</p>'; W = W || 420; H = H || 250;
      var xs = P.map(function (p) { return p[0]; }), ys = P.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), L = 46, B = 24, T = 8, R = 8;
      var sx = function (x) { return L + (x - x0) / (x1 - x0 || 1) * (W - L - R); }, sy = function (y) { return H - B - (y - y0) / (y1 - y0 || 1) * (H - B - T); };
      var s = '<line class="ax" x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '"/><line class="ax" x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (H - B) + '"/>';
      s += '<text x="' + L + '" y="' + (H - 8) + '">' + nf2.format(x0) + '</text><text x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end">' + nf2.format(x1) + " " + esc(nx) + '</text><text x="4" y="' + (H - B) + '">' + nf0.format(y0) + '</text><text x="4" y="' + (T + 8) + '">' + nf0.format(y1) + "</text>";
      P.forEach(function (p) { var fl = p[3]; s += '<circle class="pt" data-id="' + esc(p[2]) + '" data-info="' + esc(infoPt(p[2])) + '" data-nota="' + esc(fl || "") + '" style="' + (fl ? "fill:#c2410c;stroke:#fff;stroke-width:1.2" : "") + '" cx="' + sx(p[0]) + '" cy="' + sy(p[1]) + '" r="' + (fl ? 4.2 : 3.2) + '"><title>' + esc(infoPt(p[2])) + (fl ? " — " + esc(fl) : "") + "</title></circle>"; if (fl) s += '<text class="lb" x="' + (sx(p[0]) + 6) + '" y="' + (sy(p[1]) - 5) + '">#' + esc(p[2]) + "</text>"; });
      return '<svg class="ch" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Dispersão ' + esc(ny) + " por " + esc(nx) + '">' + s + '<text x="' + (W / 2) + '" y="12" text-anchor="middle">' + esc(ny) + " × " + esc(nx) + "</text></svg>";
    },
    residuos: function (obs) {
      var P = obs.map(function (o) { return [o.ajustado, o.padronizado, o.id]; }); var W = 420, H = 230, xs = P.map(function (p) { return p[0]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), L = 40, B = 22, T = 8, R = 8, ym = Math.max(3, Math.max.apply(null, P.map(function (p) { return Math.abs(p[1]); })));
      var sx = function (x) { return L + (x - x0) / (x1 - x0 || 1) * (W - L - R); }, sy = function (y) { return T + (ym - y) / (2 * ym) * (H - B - T); }, s = "";
      [-2, 0, 2].forEach(function (g) { s += '<line class="ax" x1="' + L + '" x2="' + (W - R) + '" y1="' + sy(g) + '" y2="' + sy(g) + '"' + (g ? ' stroke-dasharray="3 3"' : "") + '/><text x="6" y="' + (sy(g) + 3) + '">' + g + "</text>"; });
      P.forEach(function (p) { var fora = Math.abs(p[1]) > 2, fl = fora ? "resíduo padronizado " + nf2.format(p[1]) + " (fora de ±2)" : ""; s += '<circle class="pt" data-id="' + esc(p[2]) + '" data-info="' + esc(infoPt(p[2])) + '" data-nota="' + esc(fl || "resíduo padronizado " + nf2.format(p[1])) + '" style="' + (fora ? "fill:#c2410c;stroke:#fff;stroke-width:1.2" : "") + '" cx="' + sx(p[0]) + '" cy="' + sy(p[1]) + '" r="' + (fora ? 4.2 : 3.2) + '"><title>' + esc(infoPt(p[2])) + " — resíduo padronizado " + nf2.format(p[1]) + "</title></circle>"; if (fora) s += '<text class="lb" x="' + (sx(p[0]) + 6) + '" y="' + (sy(p[1]) - 5) + '">#' + esc(p[2]) + "</text>"; });
      return '<svg class="ch" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Resíduos padronizados contra valores ajustados">' + s + '<text x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle">valor ajustado</text></svg>';
    }
  };

  function corHeat(r) { if (r == null) return ""; var a = Math.min(1, Math.abs(r)), c = r >= 0 ? "11,124,114" : "194,65,12"; return "background:rgba(" + c + "," + (0.12 + a * 0.6).toFixed(2) + ")"; }

  /* ---------------- dados para análise ---------------- */
  IE.registrosAnalise = function (apenasUsados) {
    var P = IE.P; return P.amostras.filter(function (a) { return !apenasUsados || a.usar; }).map(function (a) {
      var r = { id: a.id, bairro: a.bairro || null, fonte: a.fonte, tipo: a.tipo }; IE.COLS.forEach(function (c) { if (c.tipo === "num" || c.tipo === "bool" || c.tipo === "cat") { var v = IE.valor(a, c.k); r[c.k] = v === undefined ? null : v; } });
      P.variaveis.forEach(function (vr) { if (vr.origem !== "coleta") r[vr.campo] = IE.valor(a, vr.campo); }); return r; });
  };
  function varsNum() { return IE.P.variaveis.filter(function (v) { return ["continua", "discreta", "dicotomica", "derivada", "proxy", "geografica"].indexOf(v.tipo) >= 0; }); }
  function varsCat() { return IE.P.variaveis.filter(function (v) { return v.tipo === "nominal" || v.tipo === "ordinal"; }); }
  function especModelo() { return IE.P.variaveis.map(function (v) { return Object.assign({}, v); }); }

  /* ================= Projetos ================= */
  function decision(root,R){
    const m=R.modelo,estimate=R.estimativa,loo=m.validacao_loo;
    const panel=document.createElement("section");
    panel.className="card diagnosis";
    panel.innerHTML="<h3>Diagnóstico da avaliação</h3>";
    const info=document.createElement("p");
    info.textContent=estimate?"Ajuste central · "+nf2.format(estimate.escala_original.estimativa)+" "+(R.unidade_y||"")+" · IC "+Math.round(m.nivel_confianca*100)+"% de "+estimate.escala_original.ic.map(x=>Number.isFinite(x)?nf2.format(x):"indisponível").join(" a "):"Estimativa indisponível. Confira as variáveis do avaliando.";
    panel.append(info);
    const entries=[];
    function add(priority,text,action,go){entries.push({priority,text,action,go})}
    const outside=Object.entries(estimate?.extrapolacao||{}).filter(([,e])=>e.dentro===false).map(([name])=>name);
    if(!estimate)add(0,"Faltam condições para estimar o valor.","Revisar imóvel",()=>IE.ir("avaliando"));
    if(outside.length)add(1,"Fora dos limites observados em "+outside.join(", ")+". Procure dados próximos ao perfil.","Ver amostra",()=>IE.ir("exploratoria"));
    const excluded=IE.P.amostras.length-m.n;
    add(excluded?1:3,m.n+" usados de "+IE.P.amostras.length+" cadastrados. "+(excluded?"Confira exclusões e campos ausentes.":"Confira a cobertura dos atributos."),"Qualidade da amostra",()=>IE.ir("exploratoria"));
    const pval=x=>x<.0001?"< 0,0001":nf4.format(x);
    function investigate(mode,id){
      return ()=>{
        root.querySelectorAll(".modes button")[mode].click();
        const sel=root.querySelector(".opts select:last-of-type");
        if(id!=null&&sel){
          const index=Array.from(sel.options).findIndex(option=>option.text.startsWith("#"+id+" ·"));
          if(index>=0){sel.selectedIndex=index;sel.dispatchEvent(new Event("change"))}
        }
        root.scrollIntoView();root.querySelector(".modes button[aria-pressed=true]")?.focus({preventScroll:true});
      };
    }
    const stats=window.comparacao.snapshot(R,IE.P,IE.P.variaveis);
    if(stats.singular)add(0,stats.singular+" imóvel(is) com alavancagem próxima de 1. A retirada pode tornar o modelo singular. Confira categorias com uma única observação.","Revisar matriz",()=>IE.ir("matriz"));
    if(stats.peak){
      const p=stats.peak;
      add(3,"Maior variação absoluta em "+stats.coverage+" retiradas válidas · #"+p.id+" altera o ajuste em "+nf2.format(p.delta)+" "+(R.unidade_y||"")+". Confira fonte e atributos antes de decidir.","Investigar #"+p.id,investigate(12,p.id));
    }
    if(stats.vifName&&stats.vif>10)add(1,stats.vifName+" tem VIF "+nf2.format(stats.vif)+". A sobreposição entre regressores pode ampliar o erro padrão. Revise as correlações e a justificativa da variável. O corte 10 é exploratório.","Ver coeficientes",()=>document.getElementById("coefTable").scrollIntoView());
    const tests=[["Breusch–Pagan",stats.bp],["White",stats.white]].filter(([,p])=>Number.isFinite(p));
    const rejected=tests.filter(([,p])=>p<.05);
    if(rejected.length)add(1,rejected.map(([name,p])=>name+" p "+pval(p)).join(" · ")+". Indício de variância não constante a 5%. Compare erros clássicos e HC3 e investigue a especificação.","Ver dispersão",investigate(5));
    if(!tests.length)add(2,"Sem teste de variância disponível. Verifique o tamanho da amostra e a estrutura dos resíduos.","Ver resíduos",investigate(4));
    if(Number.isFinite(stats.jb)&&stats.jb<.05)add(1,"Jarque–Bera p "+pval(stats.jb)+". O teste rejeita normalidade a 5%. Investigue caudas e assimetria antes de interpretar os intervalos.","Ver extremos",investigate(10));
    if(Number.isFinite(m.F_p_valor)&&m.F_p_valor>=.05)add(1,"F global p "+pval(m.F_p_valor)+". A 5%, não se rejeita a hipótese de inclinações nulas em conjunto. Confira a cobertura e a especificação.","Revisar variáveis",()=>IE.ir("variaveis"));
    const large=R.observacoes.filter(o=>Number.isFinite(o.influencia_externa?.studentizado_externo)&&Math.abs(o.influencia_externa.studentizado_externo)>2);
    if(large.length){
      const worst=large.reduce((a,b)=>Math.abs(a.influencia_externa.studentizado_externo)>Math.abs(b.influencia_externa.studentizado_externo)?a:b);
      add(1,large.length+" com |studentizado externo| > 2. Maior módulo em #"+worst.id+" ("+nf2.format(worst.influencia_externa.studentizado_externo)+"). Confira unidade de área e preço informado.","Conferir #"+worst.id,investigate(10,worst.id));
    }
    const flagged=R.observacoes.filter(o=>o.cook>4/m.n);
    if(!stats.singular)add(flagged.length?1:3,flagged.length+" com Cook acima de 4/n ("+nf4.format(4/m.n)+"). Referência exploratória. Verifique as fontes.","Ver influência",()=>{root.querySelectorAll(".modes button")[1].click();root.scrollIntoView()});
    add(loo?3:2,loo?"Por retirada individual, MAE "+nf4.format(loo.mae)+" e RMSE "+nf4.format(loo.rmse)+" na escala do ajuste.":"Previsão por retirada indisponível. Revise o posto da matriz.",loo?"Investigar erros":"Abrir matriz",()=>{if(!loo)return IE.ir("matriz");root.querySelectorAll(".modes button")[2].click();root.scrollIntoView()});
    if(R.nbr14653_2)add(2,"Fundamentação e precisão exigem conferências separadas. Consulte as lacunas por grau.","Revisão normativa",()=>document.querySelector("#normas").scrollIntoView());
    const intro=document.createElement("p");
    intro.className="note";intro.textContent="Triagem estatística exploratória. Os alertas orientam investigação. Não são exigências da ABNT nem justificativas automáticas para excluir dados.";
    panel.append(intro);
    const compare=document.createElement("button");compare.className="btn";compare.textContent="Comparar modelos salvos";
    compare.onclick=()=>{const d=document.querySelector("#moSalvos");d.open=true;d.scrollIntoView()};
    if(IE.P.modelos?.length)panel.append(compare);
    entries.sort((a,b)=>a.priority-b.priority).forEach(({priority,text,action,go})=>{
      const row=document.createElement("div"),tag=document.createElement("b"),p=document.createElement("span"),btn=document.createElement("button");
      tag.textContent=["Crítico","Atenção","Não verificado","Informativo"][priority];
      tag.style.color=["var(--bad)","var(--warn)","var(--muted)","var(--accent)"][priority];
      p.textContent=text;btn.textContent=action;btn.className="btn";btn.onclick=go;
      row.append(tag,p,btn);panel.append(row);
    });
    root.before(panel);
  }
  function scenarios(root,R,payload,live){
    const initial=R.estimativa?.escala_original;
    if(!initial||!Number.isFinite(initial.estimativa))return;
    const A=IE.P.avaliando,m=R.modelo,names=m.nomes.slice(1),variables=payload.variaveis;
    const target=variables.find(v=>v.papel==="dependente")?.campo;
    const cols=R.matriz.colunas, bounds=R.estimativa.extrapolacao;
    const panel=document.createElement("details");
    panel.id="whatIf";panel.className="card";
    panel.innerHTML='<summary>Simular características do avaliando</summary><p>Hipótese temporária com os coeficientes atuais. Os demais atributos ficam no perfil original.</p><div class="grid2"></div><button class="btn">Restaurar original</button><output aria-live="polite"></output>';
    const controls=panel.querySelector(".grid2"),out=panel.querySelector("output"),inputs=[];
    const rows=new Set(R.observacoes.map(o=>o.id));
    const read=(a,k)=>Object.hasOwn(a,k)?a[k]:a.extras?.[k];
    for(const v of variables){
      const matches=cols.filter(c=>c.origem===v.nome);
      const area=v.campo==="area_privativa"&&["valor_unitario","valor_total"].includes(target);
      if((!matches.length&&!area)||v.tipo==="derivada")continue;
      const raw=read(A,v.campo);
      if(raw==null||raw==="")continue;
      let options;
      if(matches[0]?.tipo==="indicadora")options=[matches[0].referencia,...matches.map(c=>c.categoria)];
      else if(v.tipo==="ordinal")options=Object.keys(v.mapa||{});
      else if(v.tipo==="dicotomica")options=Array.from(new Set(payload.registros.filter(r=>rows.has(r.id)).map(r=>num(r[v.campo])).filter(Number.isFinite)));
      const label=document.createElement("label"),field=document.createElement(options?"select":"input");
      label.className="f";label.textContent=v.nome+" · original "+raw+" "+(v.unidade||"");
      if(options){
        for(const value of options)field.add(new Option(value,value));
        field.value=String(v.tipo==="dicotomica"?num(raw):raw);
        if(field.selectedIndex<0)continue;
      }else{
        const start=num(raw);
        if(!Number.isFinite(start))continue;
        field.type="number";field.step=v.tipo==="discreta"?1:"any";field.value=start;
        if(v.campo==="area_privativa")field.min="0.000001";
        if(["vagas","quartos","banheiros","suites","idade"].includes(v.campo))field.min="0";
      }
      field.dataset.field=v.campo;field.required=true;label.append(field);controls.append(label);
      const curve=R.curvas?.avaliando?.find(c=>c.nome===v.nome);
      let slider;
      if(curve&&!options&&curve.pontos.length>1){
        slider=document.createElement("input");slider.type="range";slider.min=curve.pontos[0][0];slider.max=curve.pontos.at(-1)[0];slider.step=v.tipo==="discreta"?1:"any";
        slider.setAttribute("aria-label",v.nome+" na faixa observada");
        label.after(slider);slider.value=field.value;
        slider.oninput=()=>{field.value=Number(Number(slider.value).toFixed(5));update()};
      }
      inputs.push({field,slider,initial:field.value});
      field.oninput=()=>{if(slider)slider.value=field.value;update()};
    }
    if(!inputs.length)return;
    root.before(panel);
    const response=R.estimativa.transformacao_dependente;
    function inverse(x){
      const result=({nenhuma:()=>x,ln:()=>Math.exp(x),raiz:()=>x>=0?x*x:null,quadrado:()=>x>=0?Math.sqrt(x):null,inversa:()=>x?1/x:null})[response]();
      return Number.isFinite(result)?result:null;
    }
    const fmt=x=>Number.isFinite(x)?nf2.format(x):"indisponível";
    function update(){
      out.replaceChildren();delete out.dataset.center;
      if(!live()){out.textContent="Projeto alterado. Ajuste novamente para simular.";return}
      const profile={...A,extras:{...A.extras}};
      for(const {field} of inputs){
        if(!field.validity.valid){out.textContent="Confira os campos obrigatórios, a faixa e o tipo numérico.";return}
        const key=field.dataset.field;
        (Object.hasOwn(profile,key)?profile:profile.extras)[key]=field.type==="number"?field.valueAsNumber:field.value;
      }
      const av=valoresAvaliando(R.matriz,profile);
      if(av.falta.length){out.textContent="Revise o domínio de "+av.falta.join(", ");return}
      const xs=[1,...names.map(n=>av.x0[n])];
      const dot=a=>a.reduce((s,c,j)=>s+c*xs[j],0);
      const eta=dot(m.coeficientes),variance=dot(m.covariancia.map(dot));
      const center=inverse(eta);
      if(center==null||!(variance>=0)||!Number.isFinite(variance)||(response==="inversa"&&eta*R.estimativa.escala_modelo.estimativa<=0)){
        out.textContent="Cenário fora do domínio ou com instabilidade numérica. Revise os atributos.";return
      }
      const outside=names.filter(n=>av.x0[n]<bounds[n].minimo||av.x0[n]>bounds[n].maximo);
      const line=(text,style="")=>{const p=document.createElement("p");p.className=style;p.textContent=text;out.append(p)};
      line(outside.length?"Extrapolação em "+outside.join(", "):"Dentro das faixas individuais. Verifique se a combinação existe no mercado.",outside.length?"warnbox":"note");
      const delta=center-initial.estimativa;
      const headline=document.createElement("strong");
      headline.textContent=fmt(initial.estimativa)+" → "+fmt(center)+" "+(R.unidade_y||R.matriz.dependente.nome);
      out.append(headline);
      line("Variação de "+fmt(delta)+" "+(R.unidade_y||"")+(initial.estimativa>0?" ("+fmt(100*delta/initial.estimativa)+"%)":""));
      const area=num(profile.area_privativa),originalArea=num(A.area_privativa);
      if(area>0&&originalArea>0&&target==="valor_unitario"){
        const total=area*center,start=originalArea*initial.estimativa;
        line("Total estimado · R$ "+fmt(start)+" → R$ "+fmt(total)+" · diferença de R$ "+fmt(total-start)+(start>0?" ("+fmt(100*(total-start)/start)+"%)":""));
      }
      if(area>0&&target==="valor_total")line("Valor unitário simulado · R$ "+fmt(center/area)+"/m²");
      const pair=values=>values.every(Number.isFinite)?values.map(fmt).join(" a "):"indisponível";
      for(const [k,name,extra] of [["ic","IC do ajuste central",0],["ip","Predição individual",m.erro_padrao_regressao**2]]){
        const half=R.critico_t*Math.sqrt(variance+extra);
        const limits=response==="inversa"&&Math.abs(eta)<=half?[null,null]:[inverse(eta-half),inverse(eta+half)].sort((a,b)=>a-b);
        line(name+" "+Math.round(100*m.nivel_confianca)+"% · "+pair(initial[k])+" → "+pair(limits));
        if(k==="ic"&&[...initial.ic,...limits].every(Number.isFinite)){
          const lo=Math.min(initial.ic[0],limits[0]),hi=Math.max(initial.ic[1],limits[1]);
          if(hi>lo){
            const position=x=>88+216*((x-lo)/(hi-lo));
            const row=(label,y,pair,point,color)=>'<text x="2" y="'+(y+5)+'" fill="currentColor">'+label+'</text><line x1="'+position(pair[0])+'" x2="'+position(pair[1])+'" y1="'+y+'" y2="'+y+'" stroke="'+color+'" stroke-width="5" stroke-linecap="round"/><circle cx="'+position(point)+'" cy="'+y+'" r="6" stroke="currentColor" fill="'+color+'"/>';
            const fig=document.createElement("div");
            fig.innerHTML='<svg viewBox="0 0 320 76" role="img" aria-label="Ajustes centrais e intervalos de confiança na mesma escala. Valores na linha anterior.">'+row("Original",18,initial.ic,initial.estimativa,"#4985dc")+row("Simulado",55,limits,center,"#ff6f00")+'</svg>';
            out.append(fig);
          }
        }
      }
      if(response!=="nenhuma")line("Inversa do ajuste transformado, sem correção para média aritmética.");
      if(center<=0)line("Resultado não positivo. Revise a especificação antes de usar.","warnbox");
      out.dataset.center=String(center);
    }
    panel.querySelector("button").onclick=()=>{for(const {field,slider,initial} of inputs){field.value=initial;if(slider)slider.value=initial}update()};
    panel.ontoggle=()=>{if(panel.open)update()};
  }
  function inspector(root,R,body,isLive){
    const box=document.createElement("section");
    box.className="card inspector";
    root.after(box);
    let seq=0;
    function select(id){
      const a=IE.porId(id),o=R.observacoes.find(row=>row.id===id);
      if(!a||!o)return;
      const ticket=++seq;
      IE.point={project:IE.P.id,id};
      document.querySelectorAll("#moRes .gpt[data-id]").forEach(el=>el.classList.toggle("linked",el.dataset.id===String(id)));
      box.innerHTML='<h3>Inspetor de comparáveis · #'+esc(String(id))+'</h3><p></p><div class="metrics"></div><div class="inspect-actions"><a class="btn" href="#base">Abrir ficha</a><a class="btn" href="#geografia">Mapa</a><button class="btn pri">Simular sem este imóvel</button></div><output aria-live="polite"></output>';
      box.querySelector("p").textContent=[a.endereco,a.bairro,a.fonte,R.matriz.dependente.nome,R.matriz.dependente.transformacao].filter(Boolean).join(" · ");
      const cells=(holder,values)=>values.forEach(([label,x])=>{
        const cell=document.createElement("div"),b=document.createElement("b");
        b.textContent=Number.isFinite(x)?nf4.format(x):"—";cell.append(label,b);holder.append(cell);
      });
      cells(box.querySelector(".metrics"),[["Observado",o.y],["Ajustado",o.ajustado],["Resíduo",o.y-o.ajustado],["Studentizado interno",o.padronizado],["Alavancagem",o.alavancagem],["Cook",o.cook],["Studentizado externo",o.influencia_externa?.studentizado_externo],["DFFITS",o.influencia_externa?.dffits]]);
      if(o.influencia_externa){
        const details=document.createElement("details");
        details.innerHTML="<summary>DFBETAS por coeficiente</summary><div class='metrics'></div>";
        cells(details.querySelector("div"),R.modelo.nomes.map((name,j)=>[name,o.influencia_externa.dfbetas[j]]));
        box.querySelector(".inspect-actions").before(details);
      }else box.querySelector("p").append(" · Influência externa indisponível. Confira o posto, os graus de liberdade e a variância após retirada.");
      const out=box.querySelector("output"),btn=box.querySelector("button");
      btn.onclick=async()=>{
        if(!isLive()){out.textContent="Dados alterados. Refaça o ajuste.";return}
        btn.disabled=true;out.textContent="Recalculando sem o comparável…";
        try{
          const response=await api("/api/modelo",{...body,graficos:false,ids_usados:body.ids_usados.filter(k=>k!==id),registros:body.registros.filter(r=>r.id!==id)});
          if(ticket!==seq||!out.isConnected)return;
          if(!isLive())throw Error("Projeto alterado. Ajuste novamente.");
          if(!response.ok)throw Error(response.j.erro||"Revise o posto e a quantidade de dados.");
          const S=response.j,A=R.modelo,B=S.modelo;
          if(B.n!==A.n-1||JSON.stringify(A.nomes)!==JSON.stringify(B.nomes))throw Error("A retirada mudou a composição do modelo. Comparação suspensa.");
          out.textContent="Cenário temporário · projeto preservado. Confira a fonte antes de decidir. O enquadramento exige revisão profissional.";
          const tab=document.createElement("table");tab.className="t";
          tab.innerHTML="<thead><tr><th>Indicador</th><th>Original</th><th>Simulado</th></tr></thead>";
          const row=(k,a,b)=>{const tr=tab.tBodies[0].insertRow(-1);[k,a,b].forEach(x=>tr.insertCell().textContent=typeof x==="number"?nf4.format(x):x??"—")};
          tab.createTBody();
          for(const [k,name] of Object.entries({n:"Observações",r2_ajustado:"R² ajustado",erro_padrao_regressao:"Erro padrão",F:"F"}))row(name,A[k],B[k]);
          A.nomes.forEach((name,i)=>row(name,A.coeficientes[i],B.coeficientes[i]));
          const x=R.estimativa?.escala_original,y=S.estimativa?.escala_original;
          if(x&&y){
            const d=y.estimativa-x.estimativa;
            row("Valor central · "+(R.unidade_y||""),x.estimativa,y.estimativa);
            row("Variação",0,d);if(x.estimativa)row("Variação %",0,d/x.estimativa*100);
            for(const [k,n] of [["ic","IC"],["ip","Predição"]])for(let i=0;i<2;i++)row(n+(i?" superior":" inferior"),x[k][i],y[k][i]);
          }else out.append(" Sem estimativa comparável. Confira os dados do avaliando.");
          out.append(tab);
        }catch(err){out.textContent="Simulação indisponível. "+err.message}
        finally{btn.disabled=false}
      };
    }
    root.addEventListener("comparavel",e=>select(e.detail));
  }
  function normalizarProjeto(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }
  function resumoProjetos(idx) {
    const ativos = idx.filter(x => !x.arquivado);
    const n = ativos.reduce((total,x)=>total+(Number(x.n)||0),0);
    if(!ativos.length) return idx.length ? 'Consulte os arquivados ou crie uma avaliação.' : 'Crie uma avaliação ou importe um projeto salvo.';
    return ativos.length + (ativos.length === 1 ? ' avaliação ativa' : ' avaliações ativas') +
      ' · ' + n.toLocaleString('pt-BR') + (n === 1 ? ' amostra' : ' amostras');
  }
  function linhasProjetos() {
    const query = normalizarProjeto(IE._filtroProjetos);
    const P = IE.P, lista = IE.indice().filter(x => (IE._arq || !x.arquivado) &&
      normalizarProjeto([x.nome, x.cidade].join(" ")).includes(query));
    if (query && !lista.length) return '<tr><td colspan="5" class="av-none">Nenhuma avaliação encontrada. Tente outro nome ou cidade. <button type="button" class="btn" data-a="limpar">Limpar busca</button></td></tr>';
    return (lista.length ? lista.map(function (x) { return "<tr><td><b>" + esc(x.nome) + "</b>" + (P && P.id === x.id ? ' <span class="chip ok">aberto</span>' : "") + (x.arquivado ? ' <span class="chip">arquivado</span>' : "") + "</td><td>" + esc(x.cidade || "") + '</td><td class="n">' + (x.n || 0) + "</td><td>" + u.dataBR(x.atualizado) + '</td><td style="text-align:right"><button class="btn sm" data-a="abrir" data-id="' + esc(x.id) + '">Abrir</button> <details class="mais"><summary class="btn sm" aria-label="Mais ações de ' + esc(x.nome) + '">Mais</summary><div><button class="btn sm" data-a="dup" data-id="' + esc(x.id) + '">Duplicar</button> <button class="btn sm" data-a="arq" data-id="' + esc(x.id) + '">' + (x.arquivado ? "Restaurar" : "Arquivar") + '</button> <button class="btn sm" data-a="del" data-id="' + esc(x.id) + '">Remover deste aparelho</button></div></details></td></tr>'; }).join("") : '<tr><td colspan="5" class="note"><div class="vm-empty"><img src="/static/obramatch-avalia-project.svg" width="64" height="64" alt="" loading="lazy"><strong>Nenhuma avaliação nesta lista</strong><span>Use “Novo projeto” para começar ou consulte os arquivados.</span></div></td></tr>');
  }
  IE.on("projetoSalvo", function (id) {
    const body = document.querySelector("#view .project-list tbody");
    if (!body) return;
    if (document.querySelector("#view .av-home.vazio") && IE.indice().length) { IE.render(); return; } // chegou um projeto (nuvem ou outra aba)
    body.innerHTML = linhasProjetos();
    const resumo = document.querySelector("#view .av-home p");
    if(resumo) resumo.textContent = resumoProjetos(IE.indice());
    const nome = document.querySelector('#view input[data-k="nome"]');
    if (nome && IE.P?.id === id && document.activeElement !== nome) nome.value = IE.P.nome;
  });
  IE.mod.projetos = function (v) {
    if (IE.atual !== "projetos") IE._filtroProjetos = "";
    var P = IE.P, idx = IE.indice(), mostrarArq = !!IE._arq;
    var iniciarPesquisa = IE.atual === "pesquisa" && !P;
    var h = iniciarPesquisa ? '<h2>Pesquisa de mercado</h2><p class="note">Crie ou abra um projeto para iniciar a pesquisa.</p>' : '<h2>Projetos</h2><p class="note">Armazenados neste navegador. Use Exportar para backup.</p>';
    var actions = '<button class="btn pri" id="pNovo">' + (iniciarPesquisa ? "Iniciar pesquisa" : "Nova avaliação") + '</button><button type="button" class="btn" id="importarArquivo">Importar</button><input type="file" id="pImp" accept=".json,application/json" hidden>';
    if (!iniciarPesquisa) {
      const resumo = resumoProjetos(idx);
      h = idx.length ? '<section class="av-home"><div><h1>Avaliações</h1><p>'+resumo+'</p></div><div class="av-actions">'+actions+'</div></section>' :
        '<section class="av-home vazio"><div><h1>Comece sua primeira avaliação</h1><p>Do cadastro do imóvel à minuta do laudo, etapa por etapa.</p><div class="av-actions">'+actions+'</div></div><img src="/static/edificio.webp" width="1100" height="733" alt="" fetchpriority="high"></section>'+
        '<ol class="av-etapas"><li><b>Descreva o imóvel</b><span>Endereço, área, idade e estado de conservação.</span></li><li><b>Pesquise o mercado</b><span>Busque anúncios, importe uma planilha ou digite os dados.</span></li><li><b>Ajuste o modelo</b><span>O app calcula, mostra os gráficos e aponta o que conferir.</span></li><li><b>Entregue a minuta</b><span>Texto, tabelas e exportação para PDF e Excel.</span></li></ol>';
    }
    if(!iniciarPesquisa){
      var all=P?P.amostras:[], enabled=all.filter(a=>a.usar), target=!P?"":!all.length?"pesquisa":!enabled.length?"base":!P.avaliando.area_privativa?"avaliando":"modelo";
      var task=!P?"Crie ou importe sua primeira avaliação":({pesquisa:"Pesquise imóveis comparáveis",base:"Confira os dados e habilite os comparáveis",avaliando:"Revise a caracterização do imóvel",modelo:"Confira as variáveis e ajuste o modelo"})[target];
      var info=P?esc(P.nome)+" · "+enabled.length+" de "+all.length+" elementos habilitados":"Exporte uma cópia de segurança ao terminar.";
      var latest=P&&IE.ultimoModelo?.R;
      if(latest){
        var estimate=latest.estimativa?.escala_original;
        info+=" · "+latest.modelo.n+" usados · "+latest.modelo.k+" regressores";
        if(estimate)info+=" · Ajuste central "+nf2.format(estimate.estimativa)+" "+esc(latest.unidade_y||"")+" · IC "+Math.round(100*latest.modelo.nivel_confianca)+"% de "+estimate.ic.map(x=>x==null?"—":nf2.format(x)).join(" a ");
        task="Revise o ajuste e as pendências normativas";target="modelo";
      }
      if (P) h+='<section class="next-step"><div><small>Projeto em andamento</small><strong>'+task+'</strong>'+info+'</div>'+'<a class="btn pri" href="#'+target+'">Continuar avaliação →</a>'+'</section>';
    }

    h += '<div class="card project-tools"' + (!iniciarPesquisa && !idx.length ? " hidden" : "") + '>' + (iniciarPesquisa ? actions : '<input id="avBusca" type="search"' + (idx.length > 3 ? "" : " hidden") + ' placeholder="Buscar por projeto ou cidade" aria-label="Buscar por projeto ou cidade" autocomplete="off">') + '<label' + (idx.some(x => x.arquivado) ? "" : " hidden") + '><input type="checkbox" id="pArq"' + (mostrarArq ? " checked" : "") + '> Incluir arquivados</label></div>';
    h += '<div class="card project-list"' + (!iniciarPesquisa && !idx.length ? " hidden" : "") + '><table class="t"><thead><tr><th>Projeto</th><th>Cidade</th><th class="n">Amostras</th><th>Atualizado</th><th></th></tr></thead><tbody>' + linhasProjetos() + "</tbody></table></div>";
    h += '<div class="start-paths"><a href="#academia" aria-label="Academia"><strong>Academia</strong><span>Trilha de ' + (window.Curriculo ? window.Curriculo.modulos.length + ' módulos' : 'módulos') + '</span></a><a href="/static/estudo.html#decidir"><strong>Treinar decisões</strong><span>Leia gráficos e resolva encomendas simuladas</span></a></div>';
    if (P) {
      h += '<details class="card av-dados"><summary>Dados e histórico de ' + esc(P.nome) + '</summary><div class="grid2"><label class="f">Nome do trabalho<input data-k="nome" value="' + esc(P.nome) + '"></label><label class="f">Contratante<input data-k="contratante" value="' + esc(P.contratante) + '"></label><label class="f">Finalidade da avaliação<input data-k="finalidade_trabalho" placeholder="ex.: garantia, partilha, compra e venda" value="' + esc(P.finalidade_trabalho) + '"></label><label class="f">Data de referência dos dados<input type="date" data-k="data_ref" value="' + esc(P.data_ref) + '"></label></div><label class="f" style="margin-top:8px">Observações<textarea rows="2" data-k="observacoes">' + esc(P.observacoes) + "</textarea></label>" +
        '<h3>Parâmetros originais da coleta (imutáveis)</h3>' + (P.params_originais ? '<pre style="margin:0;font:12px var(--mono);background:var(--surface-2);padding:8px;border-radius:8px;overflow:auto">' + esc(JSON.stringify(P.params_originais, null, 1)) + "</pre><p class='note'>Registrados no momento da coleta" + (P.meta ? " (" + esc(P.meta.quando) + ", " + esc(P.meta.fontes) + ")" : "") + ". Filtros de <b>coleta</b> são estes; os filtros da planilha são apenas de <b>visualização</b> e não apagam dados.</p>" : '<p class="note">Projeto sem coleta automatizada vinculada.</p>') +
        '<h3>Histórico do projeto</h3><ul class="hist" style="font-size:12px;max-height:160px;overflow:auto">' + P.historico_projeto.slice().reverse().slice(0, 40).map(function (e) { return "<li>" + u.dataBR(e.t) + " · " + esc(e.tipo) + (e.nota ? " — " + esc(e.nota) : "") + "</li>"; }).join("") + "</ul></details>";
    }
    v.innerHTML = '<div class="page">' + h + "</div>";
    IE.sync?.painel(v);
    const busca = v.querySelector("#avBusca");
    if (busca) {
      busca.value = IE._filtroProjetos || "";
      busca.oninput = function () {
        IE._filtroProjetos = busca.value;
        v.querySelector(".project-list tbody").innerHTML = linhasProjetos();
      };
    }
    $(".project-list",v).addEventListener("click", function (e) { var b = e.target.closest("button[data-a]"); if (!b) return; var id = b.dataset.id, a = b.dataset.a;
      if (a === "limpar" && busca) { busca.value = ""; busca.oninput(); busca.focus(); return; }
      if (a === "abrir") { IE.abrir(id); location.hash = "base"; IE.render(); } else if (a === "dup") { var n = IE.duplicar(id); u.toast(n ? "Projeto duplicado" : "Falha ao duplicar", !n); IE.render(); } else if (a === "arq") { var x = IE.indice().filter(function (i) { return i.id === id; })[0]; IE.arquivar(id, !x.arquivado); if (IE.P && IE.P.id === id) IE.P.arquivado = !x.arquivado; IE.render(); }
      else if (a === "del") { if (confirm("Remover deste navegador? Alterações não sincronizadas serão perdidas. Uma cópia já sincronizada continuará na nuvem.")) { IE.removerProjeto(id); if (IE.P && IE.P.id === id) { IE.P = null; IE.prefs.ultimo = null; IE.savePrefs(); } IE.render(); } } });
    $(".page",v).addEventListener("click", function (e) { v.querySelectorAll(".project-list .mais[open]").forEach(function (d) { if (!d.contains(e.target)) d.open = false; }); });
    $("#importarArquivo",v).addEventListener("click", function () { $("#pImp",v).click(); });
    $("#pNovo", v).addEventListener("click", function () { var destino = ["pesquisa", "base"].includes(IE.atual) ? IE.atual : "projetos"; IE._filtroProjetos = ""; var p = IE.novoProjeto("Novo projeto"); IEDB.setProj(p.id, JSON.stringify(p)).catch(function () {}); IE.abrir(p.id); IE.salvar(true); location.hash = destino; IE.render(); if (destino === "projetos") { $("#projNome").focus(); $("#projNome").select(); } });
    $("#pArq", v).addEventListener("change", function () { IE._arq = this.checked; IE.render(); });
    $("#pImp", v).addEventListener("change", function () { var f = this.files[0]; if (!f) return; f.text().then(IE.importarProjeto).then(function (id) { IE._filtroProjetos = ""; IE.abrir(id); IE.origemMsg = "Importado de backup"; var c = IE.ultimaRestauracaoCub; u.toast("Projeto importado" + (c ? (c.erro ? ". " + c.erro : ". Histórico CUB: " + c.salvos + " novos, " + c.ja_existiam + " já existiam, " + c.conflitos + " em conflito (não sobrescritos)") : "")); location.hash = "base"; IE.render(); }, function (e) { u.toast(e.message, true); }); this.value = ""; });
    $$("input[data-k],textarea[data-k]", v).forEach(function (i) { i.addEventListener("change", function () { P[i.dataset.k] = i.value; if (i.dataset.k === "nome") $("#projNome").value = i.value; P.historico_projeto.push({ t: u.agora(), tipo: "edicao", nota: i.dataset.k }); IE.salvar(); }); });
  };
  IE.registrar("projetos", "Projetos", IE.mod.projetos);

  /* Recuperação: coleta ausente do servidor e sem cópia local. Nunca redireciona em silêncio. */
  IE.mod.recuperar = function (v) {
    v.innerHTML = '<div class="page rec"><div class="vm-band"><img src="/static/obramatch-avalia-document.svg" width="52" height="52" alt="" loading="lazy"><div><strong>Recuperação de projeto</strong><p>Seus projetos locais continuam preservados.</p></div></div><h2>Projeto indisponível neste dispositivo.</h2><p>A coleta não está mais disponível no servidor e não foi encontrada uma cópia local.</p>' +
      (IE.recRede ? '<p class="note">Não foi possível consultar o servidor agora. Verifique a conexão antes de refazer a pesquisa.</p>' : "") +
      '<p class="note">Coleta solicitada: <code>' + esc(IE.recId || "") + '</code>. Projetos já salvos neste navegador não foram afetados.</p>' +
      '<div class="acoes"><button class="btn pri" id="rP">Abrir meus projetos</button><label class="btn">Importar backup<input type="file" id="rI" accept=".json,application/json" hidden></label><button class="btn" id="rR">Refazer pesquisa</button></div><p class="note" id="rMsg" role="status"></p></div>';
    $("#rP", v).addEventListener("click", function () { IE.ir("projetos"); });
    $("#rR", v).addEventListener("click", function () { location.href = "/base#pesquisa"; });
    $("#rI", v).addEventListener("change", function () { var f = this.files[0]; if (!f) return; var m = $("#rMsg", v);
      if (f.size > IEDB.LIM.backup_mb * 1e6) { m.textContent = "Arquivo maior que " + IEDB.LIM.backup_mb + " MB."; return; }
      f.text().then(IE.importarProjeto).then(function (id) { IE.abrir(id); IE.origemMsg = "Importado de backup"; location.hash = "base"; IE.render(); }, function (e) { m.textContent = e.message; }); });
  };
  IE.registrar("recuperar", "Projeto indisponível", IE.mod.recuperar);

  /* ================= Imóvel avaliando ================= */
  IE.mod.avaliando = function (v) {
    var P = IE.P, A = P.avaliando; A.extras = A.extras || {};
    function inp(k, rot, ph, tipo) { return '<label class="f">' + rot + '<input data-k="' + k + '" ' + (tipo === "num" ? 'inputmode="decimal"' : "") + ' value="' + esc(A[k] == null ? "" : A[k]) + '" placeholder="' + (ph || "") + '"></label>'; }
    var extras = P.variaveis.filter(function (x) { return x.origem !== "coleta" && x.tipo !== "derivada"; });
    var h = '<h2>Imóvel avaliando</h2><p class="note">Valores usados na estimativa do Modelo. Nada é inferido automaticamente.</p><div class="card"><div class="grid2">' +
      inp("endereco", "Endereço") + inp("bairro", "Bairro") + inp("latitude", "Latitude (graus decimais)", "-8.1234", "num") + inp("longitude", "Longitude (graus decimais)", "-34.9012", "num") + inp("tipologia", "Tipologia") +
      inp("area_privativa", "Área privativa (m²)", "", "num") + inp("area_construida", "Área construída (m²)", "", "num") + inp("area_territorial", "Área territorial (m²)", "", "num") + inp("padrao", "Padrão construtivo") + inp("conservacao", "Estado de conservação") + inp("idade", "Idade (anos)", "", "num") +
      inp("quartos", "Quartos", "", "num") + inp("suites", "Suítes", "", "num") + inp("banheiros", "Banheiros", "", "num") + inp("vagas", "Vagas", "", "num") + inp("andar", "Andar", "", "num") +
      ["elevador", "piscina", "varanda", "vista_mar", "condominio", "iptu"].map(function (k) { return inp(k, IE.colDef(k).label, k === "condominio" || k === "iptu" ? "" : "0 ou 1", "num"); }).join("") + "</div>" +
      '<label class="f" style="margin-top:8px">Características específicas<textarea rows="2" data-k="caracteristicas">' + esc(A.caracteristicas) + "</textarea></label></div>";
    if (extras.length) h += '<div class="card"><h3 style="margin-top:0">Variáveis personalizadas</h3><div class="grid2">' + extras.map(function (x) { return '<label class="f">' + esc(x.nome) + (x.unidade ? " (" + esc(x.unidade) + ")" : "") + '<input data-x="' + esc(x.campo) + '" value="' + esc(A.extras[x.campo] == null ? "" : A.extras[x.campo]) + '"></label>'; }).join("") + "</div></div>";
    h += '<div class="card"><h3 style="margin-top:0">Fotografias do avaliando</h3><p class="note">Registre links (um por linha) de fotografias do imóvel avaliando feitas na vistoria. Elas ficam neste projeto e entram nas fichas e na documentação fotográfica.</p><textarea rows="3" data-k="fotos_txt" style="width:100%;border:1px solid var(--line-2);border-radius:7px;background:var(--surface);padding:6px">' + esc((A.fotos || []).join("\n")) + "</textarea></div>";
    pagina(v, h);
    $$("input[data-k],textarea[data-k]", v).forEach(function (i) { i.addEventListener("change", function () { var k = i.dataset.k; if (k === "fotos_txt") A.fotos = i.value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean); else A[k] = i.value; P.historico_projeto.push({ t: u.agora(), tipo: "avaliando", nota: k }); IE.salvar(); }); });
    $$("input[data-x]", v).forEach(function (i) { i.addEventListener("change", function () { A.extras[i.dataset.x] = i.value; IE.salvar(); }); });
  };
  IE.registrar("avaliando", "Imóvel avaliando", IE.mod.avaliando);

  /* ================= Pesquisa de mercado ================= */
  IE.mod.pesquisa = function (v) {
    var P = IE.P, par = P.params_originais || {};
    var h = '<h2>Pesquisa de mercado</h2><div class="vm-band"><img src="/static/obramatch-avalia-data.svg" width="52" height="52" alt="" loading="lazy"><div><strong>Construa uma base fundamentada</strong><p>Colete ofertas, importe dados ou cadastre amostras manualmente.</p></div></div><div class="cols2"><div class="card"><h3 style="margin-top:0">Coleta automatizada</h3><form id="fColeta"><div class="grid2">' +
      '<label class="f">UF<input name="uf" maxlength="2" required value="' + esc(par.uf || "") + '" style="text-transform:uppercase"></label><label class="f">Cidade(s)<input name="cidade" required placeholder="ex.: Jaboatão; Maceió" value="' + esc(par.cidade || "") + '"></label><label class="f">Bairro(s) (opcional)' + ajuda("multi_local") + '<input name="bairro" placeholder="ex.: Candeias, Piedade; Maceió: Prado, Poço" value="' + esc(par.bairro || "") + '"></label>' +
      '<label class="f">Tipo<select name="tipo_imovel">' + ["APARTAMENTO", "CASA", "TERRENO", "COMERCIAL"].map(function (t) { return "<option" + (par.tipo_imovel === t ? " selected" : "") + ">" + t + "</option>"; }).join("") + '</select></label><label class="f">Finalidade<select name="finalidade"><option value="VENDA">Venda (oferta)</option><option value="LOCACAO"' + (par.finalidade === "LOCACAO" ? " selected" : "") + '>Locação</option></select></label>' +
      '<label class="f">Área mín. (m²)<input name="area_min" inputmode="decimal" placeholder="sem mínimo"></label><label class="f">Área máx. (m²)<input name="area_max" inputmode="decimal" placeholder="sem máximo"></label><label class="f">Quartos (mín.)<input name="quartos_min" inputmode="numeric"></label><label class="f">Preço mín. (R$)<input name="preco_min" inputmode="numeric" placeholder="sem mínimo"></label><label class="f">Preço máx. (R$)<input name="preco_max" inputmode="numeric" placeholder="sem máximo"></label>' +
      '<label class="f">Páginas por fonte<select name="limite_paginas">' + [1, 2, 3, 5, 10, 20].map(function (n) { return "<option" + (n === 5 ? " selected" : "") + ">" + n + "</option>"; }).join("") + '</select></label></div>' +
      '<fieldset style="border:0;padding:0;margin:10px 0 0;display:flex;gap:14px;flex-wrap:wrap"><legend class="note" style="padding:0">Fontes</legend><label><input type="checkbox" name="fontes" value="chaves" checked> Chaves na Mão (canal oficial MCP)</label><label><input type="checkbox" name="fontes" value="olx"> OLX (bloqueia servidores em nuvem; pode retornar vazio)</label></fieldset>' +
      '<p class="note">Cada coleta gera um projeto novo com os parâmetros registrados de forma imutável. Preços de anúncios são <b>ofertas</b>, não transações. Use apenas dados e fotos conforme os termos de cada fonte.</p><div style="display:flex;gap:8px;align-items:center"><button class="btn pri" id="cGo">Coletar</button><span id="cSt" class="note"></span></div></form></div>' +
      '<div><div class="card"><h3 style="margin-top:0">Importar planilha (CSV)</h3><p class="note">Colunas reconhecidas por nome (preço, área, bairro, quartos, vagas, latitude…). Colunas desconhecidas viram <b>novas variáveis</b>. Excel: salve como CSV.</p><input type="file" id="iArq" accept=".csv,.tsv,.txt,text/csv"><p class="note" style="margin:6px 0 2px">ou cole aqui (copiado do Excel):</p><textarea id="iTxt" rows="4" style="width:100%;border:1px solid var(--line-2);border-radius:7px;background:var(--surface);padding:6px;font:12px var(--mono)"></textarea><button class="btn" id="iGo" style="margin-top:6px">Importar para o projeto atual</button></div>' +
      '<div class="card"><h3 style="margin-top:0">Cadastro manual e complementar</h3><p class="note">Abra a <b>Base amostral</b> e use <b>+ Amostra</b>. Para pesquisa complementar (ITBI, cartório, corretores), registre o dado com Natureza "transação" ou "oferta" e a Fonte correspondente.</p><button class="btn" id="mBase">Ir para a Base amostral</button> <button class="btn" id="mBanco">Reaproveitar dados do banco</button></div></div></div>';
    pagina(v, h); var form = $("#fColeta", v), st = $("#cSt", v), job = null, tm = null;
    form.addEventListener("submit", function (e) { e.preventDefault(); var fd = new FormData(form); if (!fd.getAll("fontes").length) return u.toast("Escolha ao menos uma fonte.", true); $("#cGo", v).disabled = true; st.textContent = "Iniciando…";
      fetch("/coleta", { method: "POST", body: fd }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (x) { if (!x.ok) throw new Error(x.j.erro || "Falha ao iniciar."); job = x.j.id; poll(); }).catch(function (er) { st.textContent = er.message; $("#cGo", v).disabled = false; }); });
    function poll() { fetch("/coleta/" + job).then(function (r) { return r.json(); }).then(function (j) { if (j.erro && !j.estado) { st.textContent = j.erro; $("#cGo", v).disabled = false; return; } st.innerHTML = j.estado === "rodando" ? "Coletando" + (j.local ? " " + esc(j.local) : "") + "… página " + j.pagina + ", " + j.encontrados + " anúncios (" + j.segundos + "s)" + (j.encontrados > 0 ? ' · <a href="/coleta/' + job + '/resultado">abrir os já coletados</a>' : "") : esc(j.estado);
      if (j.estado === "concluida" || j.estado === "interrompida") { st.textContent = "Concluída: " + j.encontrados + " anúncios. Abrindo a base…"; location.href = "/coleta/" + job + "/resultado"; } else if (j.estado === "erro") { st.textContent = j.erro; $("#cGo", v).disabled = false; } else tm = setTimeout(poll, 1500); }).catch(function () { tm = setTimeout(poll, 3000); }); }
    IE.sair = function () { clearTimeout(tm); };
    function imp(txt, nome) { try { var r = IE.importarCSV(txt, nome); u.toast(r.n + " amostra(s) importadas" + (r.novasVars.length ? "; novas variáveis: " + r.novasVars.join(", ") : "")); location.hash = "base"; IE.render(); } catch (e) { u.toast(e.message, true); } }
    $("#iArq", v).addEventListener("change", function () { var f = this.files[0]; if (f) f.text().then(function (t) { imp(t, f.name); }); }); $("#iGo", v).addEventListener("click", function () { var t = $("#iTxt", v).value; if (t.trim()) imp(t, "Colado"); else u.toast("Cole os dados ou escolha um arquivo.", true); });
    $("#mBase", v).addEventListener("click", function () { IE.ir("base"); }); $("#mBanco", v).addEventListener("click", function () { IE.ir("banco"); });
  };
  IE.registrar("pesquisa", "Pesquisa de mercado", IE.mod.pesquisa);

  /* ================= Variáveis ================= */
  IE.mod.variaveis = function (v) {
    var P = IE.P, V = P.variaveis;
    var cab = ["Nome", "Papel", "Tipo", "Codificação", "Forma"];
    var h = '<h2>Variáveis</h2><div class="var-tools"><button class="btn pri" id="vNova">+ Nova variável</button><button id="vSituacao" class="btn">Situação · Oferta ou Venda</button><a href="#base">Voltar à tabela</a></div><p class="note">Escolha o papel de cada variável. Se preferir, o <a href="#laboratorio">Laboratório</a> sugere as melhores combinações.</p><details><summary>Como configurar o modelo</summary><p class="note">Papel de cada variável no modelo. Derivadas, proxy e geográficas: registrar regra e fonte. <b>Bairro:</b> pela NBR 14653-2 (8.2.1.2.2), com muitos bairros use <b>proxy</b> (índice externo publicado por bairro, ex.: renda média) ou <b>códigos alocados</b> (escala 1, 2, 3… com critério explícito): os dois entram como uma coluna só. Uma variável por bairro só quando há dados de sobra.</p></details>' +
      '<div class="card" style="overflow:auto"><table class="t t-cards" id="tVar"><thead><tr>' + cab.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "<th></th></tr></thead><tbody>" + grupoVar("No modelo", function (x) { return x.papel !== "ignorar"; }) + grupoVar("Fora do modelo", function (x) { return x.papel === "ignorar"; }) + '</tbody></table></div><div id="vDet"></div>';
    pagina(v, h);
    function grupoVar(t, f) { var l = V.map(function (x, i) { return f(x) ? linhaVar(x, i) : ""; }).join(""); return l ? '<tr class="titulo"><td data-th="">' + t + "</td></tr>" + l : ""; }
    function linhaVar(x, i) {
      var tr = ["nenhuma", "ln", "raiz", "inversa", "quadrado"];
      var td = function (th, cls, h) { return '<td data-th="' + th + '" class="' + cls + '">' + h + "</td>"; };
      return '<tr data-i="' + i + '"' + (x.papel === "ignorar" ? ' class="fora"' : "") + ">" + td("Nome", "nome", '<input data-f="nome" value="' + esc(x.nome) + '">') +
        td("Papel", "", '<select data-f="papel">' + ["dependente", "independente", "ignorar"].map(function (t) { return '<option value="' + t + '"' + (x.papel === t ? " selected" : "") + ">" + ROT[t] + "</option>"; }).join("") + "</select>") +
        td("Tipo", "tipo", '<select data-f="tipo">' + optTipos(x.tipo) + "</select>") + td("Codificação", "so-modelo", celulaCodigo(x)) +
        td("Forma", "so-modelo", '<select data-f="transformacao">' + tr.map(function (t) { return optT(t, x.transformacao, TRANS_ROT); }).join("") + "</select>") +
        td("", "mais", '<button type="button" class="btn sm" data-o="mais" aria-expanded="false">Detalhes</button>') +
        td("Na tabela", "sec", '<button class="btn sm" data-o="toggle">' + (P.colunas.includes(x.campo) ? "Ocultar" : "Mostrar") + '</button> <button class="btn sm" data-o="open">Preencher</button>') +
        td("Unidade", "sec", '<input data-f="unidade" value="' + esc(x.unidade) + '">') + td("Origem ou regra", "sec", '<input data-f="regra" value="' + esc(x.regra || (x.origem === "coleta" ? "origem: coleta" : x.origem)) + '">') +
        td("Validação", "sec", '<input data-f="validacao" value="' + esc(x.validacao) + '" placeholder="ex.: > 0">') + td("Nome técnico", "sec", "<code>" + esc(x.tecnico) + "</code>") +
        (x.origem === "coleta" ? "" : td("", "sec", '<button class="btn sm" data-o="del">Excluir variável</button>')) + "</tr>";
    }
    $("#tVar",v).addEventListener("change", function (e) { var t = e.target, tr = t.closest("tr[data-i]"); if (!tr || !t.dataset.f) return; var x = V[+tr.dataset.i], f = t.dataset.f, novo = t.value, antes = JSON.parse(JSON.stringify(x));
      function volta() { Object.keys(x).forEach(function (k) { delete x[k]; }); Object.assign(x, antes); IE.render(); }
      function grava() { P.historico_projeto.push({ t: u.agora(), tipo: "variavel", nota: x.nome + ": " + f + " = " + novo }); IE.salvar(); if (f === "papel" || f === "tipo") IE.render(); }
      if (f === "papel" && novo === "dependente") { V.forEach(function (o) { if (o.papel === "dependente") o.papel = "ignorar"; }); } x[f] = novo; if (f === "nome") x.tecnico = IE.slug(novo);
      if (f === "tipo") {
        if (novo !== antes.tipo) { x.mapa = null; x.justificativa = ""; delete x.niveis; }
        x.codificacao = novo === "nominal" ? "indicadoras" : "nenhuma";
        if (novo === "nominal" && x.papel === "independente") x.indicadorasEscolhidas = true; else delete x.indicadorasEscolhidas;
      }
      var pede = (f === "papel" && novo === "independente") || (f === "tipo" && (x.papel === "independente" || novo === "ordinal")) ? IE.escala.falta(x) : null;
      if (pede && IE.escala.categorias_de(x).length) return pedirEscala(x, pede, grava, volta);
      grava(); });
    $("#tVar",v).addEventListener("click", function (e) { var b = e.target.closest("button[data-o]"); if (!b) return; var tr = b.closest("tr"), x = V[+tr.dataset.i];
      if(b.dataset.o==="mais"){const a=tr.classList.toggle("aberta");b.setAttribute("aria-expanded",a);b.textContent=a?"Fechar":"Detalhes";return}
      if(b.dataset.o==="open")return abrirCampo(x.campo);
      if(b.dataset.o==="toggle"){
        const visible=P.colunas.includes(x.campo);
        if(visible&&P.colunas.length===1)return u.toast("Mantenha ao menos uma coluna.",true);
        if(visible)P.colunas=P.colunas.filter(k=>k!==x.campo);
        else P.colunas.push(x.campo);
        b.textContent=visible?"Mostrar":"Ocultar";
        IE.salvar(true,true);return;
      }
      if (b.dataset.o === "del") { if (confirm("Excluir a variável " + x.nome + "? Os valores digitados nessa coluna serão mantidos nas amostras, mas ela sai do modelo.")) { V.splice(+tr.dataset.i, 1); P.colunas = P.colunas.filter(function (k) { return k !== x.campo; }); IE.salvar(); IE.render(); } }
      if (b.dataset.o === "mapa") pedirEscala(x, x.tipo === "proxy" ? "proxy" : "ordinal", function () { IE.salvar(); IE.render(); }); });
    function abrirCampo(k){
      if(!P.colunas.includes(k)){P.colunas.splice(2,0,k);IE.salvar(true,true);}
      IE.mostrarCampo=k;IE.ir("base");
    }
    $("#vSituacao",v).onclick=()=>abrirCampo("natureza");
    $("#vNova",v).onclick=function(){IE.novaColuna(this,abrirCampo)};
    IE.sair=IE.fechaPop;
  };
  IE.registrar("variaveis", "Variáveis", IE.mod.variaveis);

  /* ================= Análise exploratória ================= */
  IE.mod.exploratoria = function (v) {
    var P = IE.P, vn = varsNum(), vc = varsCat(), usadas = P.amostras.filter(function (a) { return a.usar; }).length;
    pagina(v, '<h2>Análise exploratória</h2>' + IE.copiloto(P) + '<p class="note">n = ' + usadas + " (amostras marcadas em Usar). Indicadores exploratórios; não eliminam outliers.</p><div id=\"exR\" class=\"note\">Calculando…</div>");
    var exAlvo = $("#exR", v), regs = IE.registrosAnalise(true), nums = vn.map(function (x) { return x.campo; }), cats = vc.map(function (x) { return x.campo; });
    if (!regs.length) { $("#exR", v).innerHTML = "Nenhuma amostra na análise."; return; }
    api("/api/exploratoria", { registros: regs, numericas: nums, categoricas: cats.concat(["fonte"]) }).then(function (x) {
      if (!exAlvo.isConnected || IE.P !== P) return;
      if (!x.ok) { $("#exR", v).textContent = "Falha: " + (x.j.erro || ""); return; } var E = x.j, nome = {}; P.variaveis.forEach(function (o) { nome[o.campo] = o.nome; }); var nm = function (k) { return nome[k] || k; }; var h = "";
      var linhas = Object.keys(E.numericas).filter(function (k) { return E.numericas[k].n > 0; });
      h += '<div class="card" style="overflow:auto"><h3 style="margin-top:0">Estatística descritiva</h3><table class="t"><thead><tr><th>Variável</th><th class="n">n</th><th class="n">Média</th><th class="n">Mediana</th><th>Moda</th><th class="n">Mín.</th><th class="n">Máx.</th><th class="n">Amplitude</th><th class="n">Desvio-padrão</th><th class="n">Variância</th><th class="n">CV</th><th class="n">Q1</th><th class="n">Q3</th><th class="n">IIQ</th><th class="n">P10</th><th class="n">P90</th></tr></thead><tbody>' +
        linhas.map(function (k) { var d = E.numericas[k]; var f = function (x) { return x == null ? "–" : nf2.format(x); }; return "<tr><td>" + esc(nm(k)) + '</td><td class="n">' + d.n + '</td><td class="n">' + f(d.media) + '</td><td class="n">' + f(d.mediana) + "</td><td>" + (d.moda.length ? d.moda.slice(0, 3).map(nf2.format).join("; ") : "–") + '</td><td class="n">' + f(d.minimo) + '</td><td class="n">' + f(d.maximo) + '</td><td class="n">' + f(d.amplitude) + '</td><td class="n">' + f(d.desvio_padrao) + '</td><td class="n">' + f(d.variancia) + '</td><td class="n">' + (d.coef_variacao == null ? "–" : nf2.format(d.coef_variacao * 100) + "%") + '</td><td class="n">' + f(d.q1) + '</td><td class="n">' + f(d.q3) + '</td><td class="n">' + f(d.iqr) + '</td><td class="n">' + f(d.percentis["10"]) + '</td><td class="n">' + f(d.percentis["90"]) + "</td></tr>"; }).join("") + "</tbody></table></div>";
      var ruim = Object.keys(E.qualidade).filter(function (k) { return E.qualidade[k].alertas.length; });
      h += '<div class="cols2"><div class="card"><h3 style="margin-top:0">Qualidade dos dados</h3><table class="t"><thead><tr><th>Variável</th><th class="n">Completude</th><th>Alertas</th></tr></thead><tbody>' + Object.keys(E.qualidade).map(function (k) { var q = E.qualidade[k]; return "<tr><td>" + esc(nm(k)) + '</td><td class="n">' + q.completude_pct + "%</td><td>" + (q.alertas.length ? '<span class="chip warn">' + esc(q.alertas.join("; ")) + "</span>" : '<span class="note">—</span>') + "</td></tr>"; }).join("") + "</tbody></table>" + (ruim.length ? "" : '<p class="note">Sem alertas.</p>') + "</div>";
      h += '<div class="card"><h3 style="margin-top:0">Possíveis valores atípicos (sinalizados)</h3><p class="note">Critério de Tukey (1,5×IIQ). Apenas sinalização: nenhuma amostra é removida.</p>' + (linhas.map(function (k) { var o = E.numericas[k].possiveis_outliers; return o && o.length ? "<p style='margin:4px 0'><b>" + esc(nm(k)) + "</b>: #" + o.slice(0, 15).join(", #") + (o.length > 15 ? " … (+" + (o.length - 15) + ")" : "") + "</p>" : ""; }).join("") || '<p class="note">Nenhum sinalizado.</p>') + "</div></div>";
      var yv = P.variaveis.filter(function (o) { return o.papel === "dependente"; })[0], yk = yv ? yv.campo : "valor_unitario";
      h += '<div class="card"><h3 style="margin-top:0">Distribuição</h3><label class="f" style="max-width:300px">Variável<select id="exV">' + linhas.map(function (k) { return '<option value="' + esc(k) + '"' + (k === yk ? " selected" : "") + ">" + esc(nm(k)) + "</option>"; }).join("") + '</select></label><div class="cols2" style="margin-top:8px"><div id="exH"></div><div id="exB"></div></div></div>';
      h += '<div class="card"><h3 style="margin-top:0">Dispersão</h3><div class="grid2" style="max-width:560px"><label class="f">Eixo X<select id="dX">' + linhas.map(function (k) { return '<option value="' + esc(k) + '"' + (k === "area_privativa" ? " selected" : "") + ">" + esc(nm(k)) + "</option>"; }).join("") + '</select></label><label class="f">Eixo Y<select id="dY">' + linhas.map(function (k) { return '<option value="' + esc(k) + '"' + (k === yk ? " selected" : "") + ">" + esc(nm(k)) + "</option>"; }).join("") + '</select></label></div><div id="exD" style="max-width:520px"></div></div>';
      var cs = E.correlacao.variaveis;
      if (cs.length >= 2) { h += '<div class="card" style="overflow:auto"><h3 style="margin-top:0">Matriz de correlação (Pearson)</h3><table class="t heat"><thead><tr><th></th>' + cs.map(function (k) { return '<th class="n" title="' + esc(nm(k)) + '">' + esc(nm(k).slice(0, 9)) + "</th>"; }).join("") + "</tr></thead><tbody>" + E.correlacao.matriz.map(function (r, i) { return "<tr><th>" + esc(nm(cs[i])) + "</th>" + r.map(function (x) { return '<td style="' + corHeat(x) + '">' + (x == null ? "–" : nf2.format(x)) + "</td>"; }).join("") + "</tr>"; }).join("") + '</tbody></table><p class="note">Correlação elevada entre variáveis independentes sinaliza redundância/multicolinearidade a verificar (' + (E.correlacoes_elevadas.length ? E.correlacoes_elevadas.map(function (c) { return esc(nm(c.a)) + " × " + esc(nm(c.b)) + " = " + nf2.format(c.r); }).join("; ") : "nenhum par com |r| ≥ 0,8") + "). A correlação isolada <b>não</b> decide a composição do modelo.</p></div>"; }
      h += '<div class="card"><h3 style="margin-top:0">Distribuição por categoria</h3><label class="f" style="max-width:300px">Agrupar por<select id="exG">' + cats.concat(["fonte"]).map(function (k) { return '<option value="' + esc(k) + '"' + (k === "bairro" ? " selected" : "") + ">" + esc(nm(k)) + "</option>"; }).join("") + '</select></label><div id="exGr" style="max-width:560px"></div><div id="exGt" class="note"></div></div>';
      h += '<div class="card"><h3 style="margin-top:0">Distribuição por faixa de área</h3><div id="exF" style="max-width:560px"></div></div>';
      $("#exR", v).innerHTML = h; $("#exR", v).className = "";
      const heat=v.querySelector("#exR .heat");
      if(heat)IE.ligarMatriz?.(heat,cs,nm,pinta);
      function col(k) { return regs.map(function (r) { return r[k]; }); }
      function pinta() { var k = $("#exV", v).value; $("#exH", v).innerHTML = C.hist(col(k), nm(k)); $("#exB", v).innerHTML = C.box([["Todas", col(k).filter(function (z) { return z != null; })]]);
        var X = $("#dX", v).value, Y = $("#dY", v).value; var ptsD = regs.map(function (r) { return [r[X], r[Y], r.id]; }); $("#exD", v).innerHTML = IE.G.dispReta(ptsD, nm(X), nm(Y)) || C.disp(ptsD, nm(X), nm(Y));
        var g = $("#exG", v).value, gr = {}; regs.forEach(function (r) { var c = r[g] == null || r[g] === "" ? "(não informado)" : String(r[g]), y = r[yk]; if (y != null) (gr[c] = gr[c] || []).push(y); });
        var gs = Object.keys(gr).sort(function (a, b) { return gr[b].length - gr[a].length; }).slice(0, 14).map(function (c) { return [c, gr[c]]; }); $("#exGr", v).innerHTML = C.box(gs); var cat = E.categoricas[g]; $("#exGt", v).innerHTML = cat ? (cat.categorias + " categorias" + (cat.desbalanceada ? " · <b>desbalanceada</b> (uma categoria > 80%)" : "") + (cat.com_menos_de_3.length ? " · com menos de 3 dados: " + esc(cat.com_menos_de_3.slice(0, 8).join(", ")) : "")) : "";
      }
      var fx = [[0, 60], [60, 90], [90, 120], [120, 160], [160, 220], [220, 1e9]]; var ar = regs.filter(function (r) { return r.area_privativa != null && r[yk] != null; }); $("#exF", v).innerHTML = C.box(fx.map(function (f) { return [f[1] > 1e8 ? "≥ " + f[0] + " m²" : f[0] + "–" + f[1] + " m²", ar.filter(function (r) { return r.area_privativa >= f[0] && r.area_privativa < f[1]; }).map(function (r) { return r[yk]; })]; }));
      ["exV", "dX", "dY", "exG"].forEach(function (id) { $("#" + id, v).addEventListener("change", pinta); }); pinta();
    }).catch(function () { if (exAlvo.isConnected && IE.P === P) exAlvo.textContent = "Falha de rede ao calcular a análise exploratória."; });
  };
  IE.registrar("exploratoria", "Análise exploratória", IE.mod.exploratoria);

  /* ================= Suficiência (painel reutilizável) ================= */
  function painelSuficiencia(el, nColetados, nUtil, k, nAus) {
    api("/api/suficiencia?n_coletados=" + nColetados + "&n_utilizaveis=" + nUtil + "&k=" + k + "&n_ausentes=" + nAus).then(function (x) { if (!x.ok) return; var s = x.j;
      el.innerHTML = '<div class="sufi"><div class="g"><span class="note">Dados coletados</span><br><b>' + s.coletados + '</b></div><div class="g"><span class="note">Utilizáveis (n)</span><br><b>' + s.utilizaveis + '</b></div><div class="g"><span class="note">Variáveis indep. (k)</span><br><b>' + s.k + "</b></div>" +
        ["I", "II", "III"].map(function (g) { var ok = s.deficit[g] === 0; return '<div class="g ' + (ok ? "ok" : "") + '"><span class="note">Grau ' + g + ": " + (g === "I" ? 3 : g === "II" ? 4 : 6) + "×(k+1)</span><br><b>" + s.minimos[g] + "</b> " + (ok ? "✓" : '<span class="chip bad">faltam ' + s.deficit[g] + "</span>") + "</div>"; }).join("") + "</div>" +
        (s.alertas.length ? '<div class="warnbox" style="margin-top:6px">' + s.alertas.map(esc).join("<br>") + "</div>" : "") + '<p class="note" style="margin-top:6px">' + esc(s.aviso) + " Critério conforme a Tabela 1, item 2, da ABNT NBR 14653-2:2011 (conferido com o texto da norma); a edição vigente deve ser confirmada pelo avaliador.</p>"; }); }

  /* ================= Matriz de modelagem ================= */
  function painelEspec(el, aoMudar) {
    var P = IE.P, V = P.variaveis.filter(function (x) { return true; });
    el.innerHTML = '<table class="t"><thead><tr><th>Variável</th><th>Tipo</th><th>Papel no modelo</th><th>Transformação</th><th>Codificação</th></tr></thead><tbody>' + V.map(function (x, i) { return '<tr data-i="' + i + '"><td>' + esc(x.nome) + '</td><td class="note">' + (TIPO_ROT[x.tipo] || x.tipo) + '</td><td><select data-f="papel">' + ["dependente", "independente", "ignorar"].map(function (t) { return '<option value="' + t + '"' + (x.papel === t ? " selected" : "") + ">" + ROT[t] + "</option>"; }).join("") + '</select></td><td><select data-f="transformacao">' + ["nenhuma", "ln", "raiz", "inversa", "quadrado"].map(function (t) { return optT(t, x.transformacao, TRANS_ROT); }).join("") + "</select></td><td>" + celulaCodigo(x) + "</td></tr>"; }).join("") + "</tbody></table>";
    el.querySelectorAll("[data-f]").forEach(input=>{
      const row=input.closest("tr");
      const label=({papel:"Papel no modelo",transformacao:"Transformação",referencia:"Referência"})[input.dataset.f];
      input.setAttribute("aria-label",row.cells[0].textContent+" · "+label);
      input.parentElement.dataset.label=label;
    });
    function repinta(index,sel){
      const top=el.scrollTop;
      painelEspec(el,aoMudar);el.scrollTop=top;
      el.querySelector('tr[data-i="'+index+'"] '+sel)?.focus({preventScroll:true});
    }
    el.onchange=function (e) {
      const t=e.target,tr=t.closest("tr[data-i]");if(!tr||!t.dataset.f)return;
      const x=V[+tr.dataset.i],f=t.dataset.f,antes=x[f],index=tr.dataset.i;
      const grava=()=>{IE.salvar();aoMudar();if(f==="papel")repinta(index,"select");};
      if(f==="papel"&&t.value==="dependente")V.forEach(o=>{if(o!==x&&o.papel==="dependente")o.papel="ignorar"});
      x[f]=t.value;
      const pede=f==="papel"&&t.value==="independente"?IE.escala.falta(x):null;
      if(pede&&IE.escala.categorias_de(x).length)return pedirEscala(x,pede,grava,()=>{x[f]=antes;repinta(index,"select")});
      grava();
    };
    el.onclick=function(e){
      const b=e.target.closest('button[data-o="mapa"]');if(!b)return;
      const index=b.closest("tr").dataset.i,x=V[+index];
      pedirEscala(x,x.tipo==="proxy"?"proxy":"ordinal",()=>{IE.salvar();aoMudar();repinta(index,"button")});
    };
  }
  function matrizCSV(M, dec) { var cab = ["id", M.dependente.nome + (M.dependente.transformacao !== "nenhuma" ? " [" + M.dependente.transformacao + "]" : "")].concat(M.colunas.map(function (c) { return c.nome; })); var f = function (x) { var s = String(x); return dec === "," ? s.replace(".", ",") : s; };
    return "﻿" + [cab.join(";")].concat(M.linhas.map(function (l) { return [l.id, f(l.y)].concat(M.colunas.map(function (c) { return f(l.x[c.nome]); })).join(";"); })).join("\n"); }
  IE.mod.matriz = function (v) {
    var P = IE.P; pagina(v, '<h2>Matriz de modelagem</h2><p class="note">Amostras marcadas em Usar e completas nas variáveis escolhidas. As excluídas aparecem com o motivo.</p>' +
      '<div class="card"><h3 style="margin-top:0">Variáveis do modelo</h3><div id="mEsp" style="overflow:auto;max-height:46vh"></div></div><div class="card"><h3 style="margin-top:0">Suficiência amostral</h3><div id="mSuf"></div></div><div id="mRes" class="note">Montando…</div>');
    var ultimo = null, tm = null, geracao = 0, alvo = $("#mRes", v), suf = $("#mSuf", v);
    IE.sair = function () { clearTimeout(tm); geracao++; };
    function monta() { clearTimeout(tm); var pedido = ++geracao; tm = setTimeout(function () {
      if (!alvo.isConnected || IE.P !== P || pedido !== geracao) return;
      var ids = P.amostras.filter(function (a) { return a.usar; }).map(function (a) { return a.id; });
      api("/api/matriz", { registros: IE.registrosAnalise(false), variaveis: especModelo(), ids_usados: ids }).then(function (x) { if (!alvo.isConnected || IE.P !== P || pedido !== geracao) return; var r = alvo; if (!x.ok) { r.innerHTML = '<div class="warnbox">' + esc(x.j.erro || "Erro") + "</div>"; suf.innerHTML = ""; return; } var M = ultimo = x.j; r.className = "";
        painelSuficiencia(suf, P.amostras.length, M.n_usados, M.colunas.length, M.excluidos.length);
        var pr = M.problemas, h = '<div class="card"><h3 style="margin-top:0">Situação da matriz</h3><p><span class="chip info">n = ' + M.n_usados + "</span> <span class='chip info'>k = " + M.colunas.length + "</span> <span class='chip'>assinatura " + M.assinatura + "</span> <span class='chip'>" + M.n_selecionados + " selecionadas</span></p>";
        if (pr.constantes.length) h += '<div class="warnbox">Variáveis constantes: ' + esc(pr.constantes.join(", ")) + "</div>"; if (pr.redundantes.length) h += '<div class="warnbox" style="margin-top:4px">Possíveis redundâncias (|r| ≥ 0,9): ' + pr.redundantes.map(function (c) { return esc(c.a) + " × " + esc(c.b) + " (" + nf2.format(c.r) + ")"; }).join("; ") + "</div>";
        if (pr.categorias_com_menos_de_3_dados.length) h += '<div class="warnbox" style="margin-top:4px">Categorias com menos de 3 dados: ' + esc(pr.categorias_com_menos_de_3_dados.join(", ")) + "</div>"; var au = pr.ausentes_por_variavel; if (Object.keys(au).length) h += '<div class="infobox" style="margin-top:4px">Valores ausentes (amostra fora da matriz): ' + Object.keys(au).map(function (k) { return esc(k) + " (" + au[k] + ")"; }).join(", ") + "</div>";
        h += '<p style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center"><button class="btn pri" id="mSalva">Salvar como nova versão</button><button class="btn" id="mCsv">Exportar matriz (CSV)</button><button class="btn" id="mDic">Dicionário de variáveis (CSV)</button><select id="mDec"><option value=",">decimal: vírgula</option><option value=".">decimal: ponto</option></select></p></div>';
        h += '<div class="card" style="overflow:auto;max-height:50vh"><h3 style="margin-top:0">Matriz (' + Math.min(M.linhas.length, 200) + " de " + M.linhas.length + " linhas)</h3><table class='t'><thead><tr><th>#</th><th class='n'>" + esc(M.dependente.nome) + "</th>" + M.colunas.map(function (c) { return "<th class='n'>" + esc(c.nome) + "</th>"; }).join("") + "</tr></thead><tbody>" + M.linhas.slice(0, 200).map(function (l) { return "<tr><td>" + l.id + "</td><td class='n'>" + nf2.format(l.y) + "</td>" + M.colunas.map(function (c) { return "<td class='n'>" + nf4.format(l.x[c.nome]) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
        if (M.excluidos.length) h += '<div class="card"><h3 style="margin-top:0">Selecionadas, porém fora da matriz (' + M.excluidos.length + ')</h3><table class="t"><tbody>' + M.excluidos.slice(0, 60).map(function (e) { return "<tr><td>#" + e.id + "</td><td>" + esc(e.motivos.join("; ")) + "</td></tr>"; }).join("") + "</tbody></table></div>";
        h += '<div class="card"><h3 style="margin-top:0">Versões da matriz</h3>' + versoes() + "</div>"; r.innerHTML = h;
        $("#mCsv", r).addEventListener("click", function () { baixa("matriz_" + M.assinatura + ".csv", matrizCSV(M, $("#mDec", r).value), "text/csv;charset=utf-8"); }); $("#mDic", r).addEventListener("click", function () { baixa("dicionario_variaveis.csv", dicionarioCSV(), "text/csv;charset=utf-8"); });
        $("#mSalva", r).addEventListener("click", function () { var nota = prompt("Nota desta versão (opcional):", "") || ""; var nv = { versao: P.matrizes.length + 1, data: u.agora(), assinatura: M.assinatura, n: M.n_usados, k: M.colunas.length, ids: M.linhas.map(function (l) { return l.id; }), variaveis: JSON.parse(JSON.stringify(especModelo())), excluidos: M.excluidos.length, nota: nota, responsavel: IE.prefs.responsavel || "" }; P.matrizes.push(nv); P.historico_projeto.push({ t: u.agora(), tipo: "matriz", nota: "Versão " + nv.versao + " (" + nv.assinatura + ")" }); IE.salvar(); u.toast("Versão " + nv.versao + " salva"); monta(); });
        r.addEventListener("click", function (e) { var b = e.target.closest("button[data-rv]"); if (!b) return; var ver = P.matrizes[+b.dataset.rv]; if (b.dataset.a === "rep") { if (!confirm("Reproduzir a versão " + ver.versao + ": restaura as variáveis do modelo e as amostras marcadas como Usar. Continuar?")) return; P.variaveis = JSON.parse(JSON.stringify(ver.variaveis)); var set = {}; ver.ids.forEach(function (i) { set[i] = 1; }); var lote = []; P.amostras.forEach(function (a) { var al = !!set[a.id]; if (a.usar !== al) { lote.push({ id: a.id, k: "usar", de: a.usar, para: al }); a.usar = al; } }); IE.commit(lote); u.toast("Versão " + ver.versao + " restaurada"); IE.render(); } else if (b.dataset.a === "cmp") { var o = P.matrizes[+b.dataset.o]; comparaVersoes(ver, o, r); } });
      }).catch(function () { if (alvo.isConnected && IE.P === P && pedido === geracao) alvo.textContent = "Falha de rede ao montar a matriz."; }); }, 150); }
    function versoes() { var L = P.matrizes; if (!L.length) return '<p class="note">Nenhuma versão salva. Salve versões para poder reproduzir análises anteriores.</p>'; return '<table class="t"><thead><tr><th>Versão</th><th>Data</th><th class="n">n</th><th class="n">k</th><th>Assinatura</th><th>Nota</th><th></th></tr></thead><tbody>' + L.map(function (m, i) { return "<tr><td>v" + m.versao + "</td><td>" + u.dataBR(m.data) + '</td><td class="n">' + m.n + '</td><td class="n">' + m.k + "</td><td><code>" + m.assinatura + "</code></td><td>" + esc(m.nota) + '</td><td><button class="btn sm" data-rv="' + i + '" data-a="rep">Reproduzir</button>' + (i > 0 ? ' <button class="btn sm" data-rv="' + i + '" data-o="' + (i - 1) + '" data-a="cmp">Comparar com v' + L[i - 1].versao + "</button>" : "") + "</td></tr>"; }).join("") + '</tbody></table><div id="cmpV"></div>'; }
    function comparaVersoes(a, b, r) { var sa = {}, sb = {}; a.ids.forEach(function (i) { sa[i] = 1; }); b.ids.forEach(function (i) { sb[i] = 1; }); var so = b.ids.filter(function (i) { return !sa[i]; }), sn = a.ids.filter(function (i) { return !sb[i]; });
      function pap(vs) { var o = {}; vs.forEach(function (x) { if (x.papel !== "ignorar") o[x.nome] = x.papel + (x.transformacao !== "nenhuma" ? "/" + x.transformacao : ""); }); return o; } var pa = pap(a.variaveis), pb = pap(b.variaveis), nomes = Object.keys(Object.assign({}, pa, pb)).filter(function (k) { return pa[k] !== pb[k]; });
      $("#cmpV", r).innerHTML = '<div class="infobox" style="margin-top:8px"><b>v' + a.versao + " × v" + b.versao + "</b><br>Amostras que saíram: " + (so.length ? "#" + so.join(", #") : "nenhuma") + "<br>Amostras que entraram: " + (sn.length ? "#" + sn.join(", #") : "nenhuma") + "<br>Variáveis/transformações alteradas: " + (nomes.length ? nomes.map(function (k) { return esc(k) + " (" + esc(pb[k] || "fora") + " → " + esc(pa[k] || "fora") + ")"; }).join("; ") : "nenhuma") + "</div>"; }
    painelEspec($("#mEsp", v), monta); monta();
  };
  IE.registrar("matriz", "Matriz de dados", IE.mod.matriz);
  function dicionarioCSV() { var l = ["Nome;Nome técnico;Descrição;Unidade;Tipo;Papel;Origem;Regra;Codificação;Transformação;Ausentes;Validação;Referência"]; IE.P.variaveis.forEach(function (x) { l.push([x.nome, x.tecnico, x.descricao, x.unidade, x.tipo, x.papel, x.origem, x.regra, x.codificacao, x.transformacao, x.ausentes, x.validacao, x.referencia].map(function (s) { return '"' + String(s == null ? "" : s).replace(/"/g, '""') + '"'; }).join(";")); }); return "﻿" + l.join("\n"); }

  /* ================= Modelo ================= */
  var TR = { nenhuma: function (x) { return x; }, ln: function (x) { return x > 0 ? Math.log(x) : null; }, raiz: function (x) { return x >= 0 ? Math.sqrt(x) : null; }, inversa: function (x) { return x !== 0 ? 1 / x : null; }, quadrado: function (x) { return x * x; } };
  function valoresAvaliando(M,profile,vars) {
    var P = IE.P, A = profile||P.avaliando, x0 = {}, falta = [], byNome = {}; (vars || P.variaveis).forEach(function (x) { byNome[x.nome] = x; });
    function bruto(vr) { if (vr.tipo === "derivada") { var d = vr.derivada || {}, a = num(A[d.a] != null && A[d.a] !== "" ? A[d.a] : (A.extras || {})[d.a]), b = num(A[d.b] != null && A[d.b] !== "" ? A[d.b] : (A.extras || {})[d.b]); if (a == null || b == null) return null; return d.op === "+" ? a + b : d.op === "-" ? a - b : d.op === "*" ? a * b : (b !== 0 ? a / b : null); } var r = vr.campo in A ? A[vr.campo] : (A.extras || {})[vr.campo]; return r; }
    M.colunas.forEach(function (c) {
      if (c.tipo === "indicadora") { var vr = byNome[c.origem], b = bruto(vr); if (b == null || b === "" || (String(b) !== c.referencia && !M.colunas.some(function (item) { return item.origem === c.origem && item.categoria === String(b); }))) {
        var missing = c.origem + " (informe uma categoria observada)";
        if (!falta.includes(missing)) falta.push(missing);
        return;
      } x0[c.nome] = String(b) === c.categoria ? 1 : 0; return; }
      var vr2 = byNome[c.origem]; var b1 = bruto(vr2), porCodigo = vr2.tipo === "ordinal" || (vr2.tipo === "proxy" && vr2.mapa && Object.keys(vr2.mapa).length), b2 = porCodigo ? (vr2.mapa || {})[String(b1)] : b1; var n = num(b2); if (n == null) { falta.push(c.nome + (porCodigo && b1 != null && b1 !== "" ? " (“" + b1 + "” não está na escala)" : "")); return; } var t = TR[vr2.transformacao || "nenhuma"](n); if (t == null) { falta.push(c.nome + " (fora do domínio da transformação)"); return; } x0[c.nome] = t; });
    return { x0: x0, falta: falta };
  }
  IE.mod.modelo = function (v) {
    var P = IE.P; P.modelos = P.modelos || [];
    var temVars = P.variaveis.some(function (x) { return x.papel === "independente"; }), usadas = P.amostras.some(function (a) { return a.usar; });
    pagina(v, '<h2>Modelagem</h2><p class="note">O modelo se refaz sozinho a cada mudança. A escolha final é sua.</p>' +
      '<div class="card"><p style="margin:0;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn pri" id="moGo">Ajustar modelo</button><label>Nível de confiança <select id="moNc"><option value="0.8">80%</option><option value="0.9">90%</option><option value="0.95">95%</option><option value="0.99">99%</option></select></label></p></div><div id="moSuf"></div>' +
      '<details class="mo-mais" id="moVars"' + (temVars ? "" : " open") + '><summary>Escolher variáveis</summary><div id="moEsp" style="overflow:auto;max-height:60vh"></div></details><div id="moRes"></div><details class="mo-mais" id="moSalvos"><summary>Modelos salvos <small>' + (P.modelos.length || "nenhum") + '</small></summary><div id="moCmp"></div></details>');
    var generation = 0;
    function invalidate() {
      generation++;
      IE.ultimoModelo = null;
      $("#moRes", v).innerHTML = '<p class="warnbox">Configuração alterada. Ajuste novamente o modelo.</p>';
      $("#moSuf", v).textContent = "";
    }
    /* Depois do primeiro ajuste, mudar uma variável refaz o modelo sozinho, sem voltar ao botão. */
    var auto = null, jaAjustou = false;
    function mudou() { if (!jaAjustou) return invalidate(); generation++; clearTimeout(auto); $("#moRes", v).setAttribute("aria-busy", "true"); auto = setTimeout(function () { if (v.isConnected && P === IE.P && $("#moEsp", v)) ajustar(true).catch(function (e) { $("#moRes", v).innerHTML = '<div class="warnbox">' + esc(e.message) + "</div>"; }); }, 350); }
    $("#moNc", v).onchange = mudou;
    painelEspec($("#moEsp", v), mudou); $("#moNc", v).value = String(P.modelo_cfg.nivel || 0.8);
    function cmp() { var L = P.modelos;
      const caution=L.some(x=>!x.population||!x.scale||x.scale!==L[0].scale||x.population!==L[0].population);
      const metric=x=>Number.isFinite(x)?nf4.format(x):"—";
       $("#moCmp", v).innerHTML = L.length ? '<table class="t"><thead><tr><th>Modelo</th><th class="n">n</th><th class="n">k</th><th class="n">R²</th><th class="n">R² aj.</th><th class="n">EP</th><th class="n">F (p)</th><th>Estimativa</th><th>Grau quant.</th><th>Resposta e escala</th><th>MAE LOO</th><th>RMSE LOO</th><th>Cook &gt; 4/n</th><th></th></tr></thead><tbody>' + L.map(function (m, i) { return "<tr><td>" + esc(m.nome) + "</td><td class='n'>" + m.n + "</td><td class='n'>" + m.k + "</td><td class='n'>" + nf4.format(m.r2) + "</td><td class='n'>" + nf4.format(m.r2aj) + "</td><td class='n'>" + nf2.format(m.ep) + "</td><td class='n'>" + nf2.format(m.F) + " (" + (m.Fp==null?"—":m.Fp < 0.0001 ? "<0,0001" : nf4.format(m.Fp)) + ")</td><td>" + (m.est != null ? nf0.format(m.est) : "–") + "</td><td>" + esc(m.grau || "–") + "</td><td>"+esc(m.scale||"Não registrada")+"</td><td>"+metric(m.mae)+"</td><td>"+metric(m.rmse)+"</td><td>"+esc(String(m.flagged??"—"))+"</td><td><button aria-label='Remover versão' class='btn sm' data-dm='" + i + "'>✕</button></td></tr>"; }).join("") + '</tbody></table><p class="note">A comparação é informativa. Não escolha o modelo apenas pelo maior R². Considere coerência econômica dos sinais, significância, pressupostos, estabilidade e aplicabilidade.</p>' : '<p class="note">Salve modelos ajustados para compará-los.</p>';
      if(L.length>1&&caution){
        const alert=document.createElement("p");alert.className="warnbox";alert.textContent="No histórico completo há bases ou escalas diferentes ou sem registro. Evite comparar diretamente R², erros e estimativas. Reajuste na mesma população e escala.";
        $("#moCmp",v).prepend(alert);
      }
      window.comparacao.render($("#moCmp",v),L);
      $$("button[data-dm]", v).forEach(function (b) { b.addEventListener("click", function () { const index=+b.dataset.dm;
        if(!confirm("Remover a versão "+P.modelos[index].nome+" da comparação?"))return;
        P.historico_projeto.push({t:u.agora(),tipo:"remoção de versão",nota:P.modelos[index].nome});
        P.modelos.splice(index, 1); IE.salvar(true,true); cmp(); }); }); }
    cmp();
    $("#moGo", v).addEventListener("click", function () { ajustar(false); });
    /* manter: refaz sem apagar a tela; em caso de erro rejeita e deixa o conteúdo anterior */
    function ajustar(manter) {
      clearTimeout(auto);
      var nc = parseFloat($("#moNc", v).value);
      if (P.modelo_cfg.nivel !== nc) { P.modelo_cfg.nivel = nc; IE.salvar(); } /* só ajustar não muda o projeto */
      var token = ++generation, rev = IE.revision(P);
      function live() { return res.isConnected && P === IE.P && token === generation && rev === IE.revision(P); }
      if (!manter) $("#moSuf", v).textContent = ""; var ids = P.amostras.filter(function (a) { return a.usar; }).map(function (a) { return a.id; }), res = $("#moRes", v); if (!manter) res.innerHTML = '<p class="note">Ajustando…</p>';
      function parou(msg) { res.removeAttribute("aria-busy"); if (manter) throw Object.assign(new Error(msg), { doModelo: true }); res.innerHTML = '<div class="warnbox">' + esc(msg) + "</div>"; }
      return api("/api/matriz", { registros: IE.registrosAnalise(false), variaveis: especModelo(), ids_usados: ids }).then(function (mx) {
        if (!live()) return;
        if (!mx.ok) return parou(mx.j.erro); var av = valoresAvaliando(mx.j), temAv = !av.falta.length && mx.j.colunas.length;
        const payload={ registros: IE.registrosAnalise(false), variaveis: especModelo(), ids_usados: ids, avaliando: temAv ? av.x0 : null, nivel_confianca: nc, graficos:true }; return api("/api/modelo",payload).then(function (x) {
          if (!live()) return;
          if (!x.ok) { if (!manter) $("#moSuf", v).innerHTML = ""; return parou(x.j.erro); } var R = x.j, m = R.modelo; IE.ultimoModelo = { R: R, nc: nc, dep: (R.dependente && R.dependente.nome) || "", t: Date.now() }; painelSuficiencia($("#moSuf", v), P.amostras.length, R.matriz.n_usados, m.k, R.matriz.excluidos.length);
          var sig = function (p) { return p < 0.001 ? "***" : p < 0.01 ? "**" : p < 0.05 ? "*" : p < 0.1 ? "." : ""; }, pf = function (p) { return p < 0.0001 ? "<0,0001" : nf4.format(p); };
          var h = '<div class="card"><h3 style="margin-top:0">Resumo do ajuste</h3><p><span class="chip info">n = ' + m.n + '</span> <span class="chip info">k = ' + m.k + '</span> <span class="chip info">gl = ' + m.gl_residuos + '</span> <span class="chip">R² ' + nf4.format(m.r2) + '</span> <span class="chip">R² ajustado ' + nf4.format(m.r2_ajustado) + '</span> <span class="chip">r ' + nf4.format(m.r) + '</span> <span class="chip">Erro-padrão ' + nf2.format(m.erro_padrao_regressao) + '</span> <span class="chip">Durbin-Watson (ordenado pelos ajustados) ' + nf2.format(m.durbin_watson) + "</span></p>" +
            (R.alertas_modelo.length ? '<div class="warnbox">' + R.alertas_modelo.map(esc).join("<br>") + "</div>" : "") + '<h3>Análise de variância</h3><table class="t"><thead><tr><th>Fonte</th><th class="n">GL</th><th class="n">Soma de quadrados</th><th class="n">Quadrado médio</th><th class="n">F</th><th class="n">p-valor</th></tr></thead><tbody><tr><td>Regressão</td><td class="n">' + m.k + '</td><td class="n">' + nf2.format(m.sq_regressao) + '</td><td class="n">' + nf2.format(m.sq_regressao / m.k) + '</td><td class="n">' + nf2.format(m.F) + '</td><td class="n">' + pf(m.F_p_valor) + '</td></tr><tr><td>Resíduos</td><td class="n">' + m.gl_residuos + '</td><td class="n">' + nf2.format(m.sq_residuos) + '</td><td class="n">' + nf2.format(m.sq_residuos / m.gl_residuos) + '</td><td></td><td></td></tr><tr><td>Total</td><td class="n">' + (m.n - 1) + '</td><td class="n">' + nf2.format(m.sq_total) + "</td><td></td><td></td><td></td></tr></tbody></table></div>";
          var loo = m.validacao_loo, depInfo = R.matriz.dependente;
          h += '<section class="card audit-ols"><h3>Validação preditiva</h3><p>Escala do ajuste · ' + esc(depInfo.nome) + ' · transformação ' + esc(depInfo.transformacao || "nenhuma") + '</p>';
          if (loo) {
            var worst = loo.residuos.reduce(function (j, e, i) { return Math.abs(e) > Math.abs(loo.residuos[j]) ? i : j; }, 0);
            h += '<div class="audit-values">' + [["MAE",loo.mae],["RMSE",loo.rmse],["PRESS",loo.press]].map(function (a) {
              return "<div>" + a[0] + "<strong>" + nf4.format(a[1]) + "</strong></div>";
            }).join("") + '</div><p>Maior erro absoluto ao prever um imóvel omitido · #' + esc(String(R.observacoes[worst].id)) + ' (' + nf4.format(Math.abs(loo.residuos[worst])) + '). Confira fonte, área e características antes de decidir sobre seu uso.</p>';
          } else h += '<p>Validação indisponível. Retirar uma linha pode impedir a identificação dos coeficientes.</p>';
          h += '<details><summary>Como interpretar?</summary><p>Cada imóvel é previsto sem sua própria linha, mantendo a especificação fixa. O erro é o resíduo dividido por (1 − alavancagem). PRESS soma os quadrados desses erros. MAE é a média dos módulos. RMSE é a raiz de PRESS dividido por n e dá mais peso aos grandes desvios.</p><p>Os erros seguem a escala da resposta ajustada. PRESS usa essa unidade ao quadrado. Dependência espacial, seleção prévia e dados repetidos podem tornar a validação otimista. Compare apenas a mesma resposta, transformação e amostra.</p><p>Posto ' + m.posto + ' · AIC ' + nf4.format(m.aic) + ' · AICc ' + (m.aicc == null ? "indisponível" : nf4.format(m.aicc)) + ' · BIC ' + nf4.format(m.bic) + '</p><p>Referência técnica · Statsmodels, OLSInfluence e OLSResults. Diagnóstico complementar.</p></details></section>';
          var graf = '<div class="card"><h3 style="margin-top:0">Gráficos para decisão</h3><p class="note">Toque em um ponto para ver o imóvel.' + ajuda("graficos") + '</p><div class="infoPt note" style="display:none;margin:6px 0;padding:8px;border:1px solid var(--line,#999);border-radius:6px"></div>' + graficosModelo(R) + '</div>';
          h += '<div class="card" style="overflow:auto"><h3 id="coefTable" style="margin-top:0">Coeficientes</h3><table class="t"><thead><tr><th>Variável</th><th class="n">Coeficiente</th><th class="n">Erro-padrão</th><th class="n">t</th><th class="n">p-valor</th><th></th><th class="n">IC ' + Math.round(m.nivel_confianca * 100) + '%</th><th class="n">VIF</th></tr></thead><tbody>' + m.nomes.map(function (n, i) { return "<tr><td>" + esc(n) + '</td><td class="n">' + nf4.format(m.coeficientes[i]) + '</td><td class="n">' + nf4.format(m.erros_padrao[i]) + '</td><td class="n">' + nf2.format(m.t[i]) + '</td><td class="n">' + pf(m.p_valores[i]) + "</td><td>" + sig(m.p_valores[i]) + '</td><td class="n">' + nf2.format(m.intervalos_confianca[i][0]) + " a " + nf2.format(m.intervalos_confianca[i][1]) + '</td><td class="n">' + (i && m.vif[n] != null ? (m.vif[n] > 1e6 ? "∞" : nf2.format(m.vif[n])) : "") + "</td></tr>"; }).join("") + '</tbody></table><p class="note">Sinais: *** p&lt;0,001 · ** p&lt;0,01 · * p&lt;0,05 · . p&lt;0,1. Verifique a coerência econômica do sinal de cada coeficiente.</p></div>';
          h += '<div class="card" style="overflow:auto"><h3 style="margin-top:0">Pressupostos e diagnósticos</h3><table class="t"><tbody><tr><td>Normalidade dos resíduos (Jarque–Bera)</td><td class="n">JB ' + nf2.format(m.normalidade.jarque_bera) + " · p " + pf(m.normalidade.p_valor) + "</td><td>assimetria " + nf2.format(m.normalidade.assimetria) + " · curtose " + nf2.format(m.normalidade.curtose) + "</td></tr>" + [["Shapiro–Wilk", "W", m.normalidade.shapiro_wilk], ["Anderson–Darling", "A²", m.normalidade.anderson_darling]].map(function (t) { return "<tr><td>Normalidade dos resíduos (" + t[0] + ")</td><td class='n'>" + (t[2] ? t[1] + " " + nf4.format(t[2].estatistica) + " · p " + pf(t[2].p_valor) : "n/d (poucas amostras)") + "</td><td class='note'>p baixo indica afastamento da normal: veja extremos e assimetria</td></tr>"; }).join("") + "<tr><td>Resíduos padronizados dentro de ±1 / ±1,64 / ±1,96</td><td class='n'>" + Math.round(m.normalidade.pct_dentro_1dp * 100) + "% / " + Math.round(m.normalidade.pct_dentro_1_64dp * 100) + "% / " + Math.round(m.normalidade.pct_dentro_1_96dp * 100) + "%</td><td class='note'>referência normal: 68% / 90% / 95%</td></tr><tr><td>Homocedasticidade (Breusch–Pagan)</td><td class='n'>" + (m.heterocedasticidade_bp ? "LM " + nf2.format(m.heterocedasticidade_bp.estatistica) + " · p " + pf(m.heterocedasticidade_bp.p_valor) : "–") + "</td><td></td></tr><tr><td>Homocedasticidade (White)" + ajuda("white") + "</td><td class='n'>" + (m.heterocedasticidade_white ? "LM " + nf2.format(m.heterocedasticidade_white.estatistica) + " · gl " + m.heterocedasticidade_white.gl + " · p " + pf(m.heterocedasticidade_white.p_valor) : "n/d (poucas amostras)") + "</td></tr>" + (robustoTxt(m) ? "<tr><td colspan='3' class='note'>" + esc(robustoTxt(m)) + ajuda("hc3") + "</td></tr>" : "") + "<tr><td>Observações influentes (Cook &gt; 4/n ou alavancagem &gt; 2p/n)</td><td colspan='2'>" + (R.observacoes_influentes.length ? "#" + R.observacoes_influentes.join(", #") + " <span class='note'>(sinalizadas; nenhuma removida)</span>" : "nenhuma") + "</td></tr></tbody></table>" +
            '<div class="cols2" style="margin-top:8px"><div><h3 style="margin:0">Resíduos × ajustado</h3>' + C.residuos(R.observacoes) + "</div><div><h3 style='margin:0'>Observado × ajustado</h3>" + C.disp(R.observacoes.map(function (o) { return [o.ajustado, o.y, o.id, Math.abs(o.padronizado) > 2 ? "resíduo padronizado " + nf2.format(o.padronizado) : (R.observacoes_influentes.indexOf(o.id) >= 0 ? "revisar Cook ou alavancagem" : "")]; }), "ajustado", "observado") + "</div></div>" +
              '<div class="infoPt note" style="display:none;margin-top:6px;padding:8px;border:1px solid var(--line,#999);border-radius:6px"></div>' +
              (function () { var f = R.observacoes.filter(function (o) { return Math.abs(o.padronizado) > 2 || R.observacoes_influentes.indexOf(o.id) >= 0; }); return f.length ? '<p class="note" style="margin-top:8px"><b>Pontos fora do padrão (em laranja, com número):</b> ' + f.map(function (o) { return esc(infoPt(o.id)) + (Math.abs(o.padronizado) > 2 ? " [resíduo " + nf2.format(o.padronizado) + "]" : " [influente]"); }).join(" &nbsp;|&nbsp; ") + ajuda("pontos_fora") + "</p>" : ""; })() + "</div>";
          var estat = h; h = "";
          var est = R.estimativa; var estVal = null, grau = R.suficiencia.grau_quantitativo_maximo;
          if (est) { var o = est.escala_original, ms = est.escala_modelo; estVal = o.estimativa; var fm = function (x) { return x == null ? "–" : nf0.format(x); };
            h += '<div class="card"><h3 style="margin-top:0">Estimativa para o imóvel avaliando</h3><p style="font-size:18px;margin:4px 0"><b>' + fm(o.estimativa) + "</b> <span class='note'>(valor central" + (est.transformacao_dependente !== "nenhuma" ? ", inversa do ajuste, sem correção para média original" : "") + ")</span></p><p>IC " + Math.round(ms.nivel_confianca * 100) + "% do ajuste central: " + fm(o.ic[0]) + " a " + fm(o.ic[1]) + " · Intervalo de predição: " + fm(o.ip[0]) + " a " + fm(o.ip[1]) + "</p><p>IC 80% de referência · " + fm(est.ic80_original[0]) + " a " + fm(est.ic80_original[1]) + " · Amplitude relativa ao valor central: <b>" + (est.amplitude_ic80_original != null ? nf2.format(est.amplitude_ic80_original * 100) + "%" : "–") + "</b>" + (est.grau_precisao_ic80 ? " → Tabela 5, somente amplitude: <b>Grau " + est.grau_precisao_ic80 + "</b>" : (est.amplitude_ic80_original == null ? " (não calculável na escala original)" : " → acima de 50%: sem enquadramento; justifique com o diagnóstico de mercado")) + "</p>" + (est.campo_arbitrio_15 ? "<p class='note'>Simulação condicional de arbítrio (±15%, item 8.2.1.5): " + fm(est.campo_arbitrio_15[0]) + " a " + fm(est.campo_arbitrio_15[1]) + ". Não se confunde com o intervalo de confiança.</p>" : "") + "<p class='note'>Extrapolação: " + Object.keys(est.extrapolacao).map(function (k) { var e = est.extrapolacao[k]; return esc(k) + " " + (e.dentro ? "✓ dentro" : "<b style='color:var(--bad)'>FORA do intervalo amostral [" + nf2.format(e.minimo) + "; " + nf2.format(e.maximo) + "]</b>"); }).join(" · ") + "</p></div>"; }
          var valor = h; h = "";
          var nb = R.nbr14653_2; if (nb) { var G = function (g) { return g ? "Grau " + g : '<b style="color:var(--bad)">não atende</b>'; }, it4 = nb.item4, rs = nb.resumo;
            h += '<div class="card" style="overflow:auto"><h3 style="margin-top:0">Triagem quantitativa · NBR 14653-2:2011</h3><p class="warnbox">Imóveis urbanos · regressão linear. Confira vigência e aplicabilidade. A pontuação exige evidência documental e revisão do engenheiro.</p><h3>Itens calculados</h3><table class="t"><thead><tr><th>Item (Tabela 1)</th><th>Resultado</th><th>Critério</th></tr></thead><tbody>' +
              "<tr><td>2 · Quantidade mínima</td><td>" + G(nb.item2) + "</td><td class='note'>n = " + m.n + " · 6(k+1) = " + 6 * (m.k + 1) + " · 4(k+1) = " + 4 * (m.k + 1) + " · 3(k+1) = " + 3 * (m.k + 1) + "</td></tr>" +
              "<tr><td>4 · Extrapolação</td><td>" + (it4?.revisao_superior ? "Requer análise profissional" : it4 ? G(it4.grau) : "<span class='note'>depende do imóvel avaliando</span>") + "</td><td class='note'>" + (it4 ? ((it4.extrapoladas || []).length ? "extrapolada(s): " + esc(it4.extrapoladas.join(", ")) + (it4.motivo ? " — " + esc(it4.motivo) : "") : "nenhuma variável fora do intervalo amostral") : "") + "</td></tr>" +
              "<tr><td>5 · Significância dos regressores (bicaudal)</td><td>" + G(nb.item5) + "</td><td class='note'>maior p-valor: " + pf(nb.pior_p_regressor) + " · limites 10% / 20% / 30%</td></tr>" +
              "<tr><td>6 · Teste F</td><td>" + G(nb.item6) + "</td><td class='note'>p = " + pf(m.F_p_valor) + " · limites 1% / 2% / 5%</td></tr></tbody></table>" +
              "<p class='note'>Teto pelos itens quantitativos: <b>" + (it4?.revisao_superior ? "pendente" : rs.teto_pelos_itens_quantitativos ? "Grau " + rs.teto_pelos_itens_quantitativos : "nenhum grau") + "</b>. " + esc(rs.aviso) + "</p>" +
              comoMelhorar(m, nb, R) +
              (nb.micronumerosidade_ni.length ? '<div class="warnbox">' + nb.micronumerosidade_ni.map(esc).join("<br>") + "</div>" : "") + "</div>"; }
          else h += '<div class="infobox">Para obter a estimativa, preencha no módulo <b>Imóvel avaliando</b> os valores de todas as variáveis do modelo' + (av.falta.length ? " (faltam: " + esc(av.falta.join(", ")) + ")" : "") + ".</div>";
          h += '<section id="normas" class="card audit-ols"></section>';
          var dobra = function (t, sub, c) { return '<details class="mo-mais"><summary><span>' + t + '<br><small>' + sub + "</small></span></summary>" + c + "</details>"; };
          h = '<p id="moLaudo"><button class="btn pri" id="moSalva">Usar este modelo no laudo</button> <span class="note">Guarda a versão atual e liga à Minuta.</span></p><section id="ckModelo" class="card"></section>' + valor + dobra("Diagnóstico e simulações", "efeito de cada variável, influência e o que acontece sem um imóvel", '<section id="graphLab"></section>' + graf) + dobra("Enquadramento na norma", "itens da NBR 14653-2 calculados e revisão documental", h) + dobra("Estatística completa", "coeficientes, variância, pressupostos e validação", estat);
          h += '<p class="note">' + esc(R.aviso_metodologico) + "</p>";
          jaAjustou = true; $("#moSuf", v).hidden = true; /* a quantidade já é o primeiro item do checklist */ res.removeAttribute("aria-busy"); var abertas = $$(".mo-mais", res).map(function (d) { return d.open; }); res.innerHTML = h; $$(".mo-mais", res).forEach(function (d, i) { d.open = !!abertas[i]; }); if (IE.checklistModelagem) IE.checklistModelagem($("#ckModelo",res),{R:R,payload:payload,falta:av.falta,info:infoPt,refaz:async function(){await ajustar(true);if($("#moEsp",v))painelEspec($("#moEsp",v),mudou)}}); decision($("#graphLab",res),R); scenarios($("#graphLab",res),R,payload,live); inspector($("#graphLab",res),R,payload,live); window.painelGraficos($("#graphLab",res),R,infoPt,payload.variaveis.some(v=>v.papel==="dependente"&&v.campo==="valor_unitario")?num(P.avaliando.area_privativa):null); IE.revisaoUrbana($("#normas", res), R, P); $("#moSalva", res).addEventListener("click", function () { var nome = "Modelo " + (P.modelos.length + 1);
          if(!live()){u.toast("Projeto alterado. Refaça o ajuste antes de salvar.",true);return}
          P.modelos.push({versaoBase:P.revisaoTecnica||0,analysis:window.comparacao.snapshot(R,P,payload.variaveis), scale:[R.matriz.dependente.nome,R.unidade_y,R.matriz.dependente.transformacao].join(" · "),population:JSON.stringify(R.observacoes.map(o=>[o.id,o.y]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))),mae:m.validacao_loo?.mae,rmse:m.validacao_loo?.rmse,flagged:R.observacoes.filter(o=>o.cook>4/m.n).length,nome: nome, data: u.agora(), n: m.n, k: m.k, r2: m.r2, r2aj: m.r2_ajustado, ep: m.erro_padrao_regressao, F: m.F, Fp: m.F_p_valor, est: estVal, grau: grau, assinatura: R.matriz.assinatura }); P.historico_projeto.push({ t: u.agora(), tipo: "modelo", nota: nome }); if(!P.cadernoV9?.memoria&&(!P.cadernoV9?.nomeModelo||!P.modelos.some(x=>x.nome===P.cadernoV9.nomeModelo&&x.data===P.cadernoV9.dataModelo&&x.versaoBase===(P.revisaoTecnica||0))))IE.associarModelo?.(P,P.modelos.at(-1)); IE.salvar(true,true); cmp(); $("#moSalvos summary small",v).textContent=P.modelos.length; $("#moLaudo .note",v).textContent=nome+" guardado. Siga para a Minuta."; u.toast(nome+" guardado para o laudo"); });
        }); }).catch(function (e) { if (e.doModelo) throw e; if (!live()) return; parou("Falha de rede ao ajustar o modelo."); });
    }
    if (temVars && usadas) ajustar(false);
  };
  /* um atalho do diagnóstico pode apontar para outra seção recolhida */
  document.addEventListener("click", function (e) { if (e.target.closest("#moRes .diagnosis button")) $$("#moRes .mo-mais").forEach(function (d) { d.open = true; }); }, true);
  IE.registrar("modelo", "Modelagem", IE.mod.modelo);
  /* Ajusta a especificação atual do projeto, sem mudar nada nele. Usado pela tela Checklist do modelo. */
  IE.modeloAtual = async function (vars, leve) { /* vars: outra especificação, só para simular; leve: sem curvas */
    var P = IE.P, ids = P.amostras.filter(function (a) { return a.usar; }).map(function (a) { return a.id; });
    var payload = { registros: IE.registrosAnalise(false), variaveis: vars || especModelo(), ids_usados: ids, nivel_confianca: (P.modelo_cfg && P.modelo_cfg.nivel) || 0.8, graficos: !leve };
    var mx = await api("/api/matriz", payload); if (!mx.ok) throw new Error(mx.j.erro);
    var av = valoresAvaliando(mx.j, null, vars); payload.avaliando = !av.falta.length && mx.j.colunas.length ? av.x0 : null;
    var x = await api("/api/modelo", payload); if (!x.ok) throw new Error(x.j.erro);
    return { R: x.j, payload: payload, falta: av.falta, info: infoPt, vars: payload.variaveis };
  };
  IE.mod.fatores = function (v) {
    var P = IE.P, av = P.avaliando || {}; P.fatores_cfg = P.fatores_cfg || {}; var C = P.fatores_cfg;
    function inp(id, rot, val, ph) { return '<label class="f">' + rot + '<input id="' + id + '" value="' + esc(val == null ? "" : val) + '" placeholder="' + (ph || "") + '"></label>'; }
    var bairros = {}; P.amostras.filter(function (a) { return a.usar; }).forEach(function (a) { var r = (IE.registrosAnalise(false).filter(function (x) { return x.id === a.id; })[0]) || {}; if (r.bairro) bairros[r.bairro] = 1; }); if (av.bairro) bairros[av.bairro] = 1;
    var lista = Object.keys(bairros).sort(); var ind = C.indices || {};
    pagina(v, '<h2>Tratamento por fatores</h2><div class="warnbox">Alternativa à regressão (útil com poucas amostras). Todos os fatores são decisão sua, com justificativa/fonte; o app não sugere números nem declara grau de fundamentação.' + ajuda("fatores") + '</div>' +
      '<div class="card"><div class="grid2">' + inp("fA", "Área do avaliando (m²)", C.area || av.area_privativa) + inp("fB", "Bairro do avaliando", C.bairro || av.bairro) + inp("fD", "Data de referência (dd/mm/aaaa)", (window.FichaV8 ? window.FichaV8.isoParaBR(C.data_ref || new Date().toISOString().slice(0, 10)) : (C.data_ref || new Date().toISOString().slice(0, 10))), "dd/mm/aaaa") + "</div></div>" +
      '<div class="card"><h3 style="margin-top:0">Fator de oferta</h3><div class="grid2">' + inp("fOv", "Fator (ex.: 0,90)", C.ov, "vazio = não aplicar") + inp("fOj", "Justificativa / fonte", C.oj) + "</div></div>" +
      '<div class="card"><h3 style="margin-top:0">Atualização de mercado' + ajuda("fat_atual") + '</h3><div class="grid2">' + inp("fTv", "Taxa mensal (%)", C.tv, "vazio = não aplicar") + inp("fTj", "Justificativa / fonte (ex.: índice)", C.tj) + "</div></div>" +
      '<div class="card"><h3 style="margin-top:0">Fator de área (transposição)' + ajuda("fat_area") + '</h3><div class="grid2">' + inp("fEv", "Expoente (amostra/avaliando)^expoente", C.ev, "vazio = não aplicar") + inp("fEj", "Justificativa / fonte", C.ej) + "</div></div>" +
      '<div class="card"><h3 style="margin-top:0">Localização (índice por bairro)' + ajuda("fat_loc") + '</h3><p class="note">Informe um índice por bairro (ex.: valor fiscal/planta de valores). Deixe todos vazios para não aplicar.</p><div class="grid2">' + lista.map(function (b, i) { return '<label class="f">' + esc(b) + '<input data-b="' + esc(b) + '" value="' + esc(ind[b] == null ? "" : ind[b]) + '"></label>'; }).join("") + "</div>" + inp("fLj", "Justificativa / fonte", C.lj) + "</div>" +
      '<p><button class="btn pri" id="fGo">Calcular</button></p><div id="fRes"></div>');
    $("#fGo", v).addEventListener("click", function () {
      var g = function (id) { return $("#" + id, v).value.trim(); };
      C.area = g("fA"); C.bairro = g("fB"); C.data_ref = (function (x) { var F = window.FichaV8, iso = F && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(x) ? F.brParaISO(x) : x; return iso || (/^\d{4}-\d\d-\d\d$/.test(x) ? x : C.data_ref); })(g("fD")); C.ov = g("fOv"); C.oj = g("fOj"); C.tv = g("fTv"); C.tj = g("fTj"); C.ev = g("fEv"); C.ej = g("fEj"); C.lj = g("fLj");
      var indices = {}; $$("input[data-b]", v).forEach(function (i) { var n = num(i.value); if (n != null) indices[i.dataset.b] = n; }); C.indices = {}; Object.keys(indices).forEach(function (k) { C.indices[k] = indices[k]; }); IE.salvar();
      var cfg = { area_avaliando: num(C.area), bairro_avaliando: C.bairro, data_ref: C.data_ref };
      if (num(C.ov) != null) cfg.oferta = { valor: num(C.ov), justificativa: C.oj };
      if (num(C.tv) != null) cfg.atualizacao = { taxa_mensal_pct: num(C.tv), justificativa: C.tj };
      if (num(C.ev) != null) cfg.area = { expoente: num(C.ev), justificativa: C.ej };
      if (Object.keys(indices).length) cfg.localizacao = { indices: indices, justificativa: C.lj };
      var ids = P.amostras.filter(function (a) { return a.usar; }).map(function (a) { return a.id; }), res = $("#fRes", v); res.innerHTML = '<p class="note">Calculando…</p>';
      api("/api/fatores", { registros: IE.registrosAnalise(false), ids_usados: ids, config: cfg }).then(function (x) {
        if (!x.ok) { res.innerHTML = '<div class="warnbox">' + esc(x.j.erro || "Erro") + "</div>"; return; }
        var o = x.j; P.fatores_res = { cfg: cfg, o: o }; IE.salvar();
        res.innerHTML = '<div class="card"><h3 style="margin-top:0">Resultado</h3>' + (o.atende_minimo ? "" : '<div class="warnbox">Menos de 3 dados efetivos após o saneamento: não atinge nem o Grau I da Tabela 3 (item 2) da NBR 14653-2:2011.</div>') +
          '<table class="t"><tbody><tr><td>Amostras / mantidas no saneamento (Anexo B.3, Chauvenet)</td><td class="n">' + o.n + " / " + o.n_saneados + "</td></tr><tr><td>Média saneada (R$/m²)</td><td class='n'>" + nf2.format(o.media_saneada) + "</td></tr><tr><td>Coef. de variação saneado</td><td class='n'>" + (o.cv_saneado == null ? "–" : nf2.format(o.cv_saneado * 100) + "%") + "</td></tr><tr><td>Estimativa de valor</td><td class='n'><b>R$ " + nf2.format(o.estimativa_total) + "</b></td></tr><tr><td>Simulação condicional de arbítrio (±15%)</td><td class='n'>R$ " + nf2.format(o.arbitrio[0]) + " a R$ " + nf2.format(o.arbitrio[1]) + "</td></tr><tr><td>Tabela 3 · item 2 (dados) / item 4 (conjunto de fatores)</td><td class='n'>" + ((o.graus && o.graus.item2) || "não atinge") + " / " + ((o.graus && o.graus.item4) || "não atinge") + "</td></tr><tr><td>Precisão (Tabela 5, amplitude do IC de 80%)</td><td class='n'>" + (o.amplitude_ic80 == null ? "–" : nf2.format(o.amplitude_ic80 * 100) + "% · " + ((o.graus && o.graus.precisao) || "sem grau")) + "</td></tr></tbody></table><p class='note'>" + esc(o.criterio_saneamento || "") + " Itens 1 e 3 e a pontuação da Tabela 4 ficam com o avaliador.</p>" +
          (o.avisos.length ? '<p class="note">' + o.avisos.map(esc).join("<br>") + "</p>" : "") + '<p class="note">' + esc(o.obs) + "</p></div>" +
          '<div class="card" style="overflow:auto"><h3 style="margin-top:0">Amostras homogeneizadas</h3><table class="t"><thead><tr><th>ID</th><th>Bairro</th><th class="n">R$/m²</th><th class="n">Fator total</th><th class="n">Homogeneizado</th><th>Saneamento</th><th>Fatores 0,50–2,00</th></tr></thead><tbody>' + o.linhas.map(function (l) { return "<tr><td>" + esc(l.id) + "</td><td>" + esc(l.bairro || "") + "</td><td class='n'>" + nf2.format(l.unitario) + "</td><td class='n'>" + nf4.format(l.produto) + "</td><td class='n'>" + nf2.format(l.homogeneizado) + "</td><td>" + (l.mantido ? "mantido" : "retirado") + "</td><td>" + (l.semelhante_b22 ? "sim" : "não") + "</td></tr>"; }).join("") + "</tbody></table></div>";
      });
    });
  };
  IE.registrar("fatores", "Fatores", IE.mod.fatores);
  /* ---------------- Custos e métodos: evolutivo, involutivo, comparação ---------------- */
  var nfMoeda = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), RS = function (x) { return x == null || !isFinite(x) ? "–" : "R$ " + nfMoeda.format(x); };
  var ESTADOS = [["a", "Novo"], ["b", "Entre novo e regular"], ["c", "Regular"], ["d", "Entre regular e reparos simples"], ["e", "Reparos simples"], ["f", "Entre reparos simples e importantes"], ["g", "Reparos importantes"], ["h", "Entre reparos importantes e sem valor"], ["i", "Sem valor (demolição)"]];
  var PROJETOS = [["R1-B", "Casa 1 pavimento · baixo padrão"], ["R1-N", "Casa 1 pavimento · padrão normal"], ["R1-A", "Casa 1 pavimento · alto padrão"], ["PP4-B", "Prédio popular 4 pav. · baixo"], ["PP4-N", "Prédio popular 4 pav. · normal"], ["R8-B", "Apartamentos, prédio 8 pav. · baixo"], ["R8-N", "Apartamentos, prédio 8 pav. · normal"], ["R8-A", "Apartamentos, prédio 8 pav. · alto"], ["R16-N", "Apartamentos, prédio 16 pav. · normal"], ["R16-A", "Apartamentos, prédio 16 pav. · alto"], ["PIS", "Interesse social"], ["CAL8-N", "Comercial andares livres 8 pav. · normal"], ["CAL8-A", "Comercial andares livres 8 pav. · alto"], ["CSL8-N", "Salas e lojas 8 pav. · normal"], ["CSL8-A", "Salas e lojas 8 pav. · alto"], ["CSL16-N", "Salas e lojas 16 pav. · normal"], ["CSL16-A", "Salas e lojas 16 pav. · alto"], ["GI", "Galpão industrial"]];
  function projetoSugerido() { var a = (IE.P && IE.P.avaliando) || {}, t = String(a.tipologia || "").toLowerCase(), pd = String(a.padrao || "").toLowerCase(), q = /alto|luxo|superior/.test(pd) ? "A" : /baixo|popular|simples|econ/.test(pd) ? "B" : "N", base = /casa|sobrado|resid[eê]ncia/.test(t) ? "R1" : /apart|flat|cobertura|kitnet|studio/.test(t) ? "R8" : /sala|loja/.test(t) ? "CSL8" : /comerc/.test(t) ? "CAL8" : /galp/.test(t) ? "GI" : ""; if (!base) return ""; if (base === "GI") return "GI"; var c = base + "-" + q; return PROJETOS.some(function (x) { return x[0] === c; }) ? c : base + "-N"; }
  IE.mod.custos = function (v) {
    var P = IE.P; P.custos = P.custos || { ref: [], evo: { terreno: {}, benfeitorias: [{}], comercializacao: {} }, inv: {} }; var K = P.custos; K.ref = K.ref || []; K.evo = K.evo || { terreno: {}, benfeitorias: [{}], comercializacao: {} }; K.inv = K.inv || {};
    K.evo.terreno = K.evo.terreno || {}; K.evo.comercializacao = K.evo.comercializacao || {}; if (!K.evo.benfeitorias || !K.evo.benfeitorias.length) K.evo.benfeitorias = [{}];
    function inp(id, rot, val, ph, aj) { return '<label class="f">' + rot + (aj ? ajuda(aj) : "") + '<input id="' + id + '" inputmode="decimal" value="' + esc(val == null ? "" : val) + '" placeholder="' + esc(ph || "") + '"></label>'; }
    function txt(id, rot, val, ph) { return '<label class="f">' + rot + '<input id="' + id + '" value="' + esc(val == null ? "" : val) + '" placeholder="' + esc(ph || "") + '"></label>'; }
    function refOpts() { return '<option value="">(digitar)</option>' + K.ref.map(function (r, i) { return '<option value="' + i + '">' + esc(r.tipo + (r.projeto ? " " + r.projeto : "") + " " + r.uf + " " + r.mes + " — " + nf2.format(r.valor) + " R$/m²") + "</option>"; }).join(""); }
    function benHtml(b, i) {
      return '<div class="card" data-b="' + i + '" style="background:var(--soft,#f6f8fc)"><b>Benfeitoria ' + (i + 1) + '</b> ' + (K.evo.benfeitorias.length > 1 ? '<button class="btn" data-rm="' + i + '">remover</button>' : "") + '<div class="grid2">' + txt("bd" + i, "Descrição", b.descricao, "ex.: casa principal") + inp("ba" + i, "Área construída (m²)", b.area, "ex.: 155") +
        '<label class="f">Custo de referência salvo<select id="bs' + i + '">' + refOpts() + "</select></label>" + inp("bc" + i, "Custo unitário de reprodução (R$/m²)", b.custo_unitario, "", "evo_custo") + txt("bj" + i, "Fonte/justificativa do custo", b.justificativa, "ex.: CUB-PE out/2026, R8-N") +
        '<label class="f">O custo unitário acima é de…' + ajuda("evo_origem") + '<select id="bo' + i + '"><option value="">escolha</option><option value="novo"' + (b.origem_custo === "novo" ? " selected" : "") + '>construir NOVO (sem desconto de desgaste)</option><option value="ja_depreciado"' + (b.origem_custo === "ja_depreciado" ? " selected" : "") + '>imóvel já depreciado (desgaste já descontado)</option></select></label>' +
        '<label class="f">Esse custo veio de…' + ajuda("evo_base") + '<select id="bb' + i + '"><option value="">escolha</option>' + '<option value="cub"' + (b.base_custo === "cub" ? " selected" : "") + '>CUB do Sinduscon</option>' + '<option value="orcamento"' + (b.base_custo === "orcamento" ? " selected" : "") + '>orçamento (SINAPI ou próprio)</option>' + '<option value="outro"' + (b.base_custo === "outro" ? " selected" : "") + '>outra fonte</option></select></label>' +
        '<label class="note" style="display:block;margin:4px 0"><input type="checkbox" id="bp' + i + '"' + (b.parcelas_adicionais ? " checked" : "") + '> Já somei ao CUB fundações, elevadores, projetos, impostos e remunerações (NBR 12721, 8.3.5)</label>' + inp("br" + i, "Valor residual (%)", b.residual_pct, "ex.: 20", "evo_resid") + inp("bi" + i, "Idade (anos)", b.idade) + inp("bv" + i, "Vida útil (anos)", b.vida_util, "", "evo_vida") +
        '<label class="f">Estado de conservação' + ajuda("evo_estado") + '<select id="be' + i + '"><option value="">escolha</option>' + ESTADOS.map(function (e) { return '<option value="' + e[0] + '"' + (b.estado === e[0] ? " selected" : "") + ">" + e[0] + ") " + e[1] + "</option>"; }).join("") + "</select></label></div>" +
        '<div class="grid2"><label class="f">Método de depreciação<select id="bm' + i + '"><option value="ross_heidecke"' + (!b.metodo_depreciacao || b.metodo_depreciacao === "ross_heidecke" ? " selected" : "") + '>Ross-Heidecke (idade e estado)</option><option value="linear"' + (b.metodo_depreciacao === "linear" ? " selected" : "") + '>Linear (idade ÷ vida útil)</option><option value="componentes"' + (b.metodo_depreciacao === "componentes" ? " selected" : "") + '>Por componentes</option></select></label>' +
        '<label class="f">Componentes (só no método por componentes)<textarea id="bcp' + i + '" rows="3" placeholder="Uma linha por componente: nome; peso %; idade; vida útil; estado (a a i)&#10;Estrutura; 60; 10; 80; b&#10;Instalações; 40; 10; 25; e">' + esc((b.componentes || []).map(function (c) { return [c.nome, c.peso_pct, c.idade, c.vida_util, c.estado].join("; "); }).join("\n")) + "</textarea></label></div>" +
        '<details style="margin-top:6px"' + (b.area_comum || b.coef_equiv ? " open" : "") + '><summary class="note"><b>Apartamento ou área com custo diferente?</b> Área comum e equivalência' + ajuda("evo_area_rel") + '</summary><p class="note">Só preencha se for unidade em prédio/condomínio, ou se parte da área (garagem, varanda, quintal coberto) custa menos que a área principal. Em branco, o app usa só a área construída.</p><div class="grid2">' + inp("bk" + i, "Área comum que cabe à unidade (m²)", b.area_comum, "ex.: 12") + inp("bq" + i, "Coeficiente de equivalência de custo", b.coef_equiv, "em branco = 1") + '</div><label class="f">Tipo de área, para conferir o coeficiente' + ajuda("evo_coef_faixa") + '<select id="bt' + i + '"><option value=""' + (b.dependencia === "" ? " selected" : "") + '>não conferir</option><option value="privativa_padrao"' + (b.dependencia === "privativa_padrao" ? " selected" : "") + '>área privativa padrão (1,00)</option><option value="varanda"' + (b.dependencia === "varanda" ? " selected" : "") + '>varanda (0,75–1,00)</option><option value="garagem_subsolo"' + (b.dependencia === "garagem_subsolo" ? " selected" : "") + '>garagem em subsolo (0,50–0,75)</option><option value="terraco_descoberto_sobre_laje"' + (b.dependencia === "terraco_descoberto_sobre_laje" ? " selected" : "") + '>terraço descoberto sobre laje (0,30–0,60)</option><option value="salas_sem_acabamento"' + (b.dependencia === "salas_sem_acabamento" ? " selected" : "") + '>sala sem acabamento (0,75–0,90)</option><option value="loja_sem_acabamento"' + (b.dependencia === "loja_sem_acabamento" ? " selected" : "") + '>loja sem acabamento (0,40–0,60)</option><option value="estacionamento_sobre_terreno"' + (b.dependencia === "estacionamento_sobre_terreno" ? " selected" : "") + '>estacionamento sobre terreno (0,05–0,10)</option><option value="quintal_calcada_jardim"' + (b.dependencia === "quintal_calcada_jardim" ? " selected" : "") + '>quintal, calçada, jardim (0,10–0,30)</option><option value="piscina"' + (b.dependencia === "piscina" ? " selected" : "") + '>piscina (0,50–0,75)</option></select></label><p class="note" id="bAr' + i + '"></p></details></div>';
    }
    var I = K.inv;
    var ab = function (n) { return (K.aberto || 1) === n ? " open" : ""; };
    pagina(v, '<h2>Outros métodos de avaliação</h2><p class="note" style="margin-top:-6px">Três passos, nesta ordem. Toque no passo para abrir. Os números de mercado (custos, lucro, taxas) são sempre seus, com fonte; o app só calcula.' + ajuda("custos_geral") + '</p><div id="passos"></div>' +
      '<details class="card pas" data-n="1"' + ab(1) + '><summary><b>Passo 1 · Quanto custa construir por m²?</b>' + ajuda("cub_sinapi") + '<span class="note" id="s1"></span></summary><p class="note">Digite o estado e toque em um botão. O app busca o valor do mês e você escolhe qual salvar. Esse custo será usado nos passos 2 e 3.</p><div class="grid2">' + txt("rU", "Estado (sigla)", "", "ex.: AL") + '<label class="f">Projeto-padrão do seu imóvel' + ajuda("cub_projeto") + '<select id="rProj"><option value="">escolha</option>' + PROJETOS.map(function (x) { return '<option value="' + x[0] + '"' + ((K.projeto || projetoSugerido()) === x[0] ? " selected" : "") + ">" + x[0] + " — " + x[1] + "</option>"; }).join("") + '</select></label></div><p class="note" id="rProjMsg"></p><p><button class="btn pri" id="rCub">Buscar CUB do Sinduscon</button> <button class="btn pri" id="rAuto">Buscar SINAPI (IBGE)</button></p><div id="rCubRes"></div><div id="rAutoRes"></div><div id="rLista"></div>' +
      '<details style="margin-top:8px"><summary class="note">Prefere digitar o valor?</summary><div class="grid2"><label class="f">Tipo<select id="rT"><option>CUB</option><option>SINAPI</option><option>Outro</option></select></label>' + txt("rM", "Mês de referência", "", "ex.: 2026-10") + inp("rV", "Valor do projeto-padrão escolhido (R$/m²)", "") + txt("rF", "Fonte (site/publicação)", "", "ex.: SindusCon-PE, projeto R8-N") + '</div><p><button class="btn" id="rAdd">Salvar referência</button></p></details>' +
      '<p class="note">Fontes oficiais: CUB nos SindusCon estaduais e CBIC; SINAPI na Caixa e IBGE. O SINAPI (custo médio por UF) é buscado automaticamente no IBGE; o CUB é lido do boletim oficial do Sinduscon do estado, com todos os projetos-padrão.</p></details>' +
      '<details class="card pas" data-n="2"' + ab(2) + '><summary><b>Passo 2 · Quanto vale terreno + construção hoje? (evolutivo)</b>' + ajuda("evolutivo") + '<span class="note" id="s2"></span></summary><p class="note">Somamos o terreno e o custo de construir de novo cada benfeitoria, descontando o desgaste. Responda de cima para baixo.</p><h4>2.1 Terreno' + ajuda("evo_terreno") + '</h4><p class="note">Quanto vale o chão. Preencha a área e o valor por m² (de um comparativo de terrenos parecidos) <b>ou</b> o valor total.</p><div class="grid2">' + inp("tA", "Área do terreno (m²)", K.evo.terreno.area, "ex.: 300", "") + inp("tU", "Valor do m² do terreno (R$/m²)", K.evo.terreno.valor_unitario, "ex.: 500") + inp("tV", "ou valor total do terreno (R$)", K.evo.terreno.valor, "se preencher, vale este") + txt("tJ", "De onde veio esse valor? (fonte)", K.evo.terreno.justificativa, "ex.: comparativo de 12 terrenos na região") + '</div>' +
      '<details' + (K.evo.terreno.fracao_ideal_pct != null && K.evo.terreno.fracao_ideal_pct !== "" ? " open" : "") + ' style="margin:6px 0"><summary class="note"><b>É apartamento, sala ou casa em condomínio?</b> Toque para usar a fração ideal (área relativa)' + ajuda("evo_fracao") + '</summary><p class="note">Nesse caso o terreno acima é o do condomínio <b>inteiro</b>, e a sua unidade fica só com uma parte dele: a fração ideal (aparece na matrícula ou na convenção do condomínio).</p><div class="grid2">' + inp("tFi", "Fração ideal da unidade (%)", K.evo.terreno.fracao_ideal_pct, "ex.: 1,25 (de 1,25%)") + '</div><p class="note" id="tFiMsg"></p></details>' +
      '<details style="margin:6px 0"><summary class="note"><b>Qual projeto-padrão do CUB usar?</b> Toque para uma sugestão' + ajuda("cub_assist") + '</summary>' +
      '<div class="grid2"><label class="f">Tipo<select id="pqT"><option value="unifamiliar">casa</option><option value="multifamiliar">prédio residencial</option><option value="popular">casa popular (1 quarto)</option><option value="comercial_salas">prédio de salas e lojas</option><option value="comercial_andar_livre">prédio de andares corridos</option><option value="galpao">galpão</option></select></label>' +
      inp("pqP", "Pavimentos", "", "ex.: 10") + inp("pqD", "Quartos por unidade", "", "ex.: 3") + '</div><p><button class="btn" id="pqGo">Sugerir</button></p><div id="pqRes"></div>' +
      '<p class="note"><b>Padrão de acabamento (NBR 12721, Tabela 2, resumo):</b> <b>alto</b>: madeira (tábua corrida) em salas e quartos, alumínio anodizado bronze, metais de luxo com água quente, bancadas de granito; <b>normal</b>: cerâmica 40×40 nas salas, alumínio anodizado natural, metais simples com água quente e fria, bancada de mármore; <b>baixo</b>: cerâmica 20×20, esquadria de ferro, metais simples só com água fria, lavatório sem bancada.</p></details>' +
      '<details style="margin:6px 0"><summary class="note"><b>Montar o custo por m² a partir do CUB</b> (NBR 14653-2, 8.3.1.1.3)' + ajuda("cub_formula") + '</summary>' +
      '<div class="grid2">' + inp("cfC", "CUB do mês (R$/m²)", "", "ex.: 2.250,00") + inp("cfS", "Área equivalente do prédio (m²)", "", "ex.: 4.135") +
      inp("cfE", "Elevadores (R$, total)", "", "0 se não houver") + inp("cfI", "Instalações especiais e outras, inclusive projetos (R$)", "", "geradores, incêndio, gás…") +
      inp("cfFe", "Fundações especiais (R$)", "", "estacas, tubulões") + inp("cfFd", "Fundações diretas (R$)", "", "sapatas, radier") +
      inp("cfA", "Administração da obra (%)", "", "ex.: 5") + inp("cfF", "Custo financeiro (%)", "", "ex.: 2") + inp("cfL", "Lucro do construtor (%)", "", "ex.: 10") + '</div>' +
      '<label class="f">Usar em<select id="cfB">' + K.evo.benfeitorias.map(function (b, i) { return '<option value="' + i + '">' + esc(b.descricao || ("Benfeitoria " + (i + 1))) + "</option>"; }).join("") + '</select></label>' +
      '<p><button class="btn" id="cfGo">Calcular</button> <button class="btn" id="cfUse" disabled>Usar este custo</button></p><div id="cfRes"></div></details>' +
      '<h4>Benfeitorias e depreciação (Ross-Heidecke)' + ajuda("evo_depre") + '</h4><div id="bens">' + K.evo.benfeitorias.map(benHtml).join("") + '</div><p><button class="btn" id="bAdd">+ benfeitoria</button></p>' +
      '<h4>Fator de comercialização' + ajuda("evo_comerc") + '</h4><div class="grid2">' + inp("cF", "Fator (1,00 = sem diferença)", K.evo.comercializacao.valor) + txt("cJ", "Justificativa", K.evo.comercializacao.justificativa) + '</div><p><button class="btn pri" id="eGo">Calcular valor (evolutivo)</button></p><div id="eRes"></div></details>' +
      '<details class="card pas" data-n="3"' + ab(3) + '><summary><b>Passo 3 · Quanto vale o terreno para construir e vender? (involutivo)</b>' + ajuda("involutivo") + '<span class="note" id="s3"></span></summary><p class="note">Imagine um prédio no terreno. Das vendas, tiramos custos, lucro e prazos. O que sobra é o que o terreno pode custar.</p><div class="grid2">' + txt("iJ", "Projeto hipotético (aproveitamento eficiente)", I.justificativa_projeto, "ex.: edifício de 8 pav., 4 apt./pav., conforme zoneamento") + inp("iAt", "Área do terreno (m², opcional)", I.area_terreno) +
      inp("iAv", "Área vendável (m²)", I.area_vendavel) + inp("iP", "Preço de venda (R$/m²)", I.preco_venda_m2, "do comparativo", "inv_preco") + inp("iAc", "Área construída (m²)", I.area_construida) + inp("iC", "Custo de construção (R$/m²)", I.custo_m2, "CUB/SINAPI", "inv_custo") + inp("iO", "Demais despesas da obra (%)", I.outras_despesas_pct, "projetos, licenças, administração", "inv_desp") + inp("iD", "Despesas de venda e impostos (% do VGV)", I.despesas_venda_pct, "", "inv_desp") + inp("iL", "Lucro do empreendedor (% do VGV)", I.lucro_pct, "", "inv_lucro") + inp("iPo", "Prazo médio de desembolso da obra (meses)", I.prazo_obra_meses, "", "inv_prazo") + inp("iPr", "Prazo médio de recebimento (meses)", I.prazo_receb_meses, "", "inv_prazo") + inp("iTx", "Taxa de desconto mensal (%)", I.taxa_mensal_pct, "", "inv_taxa") + inp("iAq", "Custos de aquisição do terreno (%)", I.aquisicao_pct, "ITBI, registro, corretagem") + '</div><p><button class="btn pri" id="iGo">Calcular valor do terreno (involutivo)</button></p><div id="iRes"></div></details>' +
      '<div class="card"><h3 style="margin-top:0">Comparando os resultados' + ajuda("comparacao") + '</h3><div id="cmp"></div></div>' +
      '<div class="card"><h3 style="margin-top:0">Ajuda da IA (opcional)</h3><p class="note">A IA lê o que você preencheu, aponta o que conferir e escreve o relatório. Ela não sugere valores de mercado e o texto é seu para revisar.</p><p><button class="btn" id="iaAj">Pedir ajuda da IA</button> <button class="btn" id="iaRel">Gerar relatório final</button></p><div id="iaRes"></div></div>');
    function dadosIA() { var f = function (o) { return JSON.parse(JSON.stringify(o || {})); }; return { resumo: relatorioBasico(), referencias_salvas: f(K.ref), evolutivo_informado: f(K.evo), evolutivo_resultado: f(K.evo_res), involutivo_informado: f(K.inv), involutivo_resultado: f(K.inv_res) }; }
    function rodaIA(tipo, chave, rotulo) { var el = $("#iaRes", v); salvaTudo(); el.innerHTML = '<p class="note">A IA está escrevendo…</p>';
      pedeIA(tipo, dadosIA()).then(function (j) { K[chave] = j.texto; IE.salvar(); mostraIA(chave, rotulo, j.numeros_fora); }).catch(function (e) { el.innerHTML = '<div class="warnbox">' + esc(e.message || "A IA não respondeu agora. Tente de novo em instantes.") + "</div>" + (tipo === "custos_relatorio" ? '<p class="note">Enquanto a IA não responde, aqui está o texto montado pelo app com os seus dados (sem IA):</p><div class="iatxt">' + textoHtml(relatorioBasico()) + "</div>" : ""); }); }
    function relatorioBasico() { var e = K.evo_res, i = K.inv_res, t = [], m = RS, I = K.inv || {}, pc = function (x) { return nf2.format(x) + "%"; }, n = 0, H = function (x) { return "## " + (++n) + ". " + x; };
      t.push("# Relatório de avaliação — métodos evolutivo e involutivo"); t.push("Data de emissão: " + new Date().toLocaleDateString("pt-BR") + ". Valores calculados pelo aplicativo a partir dos dados e das fontes informados pelo avaliador.");
      t.push(H("Resumo dos resultados"));
      if (e) t.push("- **Método evolutivo (terreno + construção):** " + m(e.valor) + ", sendo " + m(e.terreno) + " de terreno e " + m(e.custo_reedicao_total) + " de construção já depreciada.");
      if (i) t.push("- **Método involutivo (terreno para construir e vender):** " + m(i.valor_terreno) + (i.valor_m2_terreno != null ? " (" + m(i.valor_m2_terreno) + " por m² de terreno)" : "") + ".");
      if (e && i && e.terreno) t.push("- **Diferença do terreno entre os métodos:** " + pc((i.valor_terreno - e.terreno) / e.terreno * 100) + " (involutivo em relação ao evolutivo).");
      if (e) { var T = K.evo.terreno || {}; t.push(H("Método evolutivo"));
        t.push("**Como funciona:** o valor do imóvel é a soma do terreno com o custo de reproduzir as benfeitorias, descontado o desgaste (depreciação) pela idade e pelo estado de conservação (Ross-Heidecke), e multiplicada pelo fator de comercialização.");
        t.push("### Terreno"); if (e.fracao_ideal_pct != null) t.push("- Terreno do condomínio inteiro: " + (T.area && T.valor_unitario ? nf2.format(T.area) + " m² × " + m(T.valor_unitario) + "/m² = " : "") + m(e.terreno_inteiro) + "; fração ideal da unidade: " + nf2.format(e.fracao_ideal_pct) + "%" + (e.area_relativa_terreno != null ? " (" + nf2.format(e.area_relativa_terreno) + " m² de terreno)" : "") + " → **" + m(e.terreno) + "**"); else t.push("- Área e valor unitário: " + (T.area && T.valor_unitario ? nf2.format(T.area) + " m² × " + m(T.valor_unitario) + "/m² = **" + m(e.terreno) + "**" : "**" + m(e.terreno) + "**")); t.push("- Fonte do valor do terreno: " + (T.justificativa || "não informada"));
        e.benfeitorias.forEach(function (b, k) { var o = K.evo.benfeitorias[k] || {}; t.push("### Benfeitoria: " + b.descricao);
          t.push("- Custo novo: " + (b.area_comum || b.coef_equiv != null ? "área equivalente de " + nf2.format(b.area_equivalente) + " m² ((" + nf2.format(b.area) + " m² privativos + " + nf2.format(b.area_comum || 0) + " m² comuns) × coeficiente " + nf2.format(b.coef_equiv != null ? b.coef_equiv : 1) + ")" : nf2.format(b.area) + " m²") + " × " + m(o.custo_unitario) + "/m² = " + m(b.custo_novo)); t.push("- Fonte do custo unitário: " + (o.justificativa || "não informada"));
          t.push("- Idade: " + nf0.format(b.idade) + " anos, de " + nf0.format(b.vida_util) + " anos de vida útil; estado de conservação: " + b.estado_nome + "; valor residual: " + pc(o.residual_pct || 0));
          t.push("- Depreciação Ross-Heidecke: coeficiente de " + nf2.format(b.coef_depreciacao * 100) + "%, ou seja, " + m(b.depreciacao) + " descontados do custo novo");
          t.push("- **Custo de reedição (custo novo − depreciação): " + m(b.custo_reedicao) + "**"); });
        t.push("### Fator de comercialização"); t.push("- Fator aplicado: " + nf2.format(e.fator_comercializacao) + " — " + (K.evo.comercializacao.justificativa || "justificativa não informada"));
        t.push("### Cálculo final"); t.push("(" + m(e.terreno) + " de terreno + " + m(e.custo_reedicao_total) + " de construção depreciada) × " + nf2.format(e.fator_comercializacao) + " = **" + m(e.valor) + "**"); }
      if (i) { t.push(H("Método involutivo")); t.push("**Como funciona:** parte-se do que o empreendimento hipotético renderia nas vendas, desconta-se o custo da obra, o lucro do empreendedor e o efeito do tempo (taxa de desconto); o que sobra é o valor máximo que se pagaria pelo terreno.");
        t.push("- Projeto hipotético: " + (I.justificativa_projeto || "não informado")); t.push("- Receita bruta de vendas (VGV): " + nf2.format(I.area_vendavel) + " m² × " + m(I.preco_venda_m2) + "/m² = " + m(i.vgv) + "; a valor presente, " + m(i.vp_receita));
        t.push("- Custo da obra: " + m(i.custo_obra) + "; a valor presente, " + m(i.vp_custo)); t.push("- Lucro do empreendedor: " + pc(I.lucro_pct) + " do VGV = " + m(i.lucro)); t.push("- Taxa de desconto: " + pc(I.taxa_mensal_pct) + " ao mês");
        t.push("- **Valor residual do terreno: " + m(i.valor_terreno) + "**"); }
      var fontes = K.ref.map(function (r) { return r.tipo + (r.projeto ? " " + r.projeto : "") + " · " + r.uf + " · " + r.mes + ": " + m(r.valor) + "/m² — " + r.fonte; });
      t.push(H("Referências de custo salvas")); t.push(fontes.length ? fontes.map(function (f) { return "- " + f; }).join("\n") : "- Nenhuma referência de CUB ou SINAPI salva neste projeto.");
      t.push(H("Limitações e responsabilidade")); t.push("- Os valores de mercado (custos, lucro, taxas, fatores, vida útil) foram informados pelo avaliador, com as fontes citadas acima; o aplicativo apenas calcula.");
      t.push("- Os métodos evolutivo e involutivo são complementares ao método comparativo e não substituem a pesquisa de mercado nem a vistoria do imóvel.");
      t.push("- Este documento não declara grau de fundamentação nem conformidade com a ABNT NBR 14653; esse enquadramento é decisão do avaliador.");
      return t.join("\n"); }
    function textoPlano(md) { return String(md || "").replace(/^#{1,4}\s*/gm, "").replace(/\*\*/g, ""); }
    function copiar(txt) { var ok = function () { u.toast("Copiado."); }, falha = function () { try { var ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); var r = document.execCommand("copy"); document.body.removeChild(ta); r ? ok() : u.toast("Não consegui copiar; selecione o texto."); } catch (x) { u.toast("Não consegui copiar; selecione o texto."); } };
      (navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(txt) : Promise.reject()).then(ok, falha); }
    function mostraIA(chave, rotulo, fora) { var el = $("#iaRes", v); if (!K[chave]) return; el.innerHTML = "<h4>" + rotulo + "</h4>" + (fora && fora.length ? '<div class="warnbox">Atenção: estes números não estão nos seus dados, confira: ' + esc(fora.join(", ")) + "</div>" : "") + '<div class="iatxt">' + textoHtml(K[chave]) + '</div><p><button class="btn" id="iaCp">Copiar texto</button></p>';
      $("#iaCp", v).addEventListener("click", function () { copiar(textoPlano(K[chave])); }); }
    $("#iaAj", v).addEventListener("click", function () { rodaIA("custos_ajuda", "ia_ajuda", "Ajuda da IA"); });
    $("#iaRel", v).addEventListener("click", function () { if (!K.evo_res && !K.inv_res) { $("#iaRes", v).innerHTML = '<div class="warnbox">Para gerar o relatório, calcule antes o evolutivo (passo 2) ou o involutivo (passo 3).</div>'; return; } K.ia_relatorio = null; $("#iaRes", v).innerHTML = '<h4>Relatório final</h4><p><button class="btn" id="iaCpR">Copiar relatório</button></p><div class="iatxt">' + textoHtml(relatorioBasico()) + '</div><div id="iaAn"><p class="note">A IA está escrevendo a análise técnica…</p></div>'; salvaTudo();
      $("#iaCpR", v).addEventListener("click", function () { copiar(textoPlano(relatorioBasico() + (K.ia_analise ? "\n\n## Análise técnica (rascunho da IA, revisar)\n" + K.ia_analise : ""))); });
      pedeIA("custos_relatorio", dadosIA()).then(function (j) { K.ia_analise = j.texto; IE.salvar(); $("#iaAn", v).innerHTML = "<h3>Análise técnica (rascunho da IA, revise)</h3>" + (j.numeros_fora && j.numeros_fora.length ? '<div class="warnbox">Confira estes números, que não estão nos seus dados: ' + esc(j.numeros_fora.join(", ")) + "</div>" : "") + textoHtml(j.texto); }).catch(function (er) { $("#iaAn", v).innerHTML = '<p class="note">Análise da IA indisponível agora (' + esc(er.message || "sem resposta") + "). O relatório acima já está completo.</p>"; }); });
    if (K.ia_ajuda) mostraIA("ia_ajuda", "Ajuda da IA");
    function passos() { var r1 = K.ref.length, e = K.evo_res, i = K.inv_res; var chip = function (n, ok, t) { return '<button class="btn" data-go="' + n + '" style="' + (ok ? "border-color:#0b7c72;color:#0b7c72" : "") + '">' + (ok ? "✓ " : n + ". ") + t + "</button> "; };
      $("#passos", v).innerHTML = '<p>' + chip(1, r1, "Custo por m²") + chip(2, e, "Evolutivo") + chip(3, i, "Involutivo") + "</p>" + (e ? '<div class="card" style="margin:6px 0"><span class="note">Evolutivo</span><br><b style="font-size:1.25em">' + RS(e.valor) + "</b></div>" : "") + (i ? '<div class="card" style="margin:6px 0"><span class="note">Valor do terreno (involutivo)</span><br><b style="font-size:1.25em">' + RS(i.valor_terreno) + "</b>" + (i.viavel === false ? ' <span class="note">· empreendimento não se paga nas premissas</span>' : "") + "</div>" : "");
      var s1 = $("#s1", v), s2 = $("#s2", v), s3 = $("#s3", v); if (s1) s1.textContent = r1 ? " — " + r1 + " salvo(s)" : ""; if (s2) s2.textContent = e ? " — " + RS(e.valor) : ""; if (s3) s3.textContent = i ? " — terreno " + RS(i.valor_terreno) : "";
      $$("button[data-go]", v).forEach(function (b) { b.addEventListener("click", function () { $$("details.pas", v).forEach(function (d) { d.open = d.dataset.n === b.dataset.go; }); K.aberto = +b.dataset.go; var d = $('details.pas[data-n="' + b.dataset.go + '"]', v); if (d) d.scrollIntoView({ behavior: "smooth", block: "start" }); }); }); }
    $$("details.pas", v).forEach(function (d) { d.addEventListener("toggle", function () { if (d.open) K.aberto = +d.dataset.n; }); }); passos();
    function listaRef() { $("#rLista", v).innerHTML = K.ref.length ? '<table class="t"><thead><tr><th>Tipo</th><th>Projeto</th><th>UF</th><th>Mês</th><th class="n">R$/m²</th><th>Fonte</th><th></th></tr></thead><tbody>' + K.ref.map(function (r, i) { return "<tr><td>" + esc(r.tipo) + "</td><td>" + esc(r.projeto || "–") + "</td><td>" + esc(r.uf) + "</td><td>" + esc(r.mes) + '</td><td class="n">' + nf2.format(r.valor) + "</td><td>" + esc(r.fonte) + '</td><td><button class="btn" data-rr="' + i + '">×</button></td></tr>'; }).join("") + "</tbody></table>" : '<p class="note">Nenhuma referência salva.</p>'; $$("button[data-rr]", v).forEach(function (b) { b.addEventListener("click", function () { K.ref.splice(+b.dataset.rr, 1); IE.salvar(); listaRef(); passos(); $$("select[id^=bs]", v).forEach(function (s) { s.innerHTML = refOpts(); }); }); }); }
    function avisoProjeto() { var el = $("#rProjMsg", v), p = $("#rProj", v).value; K.projeto = p; var sug = projetoSugerido(), msg = ""; if (!p) msg = sug ? "Pelo imóvel avaliando, o projeto mais parecido parece ser " + sug + ". Confirme ou troque." : "Escolha o projeto-padrão parecido com o seu imóvel: o custo muda muito de um projeto para outro."; else msg = "Toque em \"Buscar CUB do Sinduscon\": o app lê o boletim oficial do mês e mostra o valor do " + p + "."; el.className = "note"; el.textContent = msg; }
    $("#rProj", v).addEventListener("change", function () { avisoProjeto(); IE.salvar(); }); avisoProjeto();
    listaRef();
    $("#rAuto", v).addEventListener("click", function () { var uf = $("#rU", v).value.trim().toUpperCase(), el = $("#rAutoRes", v); if (uf.length !== 2) { u.toast("Digite a UF (ex.: PE) no campo UF."); return; } el.innerHTML = '<p class="note">Consultando o IBGE…</p>';
      fetch("/api/custos/sinapi?uf=" + encodeURIComponent(uf)).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (x) { if (!x.ok) { el.innerHTML = '<div class="warnbox">' + esc(x.j.erro || "Erro") + "</div>"; return; }
        el.innerHTML = '<p class="note">' + esc(x.j.fonte) + '. Toque para salvar como referência:</p><p>' + x.j.meses.slice(-6).reverse().map(function (m, i) { return '<button class="btn" data-sm="' + i + '">' + esc(m.nome) + ": R$ " + nf2.format(m.valor) + "</button> "; }).join("") + "</p>";
        $$("button[data-sm]", el).forEach(function (b) { b.addEventListener("click", function () { var m = x.j.meses.slice(-6).reverse()[+b.dataset.sm]; K.ref.push({ tipo: "SINAPI", uf: uf, mes: m.mes, valor: m.valor, fonte: x.j.fonte }); IE.salvar(); listaRef(); passos(); $$("select[id^=bs]", v).forEach(function (s) { s.innerHTML = refOpts(); }); }); }); }).catch(function () { el.innerHTML = '<div class="warnbox">Sem conexão. Digite o valor manualmente.</div>'; }); });
    function ofereceMeses(el, uf, j, tipo) { el.innerHTML = '<p class="note">' + esc(j.fonte) + (j.desatualizado ? " (consulta anterior; a fonte não respondeu agora)" : "") + '. Toque para salvar como referência:</p><p>' + j.meses.slice(-6).reverse().map(function (m, i) { return '<button class="btn" data-sm="' + i + '">' + esc(m.mes) + ": R$ " + nf2.format(m.valor) + "</button> "; }).join("") + "</p>";
      $$("button[data-sm]", el).forEach(function (b) { b.addEventListener("click", function () { var m = j.meses.slice(-6).reverse()[+b.dataset.sm]; K.ref.push({ tipo: tipo, projeto: tipo === "CUB" ? (j.padrao || "R8-N") : "", uf: uf, mes: m.mes, valor: m.valor, fonte: j.fonte }); IE.salvar(); listaRef(); passos(); $$("select[id^=bs]", v).forEach(function (s) { s.innerHTML = refOpts(); }); }); }); }
    $("#rCub", v).addEventListener("click", function () { var uf = $("#rU", v).value.trim().toUpperCase(), el = $("#rCubRes", v), pj = $("#rProj", v).value; if (uf.length !== 2) { u.toast("Digite a UF (ex.: AL) no campo Estado."); return; } el.innerHTML = '<p class="note">Buscando o CUB de ' + esc(uf) + '…</p>';
      fetch("/api/custos/cub?uf=" + encodeURIComponent(uf)).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (x) { if (!x.ok) { el.innerHTML = '<div class="warnbox">' + esc(x.j.erro || "Sem resposta") + (x.j.link_oficial ? ' <a href="' + esc(x.j.link_oficial) + '" target="_blank" rel="noopener">Abrir o site oficial</a>' : "") + "</div>"; return; }
        var j = x.j, P2 = j.projetos || {}, nome = function (c) { var f = PROJETOS.filter(function (q) { return q[0] === c; })[0]; return f ? f[1] : c; }, salva = function (c) { K.ref.push({ tipo: "CUB", projeto: c, uf: uf, mes: j.mes || "", valor: P2[c], fonte: j.fonte + (j.url ? " — " + j.url : "") }); IE.salvar(); listaRef(); passos(); $$("select[id^=bs]", v).forEach(function (s) { s.innerHTML = refOpts(); }); u.toast("CUB " + c + " salvo."); };
        var h = (j.aviso_competencia ? '<div class="warnbox">' + esc(j.aviso_competencia) + "</div>" : "") + (j.desatualizado && !j.aviso_competencia ? '<div class="warnbox">O site não respondeu agora; mostrando a última leitura.</div>' : "") + (j.nao_oficial ? '<div class="warnbox">O Sinduscon deste estado não deixa o app ler a tabela direto. Estes valores são do Sinduscon, republicados por um site não oficial: confira no boletim do sindicato antes de usar no laudo.</div>' : "") + '<div class="card" style="margin:6px 0"><span class="note">CUB/m² ' + esc(uf) + " · " + esc(j.mes || "") + (pj ? " · " + esc(pj) + " (" + esc(nome(pj)) + ")" : "") + "</span><br>" + (pj && P2[pj] != null ? '<b style="font-size:1.3em">R$ ' + nf2.format(P2[pj]) + '</b> <button class="btn pri" id="cubSalva">Usar este valor</button>' : '<span class="note">' + (pj ? "Este boletim não traz o " + esc(pj) + "; escolha outro projeto abaixo." : "Escolha o projeto-padrão acima.") + "</span>") + '<p class="note" style="margin:4px 0 0">Fonte: ' + esc(j.fonte) + (j.url ? ' · <a href="' + esc(j.url) + '" target="_blank" rel="noopener">ver boletim</a>' : "") + (j.verificado_em ? " · conferido automaticamente em " + esc(String(j.verificado_em).slice(8, 10) + "/" + String(j.verificado_em).slice(5, 7) + "/" + String(j.verificado_em).slice(0, 4)) : "") + "</p></div>";
        h += '<details><summary class="note">Ver todos os projetos-padrão deste mês</summary><table class="t"><tbody>' + Object.keys(P2).map(function (c) { return "<tr><td><b>" + esc(c) + '</b> <span class="note">' + esc(nome(c)) + '</span></td><td class="n">' + nf2.format(P2[c]) + '</td><td><button class="btn" data-cs="' + esc(c) + '">usar</button></td></tr>'; }).join("") + "</tbody></table></details>";
        el.innerHTML = h; if ($("#cubSalva", el)) $("#cubSalva", el).addEventListener("click", function () { salva(pj); }); $$("button[data-cs]", el).forEach(function (b) { b.addEventListener("click", function () { salva(b.dataset.cs); }); }); }).catch(function () { el.innerHTML = '<div class="warnbox">Sem conexão.</div>'; }); });
    $("#rAdd", v).addEventListener("click", function () { var val = num($("#rV", v).value); if (val == null || val <= 0 || !$("#rF", v).value.trim()) { u.toast("Informe o valor e a fonte."); return; } K.ref.push({ projeto: $("#rProj", v).value || "", tipo: $("#rT", v).value, uf: $("#rU", v).value.trim().toUpperCase(), mes: $("#rM", v).value.trim(), valor: val, fonte: $("#rF", v).value.trim() }); IE.salvar(); listaRef(); passos(); $$("select[id^=bs]", v).forEach(function (s) { s.innerHTML = refOpts(); }); });
    function lerBens() { return K.evo.benfeitorias.map(function (_, i) { var g = function (p) { return $("#" + p + i, v) ? $("#" + p + i, v).value.trim() : ""; }; return { descricao: g("bd"), area: num(g("ba")), custo_unitario: num(g("bc")), justificativa: g("bj"), residual_pct: num(g("br")), area_comum: num(g("bk")), coef_equiv: num(g("bq")), idade: num(g("bi")), vida_util: num(g("bv")), estado: g("be"), origem_custo: g("bo") || undefined, base_custo: g("bb") || undefined, parcelas_adicionais: ($("#bp" + i, v) && $("#bp" + i, v).checked) || undefined, dependencia: g("bt") || undefined, metodo_depreciacao: g("bm") || undefined, componentes: g("bm") === "componentes" ? g("bcp").split(/\n+/).filter(function (l) { return l.trim(); }).map(function (l) { var c = l.split(";").map(function (x) { return x.trim(); }); return { nome: c[0], peso_pct: num(c[1]), idade: num(c[2]), vida_util: num(c[3]), estado: (c[4] || "").toLowerCase() }; }) : undefined }; }); }
    function salvaTudo() { var g = function (id) { return $("#" + id, v).value.trim(); }; K.evo.benfeitorias = lerBens(); K.evo.terreno = { area: num(g("tA")), valor_unitario: num(g("tU")), valor: num(g("tV")), justificativa: g("tJ"), fracao_ideal_pct: num(g("tFi")) }; K.evo.comercializacao = { valor: num(g("cF")), justificativa: g("cJ") };
      K.inv = { justificativa_projeto: g("iJ"), area_terreno: num(g("iAt")), area_vendavel: num(g("iAv")), preco_venda_m2: num(g("iP")), area_construida: num(g("iAc")), custo_m2: num(g("iC")), outras_despesas_pct: num(g("iO")), despesas_venda_pct: num(g("iD")), lucro_pct: num(g("iL")), prazo_obra_meses: num(g("iPo")), prazo_receb_meses: num(g("iPr")), taxa_mensal_pct: num(g("iTx")), aquisicao_pct: num(g("iAq")) }; IE.salvar(); }
    function atualizaRel() { var g = function (id) { var el = $("#" + id, v); return el ? num(el.value.trim()) : null; }, fi = g("tFi"), tA = g("tA"), tU = g("tU"), tV = g("tV"), m1 = $("#tFiMsg", v);
      if (m1) m1.textContent = fi != null && fi > 0 && fi <= 100 ? "Parte do terreno da sua unidade: " + (tA != null ? nf2.format(tA * fi / 100) + " m²" : "informe a área acima") + (tV != null ? " · " + RS(tV * fi / 100) : tA != null && tU != null ? " · " + RS(tA * tU * fi / 100) : "") + "." : (fi != null ? "A fração ideal deve ficar entre 0 e 100%." : "");
      K.evo.benfeitorias.forEach(function (_, i) { var a = g("ba" + i), c = g("bk" + i), q = g("bq" + i), m2 = $("#bAr" + i, v); if (m2) m2.textContent = a != null && (c || q) ? "Área equivalente considerada: (" + nf2.format(a) + " + " + nf2.format(c || 0) + ") × " + nf2.format(q || 1) + " = " + nf2.format((a + (c || 0)) * (q || 1)) + " m²." : ""; }); }
    v.firstElementChild.addEventListener("input", atualizaRel); setTimeout(atualizaRel, 0);
    function ligaBens() { $$("select[id^=bs]", v).forEach(function (s) { s.addEventListener("change", function () { var i = s.id.slice(2), r = K.ref[+s.value]; if (!r) return; if (r.projeto && K.projeto && r.projeto !== K.projeto) u.toast("Atenção: esta referência é do projeto " + r.projeto + ", e seu imóvel é " + K.projeto + "."); $("#bc" + i, v).value = nf2.format(r.valor).replace(/\./g, ""); $("#bj" + i, v).value = r.tipo + " " + r.uf + " " + r.mes + " — " + r.fonte; salvaTudo(); }); });
      $$("button[data-rm]", v).forEach(function (b) { b.addEventListener("click", function () { salvaTudo(); K.evo.benfeitorias.splice(+b.dataset.rm, 1); IE.salvar(); IE.mod.custos(v); }); }); }
    ligaBens(); $("#bAdd", v).addEventListener("click", function () { salvaTudo(); K.evo.benfeitorias.push({}); IE.salvar(); IE.mod.custos(v); });
    $$("input,select", v).forEach(function (e) { if (e.id !== "rT" && e.id !== "rU" && e.id !== "rM" && e.id !== "rV" && e.id !== "rF") e.addEventListener("change", salvaTudo); });
    function erro(el, x) { el.innerHTML = '<div class="warnbox">' + esc((x.j && x.j.erro) || "Erro ao calcular.") + "</div>"; }
    window.painelRural(v.firstElementChild, P);
    function compara() {
      var h = "", vals = [], c = IE.ultimoModelo, est = c && c.R && c.R.estimativa, ar = num(P.avaliando && P.avaliando.area_privativa), dep = (c && c.dep) || "";
      if (est) { var e0 = est.escala_original.estimativa; if (/unit|m²|m2/i.test(dep) && ar) vals.push(["Comparativo (R$/m² × área)", e0 * ar]); else if (!/unit|m²|m2/i.test(dep)) vals.push(["Comparativo", e0]); }
      if (K.evo_res) vals.push(["Evolutivo", K.evo_res.valor]);
      var rows = [], T = K.evo_res && K.evo_res.terreno, TI = K.inv_res && K.inv_res.valor_terreno;
      if (T != null && TI != null) rows.push(["Terreno: evolutivo (informado) × involutivo (residual)", T, TI]);
      if (vals.length >= 2) rows.push([vals[0][0] + " × " + vals[1][0], vals[0][1], vals[1][1]]);
      if (!rows.length) { $("#cmp", v).innerHTML = '<p class="note">Calcule o comparativo (aba Modelagem, com o imóvel avaliando preenchido) e os métodos acima para comparar.</p>'; return; }
      h += '<table class="t"><thead><tr><th>Comparação</th><th class="n">A</th><th class="n">B</th><th class="n">Diferença (B vs A)</th></tr></thead><tbody>' + rows.map(function (r) { var d = r[1] ? (r[2] - r[1]) / r[1] * 100 : null; return "<tr><td>" + esc(r[0]) + '</td><td class="n">' + RS(r[1]) + '</td><td class="n">' + RS(r[2]) + '</td><td class="n">' + (d == null ? "–" : (d > 0 ? "+" : "") + nf2.format(d) + "%") + "</td></tr>"; }).join("") + "</tbody></table>";
      h += IE.G.metodos(rows.map(function (r) { return [r[0], r[1], r[2]]; }));
      h += '<p class="note">Diferenças grandes não significam que um método está errado: reveja as premissas de cada um (custos, depreciação, projeto hipotético, preços de venda). Cada método responde a uma pergunta diferente.</p>'; $("#cmp", v).innerHTML = h; }
    if (K.evo_res) $("#eRes", v).innerHTML = evoHtml(K.evo_res); if (K.inv_res) $("#iRes", v).innerHTML = invHtml(K.inv_res); compara();
    $("#pqGo", v).addEventListener("click", function () { var el = $("#pqRes", v), q = "tipo=" + encodeURIComponent($("#pqT", v).value) + (num($("#pqP", v).value) ? "&pavimentos=" + num($("#pqP", v).value) : "") + (num($("#pqD", v).value) ? "&dormitorios=" + num($("#pqD", v).value) : ""); fetch("/api/nbr12721/projetos?" + q).then(function (r) { return r.json(); }).then(function (j) { el.innerHTML = '<table class="t"><thead><tr><th>Projeto</th><th>Composição</th><th class="n">Quartos</th><th class="n">Área equiv. (m²)</th></tr></thead><tbody>' + (j.candidatos || []).map(function (c) { return "<tr><td><b>" + esc(c.sigla) + "</b></td><td>" + esc(c.composicao) + "</td><td class='n'>" + (c.dorm == null ? "–" : c.dorm) + "</td><td class='n'>" + (c.equiv == null ? "–" : nf2.format(c.equiv)) + "</td></tr>"; }).join("") + '</tbody></table><p class="note">' + esc(j.nota || "") + '</p>'; }).catch(function () { el.innerHTML = '<p class="note">Não foi possível sugerir agora.</p>'; }); });
    var cfUlt = null;
    $("#cfGo", v).addEventListener("click", function () { var el = $("#cfRes", v), g = function (id) { var x = num($("#" + id, v).value); return x == null ? undefined : x; }; var c = { cub: g("cfC"), area_equivalente: g("cfS"), elevadores: g("cfE"), instalacoes: g("cfI"), fundacoes_especiais: g("cfFe"), fundacoes_diretas: g("cfFd"), adm_pct: g("cfA"), financeiro_pct: g("cfF"), lucro_pct: g("cfL") }; cfUlt = null; $("#cfUse", v).disabled = true;
      if (!c.cub || !c.area_equivalente) { el.innerHTML = '<div class="warnbox">Informe o CUB e a área equivalente.</div>'; return; }
      api("/api/nbr12721/custo-unitario", c).then(function (x) { if (!x.ok) { erro(el, x); return; } var parc = [c.elevadores, c.instalacoes, c.fundacoes_especiais, c.adm_pct, c.financeiro_pct, c.lucro_pct].some(function (y) { return y; });
        cfUlt = { valor: x.j.custo_unitario, parcelas: parc, memoria: "CUB " + nf2.format(c.cub) + " + (OE " + nf2.format(c.elevadores || 0) + " + OI " + nf2.format(c.instalacoes || 0) + " + OFe " + nf2.format(c.fundacoes_especiais || 0) + " − OFd " + nf2.format(c.fundacoes_diretas || 0) + ") / S " + nf2.format(c.area_equivalente) + "; × (1+" + nf2.format(c.adm_pct || 0) + "%)(1+" + nf2.format(c.financeiro_pct || 0) + "%)(1+" + nf2.format(c.lucro_pct || 0) + "%) = R$ " + nf2.format(x.j.custo_unitario) + "/m² (NBR 14653-2, 8.3.1.1.3)" };
        $("#cfUse", v).disabled = false;
        el.innerHTML = '<p><b>Custo unitário de construção: R$ ' + nf2.format(x.j.custo_unitario) + '/m²</b></p><p class="note">' + esc(cfUlt.memoria) + '</p>' + (parc ? "" : '<div class="warnbox">Nenhuma parcela além do CUB foi informada: o resultado é igual ao CUB, e os itens que ficam fora dele (NBR 12721, 8.3.5) continuam faltando.</div>'); }); });
    $("#cfUse", v).addEventListener("click", function () { if (!cfUlt) return; var i = $("#cfB", v).value, bc = $("#bc" + i, v), bj = $("#bj" + i, v); if (!bc) return;
      bc.value = nf2.format(cfUlt.valor); if ($("#bb" + i, v)) $("#bb" + i, v).value = "cub"; if ($("#bp" + i, v)) $("#bp" + i, v).checked = cfUlt.parcelas; if ($("#bo" + i, v) && !$("#bo" + i, v).value) $("#bo" + i, v).value = "novo";
      if (bj) bj.value = (bj.value ? bj.value.trim() + " | " : "") + cfUlt.memoria; bc.dispatchEvent(new Event("input", { bubbles: true })); $("#cfRes", v).insertAdjacentHTML("beforeend", '<p class="note">Levado para a benfeitoria. Confira a fonte do CUB (Sinduscon, mês e projeto-padrão) na justificativa.</p>'); });
    $("#eGo", v).addEventListener("click", function () { delete K.evo_res; compara(); salvaTudo(); var el = $("#eRes", v); el.innerHTML = '<p class="note">Calculando…</p>'; api("/api/custos/evolutivo", K.evo).then(function (x) { if (!x.ok) { erro(el, x); return; } K.evo_res = x.j; IE.salvar(); el.innerHTML = evoHtml(x.j) + etapasHtml(x.j); compara(); passos(); }); });
    $("#iGo", v).addEventListener("click", function () { salvaTudo(); var el = $("#iRes", v); el.innerHTML = '<p class="note">Calculando…</p>'; api("/api/custos/involutivo", K.inv).then(function (x) { if (!x.ok) { erro(el, x); return; } K.inv_res = x.j; IE.salvar(); el.innerHTML = invHtml(x.j); compara(); passos(); }); });
  };
  function evoHtml(r) {
    return '<h4>Resultado</h4><table class="t"><thead><tr><th>Parcela</th><th class="n">Custo novo</th><th class="n">Depreciação</th><th class="n">Coef. depreciação</th><th class="n">Custo de reedição</th></tr></thead><tbody><tr><td>Terreno</td><td class="n">–</td><td class="n">–</td><td class="n">–</td><td class="n">' + RS(r.terreno) + "</td></tr>" + r.benfeitorias.map(function (b) { return "<tr><td>" + esc(b.descricao) + " <span class='note'>(" + nf0.format(b.idade) + "/" + nf0.format(b.vida_util) + " anos, " + esc(b.estado_nome) + ')</span></td><td class="n">' + RS(b.custo_novo) + '</td><td class="n">' + RS(b.depreciacao) + '</td><td class="n">' + nf4.format(b.coef_depreciacao) + '</td><td class="n">' + RS(b.custo_reedicao) + "</td></tr>"; }).join("") +
      '<tr><td><b>Subtotal</b></td><td class="n">' + RS(r.custo_novo_total) + '</td><td class="n">' + RS(r.depreciacao_total) + '</td><td></td><td class="n"><b>' + RS(r.subtotal) + '</b></td></tr><tr><td>× Fator de comercialização</td><td></td><td></td><td></td><td class="n">' + nf2.format(r.fator_comercializacao) + '</td></tr><tr><td><b>Valor pelo método evolutivo</b></td><td></td><td></td><td></td><td class="n"><b>' + RS(r.valor) + "</b></td></tr></tbody></table>" + IE.G.composicao(r) + (r.avisos && r.avisos.length ? '<div class="warnbox">' + r.avisos.map(esc).join("<br>") + "</div>" : "") + sensEvoHtml(r.sensibilidade) + '<p class="note">' + esc(r.obs) + "</p>";
  }
  function etapasHtml(r) {
    if (!r.etapas) return "";
    return '<details class="memoria-evo"><summary><b>Memória de cálculo · 10 etapas</b> (VI = (VT + CB) × FC)</summary><ol>' + r.etapas.map(function (e) { return "<li><b>" + esc(e.etapa) + "</b><br>" + esc(e.memoria || "") + (e.justificativa ? '<br><span class="note">Justificativa: ' + esc(e.justificativa) + "</span>" : "") + "</li>"; }).join("") + "</ol></details>";
  }
  function sensEvoHtml(s) {
    if (!s) return "";
    const rows = s.linhas.filter(l=>l.delta_pct.every(Number.isFinite));
    const impact = l=>Math.max(...l.delta_pct.map(Math.abs));
    const mx = Math.max(...rows.map(impact)) || 1;
    return '<h4>Quais premissas mais movem o valor?' + ajuda("evo_sens") +
      '</h4><p class="note">Cenários individuais em torno do valor base de '+RS(s.base)+'. Laranja indica queda e azul indica alta. Abra uma premissa para ver os valores. Não representa intervalo de confiança.</p>' +
      rows.sort((a,b)=>impact(b)-impact(a)).map(l=>{
        const lo=Math.min(0,...l.delta_pct), hi=Math.max(0,...l.delta_pct);
        const w=-lo*150/mx;
        return '<details class="tornado"><summary>'+esc(l.rotulo)+' · '+nf2.format(lo)+'% a +'+nf2.format(hi)+'%'+
          '<svg aria-hidden="true" viewBox="0 0 302 14" style="width:100%;height:18px;display:block" preserveAspectRatio="none"><rect width="302" height="14" fill="#eef2f7"/><rect x="'+(151-w)+'" width="'+w+'" height="14" fill="#bf4900"/><rect x="151" width="'+hi*150/mx+'" height="14" fill="#0A3D91"/><path d="M151 0v14" stroke="#172033"/></svg></summary>'+
          s.variacoes_pct.map((p,i)=>'<p class="note">Premissa '+p+'% → '+RS(l.valores[i])+' ('+nf2.format(l.delta_pct[i])+'%)</p>').join('')+'</details>';
      }).join("");
  }
  function invHtml(r) {
    var s = r.sensibilidade, h = (r.alerta ? '<div class="warnbox">' + esc(r.alerta) + "</div>" : "") + '<h4>Resultado</h4><table class="t"><tbody><tr><td>Valor geral de vendas (VGV)</td><td class="n">' + RS(r.vgv) + "</td></tr><tr><td>Receita líquida (após despesas de venda)</td><td class=\"n\">" + RS(r.receita_liquida) + "</td></tr><tr><td>Receita a valor presente</td><td class=\"n\">" + RS(r.vp_receita) + "</td></tr><tr><td>Custo da obra (com demais despesas)</td><td class=\"n\">" + RS(r.custo_obra) + "</td></tr><tr><td>Custo a valor presente</td><td class=\"n\">" + RS(r.vp_custo) + "</td></tr><tr><td>Lucro do empreendedor</td><td class=\"n\">" + RS(r.lucro) + '</td></tr><tr><td><b>Valor residual do terreno</b></td><td class="n"><b>' + RS(r.valor_terreno) + "</b></td></tr>" + (r.valor_m2_terreno != null ? '<tr><td>Valor do terreno por m²</td><td class="n">' + RS(r.valor_m2_terreno) + "</td></tr>" : "") + "</tbody></table>";
    var mx = Math.max.apply(null, [].concat.apply([], s.terreno).map(Math.abs)) || 1;
    h += "<h4>Sensibilidade do valor do terreno" + ajuda("inv_sens") + '</h4><div style="overflow:auto"><table class="t"><thead><tr><th>Custo ↓ / Preço de venda →</th>' + s.colunas_preco.map(function (p) { return '<th class="n">' + (p > 0 ? "+" : "") + Math.round(p * 100) + "%</th>"; }).join("") + "</tr></thead><tbody>" + s.terreno.map(function (l, i) { return "<tr><td>Custo " + (s.linhas_custo[i] > 0 ? "+" : "") + Math.round(s.linhas_custo[i] * 100) + "%</td>" + l.map(function (x) { return '<td class="n" style="background:rgba(' + (x < 0 ? "194,65,12" : "11,124,114") + "," + (0.08 + 0.4 * Math.min(1, Math.abs(x) / mx)).toFixed(2) + ')">' + nf0.format(x) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div><p class=\"note\">Verde: terreno positivo; laranja: empreendimento inviável. " + esc(r.obs) + "</p>";
    return h;
  }
  IE.registrar("custos", "Evolutivo e involutivo", IE.mod.custos);


  /* ================= Geografia ================= */
  function hav(a, b, c, d) { var R = 6371.0088, t = Math.PI / 180, dl = (c - a) * t, dn = (d - b) * t, x = Math.sin(dl / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(x))); }
  IE.mod.geografia = function (v) {
    var P = IE.P, A = P.avaliando, com = P.amostras.filter(function (a) { return num(a.latitude) != null && num(a.longitude) != null; }), tem = com.length;
    var h = '<h2>Geografia</h2><p class="note">As fontes não informam coordenadas: informe ou importe latitude e longitude na Base amostral. Distância em linha reta (Haversine, 6.371 km).</p>' +
      '<div class="card"><b>' + tem + "</b> de " + P.amostras.length + " amostras com coordenadas. " + (num(A.latitude) != null ? "Avaliando localizado." : "<span class='note'>Informe as coordenadas do avaliando no módulo Imóvel avaliando.</span>") + "</div>";
    if (tem >= 2) { var xs = com.map(function (a) { return num(a.longitude); }), ys = com.map(function (a) { return num(a.latitude); }); var lat0 = ys.reduce(function (s, x) { return s + x; }, 0) / ys.length, kx = Math.cos(lat0 * Math.PI / 180);
      var pts = com.map(function (a) { return { x: num(a.longitude) * kx, y: num(a.latitude), m2: IE.valor(a, "valor_unitario"), id: a.id }; }); if (num(A.latitude) != null) pts.push({ x: num(A.longitude) * kx, y: num(A.latitude), av: true });
      var x0 = Math.min.apply(null, pts.map(function (p) { return p.x; })), x1 = Math.max.apply(null, pts.map(function (p) { return p.x; })), y0 = Math.min.apply(null, pts.map(function (p) { return p.y; })), y1 = Math.max.apply(null, pts.map(function (p) { return p.y; })), W = 560, H = 380, S = Math.min((W - 30) / (x1 - x0 || 1), (H - 30) / (y1 - y0 || 1)), vals = pts.filter(function (p) { return p.m2 != null; }).map(function (p) { return p.m2; }).sort(function (a, b) { return a - b; }), mn = vals[0], mx = vals[vals.length - 1], s = "";
      pts.forEach(function (p) { var cx = 15 + (p.x - x0) * S, cy = H - 15 - (p.y - y0) * S; if (p.av) s += '<path d="M' + cx + " " + (cy - 9) + "l3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z\" fill=\"#c2410c\"><title>Imóvel avaliando</title></path>"; else { var t = p.m2 == null ? 0 : (p.m2 - mn) / (mx - mn || 1); s += '<circle '+(IE.point?.project===P.id&&IE.point.id===p.id?'stroke="#0a3d91" stroke-width="4" ':'')+'cx="' + cx + '" cy="' + cy + '" r="5" fill="hsl(' + (190 - 170 * t) + ',70%,45%)" opacity=".85"><title>#' + p.id + (p.m2 != null ? " · R$ " + nf0.format(p.m2) + "/m²" : "") + "</title></circle>"; } });
      h += '<div class="card"><h3 style="margin-top:0">Distribuição espacial — preço unitário</h3><svg class="ch" viewBox="0 0 ' + W + " " + H + '" style="max-width:640px;background:var(--surface-2);border-radius:8px" role="img" aria-label="Pontos das amostras por coordenada">' + s + '</svg><p class="note">Sem mapa-base (sem custo nem rastreamento). Azul = menor R$/m², vermelho-alaranjado = maior. Estrela = avaliando. Escala equirretangular local.</p></div>'; }
    h += '<div class="card"><h3 style="margin-top:0">Gerar variável de distância</h3><div class="grid2" style="max-width:640px"><label class="f">Nome do ponto de referência<input id="gNome" placeholder="ex.: Praia de Boa Viagem"></label><label class="f">Latitude<input id="gLat" inputmode="decimal"></label><label class="f">Longitude<input id="gLon" inputmode="decimal"></label><label class="f">Precisão das coordenadas<input id="gPrec" placeholder="ex.: ±20 m, ponto no mapa"></label></div><p><button class="btn pri" id="gGera">Criar variável “Distância a …” (km, linha reta)</button></p><p class="note">Registra o método e a precisão na descrição da variável. Amostras sem coordenadas ficam sem valor (e fora do modelo se a variável for usada).</p></div>';
    pagina(v, h);
    $("#gGera", v).addEventListener("click", function () { var nome = $("#gNome", v).value.trim(), la = u.parseNum($("#gLat", v).value), lo = u.parseNum($("#gLon", v).value); if (!nome || la == null || lo == null) return u.toast("Informe nome, latitude e longitude.", true);
      if (Math.abs(la) > 90 || Math.abs(lo) > 180) return u.toast("Coordenadas fora do intervalo válido (latitude ±90, longitude ±180). Confira se latitude e longitude não foram invertidas.", true);
      var vr = IE.novaVariavel("Distância a " + nome, "geografica", "km"); vr.origem = "geografica"; vr.descricao = "Distância em linha reta (Haversine, R=6.371 km) ao ponto '" + nome + "' (" + la + ", " + lo + "). Precisão: " + ($("#gPrec", v).value || "não informada") + ". Não é distância por percurso."; vr.regra = "haversine"; if (P.variaveis.some(function (o) { return o.campo === vr.campo; })) return u.toast("Já existe uma variável com esse nome.", true);
      var lote = [], n = 0; P.amostras.forEach(function (a) { var al = num(a.latitude), ao = num(a.longitude); if (al != null && ao != null && Math.abs(al) <= 90 && Math.abs(ao) <= 180) { IE.setVal(a, vr.campo, Math.round(hav(al, ao, la, lo) * 1000) / 1000, lote); n++; } }); P.variaveis.push(vr); P.colunas.push(vr.campo);
      if (num(A.latitude) != null) { A.extras = A.extras || {}; A.extras[vr.campo] = Math.round(hav(num(A.latitude), num(A.longitude), la, lo) * 1000) / 1000; } IE.commit(lote); u.toast("Variável criada: " + n + " amostras com distância calculada"); });
  };
  IE.registrar("geografia", "Geografia", IE.mod.geografia);

  /* ================= Exportação e documentação ================= */
  function amostrasUsadas() { return IE.P.amostras.filter(function (a) { return a.usar; }); }
  function tabelaAmostras(usadas, dec) {
    var cols = IE.P.colunas.filter(function (k) { var d = IE.colDef(k); return d.tipo !== "usar" && d.tipo !== "foto"; }); var temEst = cols.indexOf("estado") >= 0, cab = cols.map(function (k) { return IE.colDef(k).label; }).concat((temEst ? [] : ["Situação"]).concat(["Corrigido (campos)", "Foto principal"]));
    var lin = usadas.map(function (a) { return cols.map(function (k) { var d = IE.colDef(k); if (k === "estado") return IE.estado(a).estado; var x = IE.valor(a, k); if (x == null) return ""; if (d.tipo === "num") return dec === "," ? String(x).replace(".", ",") : x; if (d.tipo === "bool") return num(x) ? "sim" : "não"; return x; }).concat((temEst ? [] : [IE.estado(a).estado]).concat([Object.keys(a._orig || {}).map(function (k) { return IE.colDef(k).label; }).join(", "), (a.fotos || [])[0] || ""])); }); return { cab: cab, lin: lin };
  }
  function csvDe(t) { var q = function (x) { var s = String(x == null ? "" : x); if (/^[=+\-@\t\r]/.test(s) && !/^[-+]?[\d.,]+$/.test(s)) s = "'" + s; /* neutraliza fórmula (Excel); números não são alterados */ return '"' + s.replace(/"/g, '""') + '"'; }; return "﻿" + [t.cab.map(q).join(";")].concat(t.lin.map(function (r) { return r.map(q).join(";"); })).join("\n"); }
  /* ================= Documentos para impressão / PDF (relatórios e fichas) ================= */
  var CSS_DOC = ':root{--ink:#1b2433;--mut:#5b6678;--rule:#d3d9e3;--brand:#17357f;--acc:#e8832a;--soft:#f3f5f9}*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}' +
    'body{margin:0;background:#e9ecf2;color:var(--ink);font:10.5pt/1.5 "Inter","Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;font-variant-numeric:tabular-nums}' +
    '.barra{position:sticky;top:0;z-index:9;background:var(--brand);color:#fff;display:flex;gap:12px;align-items:center;padding:10px 14px;flex-wrap:wrap}.barra button{font:600 14px system-ui,sans-serif;background:var(--acc);color:#fff;border:0;border-radius:6px;padding:9px 16px;cursor:pointer}.barra span{font-size:12px;opacity:.85}' +
    '.folha{max-width:210mm;margin:16px auto;background:#fff;padding:16mm 15mm 18mm;box-shadow:0 1px 8px rgba(20,30,60,.15)}' +
    '.marca{display:flex;justify-content:space-between;align-items:baseline;gap:10px;border-bottom:2px solid var(--brand);padding-bottom:6px;margin-bottom:16px;font-size:8.5pt;color:var(--mut)}.marca b{color:var(--brand);font-size:12.5pt;letter-spacing:.2px}.marca b i{color:var(--acc);font-style:normal}' +
    'h1{font-size:20pt;line-height:1.2;margin:0 0 4px;color:var(--brand);font-weight:700}.sub{color:var(--mut);margin:0 0 12px}' +
    'h2{font-size:12.5pt;margin:22px 0 8px;padding:3px 0 3px 9px;border-left:4px solid var(--acc);color:var(--brand);break-after:avoid}h3{font-size:10.5pt;margin:14px 0 5px;color:var(--ink);break-after:avoid}p{margin:6px 0}' +
    '.nota{color:var(--mut);font-size:8.5pt}.aviso{border-left:3px solid var(--acc);background:#fff6ec;padding:7px 10px;font-size:9pt;margin:8px 0}' +
    '.meta{display:grid;grid-template-columns:repeat(2,1fr);gap:0 20px;margin:8px 0 14px}.meta div{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--rule);padding:4px 0;font-size:9.5pt}.meta span{color:var(--mut)}.meta b{text-align:right;font-weight:600}' +
    '.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0 6px}.kpi{border:1px solid var(--rule);border-top:3px solid var(--brand);border-radius:4px;padding:7px 9px;background:var(--soft);break-inside:avoid}.kpi small{display:block;color:var(--mut);font-size:7.5pt;text-transform:uppercase;letter-spacing:.4px}.kpi strong{display:block;font-size:14pt;color:var(--brand);margin-top:2px;line-height:1.15}.kpi em{display:block;font-style:normal;font-size:8pt;color:var(--mut);margin-top:2px}' +
    '.rolagem{overflow-x:auto;margin:6px 0}table.tb{border-collapse:collapse;width:100%;font-size:8.8pt}.tb th{background:var(--brand);color:#fff;font-weight:600;text-align:left;padding:5px 7px;font-size:8pt}.tb td{padding:4px 7px;border-bottom:1px solid var(--rule);vertical-align:top}.tb tbody tr:nth-child(even) td{background:#f7f8fb}.tb td.n,.tb th.n{text-align:right;white-space:nowrap}.tb thead{display:table-header-group}.tb tr{break-inside:avoid}' +
    'table.kvt{border-collapse:collapse;width:100%;font-size:9pt}.kvt th{width:36%;text-align:left;font-weight:600;color:var(--mut);padding:4px 8px 4px 0;border-bottom:1px solid var(--rule);vertical-align:top}.kvt td{padding:4px 0;border-bottom:1px solid var(--rule)}' +
    '.grau{display:inline-block;padding:1px 9px;border-radius:10px;font-weight:700;font-size:8.5pt;background:#e3ecff;color:var(--brand)}.grau.nao{background:#fde7e2;color:#a33a1f}.url{font-size:7.5pt;word-break:break-all;color:var(--mut)}' +
    '.ficha{display:grid;grid-template-columns:64mm 1fr;gap:12px;border:1px solid var(--rule);border-radius:4px;padding:9px;margin:0 0 10px;break-inside:avoid}.ficha h3{margin:0 0 6px;grid-column:1/-1;color:var(--brand);font-size:11pt}.ficha .fotos img{width:100%;height:44mm;object-fit:cover;border-radius:3px;display:block;background:var(--soft)}.ficha .mini{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px}.ficha .mini img{height:20mm}.semfoto{height:44mm;display:flex;align-items:center;justify-content:center;background:var(--soft);color:var(--mut);font-size:8.5pt;border-radius:3px}' +
    '.amostra{margin:0 0 14px}.amostra h3{border-bottom:1px solid var(--rule);padding-bottom:3px;color:var(--brand)}.galeria{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.galeria figure{margin:0;break-inside:avoid}.galeria img{width:100%;height:42mm;object-fit:cover;border-radius:3px;display:block;background:var(--soft)}.galeria figcaption{font-size:7.5pt;color:var(--mut);margin-top:2px}' +
    '@media(max-width:720px){body{font-size:11pt}.folha{margin:0;padding:14px}.kpis{grid-template-columns:repeat(2,1fr)}.meta{grid-template-columns:1fr}.ficha{grid-template-columns:1fr}.galeria{grid-template-columns:repeat(2,1fr)}h1{font-size:17pt}}' +
    '@media print{body{background:#fff;font-size:10pt}.barra{display:none}.folha{margin:0;max-width:none;box-shadow:none;padding:0}.rolagem{overflow:visible}}';
  function htmlDoc(titulo, corpo, tipo) {
    var rod = String(titulo).replace(/["\\]/g, "'"), css = CSS_DOC + (IE.CSS_GRAF || "") + '@page{size:A4;margin:14mm 13mm 17mm;@bottom-left{content:"ObraMatch Avalia · ' + rod + '";font:8pt system-ui,sans-serif;color:#5b6678}@bottom-right{content:"Página " counter(page) " de " counter(pages);font:8pt system-ui,sans-serif;color:#5b6678}}';
    return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(titulo) + "</title><style>" + css + "</style></head><body>" +
      '<div class="barra"><button onclick="window.print()">Imprimir / Salvar em PDF</button><span>No celular: toque em Imprimir e escolha “Salvar como PDF”.</span></div><div class="folha">' +
      '<div class="marca"><b>Obra<i>Match</i> Avalia</b><span>' + esc(tipo || "Documento") + " · " + esc(new Date().toLocaleDateString("pt-BR")) + "</span></div>" + corpo +
      '<p class="nota" style="margin-top:22px;border-top:1px solid #d3d9e3;padding-top:8px">Documento gerado por ObraMatch Avalia em ' + esc(new Date().toLocaleString("pt-BR")) + ". Ofertas de mercado coletadas de fontes públicas; fotografias são evidência auxiliar e não comprovam padrão construtivo nem estado de conservação. A validação técnica e a responsabilidade pelo laudo são do engenheiro avaliador.</p></div></body></html>";
  }
  function abreHtml(titulo, corpo, tipo) { var w = window.open("", "_blank"); if (!w) return u.toast("O navegador bloqueou a nova janela. Permita pop-ups para este site.", true); w.document.write(htmlDoc(titulo, corpo, tipo)); w.document.close(); }
  /* blocos de documento */
  function rTab(cab, lin, nums) { return '<div class="rolagem"><table class="tb"><thead><tr>' + cab.map(function (c, i) { return "<th" + (nums && nums.indexOf(i) >= 0 ? ' class="n"' : "") + ">" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" + lin.map(function (r) { return "<tr>" + r.map(function (c, i) { return "<td" + (nums && nums.indexOf(i) >= 0 ? ' class="n"' : "") + ">" + (c == null ? "" : String(c)) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>"; }
  function rKv(pares) { var l = pares.filter(function (x) { return x[1] != null && x[1] !== ""; }); return l.length ? '<table class="kvt"><tbody>' + l.map(function (x) { return "<tr><th>" + esc(x[0]) + "</th><td>" + (x[2] ? x[1] : esc(x[1])) + "</td></tr>"; }).join("") + "</tbody></table>" : ""; }
  function rMeta(pares) { return '<div class="meta">' + pares.filter(function (x) { return x[1] != null && x[1] !== ""; }).map(function (x) { return "<div><span>" + esc(x[0]) + "</span><b>" + esc(x[1]) + "</b></div>"; }).join("") + "</div>"; }
  function rKpis(l) { return '<div class="kpis">' + l.map(function (k) { return '<div class="kpi"><small>' + esc(k[0]) + "</small><strong>" + esc(k[1]) + "</strong>" + (k[2] ? "<em>" + esc(k[2]) + "</em>" : "") + "</div>"; }).join("") + "</div>"; }
  function rGrau(g) { return g ? '<span class="grau">Grau ' + g + "</span>" : '<span class="grau nao">não atende</span>'; }
  function robustoTxt(m) {
    var h = m.robusto_hc3; if (!h || !((m.heterocedasticidade_bp && m.heterocedasticidade_bp.p_valor < 0.05) || (m.heterocedasticidade_white && m.heterocedasticidade_white.p_valor < 0.05))) return "";
    var dif = []; m.nomes.forEach(function (n, i) { if (i === 0) return; var a = m.p_valores[i] < 0.05, b = h.p_valores[i] < 0.05; if (a !== b) dif.push(n + (a ? " (deixa de ser significativa)" : " (passa a ser significativa)")); });
    return "Com heterocedasticidade, os erros-padrão robustos (HC3) são o complemento indicado. " + (dif.length ? "Muda a significância a 5% de: " + dif.join("; ") + "." : "A significância das variáveis a 5% não muda com o HC3.");
  }
  function rMoney(x) { return x == null ? "–" : "R$ " + nf2.format(x); }
  function celulaDoc(a, k) { var d = IE.colDef(k), x = k === "estado" ? IE.estado(a).estado : IE.valor(a, k); if (x == null || x === "") return ""; if (k === "estado") x = String(x).replace(/ com os filtros$/i, ""); if (k === "estado" || k === "fonte") return '<span style="white-space:nowrap">' + esc(x) + "</span>"; if (d.tipo === "num") { var nn = num(x); return nn == null ? esc(x) : nn.toLocaleString("pt-BR", { maximumFractionDigits: d.dec != null ? d.dec : 2 }); } if (d.tipo === "bool") return num(x) ? "sim" : "não"; return esc(x); }
  function tabelaDoc(us) { var cols = IE.P.colunas.filter(function (k) { var d = IE.colDef(k); return d.tipo !== "usar" && d.tipo !== "foto" && k !== "url"; }), nums = []; cols.forEach(function (k, i) { if (IE.colDef(k).tipo === "num") nums.push(i); });
    return rTab(cols.map(function (k) { var l = IE.colDef(k).label; return k === "estado" ? "Situação" : l; }), us.map(function (a) { return cols.map(function (k) { return celulaDoc(a, k); }); }), nums); }
  function anexoFontes(us) { var l = us.filter(function (a) { return a.url; }); return l.length ? "<h2>Anexo — Fontes dos dados utilizados</h2>" + rTab(["Amostra", "Fonte", "Coletado em", "Endereço do anúncio"], l.map(function (a) { return ["#" + a.id, esc(a.fonte || ""), esc(a.data_coleta || ""), '<span class="url">' + esc(a.url) + "</span>"]; })) : ""; }
  function medianaDe(v) { var s = v.slice().sort(function (a, b) { return a - b; }), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; }
  function paramRot(k) { return ROTDOC[k] || (String(k).charAt(0).toUpperCase() + String(k).replace(/_/g, " ").slice(1)); }
  var ROTDOC = { uf: "UF", cidade: "Cidade", bairro: "Bairro", finalidade: "Finalidade", tipo_imovel: "Tipo de imóvel", area_min: "Área mínima (m²)", area_max: "Área máxima (m²)", quartos_min: "Quartos (mínimo)", preco_min: "Preço mínimo (R$)", preco_max: "Preço máximo (R$)", limite_paginas: "Páginas por fonte", area_privativa: "Área privativa (m²)", area_construida: "Área construída (m²)", area_territorial: "Área do terreno (m²)", endereco: "Endereço", numero: "Número", complemento: "Complemento", cep: "CEP", identificacao: "Identificação do imóvel", data_vistoria: "Data da vistoria", area_comum: "Área comum (m²)", area_total: "Área total (m²)", fracao_ideal: "Fração ideal", testada: "Testada (m)", profundidade: "Profundidade (m)", topografia: "Topografia", pavimentos: "Número de pavimentos", idade_real: "Idade real (anos)", tipologia_outro: "Tipologia (especificação)", conservacao_cod: "Classificação de conservação", matricula: "Matrícula", cartorio: "Cartório de Registro de Imóveis", inscricao_imobiliaria: "Inscrição imobiliária", id_cadastral: "Identificação cadastral", fonte_informacoes: "Fonte das informações", obs_documentais: "Observações documentais", elevador: "Elevador", piscina: "Piscina", varanda: "Varanda", vista_mar: "Vista para o mar", portaria_24h: "Portaria", area_lazer: "Área de lazer", churrasqueira: "Churrasqueira", latitude: "Latitude", longitude: "Longitude", tipologia: "Tipologia", padrao: "Padrão construtivo", conservacao: "Estado de conservação", idade: "Idade aparente (anos)", caracteristicas: "Características", quartos: "Quartos", suites: "Suítes", banheiros: "Banheiros", vagas: "Vagas", andar: "Andar" };
  function capaDoc(titulo, sub, extra) { var P = IE.P; return "<h1>" + esc(titulo) + "</h1><p class='sub'>" + esc(sub) + "</p>" + rMeta([["Projeto", P.nome], ["Contratante", P.contratante], ["Finalidade do trabalho", P.finalidade_trabalho], ["Data de referência", (window.FichaV8 && P.data_ref ? window.FichaV8.isoParaBR(P.data_ref) || P.data_ref : P.data_ref)]].concat(extra || [])); }

  function relatorio() {
    var P = IE.P, us = amostrasUsadas(), par = P.params_originais, m2 = us.map(function (a) { return IE.valor(a, "valor_unitario"); }).filter(function (x) { return x != null; }), md = medianaDe(m2), me = m2.length ? m2.reduce(function (s, x) { return s + x; }, 0) / m2.length : null;
    var cont = {}; P.amostras.forEach(function (a) { var e = IE.estado(a).estado; cont[e] = (cont[e] || 0) + 1; }); var fontes = {}; us.forEach(function (a) { fontes[a.fonte] = (fontes[a.fonte] || 0) + 1; });
    var mn = m2.length ? Math.min.apply(null, m2) : null, mx = m2.length ? Math.max.apply(null, m2) : null;
    var c = capaDoc("Relatório da pesquisa de mercado", "Dados de mercado coletados e qualificados para análise");
    c += rKpis([["Dados coletados", String(P.amostras.length)], ["Utilizados na análise", String(us.length)], ["Mediana R$/m²", md != null ? nf0.format(md) : "–", "dados utilizados"], ["Média R$/m²", me != null ? nf0.format(me) : "–", mn != null ? "mín. " + nf0.format(mn) + " · máx. " + nf0.format(mx) : ""]]);
    c += "<h2>1. Parâmetros da pesquisa</h2>" + (par ? rKv(Object.keys(par).map(function (k) { return [paramRot(k), par[k] == null || par[k] === "" ? "–" : String(par[k])]; })) + (P.meta ? "<p class='nota'>Coleta em " + esc(P.meta.quando) + " · fontes: " + esc(P.meta.fontes) + "</p>" : "") : "<p>Base montada manualmente ou importada.</p>");
    c += "<h2>2. Resultado da qualificação</h2><p>" + P.amostras.length + " dados coletados; " + us.length + " utilizados na análise.</p>" + rTab(["Situação", "Quantidade"], Object.keys(cont).map(function (k) { return [esc(k), cont[k]]; }), [1]) + "<p class='nota'>Fontes dos dados utilizados: " + Object.keys(fontes).map(function (k) { return esc(k) + " (" + fontes[k] + ")"; }).join("; ") + ".</p>";
    c += "<h2>3. Dados utilizados</h2>" + tabelaDoc(us) + "<p class='nota'>Valores exibidos arredondados; os valores completos estão no CSV e no backup do projeto. Preços de anúncios são ofertas, não transações.</p>";
    var cor = us.filter(function (a) { return Object.keys(a._orig || {}).length; });
    c += "<h2>4. Correções do avaliador</h2>" + (cor.length ? rTab(["Amostra", "Campo", "Original", "Corrigido"], [].concat.apply([], cor.map(function (a) { return Object.keys(a._orig).map(function (k) { return ["#" + a.id, esc(IE.colDef(k).label), esc(a._orig[k] == null ? "vazio" : a._orig[k]), esc(a[k])]; }); }))) : "<p>Nenhuma correção registrada.</p>");
    c += "<h2>5. Limitações</h2><ul><li>Preços de anúncios são ofertas, não transações; podem conter margem de negociação.</li><li>Áreas e características são as informadas nos anúncios; o avaliador deve conferir o que for relevante.</li><li>Valores de R$/m² são calculados (preço total ÷ área privativa).</li></ul>" + anexoFontes(us);
    abreHtml("Relatório da pesquisa de mercado — " + P.nome, c, "Pesquisa de mercado");
  }
  function fichas(fotografica, extra) {
    if (fotografica && extra === undefined && IE.fotosAvaliandoHtml) { return IE.fotosAvaliandoHtml().then(function (h) { fichas(true, h || ""); }, function () { fichas(true, ""); }); }
    var P = IE.P, us = amostrasUsadas(), img = function (f) { return '<img referrerpolicy="no-referrer" loading="lazy" src="' + esc(f) + '" alt="foto do anúncio" onerror="this.style.display=\'none\'">'; };
    var c = capaDoc(fotografica ? "Documentação fotográfica" : "Fichas individuais dos imóveis", us.length + " amostra(s) utilizada(s) na análise");
    if (fotografica && extra) c += extra;
    var CAMPOS = ["fonte", "data_coleta", "natureza", "bairro", "endereco", "area_privativa", "area_construida", "valor_total", "valor_unitario", "quartos", "suites", "banheiros", "vagas", "andar", "idade", "padrao", "conservacao", "condominio", "iptu", "obs"];
    us.forEach(function (a) {
      var e = IE.estado(a), fotos = a.fotos || [];
      if (fotografica) { c += '<div class="amostra"><h3>Amostra #' + a.id + " — " + esc(a.bairro || "bairro não informado") + '</h3>' + (fotos.length ? '<div class="galeria">' + fotos.slice(0, 6).map(function (f, i) { return "<figure>" + img(f) + "<figcaption>Foto " + (i + 1) + " de " + fotos.length + " (anúncio)</figcaption></figure>"; }).join("") + "</div>" : "<p class='nota'>Sem fotografia disponível na fonte.</p>") + "<p class='nota'>" + esc(a.fonte || "") + " · coletado em " + esc(a.data_coleta || "–") + (a.url ? '<br><span class="url">' + esc(a.url) + "</span>" : "") + "</p></div>"; return; }
      var linhas = CAMPOS.map(function (k) { var x = IE.valor(a, k); if (x == null || x === "") return null; var d = IE.colDef(k), val = d.tipo === "num" ? (num(x) == null ? esc(x) : num(x).toLocaleString("pt-BR", { maximumFractionDigits: d.dec != null ? d.dec : 2 })) : esc(x); if (k in (a._orig || {})) val += " <i>(corrigido; original: " + esc(a._orig[k] == null ? "vazio" : a._orig[k]) + ")</i>"; return [d.label, val, true]; }).filter(Boolean);
      linhas.push(["Situação", esc(e.estado), true]);
      c += '<div class="ficha"><h3>Amostra #' + a.id + " — " + esc(a.bairro || "bairro não informado") + "</h3><div class=\"fotos\">" + (fotos.length ? img(fotos[0]) + (fotos.length > 1 ? '<div class="mini">' + fotos.slice(1, 3).map(img).join("") + "</div>" : "") : '<div class="semfoto">Sem fotografia na fonte</div>') + "</div><div>" + rKv(linhas) + "<p class='nota'>" + esc(a.fonte || "") + (a.url ? '<br><span class="url">' + esc(a.url) + "</span>" : "") + "<br>Descrição original: " + esc(a.titulo || "–") + "</p></div></div>";
    });
    abreHtml((fotografica ? "Documentação fotográfica" : "Fichas") + " — " + P.nome, c, fotografica ? "Documentação fotográfica" : "Fichas individuais");
  }

  /* ---------- Relatório completo de avaliação ---------- */
  function modeloParaRelatorio() {
    var P = IE.P, ids = P.amostras.filter(function (a) { return a.usar; }).map(function (a) { return a.id; }), nc = (P.modelo_cfg && P.modelo_cfg.nivel) || 0.8;
    var rev = IE.revision(P);
    function checkProject() { if (P !== IE.P || rev !== IE.revision(P)) throw new Error("Projeto alterado. Gere o relatório novamente."); }
    var env = { registros: IE.registrosAnalise(false), variaveis: especModelo(), ids_usados: ids };
    return api("/api/matriz", env).then(function (mx) {
      checkProject();
      if (!mx.ok) throw new Error(mx.j.erro || "Especificação do modelo inválida. Confira a aba Variáveis.");
      var av = valoresAvaliando(mx.j), temAv = !av.falta.length && mx.j.colunas.length;
      return api("/api/modelo", Object.assign({}, env, { avaliando: temAv ? av.x0 : null, nivel_confianca: nc })).then(function (x) {
        checkProject();
        if (!x.ok) throw new Error(x.j.erro || "Não foi possível ajustar o modelo.");
        IE.ultimoModelo = { R: x.j, nc: nc, dep: (x.j.dependente && x.j.dependente.nome) || "", t: Date.now() };
        return api("/api/simulacoes", env).then(function (sm) { checkProject(); return { R: x.j, av: av, temAv: temAv, nc: nc, ia: null, sim: sm.ok ? sm.j : null, env: env }; });
      });
    });
  }
  /* resumo compacto (só números agregados, sem dados de cliente) enviado à IA */
  function dadosParaIA(ctx) {
    var P = IE.P, R = ctx.R, m = R.modelo, nb = R.nbr14653_2 || {}, us = amostrasUsadas(), f = function (x) { return typeof x === "number" ? Math.round(x * 10000) / 10000 : x; };
    var mot = {}; P.amostras.filter(function (a) { return !a.usar; }).forEach(function (a) { var e = IE.estado(a).estado; mot[e] = (mot[e] || 0) + 1; });
    var pu = us.map(function (a) { return IE.valor(a, "valor_unitario"); }).filter(function (x) { return x != null; }), ar = us.map(function (a) { return IE.valor(a, "area_privativa"); }).filter(function (x) { return x != null; });
    var res = function (v) { return v.length ? { minimo: f(Math.min.apply(null, v)), mediana: f(medianaDe(v)), maximo: f(Math.max.apply(null, v)) } : null; };
    var nomin = {}; (R.matriz.colunas || []).forEach(function (c) { if (c.tipo === "indicadora") nomin[c.origem] = (nomin[c.origem] || 1) + 1; });
    var coefs = m.nomes.map(function (n, i) { return { variavel: n, coef: f(m.coeficientes[i]), p_valor: f(m.p_valores[i]) }; }).slice(1).sort(function (a, b) { return a.p_valor - b.p_valor; });
    var d = { cidade: P.params_originais && P.params_originais.cidade, tipo_imovel: P.params_originais && P.params_originais.tipo_imovel, finalidade: P.params_originais && P.params_originais.finalidade,
      amostras: { coletadas: P.amostras.length, utilizadas: us.length, no_modelo: m.n, retiradas_por_situacao: mot }, preco_unitario_rs_m2: res(pu), area_m2: res(ar),
      variavel_dependente: R.matriz.dependente.nome, transformacao_dependente: R.matriz.dependente.transformacao, variaveis_independentes: P.variaveis.filter(function (x) { return x.papel === "independente"; }).map(function (x) { return x.nome + " (" + x.tipo + ")"; }),
      categorias_por_variavel_nominal: nomin, colunas_do_modelo_k: m.k, n: m.n, razao_n_sobre_k_mais_1: f(m.n / (m.k + 1)), r2: f(m.r2), r2_ajustado: f(m.r2_ajustado), erro_padrao: f(m.erro_padrao_regressao), F: f(m.F), F_p_valor: f(m.F_p_valor),
      normalidade_p_valor: f(m.normalidade.p_valor), breusch_pagan_p_valor: m.heterocedasticidade_bp ? f(m.heterocedasticidade_bp.p_valor) : null, durbin_watson: f(m.durbin_watson), numero_condicao: f(m.numero_condicao),
      vif_maximo: m.vif ? f(Math.max.apply(null, Object.keys(m.vif).map(function (k) { return m.vif[k]; }).concat([0]))) : null,
      regressores_mais_significativos: coefs.slice(0, 6), regressores_com_p_maior_que_0_30: coefs.filter(function (c) { return c.p_valor > 0.30; }).length,
      criterios_nbr_14653_2: { item2_quantidade: nb.item2 || "não atende", item5_significancia_regressores: nb.item5 || "não atende", item6_teste_F: nb.item6 || "não atende", categorias_com_poucos_dados: (nb.micronumerosidade_ni && nb.micronumerosidade_ni.length) ? Object.keys(nb.contagens_ni || {}).filter(function (k) { return nb.contagens_ni[k] < (m.n <= 30 ? 3 : m.n <= 100 ? 0.1 * m.n : 10); }).length : 0 },
      observacoes_influentes: (R.observacoes_influentes || []).length, alertas: (R.alertas_modelo || []).slice(0, 4).map(function (s) { return s.slice(0, 160); }) };
    if (R.estimativa) d.estimativa = { central: f(R.estimativa.escala_original.estimativa), ic80: R.estimativa.ic80_original, amplitude_ic: f(R.estimativa.amplitude_ic80_original), grau_precisao: R.estimativa.grau_precisao_ic80 };
    return d;
  }
  function dadosConsultor(ctx) {
    var f = function (x) { return typeof x === "number" ? Math.round(x * 10000) / 10000 : x; };
    return { modelo: dadosParaIA(ctx), cenarios: ctx.sim ? ctx.sim.cenarios.map(function (c) { return c.viavel === false ? { id: c.id, titulo: c.titulo, viavel: false } : { id: c.id, titulo: c.titulo, o_que_muda: c.o_que_muda, n: c.n, k: c.k, r2_aj: f(c.r2_aj), F_p: f(c.F_p), pior_p_regressor: f(c.pior_p), item2: c.item2 || "não atende", item5: c.item5 || "não atende", item6: c.item6 || "não atende", categorias_ralas: c.categorias_ralas, jb_p: f(c.jb_p), influentes: c.influentes, box_cox: c.box_cox, retira_amostras: c.retira_amostras, perde_localizacao: c.perde_localizacao || undefined, cp_mallows: c.cp_mallows }; }) : [] };
  }
  function grauTxt(g) { return g ? "Grau\u00a0" + g : "não\u00a0atende"; }
  function pedeIA(tipo, dados, tent) { tent = tent || 0;
    return fetch("/api/ia/texto", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipo: tipo, dados: dados }) }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.erro || j.detail || "A IA não respondeu."); return j; }); },
      function () { if (tent < 2) return new Promise(function (ok) { setTimeout(ok, 5000); }).then(function () { return pedeIA(tipo, dados, tent + 1); }); throw new Error("o servidor não respondeu (pode estar reiniciando ou atualizando). Espere um minuto e toque de novo"); });
  }
  function limpaIA(t) { return String(t || "").replace(/\$([^$\n]{0,60}[\\^_{][^$\n]{0,60})\$/g, "$1").replace(/\^2/g, "²").replace(/\\(?:times|cdot)/g, "×").replace(/\\(?:ge|geq)/g, "≥").replace(/\\(?:le|leq)/g, "≤").replace(/[{}]/g, "").replace(/\*\*\*/g, "**"); }
  function textoHtml(t) { t = limpaIA(t); /* texto simples da IA → parágrafos, listas e negrito (sempre escapado) */
    var out = [], lista = false, fecha = function () { if (lista) { out.push("</ul>"); lista = false; } };
    String(t || "").split(/\r?\n/).forEach(function (l) { l = l.trim(); if (!l) { fecha(); return; } var b = esc(l).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"), mm = b.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
      if (mm) { if (!lista) { out.push("<ul>"); lista = true; } out.push("<li>" + mm[1] + "</li>"); } else { fecha(); out.push(/^#+\s/.test(l) ? "<h3>" + b.replace(/^#+\s*/, "") + "</h3>" : "<p>" + b + "</p>"); } });
    fecha(); return out.join("");
  }
  function htmlRelatorioCompleto(ctx) {
    var P = IE.P, R = ctx.R, m = R.modelo, nb = R.nbr14653_2, us = amostrasUsadas(), est = R.estimativa, n = 0, H2 = function (t) { return "<h2>" + (++n) + ". " + esc(t) + "</h2>"; };
    var pf = function (p) { return p == null ? "–" : p < 0.0001 ? "<0,0001" : nf4.format(p); }, dep = R.matriz.dependente;
    var c = capaDoc("Relatório de avaliação", "Método comparativo direto de dados de mercado — regressão linear (ABNT NBR 14653-2:2011)", [["Objetivo da avaliação", P.objetivo_avaliacao || "Valor de mercado (a confirmar pelo avaliador)"], ["Modelo", "Regressão linear múltipla, confiança " + Math.round(ctx.nc * 100) + "%"], ["Versão do aplicativo", IE.versao || "não identificada"]]);
    c += est ? rKpis([["Estimativa central", rMoney(est.escala_original.estimativa), dep.nome], ["IC " + Math.round(ctx.nc * 100) + "% (ajuste central)", rMoney(est.escala_original.ic[0]) + " a " + rMoney(est.escala_original.ic[1])], ["Amplitude do IC 80%", est.amplitude_ic80_original != null ? nf2.format(est.amplitude_ic80_original * 100) + "%" : "–", est.grau_precisao_ic80 ? "Tabela 5 · grau indicativo " + est.grau_precisao_ic80 : "sem enquadramento"], ["Modelo", "R² aj. " + nf4.format(m.r2_ajustado), "n = " + m.n + " · k = " + m.k]])
      : rKpis([["Amostras no modelo", String(m.n), P.amostras.length + " coletadas"], ["Variáveis (k)", String(m.k)], ["R² ajustado", nf4.format(m.r2_ajustado), "R² " + nf4.format(m.r2)], ["Teste F", "p = " + pf(m.F_p_valor), "estimativa não calculada"]]);
    c += '<div class="aviso">Documento gerado a partir dos dados e das decisões registradas no projeto. Os números vêm do motor de cálculo determinístico; textos de IA, quando presentes, estão identificados como rascunho e dependem de conferência do avaliador. Este relatório não declara grau de fundamentação nem conformidade com a ABNT NBR 14653.</div>';
    var teto = nb && nb.resumo && nb.resumo.teto_pelos_itens_quantitativos, falhas = [];
    if (nb) { if (!nb.item2) falhas.push("item 2 (quantidade de dados)"); if (!nb.item5) falhas.push("item 5 (significância dos regressores)"); if (!nb.item6) falhas.push("item 6 (teste F)"); }
    if (falhas.length) c += '<div class="aviso" style="border-color:#c0392b;background:#fdecea"><b>Situação do modelo:</b> não atende aos critérios quantitativos mínimos da NBR 14653-2:2011 — ' + esc(falhas.join("; ")) + ". Sem a revisão indicada a seguir, este modelo não deve ser apresentado como fundamento do valor.</div>";
    else if (nb) c += '<div class="aviso"><b>Situação do modelo:</b> atende aos itens quantitativos 2, 5 e 6 (teto de enquadramento pelos itens quantitativos: Grau ' + esc(teto || "–") + "). Itens 1, 3 e 4 e a pontuação da Tabela 2 dependem do avaliador.</div>";
    var sim = ctx.sim, cn = sim ? sim.cenarios : [];
    c += H2("Diagnóstico e caminhos de melhoria");
    if (cn.length > 1) {
      c += "<p>Simulações feitas com o mesmo motor de cálculo, uma mudança por vez. Elas mostram o efeito sobre os itens quantitativos; <b>a escolha e a justificativa técnica são do avaliador</b>.</p>" +
        rTab(["Cenário", "n", "k", "R² aj.", "Item 2", "Item 5", "Item 6", "Efeito"], cn.map(function (x, i) { return x.viavel === false ? [esc(x.titulo), "", "", "", "", "", "", "inviável"] : [(i ? "" : "<b>") + esc(x.titulo) + (i ? "" : "</b>") + (sim.melhor_sugerido === x.id ? " ★" : ""), x.n, x.k, nf4.format(x.r2_aj), grauTxt(x.item2), grauTxt(x.item5), grauTxt(x.item6), esc(x.o_que_muda === "nada" ? "situação atual" : x.o_que_muda)]; }), [1, 2, 3]) +
        "<p class='nota'>★ = cenário que mais melhora os itens quantitativos entre os simulados. Retirar variáveis ou amostras exige justificativa técnica e coerência econômica (NBR 14653-2, 9.2.1.5 e 9.2.2).</p>";
    }
    if (ctx.ia && ctx.ia.parecer) c += '<h3>Parecer do assistente (IA)</h3><div class="aviso"><b>Rascunho gerado por IA a partir dos números do modelo e das simulações — requer conferência.</b> A IA não calcula, não escolhe o modelo nem aprova amostras.' + (ctx.ia.fora.length ? "<br><b>Atenção:</b> números no texto que não constam nos dados enviados: " + esc(ctx.ia.fora.join(", ")) + "." : "") + "</div>" + textoHtml(ctx.ia.parecer);
    else c += "<p class='nota'>Parecer do assistente de IA não disponível nesta geração.</p>";
    if (ctx.ia && ctx.ia.laudo) c += "<h3>Texto sugerido de metodologia e análise (rascunho de IA)</h3>" + textoHtml(ctx.ia.laudo);
    var A = P.avaliando || {}, bin = window.FichaV8 ? window.FichaV8.BINARIAS.map(function (b) { return b[0]; }) : [], interno = ["ficha_v", "revisar", "tipologia_id", "padrao_id"], pares = Object.keys(A).filter(function (k) { return k !== "extras" && typeof A[k] !== "object" && interno.indexOf(k) < 0; }).map(function (k) { var val = A[k]; if (bin.indexOf(k) >= 0) val = val === 1 || val === "1" ? "Sim" : val === 0 || val === "0" ? "Não" : "Não informado"; else if (/^data_/.test(k) && window.FichaV8 && window.FichaV8.isoParaBR(val)) val = window.FichaV8.isoParaBR(val); return [paramRot(k), val == null ? "" : String(val)]; });
    Object.keys(A.extras || {}).forEach(function (k) { pares.push([paramRot(k), String(A.extras[k])]); });
    c += H2("Imóvel avaliando") + (rKv(pares) || "<p>Dados do imóvel avaliando não preenchidos.</p>");
    c += "<h3>Caracterização da região e vistoria</h3><p class='nota'>A NBR 14653-2 pede, na vistoria, a caracterização da região e do imóvel. Complete: aspectos físicos (topografia, solo, ocupação), infraestrutura (viário, água, energia, esgoto, drenagem), equipamentos comunitários (transporte, escolas, comércio, saúde, segurança) e possibilidades de desenvolvimento e restrições legais.</p><p style='min-height:70px;border:1px dashed #9aa3b2;border-radius:4px;padding:8px'>&nbsp;</p>";
    var par = P.params_originais;
    c += H2("Pesquisa de mercado") + (par ? rKv(Object.keys(par).filter(function (k) { return par[k] != null && par[k] !== ""; }).map(function (k) { return [paramRot(k), String(par[k])]; })) + (P.meta ? "<p class='nota'>Coleta em " + esc(P.meta.quando) + " · fontes: " + esc(P.meta.fontes) + "</p>" : "") : "<p>Base montada manualmente ou importada.</p>");
    var fora = P.amostras.filter(function (a) { return !a.usar; }), cor = us.filter(function (a) { return Object.keys(a._orig || {}).length; });
    c += H2("Base amostral") + "<p>" + P.amostras.length + " dados coletados · " + us.length + " utilizados na análise · " + fora.length + " retirados · " + m.n + " efetivamente no modelo (completos nas variáveis do modelo).</p>";
    c += "<h3>Dados utilizados</h3>" + tabelaDoc(us) + "<p class='nota'>Valores exibidos arredondados; os completos estão no CSV e no backup do projeto.</p>";
    c += "<h3>Dados retirados da análise</h3>" + (fora.length ? rTab(["Amostra", "Bairro", "Situação", "Motivo / decisão do avaliador"], fora.map(function (a) { var h = (a.hist || []).filter(function (x) { return x.tipo === "exclusao"; }).pop(), e = IE.estado(a); return ["#" + a.id, esc(a.bairro || ""), esc(e.estado), esc((h && h.nota) || e.razoes.join(" "))]; })) : "<p>Nenhum dado retirado.</p>");
    c += "<h3>Correções do avaliador</h3>" + (cor.length ? rTab(["Amostra", "Campo", "Original", "Corrigido"], [].concat.apply([], cor.map(function (a) { return Object.keys(a._orig).map(function (k) { return ["#" + a.id, esc(IE.colDef(k).label), esc(a._orig[k] == null ? "vazio" : a._orig[k]), esc(a[k])]; }); }))) : "<p>Nenhuma correção registrada.</p>");
    var pu = us.map(function (a) { return IE.valor(a, "valor_unitario"); }).filter(function (x) { return x != null; }), mdn = medianaDe(pu), mu = pu.length ? pu.reduce(function (a, b) { return a + b; }, 0) / pu.length : null, dpu = pu.length > 1 ? Math.sqrt(pu.reduce(function (a, b) { return a + (b - mu) * (b - mu); }, 0) / (pu.length - 1)) : null;
    c += "<h3>Diagnóstico do mercado</h3><p>Dados de mercado, " + pu.length + " com valor unitário; mediana " + (mdn != null ? rMoney(mdn) : "–") + "/m², média " + (mu != null ? rMoney(mu) : "–") + "/m²" + (dpu != null && mu ? ", coeficiente de variação " + nf2.format(dpu / mu * 100) + "%" : "") + ". Complete a análise de estrutura, conduta e desempenho do mercado (grau de concentração, formação de preços, liquidez e tendência).</p>";
    c += "<h3>Método e justificativa</h3><p>Adotado o Método Comparativo Direto de Dados de Mercado com tratamento científico (regressão linear múltipla). Justificativa: " + (m.n >= 3 * (m.k + 1) ? "há dados em quantidade suficiente para o número de variáveis do modelo." : "<b>atenção: a quantidade de dados é insuficiente para o número de variáveis; justifique ou revise o modelo.</b>") + " Complete com as razões técnicas da escolha deste método para o imóvel avaliando.</p>";
    var vs = P.variaveis.filter(function (x) { return x.papel !== "ignorar"; }), nomin = {};
    (R.matriz.colunas || []).forEach(function (cc) { if (cc.tipo === "indicadora") (nomin[cc.origem] = nomin[cc.origem] || []).push(cc.categoria); });
    c += H2("Variáveis do modelo") + rTab(["Variável", "Tipo", "Papel", "Transformação", "Unidade", "Referência", "Descrição / regra"], vs.map(function (x) { return [esc(x.nome), esc(TIPO_ROT[x.tipo] || x.tipo), esc(x.papel), esc(x.transformacao || "nenhuma"), esc(x.unidade || ""), esc(x.referencia || ""), esc(x.descricao || "")]; }));
    c += "<p class='nota'>Variável dependente: " + esc(dep.nome) + (dep.transformacao !== "nenhuma" ? " (transformação " + esc(dep.transformacao) + ")" : "") + ". " + Object.keys(nomin).map(function (k) { return esc(k) + ": " + (nomin[k].length + 1) + " categorias (" + nomin[k].length + " variáveis indicadoras)"; }).join("; ") + (Object.keys(nomin).length ? ". Variáveis nominais entram como indicadoras (dummies) com categoria de referência explícita." : "") + "</p>";
    vs.filter(function (x) { return x.mapa && Object.keys(x.mapa).length && x.papel === "independente"; }).forEach(function (x) {
      var g = {}; Object.keys(x.mapa).forEach(function (k) { (g[x.mapa[k]] = g[x.mapa[k]] || []).push(k); });
      c += "<h3>Escala de códigos — " + esc(x.nome) + (x.tipo === "proxy" ? " (variável proxy, NBR 14653-2, 3.77 e 8.2.1.2.2 b)" : " (códigos alocados, NBR 14653-2, A.6)") + "</h3>" + rTab(["Código", "Categorias enquadradas"].concat(x.niveis ? ["O que significa"] : []), Object.keys(g).sort(function (a, b) { return a - b; }).map(function (k) { return [k, esc(g[k].sort().join(", "))].concat(x.niveis ? [esc(x.niveis[k] || "")] : []); }), [0]) +
        "<p class='nota'>Critério: " + esc(x.justificativa || "não informado") + (x.tipo === "ordinal" ? " Extrapolação de variável expressa por códigos alocados é vedada (A.6): o imóvel avaliando deve pertencer a uma das categorias da escala." : "") + "</p>";
    });
    if (R.matriz.excluidos.length) c += "<p>Amostras selecionadas porém fora do modelo por informação ausente: " + R.matriz.excluidos.map(function (e) { return "#" + e.id; }).join(", ") + ".</p>";
    c += H2("Modelo de regressão") + rKpis([["R²", nf4.format(m.r2)], ["R² ajustado", nf4.format(m.r2_ajustado)], ["Erro-padrão", nf2.format(m.erro_padrao_regressao)], ["Teste F", nf2.format(m.F), "p = " + pf(m.F_p_valor)]]) + "<p class='nota'>n = " + m.n + " · k = " + m.k + " · graus de liberdade = " + m.gl_residuos + " · r = " + nf4.format(m.r) + "</p>";
    c += "<h3>Análise de variância</h3>" + rTab(["Fonte", "GL", "Soma de quadrados", "Quadrado médio", "F", "p-valor"], [["Regressão", m.k, nf2.format(m.sq_regressao), nf2.format(m.sq_regressao / m.k), nf2.format(m.F), pf(m.F_p_valor)], ["Resíduos", m.gl_residuos, nf2.format(m.sq_residuos), nf2.format(m.sq_residuos / m.gl_residuos), "", ""], ["Total", m.n - 1, nf2.format(m.sq_total), "", "", ""]], [1, 2, 3, 4, 5]);
    c += "<h3>Coeficientes</h3>" + rTab(["Variável", "Coeficiente", "Erro-padrão", "t", "p-valor", "IC " + Math.round(m.nivel_confianca * 100) + "%", "VIF"], m.nomes.map(function (nn, i) { return [esc(nn), nf4.format(m.coeficientes[i]), nf4.format(m.erros_padrao[i]), nf2.format(m.t[i]), pf(m.p_valores[i]), nf2.format(m.intervalos_confianca[i][0]) + " a " + nf2.format(m.intervalos_confianca[i][1]), i && m.vif[nn] != null ? (m.vif[nn] > 1e6 ? "∞" : nf2.format(m.vif[nn])) : ""]; }), [1, 2, 3, 4, 5, 6]);
    c += "<p class='nota'>A coerência econômica do sinal de cada coeficiente e as elasticidades em torno do ponto de estimação devem ser analisadas pelo avaliador (NBR 14653-2:2011, 9.2.1.5).</p>";
    var bp = m.heterocedasticidade_bp;
    c += H2("Gráficos de apoio à decisão") + "<p class='nota'>Os gráficos resumem o ajuste do modelo e a posição da estimativa frente às amostras. Pontos em laranja são amostras que merecem conferência.</p>" + graficosModelo(R, true) + (function () {
      var yv = P.variaveis.filter(function (o) { return o.papel === "dependente"; })[0], yk = yv ? yv.campo : "valor_unitario", gr = {};
      IE.registrosAnalise(true).forEach(function (r) { var b = r.bairro; if (b && r[yk] != null && isFinite(r[yk])) (gr[b] = gr[b] || []).push(+r[yk]); });
      return IE.G.porGrupo(Object.keys(gr).map(function (k) { return [k, gr[k]]; }), yv ? yv.nome : "");
    })() + "\n    " + H2("Pressupostos e diagnósticos") + rTab(["Verificação", "Resultado"], [["Normalidade dos resíduos (Jarque–Bera)", "JB = " + nf2.format(m.normalidade.jarque_bera) + " · p = " + pf(m.normalidade.p_valor) + " · assimetria " + nf2.format(m.normalidade.assimetria) + " · curtose " + nf2.format(m.normalidade.curtose)],
      ["Normalidade (Shapiro–Wilk / Anderson–Darling)", [["W", m.normalidade.shapiro_wilk], ["A²", m.normalidade.anderson_darling]].map(function (t) { return t[1] ? t[0] + " = " + nf4.format(t[1].estatistica) + " · p = " + pf(t[1].p_valor) : "n/d"; }).join(" | ")],
      ["Resíduos padronizados dentro de ±1 / ±1,64 / ±1,96 (normal: 68% / 90% / 95%)", Math.round(m.normalidade.pct_dentro_1dp * 100) + "% / " + Math.round(m.normalidade.pct_dentro_1_64dp * 100) + "% / " + Math.round(m.normalidade.pct_dentro_1_96dp * 100) + "%"],
      ["Homocedasticidade (Breusch–Pagan)", bp ? "LM = " + nf2.format(bp.estatistica) + " · p = " + pf(bp.p_valor) : "–"], ["Homocedasticidade (White)", m.heterocedasticidade_white ? "LM = " + nf2.format(m.heterocedasticidade_white.estatistica) + " · gl " + m.heterocedasticidade_white.gl + " · p = " + pf(m.heterocedasticidade_white.p_valor) : "n/d (poucas amostras)"], ["Autocorrelação (Durbin–Watson, resíduos ordenados pelos ajustados — A.2.1.4)", nf2.format(m.durbin_watson)],
      ["Observações influentes sinalizadas (Cook > 4/n ou alavancagem > 2p/n)", R.observacoes_influentes.length ? "#" + R.observacoes_influentes.join(", #") + " — sinalizadas; nenhuma removida automaticamente" : "nenhuma"], ["Número de condição", m.numero_condicao != null ? (m.numero_condicao >= 1e6 ? m.numero_condicao.toExponential(2).replace(".", ",") : m.numero_condicao.toLocaleString("pt-BR", { maximumSignificantDigits: 3 })) : "–"]]);
    var alertas = (R.alertas_modelo || []);
    var ralas = alertas.filter(function (a) { return /pede ni/.test(a); }), outros = alertas.filter(function (a) { return !/pede ni/.test(a); });
    if (ralas.length) outros.unshift(ralas.length + " categoria(s) com menos dados que o mínimo ni do Anexo A.2 (alínea a) — ver lista no anexo.");
    if (outros.length) c += "<h3>Alertas do modelo</h3><ul>" + outros.map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") + "</ul>";
    if (robustoTxt(m)) c += "<p class='nota'>" + esc(robustoTxt(m)) + "</p>";
    var bcs = ctx.sim && ctx.sim.cenarios.filter(function (x) { return x.box_cox; })[0];
    if (bcs) c += "<p><b>Transformação da dependente (Box–Cox):</b> λ ≈ " + nf2.format(bcs.box_cox.lambda) + (bcs.box_cox.intervalo95 ? " (intervalo de 95%: " + nf2.format(bcs.box_cox.intervalo95[0]) + " a " + nf2.format(bcs.box_cox.intervalo95[1]) + ")" : "") + (bcs.box_cox.sugerida ? "; transformação padrão sugerida: " + esc(bcs.box_cox.sugerida) : "") + ".</p>";
    var rb = {}, byId = {}; P.amostras.forEach(function (a) { byId[a.id] = a; }); (R.observacoes || []).forEach(function (o) { var a = byId[o.id], b = a && IE.valor(a, "bairro"); if (b) (rb[b] = rb[b] || []).push(o.padronizado); });
    var rbl = Object.keys(rb).filter(function (k) { return rb[k].length >= 3; }).map(function (k) { var v = rb[k], mm = v.reduce(function (a, b) { return a + b; }, 0) / v.length; return [k, v.length, mm]; }).sort(function (a, b) { return Math.abs(b[2]) - Math.abs(a[2]); }).slice(0, 6);
    if (rbl.length) c += "<h3>Resíduos por bairro (heterogeneidade espacial)</h3>" + rTab(["Bairro", "Dados", "Resíduo padronizado médio"], rbl.map(function (r) { return [esc(r[0]), r[1], nf2.format(r[2])]; }), [1, 2]) + "<p class='nota'>Bairros com resíduos médios sistematicamente do mesmo sinal indicam que a localização não está bem representada no modelo (variável de localização ausente ou mal especificada).</p>";
    c += "<p class='nota'>Um p-valor não significativo não prova que o pressuposto foi atendido; a análise gráfica dos resíduos faz parte do exame do avaliador.</p>";
    if (nb) {
      var it4 = nb.item4, rs = nb.resumo;
      c += H2("Critérios quantitativos — ABNT NBR 14653-2:2011") + rTab(["Item (Tabela 1)", "Resultado", "Observação"], [["2 · Quantidade mínima de dados", rGrau(nb.item2), "n = " + m.n + " · 6(k+1) = " + 6 * (m.k + 1) + " · 4(k+1) = " + 4 * (m.k + 1) + " · 3(k+1) = " + 3 * (m.k + 1)],
        ["4 · Extrapolação", it4?.revisao_superior ? "Rever limite superior" : it4 ? rGrau(it4.grau) : "depende do imóvel avaliando", it4 ? ((it4.extrapoladas || []).length ? "extrapolada(s): " + esc(it4.extrapoladas.join(", ")) : "nenhuma variável fora do intervalo amostral") : ""],
        ["5 · Significância dos regressores (bicaudal)", rGrau(nb.item5), "maior p-valor: " + pf(nb.pior_p_regressor) + " (limites 10% / 20% / 30%)"], ["6 · Teste F", rGrau(nb.item6), "p = " + pf(m.F_p_valor) + " (limites 1% / 2% / 5%)"]]);
      c += "<p>Teto de enquadramento imposto pelos itens quantitativos: <b>" + (it4?.revisao_superior ? "pendente" : rs.teto_pelos_itens_quantitativos ? "Grau " + rs.teto_pelos_itens_quantitativos : "nenhum grau") + "</b>. " + esc(rs.aviso) + "</p>";
    }
    c += H2("Estimativa de valor");
    if (est) {
      var o = est.escala_original, ms = est.escala_modelo, pr = est.amplitude_ic80_original, ar = num(P.avaliando && P.avaliando.area_privativa);
      c += rKv([["Estimativa de tendência central (" + dep.nome + ")", rMoney(o.estimativa) + (est.transformacao_dependente !== "nenhuma" ? " — retransformada; tende à mediana, não à média" : "")], ["Intervalo de confiança " + Math.round(ms.nivel_confianca * 100) + "% (ajuste central)", rMoney(o.ic[0]) + " a " + rMoney(o.ic[1])], ["Intervalo de predição " + Math.round(ms.nivel_confianca * 100) + "% (preço individual)", rMoney(o.ip[0]) + " a " + rMoney(o.ip[1])],
        ["Amplitude do IC 80% / valor central", pr != null ? nf2.format(pr * 100) + "%" + (est.grau_precisao_ic80 ? " → Tabela 5 · grau indicativo " + est.grau_precisao_ic80 : " → acima de 50%: sem enquadramento; justificar com o diagnóstico de mercado") : "–"], ["Simulação condicional de arbítrio (±15%)", est.campo_arbitrio_15 ? rMoney(est.campo_arbitrio_15[0]) + " a " + rMoney(est.campo_arbitrio_15[1]) : ""]]);
      var fr = P.fatores_res;
      if (fr && fr.o) { var fo2 = fr.o; c += "<h2>Tratamento por fatores (complementar)</h2>" + rKv([["Fatores aplicados (informados pelo avaliador)", fo2.fatores_aplicados.length ? fo2.fatores_aplicados.join(", ") : "nenhum"], ["Amostras / mantidas no saneamento (Anexo B.3)", fo2.n + " / " + fo2.n_saneados], ["Tabela 3: item 2 / item 4 · precisão (Tabela 5)", (fo2.graus ? (fo2.graus.item2 || "–") + " / " + (fo2.graus.item4 || "–") + " · " + (fo2.graus.precisao || "–") : "–")], ["Média saneada (R$/m²)", nf2.format(fo2.media_saneada)], ["Estimativa de valor", rMoney(fo2.estimativa_total)], ["Simulação condicional de arbítrio (±15%)", rMoney(fo2.arbitrio[0]) + " a " + rMoney(fo2.arbitrio[1])]]) + "<p class='nota'>" + esc(fo2.obs) + (fo2.atende_minimo ? "" : " Menos de 3 dados efetivos: não atinge o Grau I da Tabela 3, item 2.") + "</p>"; }
      var fo = P.fator_oferta;
      if (fo && fo.valor) c += rKv([["Fator de oferta informado pelo avaliador", nf2.format(fo.valor) + (fo.justificativa ? " — " + fo.justificativa : " — sem justificativa registrada")], ["Estimativa ajustada pelo fator de oferta", rMoney(o.estimativa * fo.valor)], ["IC " + Math.round(ms.nivel_confianca * 100) + "% ajustado", rMoney(o.ic[0] * fo.valor) + " a " + rMoney(o.ic[1] * fo.valor)]]) + "<p class='nota'>O fator é decisão do avaliador (NBR 14653-2, 8.2.1.3.5) e não altera o modelo estatístico; é aplicado ao resultado.</p>";
      if (ar && /unit|m²|m2/i.test(dep.nome || "")) c += "<p>Valor total indicativo (estimativa × área privativa de " + nf2.format(ar) + " m²): <b>" + rMoney(o.estimativa * ar) + "</b>. O arredondamento e a adoção do valor final são decisão do avaliador.</p>";
      c += "<h3>Extrapolação (imóvel avaliando × intervalo amostral)</h3>" + rTab(["Variável", "Mínimo", "Máximo", "Imóvel avaliando", "Situação"], Object.keys(est.extrapolacao).map(function (k) { var e = est.extrapolacao[k]; return [esc(k), nf2.format(e.minimo), nf2.format(e.maximo), nf2.format(e.valor), e.dentro ? "dentro" : "<b>FORA</b>"]; }), [1, 2, 3]);
    } else c += "<div class='aviso'>Estimativa não calculada: preencha no módulo Imóvel avaliando os valores das variáveis do modelo" + (ctx.av.falta.length ? " (faltam: " + esc(ctx.av.falta.filter(function (x, i, a) { return a.indexOf(x) === i; }).join(", ")) + ")" : "") + ".</div>";
    var KC = P.custos;
    if (KC && (KC.evo_res || KC.inv_res)) {
      c += H2("Métodos evolutivo e involutivo (complementares)") + "<p class='nota'>Parâmetros, fontes e justificativas informados pelo avaliador. O resultado é informativo e não declara grau de fundamentação.</p>";
      if (KC.evo_res) { var er = KC.evo_res; c += "<h3>Método evolutivo</h3>" + rKv([["Terreno", rMoney(er.terreno)], ["Custo novo das benfeitorias", rMoney(er.custo_novo_total)], ["Depreciação (Ross-Heidecke)", rMoney(er.depreciacao_total)], ["Custo de reedição", rMoney(er.custo_reedicao_total)], ["Fator de comercialização", nf2.format(er.fator_comercializacao) + (KC.evo.comercializacao.justificativa ? " — " + KC.evo.comercializacao.justificativa : "")], ["Valor pelo método evolutivo", rMoney(er.valor)]]) + rTab(["Benfeitoria", "Idade/vida", "Estado", "Coef.", "Custo de reedição", "Fonte do custo"], er.benfeitorias.map(function (b, i) { var o = KC.evo.benfeitorias[i] || {}; return [b.descricao, nf0.format(b.idade) + "/" + nf0.format(b.vida_util) + " anos", b.estado_nome, nf4.format(b.coef_depreciacao), rMoney(b.custo_reedicao), o.justificativa || "—"]; })) + IE.G.composicao(er); }
      if (KC.inv_res) { var ir = KC.inv_res, ki = KC.inv; c += "<h3>Método involutivo (residual)</h3>" + rKv([["Projeto hipotético", ki.justificativa_projeto], ["Valor geral de vendas (VGV)", rMoney(ir.vgv)], ["Receita líquida a valor presente", rMoney(ir.vp_receita)], ["Custo da obra a valor presente", rMoney(ir.vp_custo)], ["Lucro do empreendedor", rMoney(ir.lucro) + " (" + nf2.format(ki.lucro_pct) + "% do VGV)"], ["Taxa de desconto mensal", nf2.format(ki.taxa_mensal_pct) + "%"], ["Valor residual do terreno", rMoney(ir.valor_terreno)]]) + (ir.alerta ? "<p class='nota'>" + esc(ir.alerta) + "</p>" : "") + rTab(["Custo ↓ / Preço →"].concat(ir.sensibilidade.colunas_preco.map(function (p) { return (p > 0 ? "+" : "") + Math.round(p * 100) + "%"; })), ir.sensibilidade.terreno.map(function (l, i) { var q = ir.sensibilidade.linhas_custo[i]; return ["Custo " + (q > 0 ? "+" : "") + Math.round(q * 100) + "%"].concat(l.map(function (x) { return nf0.format(x); })); })); }
      if (KC.ia_analise) c += "<h3>Análise técnica (rascunho gerado por IA, a revisar pelo avaliador)</h3>" + textoHtml(KC.ia_analise);
    }
    if (R.checklist && window.ChecklistModelo && IE.estadoChecklist) c += H2("Checklist de verificação do modelo") + "<p class='nota'>Conferência item a item do modelo ajustado. As referências práticas não são exigência da norma. O checklist não declara grau de fundamentação.</p>" + window.ChecklistModelo.tabela(R.checklist, IE.estadoChecklist(R)) + "<p><b>Equação na forma direta:</b> " + esc(R.checklist.equacao) + "</p>";
    c += H2("Considerações do avaliador") + "<p style='min-height:100px;border:1px dashed #9aa3b2;border-radius:4px;padding:8px'>&nbsp;</p>";
    c += H2("Pressupostos, ressalvas e fatores limitantes") + "<ul><li>Pressupõe-se que as informações dos anúncios (área, preço, características) correspondam à realidade; não houve vistoria dos dados de mercado, salvo se registrado em contrário.</li><li>Preços de anúncios são ofertas, não transações; podem conter margem de negociação.</li><li>Áreas e características são as informadas nos anúncios; o avaliador deve conferir o que for relevante.</li><li>Intervalos e testes pressupõem as hipóteses do modelo linear; a escolha do modelo, a coerência dos sinais e a justificativa do valor final são do avaliador.</li><li>Itens 1 e 3 da Tabela 1 da NBR 14653-2:2011 (caracterização do imóvel avaliando; identificação dos dados com fotos e características observadas no local) e as exigências do item 9.2.1.1 não são verificados pelo aplicativo.</li><li>Este relatório não declara grau de fundamentação nem conformidade com a ABNT NBR 14653.</li></ul>";
    var hist = (P.historico_projeto || []).filter(function (h) { return h.tipo === "modelo" || h.tipo === "estado" || h.tipo === "exclusao" || h.tipo === "validacao"; });
    if (hist.length) c += "<h3>Decisões registradas no projeto</h3>" + rTab(["Data", "Tipo", "Registro"], hist.map(function (h) { return [esc(dataBR(h.t)), esc(h.tipo), esc(h.nota || "")]; }));
    c += H2("Rastreabilidade") + rKv([["Assinatura da matriz do modelo", R.matriz.assinatura], ["Amostras utilizadas no modelo", String(m.n)], ["Variáveis independentes (colunas)", String(m.k)], ["Nível de confiança", Math.round(ctx.nc * 100) + "%"], ["Gerado em", new Date().toISOString()], ["Versão do aplicativo", IE.versao || "não identificada"], ["Cálculo", "motor estatístico determinístico (mínimos quadrados por decomposição QR), validado contra statsmodels em bases sintéticas"]]);
    var ni = nb && nb.contagens_ni ? nb.contagens_ni : {}, lim = m.n <= 30 ? 3 : m.n <= 100 ? 0.1 * m.n : 10, rl = Object.keys(ni).filter(function (k) { return ni[k] < lim; });
    if (rl.length) c += "<h2>Anexo — Categorias com poucos dados (NBR 14653-2, A.2 a)</h2><p class='nota'>Mínimo exigido: ni ≥ " + nf2.format(lim) + " para n = " + m.n + ".</p>" + rTab(["Categoria", "Dados"], rl.map(function (k) { return [esc(k), ni[k]]; }), [1]);
    c += anexoFontes(us);
    c += '<h2>Conclusão e responsabilidade técnica</h2><p style="min-height:70px;border:1px dashed #9aa3b2;border-radius:4px;padding:8px">&nbsp;</p><table class="kvt"><tbody><tr><th>Engenheiro avaliador</th><td>&nbsp;</td></tr><tr><th>CREA / ART nº</th><td>&nbsp;</td></tr><tr><th>Local e data</th><td>&nbsp;</td></tr><tr><th>Assinatura</th><td style="height:38px">&nbsp;</td></tr></tbody></table>';
    return c;
  }
  /* Notas de ajuda (ⓘ): fechadas por padrão, abrem ao toque */
  var GLOS = {
    item2: "<b>Quantidade de dados (item 2).</b> A norma exige dados suficientes para o número de variáveis. Conta-se k+1 (variáveis + 1). Grau I: n ≥ 3×(k+1); Grau II: n ≥ 4×(k+1); Grau III: n ≥ 6×(k+1). Ex.: com 3 variáveis, são 12, 16 e 24 dados. Muitas variáveis e poucos dados = modelo frágil: o que resolve é <b>ter menos variáveis</b> ou <b>mais dados</b>.",
    item5: "<b>Significância de cada variável (item 5).</b> Para cada variável, o teste mostra a chance de ela parecer importante só por sorte (p-valor). Quanto menor, melhor: Grau III até 10%, II até 20%, I até 30%. Basta <b>uma</b> variável acima de 30% para o item não ser atendido: ela provavelmente não ajuda a explicar o preço, e vale pensar em retirá-la (com justificativa).",
    item6: "<b>Teste F (item 6).</b> Pergunta se o modelo, como um todo, explica o preço melhor do que simplesmente usar a média dos dados. Quanto menor o p-valor, melhor: Grau III até 1%, II até 2%, I até 5%. Se não passa, o modelo, no conjunto, não se distingue de “chutar a média”.",
    r2aj: "<b>R² ajustado.</b> Diz que parte da variação dos preços o modelo explica, já descontando o efeito de ter muitas variáveis. Perto de 1 = explica muito; perto de 0 = explica pouco; negativo = pior que usar a média. Não é um dos itens da norma, mas ajuda a comparar cenários.",
    k_n: "<b>n e k.</b> n é o número de dados usados no modelo; k é o número de colunas de variáveis. Cada bairro tratado como variável conta uma coluna, por isso o k explode. A norma quer n bem maior que k: no mínimo 3×(k+1).",
    alocado: "<b>Código alocado (NBR 14653-2, A.6).</b> Em vez de uma coluna por bairro, cada bairro recebe um número (1, 2, 3…) conforme a faixa de valor em que se enquadra. Reduz muito o k. Cuidados: os grupos saem dos próprios dados, então confira se fazem sentido de mercado; bairros com menos de 3 dados são pouco confiáveis; e não se pode estimar um imóvel num bairro que não esteja na escala.",
    influentes: "<b>Amostras influentes.</b> São dados que, sozinhos, puxam o resultado do modelo (valor muito diferente dos demais ou combinação incomum). Não apague de cara: confira se o anúncio está certo (área, preço, bairro). Se estiver errado, corrija; se estiver certo mas for atípico, só retire com justificativa.",
    normal: "<b>Normalidade dos resíduos (Jarque–Bera).</b> Os erros do modelo deveriam se distribuir de forma equilibrada. Quando não, geralmente há preços extremos ou o preço cresce em proporção (e não em valor fixo). Dois caminhos: conferir os extremos ou usar o logaritmo do valor unitário.",
    cenario: "<b>Cenário recomendado (★).</b> É o que, entre os simulados, mais melhora os itens 2, 5 e 6 da norma. Serve de ponto de partida: antes de adotar, verifique se faz sentido de mercado e se você consegue justificar a mudança no laudo.",
    avaliando: "<b>Imóvel avaliando.</b> Sem os dados do imóvel que você está avaliando (área, bairro etc.), o app calcula o modelo mas não o valor estimado nem a verificação de extrapolação (item 4 da norma).",
    ok: "<b>Itens 2, 5 e 6 atendidos.</b> Isso é só uma parte da norma. Ainda dependem de você: itens 1 e 3 (caracterização do imóvel e identificação dos dados em campo), item 4 (extrapolação), coerência dos sinais das variáveis e a justificativa do valor final.",
    multi_local: "<b>Mais de um local.</b> Separe cidades com ponto e vírgula (Jaboatão; Maceió). Nos bairros, separe com vírgula (Candeias, Piedade): valem para todas as cidades. Para bairros só de uma cidade, escreva a cidade antes dos dois pontos: <i>Jaboatão: Candeias, Piedade; Maceió: Prado, Poço</i>. Deixe vazio para pegar a cidade inteira. Cada combinação é uma busca; o máximo é 12 por coleta. As cidades e bairros ficam na própria amostra, e a análise por bairro já funciona.",
    cub_projeto: "<b>Projeto-padrão.</b> O CUB não é um valor único: cada Sinduscon publica um valor para cada projeto-padrão da NBR 12.721 (R1 casa, R8 prédio de 8 pavimentos, CSL salas e lojas…) e para cada padrão de acabamento (B baixo, N normal, A alto). Use o valor do projeto mais parecido com o seu imóvel. O app lê o boletim oficial do Sinduscon e traz todos os projetos.",
    custos_geral: "<b>Para que servem estes métodos.</b> O <i>comparativo</i> usa vendas parecidas. O <i>evolutivo</i> soma o terreno e o custo de reproduzir a construção, menos o desgaste. O <i>involutivo</i> parte do que um empreendimento renderia e calcula quanto sobra para pagar o terreno. Eles servem de conferência entre si e para casos sem amostras suficientes.",
    cub_sinapi: "<b>CUB e SINAPI.</b> São custos de construção por m². O <b>CUB</b> é calculado por estado pelos Sindicatos da Construção (SindusCon) e serve como custo médio por tipo de projeto (ex.: R8-N). O <b>SINAPI</b> é a base da Caixa e do IBGE para orçamentos detalhados. Guarde aqui o valor do mês com a fonte, para usar nos cálculos.",
    evolutivo: "<b>Método evolutivo.</b> Valor do imóvel = valor do terreno + custo de reedição das benfeitorias (custo de construir igual hoje, menos a depreciação), multiplicado por um fator de comercialização que reflete a diferença entre custo e preço de mercado. Cada parte precisa de fonte.",
    evo_fracao: "<b>Fração ideal (área relativa do terreno).</b> Em apartamento ou condomínio, o terreno é de todos. A fração ideal é a parte do terreno que pertence à sua unidade, em %, e consta na matrícula ou na convenção. O app calcula: valor do terreno inteiro × fração ideal. Ex.: se a fração é 2%, a unidade fica com 2% do valor do terreno.",
    evo_area_rel: "<b>Área relativa de construção.</b> Em prédio, além da área privativa a unidade tem direito a parte das áreas comuns (hall, escada, garagem coletiva): é a área comum proporcional, que você informa. Já o coeficiente de equivalência (NBR 12.721) compara o custo de uma área com o da área principal: 1 = custa o mesmo; menos de 1 = custa menos (varanda, garagem aberta). O app calcula: (área privativa + área comum) × coeficiente = área equivalente, e essa área × custo por m² dá o custo novo. O coeficiente e a área comum são informados por você, com fonte (projeto, memorial ou NBR 12.721).",
    evo_terreno: "<b>Terreno.</b> Use o valor obtido por comparativo de terrenos parecidos (ou o resultado do involutivo). Informe a fonte.",
    evo_custo: "<b>Custo de reprodução.</b> Quanto custaria construir hoje uma benfeitoria igual. Pode vir do CUB (use o projeto mais parecido) ou de orçamento com SINAPI. Cite a fonte e o mês.",
    evo_resid: "<b>Valor residual.</b> Percentual do custo novo que a benfeitoria ainda vale ao fim da vida útil. Só a parte restante (custo menos residual) se deprecia.",
    evo_vida: "<b>Vida útil.</b> Tempo esperado de uso da benfeitoria. Quanto da vida já passou (idade ÷ vida útil) define a depreciação pelo critério de Ross. Informe a idade real ou aparente, com justificativa.",
    cub_formula: "<b>Do CUB ao custo da obra.</b> O CUB cobre só o projeto-padrão. A NBR 14653-2 (item 8.3.1.1.3) manda somar, por m² de área equivalente, os elevadores (OE), as instalações especiais e outras, inclusive projetos (OI), e a diferença entre fundações especiais e diretas (OFe − OFd), e depois aplicar administração (A), custo financeiro (F) e lucro (L): C = [CUB + (OE + OI + (OFe − OFd))/S] × (1+A)(1+F)(1+L). Os valores são seus, com fonte; o app não sugere nenhum.",
    cub_assist: "<b>Projeto-padrão mais parecido.</b> A NBR 12721 define projetos-padrão (casa R1, prédios PP-4, R8 e R16, salas CSL, andares CAL, galpão GI) com número de pavimentos e de quartos. O app compara o seu imóvel com essa tabela e mostra os mais próximos. O padrão baixo, normal ou alto se escolhe pelos <b>acabamentos</b>, não pelo preço. A escolha final é sua.",
    evo_base: "<b>De onde veio o custo por m²?</b> O CUB do Sinduscon <b>não inclui</b> fundações, elevadores, equipamentos, obras complementares, projetos, impostos e as remunerações do construtor e do incorporador (NBR 12721, item 8.3.5). Se você usou o CUB puro, some essas parcelas antes, por exemplo com o modelo da NBR 14653-2 (item 8.3.1.1.3), e marque a caixa abaixo. Orçamento completo já costuma ter tudo isso.",
    evo_coef_faixa: "<b>Faixas da NBR 12721.</b> Na falta de cálculo próprio do custo da dependência, a norma traz coeficientes médios (item 5.7.3): por exemplo, varanda de 0,75 a 1,00, garagem em subsolo de 0,50 a 0,75, quintal e jardim de 0,10 a 0,30. Valor fora da faixa não é proibido, mas precisa da demonstração de custo do item 5.7.2. O app só avisa.",
    evo_origem: "<b>De onde vem o custo unitário?</b> Se o custo que você digitou já é de um imóvel usado (por exemplo, um valor de venda depreciado), o app não pode descontar o desgaste de novo, senão o valor cai duas vezes. Escolha «construir NOVO» quando for custo de obra nova (CUB, SINAPI, orçamento). Escolha «já depreciado» só se o desgaste já foi descontado; nesse caso use idade 0, estado «a» e residual 0.",
    evo_sens: "<b>Sensibilidade.</b> Mostra quanto o valor final muda se uma premissa variar de −20% a +20%, uma por vez. Serve para saber onde vale gastar tempo conferindo dados. Não é margem de erro nem substitui o grau de fundamentação da NBR 14653.",
    evo_estado: "<b>Estado de conservação (Heidecke).</b> Nove níveis, de novo (a) a sem valor (i). Quanto pior o estado, maior a depreciação adicional, que não se recupera com manutenção. Escolha pela vistoria.",
    evo_depre: "<b>Depreciação de Ross-Heidecke.</b> Combina a idade (critério de Ross, que cresce mais rápido no fim da vida) com o estado de conservação (Heidecke). A parte depreciada é o coeficiente × (custo novo − residual). Os coeficientes são os da tabela clássica da engenharia de avaliações.",
    evo_comerc: "<b>Fator de comercialização.</b> Ajusta a soma de custos para o preço de mercado (acima de 1 quando o mercado paga mais que o custo, abaixo de 1 quando paga menos). Informe o valor e por quê. Use 1,00 se não houver diferença, justificando.",
    involutivo: "<b>Método involutivo.</b> Imagine o melhor empreendimento permitido para o terreno. Receita de vendas, menos custos, despesas e lucro, trazidos a valor presente, é o que o terreno pode custar. Resultado negativo significa que o empreendimento não se paga nas premissas.",
    inv_preco: "<b>Preço de venda.</b> Use o valor por m² que o comparativo estimou para unidades parecidas com as do projeto.",
    inv_custo: "<b>Custo de construção.</b> Por m² construído, do CUB ou do SINAPI, com a fonte registrada na seção 1.",
    inv_desp: "<b>Despesas.</b> Percentuais sobre o custo da obra (projetos, licenças, administração) e sobre as vendas (corretagem, publicidade, impostos). Informe os que valem para o seu caso.",
    inv_lucro: "<b>Lucro do empreendedor.</b> Margem esperada sobre o valor geral de vendas. Varia com o risco e o mercado; informe o valor e a base dele.",
    inv_prazo: "<b>Prazos.</b> Meses médios até pagar a obra e até receber as vendas, contados da compra do terreno. Dinheiro que entra mais tarde vale menos hoje.",
    inv_taxa: "<b>Taxa de desconto.</b> Rendimento mensal que o empreendedor exigiria para aplicar o dinheiro. Entre com a taxa e a fonte da escolha.",
    inv_sens: "<b>Sensibilidade.</b> Mostra o terreno se o preço de venda e o custo variarem de −20% a +20%. Se pequenas mudanças viram o resultado de positivo para negativo, o valor é frágil.",
    comparacao: "<b>Comparação.</b> Coloca lado a lado os valores dos métodos. Diferenças grandes pedem revisão das premissas, não a escolha automática de um deles.",
    graficos: "<b>Como ler os gráficos.</b> <i>Estimativa × amostras</i>: o valor calculado deve cair dentro da nuvem de imóveis parecidos. <i>Importância</i>: mostra quais variáveis sustentam o modelo e quais são fracas. <i>Observado × ajustado</i>: quanto mais colados na linha, melhor. <i>Q-Q</i>: confere se os erros são normais. <i>Cook</i>: acha imóveis que puxam o modelo sozinhos. As bolinhas laranja pedem conferência do anúncio.",
    pontos_fora: "<b>Pontos fora do padrão.</b> São imóveis que o modelo erra muito (resíduo padronizado acima de 2, em módulo) ou que puxam o modelo sozinhos (influentes). Toque no ponto do gráfico para ver quem é. Antes de retirar, confira o anúncio: pode ser erro de preço ou área, ou um imóvel diferente dos demais. Retirar exige justificativa e fica registrado (veja os cenários no relatório).",
    white: "<b>Teste de White.</b> Confere se o erro do modelo tem o mesmo tamanho para imóveis baratos e caros (homocedasticidade). Se o p for menor que 0,05, o erro varia com o preço: os testes de significância ficam menos confiáveis. Saída comum: transformar o preço (ex.: logaritmo) ou olhar os erros robustos.",
    hc3: "<b>Erros-padrão robustos (HC3).</b> Um jeito de recalcular a confiança dos coeficientes que continua válido mesmo quando o erro não é constante. Serve de conferência: se a conclusão não muda, o modelo é mais confiável.",
    fat_atual: "<b>Atualização.</b> Anúncios coletados em datas diferentes são trazidos para a data de referência com uma taxa mensal. Use um índice real (ex.: índice de preços de imóveis) e cite a fonte.",
    fat_area: "<b>Fator de área.</b> Imóveis maiores costumam ter preço por m² menor. O expoente define quanto. Ex.: 0,25 corrige o preço pela relação (área da amostra ÷ área do avaliando) elevada a 0,25. Só informe se tiver base técnica.",
    fat_loc: "<b>Localização.</b> Dê um número a cada bairro que reflita seu valor relativo (ex.: planta de valores da prefeitura). O fator de cada amostra é índice do avaliando ÷ índice do bairro da amostra.",
    fatores: "<b>Tratamento por fatores.</b> Cada amostra tem seu valor unitário corrigido por fatores (oferta, atualização no tempo, área, localização) para ficar comparável ao avaliando. Depois tira-se a média e descartam-se valores a mais de 30% dela. A NBR 14653-2 exige no mínimo 5 dados efetivos. Os fatores precisam de fonte: o app não tem números prontos.",
    fator_oferta: "<b>Fator de oferta.</b> Preços de anúncio costumam ser maiores que os de venda efetiva (margem de negociação). A NBR 14653-2 (8.2.1.3.5) manda considerar essa superestimativa e, quando possível, quantificá-la comparando com transações. Se você tiver essa base, informe o fator (ex.: 0,90 = 10% de desconto) e a fonte. O app não escolhe o número por você.",
    s_agrupar: "<b>Agrupar categorias.</b> Junta os bairros com poucos dados numa categoria “Outros”. Reduz colunas sem perder dados. Risco: misturar bairros muito diferentes.",
    s_sem: "<b>Retirar variável.</b> Tira a variável do modelo: o k cai e o modelo fica mais enxuto. Risco: perder poder de explicação; só retire se ela não faz sentido de mercado ou não ajuda (p-valor alto), e justifique.",
    s_infl: "<b>Sem amostras influentes.</b> Refaz o modelo sem os dados que mais puxam o resultado. Só aceite se você conferir que há erro no dado ou motivo técnico para retirar.",
    s_ln: "<b>Valor unitário em logaritmo.</b> O modelo passa a explicar variações percentuais (ex.: +10 m² = +x%). Costuma reduzir o peso de preços extremos e ajudar na normalidade dos resíduos. O laudo deve apresentar o valor na forma não transformada.",
    s_bc: "<b>Transformação sugerida (Box–Cox).</b> O método testa várias formas de transformar o valor unitário (inversa, logaritmo, raiz…) e indica a que deixa os erros do modelo mais bem comportados. λ ≈ 0 sugere logaritmo; λ ≈ 1 significa que não precisa transformar; λ ≈ 0,5, raiz. Se o intervalo de confiança do λ incluir 1, transformar não é necessário. O laudo deve apresentar o valor final na forma não transformada.",
    s_chau: "<b>Valores atípicos (critério de Chauvenet).</b> Sinaliza preços tão distantes da média que, numa amostra desse tamanho, seria improvável aparecerem por acaso. É só um alerta: confira o anúncio (área, preço, bairro, se é terreno grande, cobertura etc.). Retirar exige justificativa.",
    s_sub: "<b>Melhor subconjunto de variáveis.</b> O app testou todas as combinações das variáveis e mostra a que melhor atende os itens da norma. Atenção: se ela tira a localização (bairro), o modelo perde um fator que o mercado reconhece como central; por isso esses casos aparecem como alerta e não são marcados como recomendados. Cp de Mallows próximo do número de parâmetros indica modelo sem excesso nem falta de variáveis.",
    s_regr: "<b>Eliminação regressiva.</b> Retira, uma a uma, as variáveis menos significativas (p > 0,30) até o item 5 passar. Automático e rápido, mas não substitui seu julgamento de mercado.",
    s_aloc: "<b>Bairro como código alocado.</b> Ver a nota do código alocado acima: cada bairro vira um número por faixa de valor, de 1 a G (G = nº de grupos). Mais grupos = mais detalhe, porém mais colunas e mais risco de grupos com poucos dados."
  };
  function ajuda(k) { var t = GLOS[k]; return t ? '&nbsp;<details class="aj"><summary aria-label="O que é isto?" title="O que é isto?">ⓘ</summary><div class="aj-txt" role="note">' + t + "</div></details>" : ""; }
  function ajudaCenario(id) { return ajuda(id === "agrupar" ? "s_agrupar" : /^sem_influentes/.test(id) ? "s_infl" : id === "sem_chauvenet" ? "s_chau" : /^sem_/.test(id) ? "s_sem" : id === "dep_ln" ? "s_ln" : id === "dep_transf" ? "s_bc" : id === "sem_chauvenet" ? "s_chau" : id === "subconjunto" ? "s_sub" : id === "regressiva" ? "s_regr" : /^alocado_/.test(id) ? "s_aloc" : ""); }
  function AC(k, t) { return { t: t, h: k }; }
  /* Ficha resumo: 1 página, semáforo + ações (parte determinística; a IA acrescenta recomendações) */
  function fichaAcoes(ctx) {
    var R = ctx.R, m = R.modelo, nb = R.nbr14653_2 || {}, cn = ctx.sim ? ctx.sim.cenarios : [], A = [], f = nf4.format;
    var mel = ctx.sim && ctx.sim.melhor_sugerido && cn.filter(function (x) { return x.id === ctx.sim.melhor_sugerido; })[0], al = cn.filter(function (x) { return x.aplica_variavel; }).sort(function (a, b) { return b.r2_aj - a.r2_aj; })[0];
    if (m.k + 1 > m.n / 3) A.push(AC("k_n", "Reduza as variáveis: k = " + m.k + " para n = " + m.n + " (a norma pede n ≥ 3(k+1) = " + 3 * (m.k + 1) + " para o Grau I)."));
    if (al) A.push(AC("alocado", "Troque " + al.aplica_variavel.nome + " (uma variável por categoria) por código alocado ou proxy: k cai de " + m.k + " para " + al.k + ", R² aj. " + f(al.r2_aj) + " (cenário “" + al.titulo + "”)."));
    if (!nb.item5) { var ps = {}; (R.matriz.colunas || []).forEach(function (c, i) { var p = m.p_valores[i + 1]; ps[c.origem] = Math.min(ps[c.origem] == null ? 1 : ps[c.origem], p); }); var ruins = Object.keys(ps).filter(function (k) { return ps[k] > 0.30; }); if (ruins.length) A.push(AC("item5", "Reavalie as variáveis com p > 0,30: " + ruins.slice(0, 6).join(", ") + ". Só retire com justificativa técnica.")); }
    if (R.observacoes_influentes && R.observacoes_influentes.length) A.push(AC("influentes", "Confira em campo/anúncio as amostras influentes: #" + R.observacoes_influentes.slice(0, 8).join(", #") + "."));
    if (m.normalidade && m.normalidade.p_valor < 0.05) { var dt = cn.filter(function (x) { return x.id === "dep_transf" && x.viavel !== false; })[0]; A.push(AC("normal", "Os resíduos não são normais (Jarque–Bera): " + (dt ? "o Box–Cox sugere valor unitário em " + dt.muda_dependente_para + " (cenário: R² aj. " + f(dt.r2_aj) + ", item 6: " + grauTxt(dt.item6) + ")" : "procure preços extremos ou teste o valor unitário em logaritmo") + ".")); }
    if (mel && mel.id !== (al && al.id)) A.push(AC("cenario", "Cenário que mais melhora os itens quantitativos: “" + mel.titulo + "” (n = " + mel.n + ", k = " + mel.k + ", R² aj. " + f(mel.r2_aj) + ")."));
    if (!ctx.temAv) A.push(AC("avaliando", "Preencha o imóvel avaliando (" + ctx.av.falta.filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 4).join(", ") + ") para obter a estimativa e verificar extrapolação."));
    if (!A.length) A.push(AC("ok", "Os itens quantitativos 2, 5 e 6 foram atendidos; falta conferir itens 1, 3 e 4, coerência dos sinais e justificar o valor final."));
    return A;
  }
  function melhorAlocado(ctx) { var l = (ctx.sim ? ctx.sim.cenarios : []).filter(function (x) { return x.aplica_variavel && x.viavel !== false; }).sort(function (a, b) { return b.r2_aj - a.r2_aj; }); return l.length ? { id: l[0].id, grupos: Object.keys(l[0].grupos_codigos || {}).length } : null; }
  function fichaHtml(ctx, iaTxt) {
    var R = ctx.R, m = R.modelo, nb = R.nbr14653_2 || {}, est = R.estimativa, A = fichaAcoes(ctx), sem = function (g) { return g ? "#1e8449" : "#c0392b"; };
    var chip = function (rot, g) { return '<div class="kpi" style="border-top-color:' + sem(g) + '"><small>' + rot + "</small><strong style='color:" + sem(g) + "'>" + grauTxt(g) + "</strong></div>"; };
    var c = "<h1>Ficha resumo</h1><p class='sub'>" + esc(IE.P.nome) + " · " + esc(new Date().toLocaleDateString("pt-BR")) + "</p>";
    c += '<div class="kpis">' + chip("Item 2 · quantidade de dados", nb.item2) + chip("Item 5 · significância dos regressores", nb.item5) + chip("Item 6 · teste F", nb.item6) + '<div class="kpi"><small>Modelo</small><strong>R² aj. ' + nf4.format(m.r2_ajustado) + "</strong><em>n = " + m.n + " · k = " + m.k + "</em></div></div>";
    if (est) c += rKpis([["Estimativa", rMoney(est.escala_original.estimativa)], ["IC " + Math.round(ctx.nc * 100) + "%", rMoney(est.escala_original.ic[0]) + " a " + rMoney(est.escala_original.ic[1])], ["Amplitude do IC 80%", est.amplitude_ic80_original != null ? nf2.format(est.amplitude_ic80_original * 100) + "%" : "–", est.grau_precisao_ic80 ? "Tabela 5 · grau indicativo " + est.grau_precisao_ic80 : "sem enquadramento"]]);
    if (iaTxt) c += '<h2>Recomendações do assistente (IA — rascunho)</h2>' + textoHtml(iaTxt);
    c += "<h2>O que fazer, em ordem</h2><ol>" + A.map(function (a) { return "<li>" + esc(a.t) + "</li>"; }).join("") + "</ol>";
    c += "<h2>Como ler esta ficha</h2>" + ["item2", "item5", "item6", "r2aj", "k_n"].map(function (k) { return "<p class='nota' style='margin:3px 0'>" + GLOS[k] + "</p>"; }).join("");
    var cn = ctx.sim ? ctx.sim.cenarios : [];
    if (cn.length > 1) c += "<h2>Cenários simulados</h2>" + rTab(["Cenário", "n", "k", "R² aj.", "Item 2", "Item 5", "Item 6"], cn.filter(function (x) { return x.viavel !== false; }).slice(0, 9).map(function (x) { return [esc(x.titulo), x.n, x.k, nf4.format(x.r2_aj), grauTxt(x.item2), grauTxt(x.item5), grauTxt(x.item6)]; }), [1, 2, 3]);
    c += "<p class='nota'>Ficha de apoio à decisão; não declara grau de fundamentação nem conformidade com a NBR 14653. Itens 1, 3 e 4 da Tabela 1, a coerência dos sinais e o valor final são do avaliador.</p>";
    return c;
  }
  /* Assistente de decisão: simulações aplicáveis + conversa com a IA (usa só números agregados) */
  function assistente(alvo, ctx) {
    var cn = (ctx.sim && ctx.sim.cenarios || []).filter(function (x) { return x.id !== "base" && x.viavel !== false; }), hist = [];
    if (!cn.length) return;
    var box = document.createElement("div"); box.className = "card"; box.style.marginTop = "10px";
    box.innerHTML = '<h3 style="margin-top:0">Assistente de decisão</h3><p class="note">Cada linha é uma simulação já calculada. “Aplicar” altera as variáveis do modelo neste projeto (registrado no histórico) e você gera o relatório de novo.</p>' +
      cn.map(function (x, i) { return '<div style="border-top:1px solid var(--line,#d3d9e3);padding:8px 0"><b>' + esc(x.titulo) + (ctx.sim.melhor_sugerido === x.id ? " ★" : "") + '</b>' + ajudaCenario(x.id) + (ctx.sim.melhor_sugerido === x.id ? ajuda("cenario") : "") + '<div class="note">' + esc(x.o_que_muda) + "<br>n = " + x.n + " · k = " + x.k + " · R² aj. " + nf4.format(x.r2_aj) + " · item 2: " + grauTxt(x.item2) + " · item 5: " + grauTxt(x.item5) + " · item 6: " + grauTxt(x.item6) + "</div>" + (x.remove_variaveis && x.remove_variaveis.length ? '<button class="btn sm" data-ap="' + i + '">Aplicar (retirar ' + esc(x.remove_variaveis.join(", ")) + ")</button>" : x.aplica_variavel ? "<div class='note'>" + Object.keys(x.grupos_codigos || {}).map(function (g) { return "<b>Código " + g + ":</b> " + esc((x.grupos_codigos[g] || []).join(", ")); }).join("<br>") + (x.categorias_com_menos_de_3_dados && x.categorias_com_menos_de_3_dados.length ? "<br><i>Com menos de 3 dados (código pouco confiável): " + esc(x.categorias_com_menos_de_3_dados.join(", ")) + "</i>" : "") + '</div><button class="btn sm" data-sid="' + esc(x.id) + '" data-ap="' + i + '">Aplicar códigos alocados em ' + esc(x.aplica_variavel.nome) + "</button>" : "") + (x.muda_dependente_para ? '<button class="btn sm" data-ap="' + i + '">Aplicar (valor unitário em ' + esc(x.muda_dependente_para) + ")</button>" : "") + (x.retira_amostras ? '<button class="btn sm" data-ap="' + i + '">Aplicar (retirar ' + x.retira_amostras.map(function (q) { return "#" + q; }).join(", ") + ")</button>" : "") + (x.perde_localizacao ? "<div class='note'><b>Atenção:</b> este cenário tira a localização do modelo.</div>" : "") + "</div>"; }).join("") +
      '<h4>Pergunte ao assistente</h4><div id="asLog" class="note" style="max-height:260px;overflow:auto"></div><div style="display:flex;gap:6px;margin-top:6px"><input id="asQ" placeholder="ex.: o que preciso coletar para chegar ao Grau II?" style="flex:1"><button class="btn pri" id="asGo">Perguntar</button></div>';
    alvo.appendChild(box);
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ap]"); if (!b) return; var x = cn[+b.getAttribute("data-ap")], av = x.aplica_variavel;
      if (av) {
        if (!confirm("Trocar as variáveis indicadoras de " + av.nome + " por códigos alocados (NBR 14653-2, A.6)?\n\nOs códigos vêm de um agrupamento dos dados; confira os grupos e mantenha a justificativa. Extrapolação é vedada: o bairro do imóvel avaliando precisa estar na escala.")) return;
        IE.P.variaveis.forEach(function (v) { if (v.nome === av.nome) { v.tipo = "ordinal"; v.mapa = av.mapa; v.justificativa = av.justificativa; v.referencia = ""; v.codificacao = "codigos_alocados"; delete v.niveis; delete v.indicadorasEscolhidas; } });
        IE.P.historico_projeto.push({ t: new Date().toISOString(), tipo: "modelo", nota: "Códigos alocados aplicados em " + av.nome + " (" + Object.keys(x.grupos_codigos || {}).length + " grupos, por agrupamento do valor mediano)" });
      } else if (x.muda_dependente_para && !x.remove_variaveis) {
        if (!confirm("Usar o valor unitário em " + x.muda_dependente_para + " como variável dependente?\n\nO laudo deve apresentar o valor final na forma não transformada (NBR 14653-2, A.9).")) return;
        IE.P.variaveis.forEach(function (v) { if (v.papel === "dependente") v.transformacao = x.muda_dependente_para; });
        IE.P.historico_projeto.push({ t: new Date().toISOString(), tipo: "modelo", nota: "Transformação da dependente: " + x.muda_dependente_para + (x.box_cox ? " (Box–Cox λ ≈ " + x.box_cox.lambda + ")" : "") });
      } else if (x.retira_amostras && !x.remove_variaveis) {
        var just = prompt("Retirar as amostras " + x.retira_amostras.map(function (q) { return "#" + q; }).join(", ") + " da análise?\n\nEscreva a justificativa técnica (ex.: anúncio com área errada, imóvel atípico):", "");
        if (just == null) return; if (!just.trim()) { u.toast("Justificativa obrigatória para retirar amostras.", true); return; }
        IE.definirUsar(x.retira_amostras, false, "Retirada após simulação (" + x.titulo + "): " + just.trim());
        IE.P.historico_projeto.push({ t: new Date().toISOString(), tipo: "exclusao", nota: "Amostras " + x.retira_amostras.join(", ") + " retiradas — " + just.trim() });
      } else {
        if (!confirm("Retirar do modelo: " + x.remove_variaveis.join(", ") + "?\n\nA justificativa técnica (e a coerência econômica) continua sendo sua.")) return;
        IE.P.variaveis.forEach(function (v) { if (x.remove_variaveis.indexOf(v.nome) >= 0) v.papel = "ignorar"; });
        IE.P.historico_projeto.push({ t: new Date().toISOString(), tipo: "modelo", nota: "Cenário aplicado (" + x.titulo + "): variáveis retiradas — " + x.remove_variaveis.join(", ") });
      }
      IE.salvar(); u.toast("Cenário aplicado. Gere o relatório de novo para ver o resultado."); b.disabled = true;
    });
    function envia() {
      var q = $("#asQ", box).value.trim(); if (!q) return; var log = $("#asLog", box), go = $("#asGo", box);
      log.insertAdjacentHTML("beforeend", "<p><b>Você:</b> " + esc(q) + "</p>"); $("#asQ", box).value = ""; go.disabled = true; log.scrollTop = log.scrollHeight;
      var d = dadosConsultor(ctx); d.historico = hist.slice(-6); d.pergunta = q;
      pedeIA("conversa", d).then(function (r) { hist.push({ voce: q, assistente: r.texto.slice(0, 600) }); log.insertAdjacentHTML("beforeend", "<p><b>Assistente (IA):</b> " + esc(limpaIA(r.texto)).replace(/\n/g, "<br>") + "</p>"); }, function (er) { log.insertAdjacentHTML("beforeend", "<p><i>" + esc(er.message) + "</i></p>"); }).then(function () { go.disabled = false; log.scrollTop = log.scrollHeight; });
    }
    $("#asGo", box).addEventListener("click", envia); $("#asQ", box).addEventListener("keydown", function (e) { if (e.key === "Enter") envia(); });
  }
  function relatorioCompleto(alvo) {
    var P = IE.P, urlIni = null; alvo.innerHTML = '<p class="note">Calculando o modelo e as simulações…</p>';
    function links(url, rot) { return '<p style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn pri" href="' + url + '" target="_blank" rel="noopener">' + rot + '</a><a class="btn" href="' + url + '" download="relatorio_avaliacao_' + IE.slug(P.nome) + '.html">Baixar (.html)</a></p>'; }
    function gera(ctx) { return URL.createObjectURL(new Blob([htmlDoc("Relatório de avaliação — " + P.nome, htmlRelatorioCompleto(ctx), "Relatório de avaliação")], { type: "text/html;charset=utf-8" })); }
    var tent = 0;
    function tenta() { return modeloParaRelatorio().catch(function (e) { var rede = /failed to fetch|networkerror|load failed|servidor reiniciando/i.test(String(e && e.message)); if (rede && tent < 5) { tent++; alvo.innerHTML = '<p class="note">O servidor está acordando ou publicando a nova versão. Tentando de novo em 10 s… (tentativa ' + tent + " de 5)</p>"; return new Promise(function (ok) { setTimeout(ok, 10000); }).then(tenta); } throw rede ? new Error("Sem conexão com o servidor (ele pode estar reiniciando por uma atualização). Aguarde um minuto e toque de novo em “Relatório completo de avaliação”.") : e; }); }
    tenta().then(function (ctx) {
      var t0 = Date.now(), urlPrev = gera(ctx), zona = document.createElement("div"), msg = document.createElement("div"), timer;
      alvo.innerHTML = ""; alvo.appendChild(zona); zona.appendChild(msg); var lk = document.createElement("div"); zona.appendChild(lk);
      msg.innerHTML = '<div class="infobox"><b>Relatório prévio pronto</b> (cálculos e simulações, sem os textos da IA). <span id="rcIA">A IA está analisando… 0 s</span><br><span class="note">Você já pode abrir o prévio. Quando a IA terminar, o relatório completo aparece aqui — não precisa ficar nesta tela.</span></div>';
      lk.innerHTML = links(urlPrev, "Abrir relatório prévio");
      var fz = document.createElement("div"); fz.className = "card"; alvo.appendChild(fz);
      function pintaFicha(iaTxt, falhou) { var url = URL.createObjectURL(new Blob([htmlDoc("Ficha resumo — " + P.nome, fichaHtml(ctx, iaTxt), "Ficha resumo")], { type: "text/html;charset=utf-8" })); fz.innerHTML = '<h3 style="margin-top:0">Ficha resumo</h3>' + (function () { var nb = ctx.R.nbr14653_2 || {}, ch = function (r, g) { return '<span class="chip ' + (g ? "ok" : "warn") + '">' + r + ": " + grauTxt(g) + "</span> "; }; return "<p>" + ch("Item 2", nb.item2) + ajuda("item2") + ch("Item 5", nb.item5) + ajuda("item5") + ch("Item 6", nb.item6) + ajuda("item6") + '<span class="chip">R² aj. ' + nf4.format(ctx.R.modelo.r2_ajustado) + " · n = " + ctx.R.modelo.n + " · k = " + ctx.R.modelo.k + "</span>" + ajuda("r2aj") + "</p>"; })() + (iaTxt ? "<div class='note'>" + textoHtml(iaTxt) + "</div>" : (falhou ? "" : '<p class="note">Recomendações da IA a caminho…</p>')) + "<b>Faça agora</b><ol>" + fichaAcoes(ctx).map(function (a) { return "<li>" + esc(a.t) + ajuda(a.h) + "</li>"; }).join("") + '</ol><p style="display:flex;gap:8px;flex-wrap:wrap">' + (melhorAlocado(ctx) ? '<button class="btn pri" id="fzAp">Aplicar já: bairro como código alocado (' + melhorAlocado(ctx).grupos + ' grupos)</button>' : "") + '<a class="btn" href="' + url + '" target="_blank" rel="noopener">Abrir ficha (1 página / PDF)</a></p>'; var bt = fz.querySelector("#fzAp"); if (bt) bt.addEventListener("click", function () { var b = alvo.querySelector('[data-sid="' + melhorAlocado(ctx).id + '"]'); if (b) b.click(); }); }
      pintaFicha(null);
      assistente(alvo, ctx);
      var d = dadosConsultor(ctx), aviso = "";
      /* uma chamada por vez (a cota gratuita da IA é pequena): primeiro a ficha, depois o parecer */
      return pedeIA("ficha", d).then(function (r) { ctx.fichaIA = r.texto; if (r.provedor) u.toast("IA respondeu por: " + r.provedor); pintaFicha(r.texto); }, function (e) { aviso = e.message; pintaFicha(null, true); }).then(function () {
        if (/cota/i.test(aviso)) return null; return pedeIA("consultor", d).then(function (r) { return r; }, function (e) { aviso = aviso || e.message; return null; });
      }).then(function (r0) {
        clearInterval(timer);
        if (!r0) { msg.innerHTML = '<div class="warnbox">' + esc(aviso || "A IA não respondeu") + ". O relatório prévio acima está completo nos cálculos; tente de novo mais tarde para incluir o parecer.</div>"; return; }
        ctx.ia = { parecer: r0.texto, laudo: null, fora: r0.numeros_fora || [] };
        msg.innerHTML = '<div class="infobox"><b>Relatório completo pronto</b> — inclui o parecer do assistente de IA (rascunho a conferir) em ' + Math.round((Date.now() - t0) / 1000) + ' s.</div>';
        lk.innerHTML = links(gera(ctx), "Abrir relatório completo") + '<p><button class="btn sm" id="rcMet">Incluir texto de metodologia (IA)</button> <span class="note">opcional; usa mais uma consulta à IA</span></p>';
        var bm = lk.querySelector("#rcMet"); if (bm) bm.addEventListener("click", function () { bm.disabled = true; bm.textContent = "Gerando…"; pedeIA("laudo", dadosParaIA(ctx)).then(function (r) { ctx.ia.laudo = r.texto; ctx.ia.fora = ctx.ia.fora.concat(r.numeros_fora || []); lk.innerHTML = links(gera(ctx), "Abrir relatório completo (com metodologia)"); }, function (e) { bm.disabled = false; bm.textContent = "Incluir texto de metodologia (IA)"; u.toast(e.message, true); }); });
      });
    }).catch(function (e) { alvo.innerHTML = '<div class="warnbox">' + esc(e.message) + "</div>"; });
  }
  IE.mod.exportar = function (v) {
    var P = IE.P, us = amostrasUsadas(), n = us.length;
    pagina(v, '<h2>Exportação</h2><div class="vm-band"><img src="/static/obramatch-avalia-document.svg" width="52" height="52" alt="" loading="lazy"><div><strong>Documente seu trabalho</strong><p>Exporte os dados e documentos do projeto nos formatos disponíveis.</p></div></div><p class="note">' + n + " amostras em Usar, colunas visíveis da Base. Correções saem na coluna “Corrigido”; os originais ficam no projeto.</p>" +
      '<div class="card"><h3 style="margin-top:0">Dados</h3><p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><select id="xDec"><option value=",">decimal: vírgula (Excel pt-BR)</option><option value=".">decimal: ponto</option></select><button class="btn pri" id="xXlsx">Excel (.xlsx)</button><button class="btn" id="xCsv">CSV completo</button><button class="btn" id="xNum">CSV numérico (modelo)</button><button class="btn" id="xDic">Dicionário de variáveis</button><button class="btn" id="xJson" title="Cópia integral do projeto (base, variáveis, seleções, observações, parâmetros, histórico). Reimportável em Projetos.">Backup do projeto (.json)</button></p><p class="note">Os CSV usam “;” e UTF-8 com BOM (padrão do Excel em português). Confira a importação no programa de destino antes de depender do arquivo.</p></div>' +
      '<div class="card"><h3 style="margin-top:0">Documentos</h3><p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="xRelC">Relatório completo de avaliação</button><button class="btn" id="xRel">Relatório da pesquisa de mercado</button><button class="btn" id="xFic">Fichas individuais</button><button class="btn" id="xFot">Documentação fotográfica</button></p><p class="note">Abrem em nova janela, prontas para imprimir ou salvar em PDF (Ctrl+P). O relatório completo usa o modelo ajustado com as variáveis atuais.</p><div id="xRelR"></div></div><div class="card"><h3 style="margin-top:0">Fator de oferta (opcional)' + ajuda("fator_oferta") + '</h3><div class="grid2"><label class="f">Fator (ex.: 0,90)<input id="foV" inputmode="decimal" placeholder="vazio = não aplicar" value="' + esc((IE.P.fator_oferta && IE.P.fator_oferta.valor) || "") + '"></label><label class="f">Justificativa / fonte<input id="foJ" placeholder="ex.: elasticidade da oferta, conforme pesquisa local" value="' + esc((IE.P.fator_oferta && IE.P.fator_oferta.justificativa) || "") + '"></label></div><p class="note">Ofertas costumam ter margem de negociação. Se você tiver base para estimá-la, informe aqui: o relatório mostra o valor estimado e, separado, o valor ajustado pelo fator. O app não sugere um número.</p></div>');
    var dec = function () { return $("#xDec", v).value; };
    $("#xCsv", v).addEventListener("click", function () { baixa("amostras_" + IE.slug(P.nome) + ".csv", csvDe(tabelaAmostras(us, dec())), "text/csv;charset=utf-8"); });
    $("#xNum", v).addEventListener("click", function () { var ks = ["id", "valor_total", "area_privativa", "valor_unitario", "quartos", "suites", "banheiros", "vagas", "andar", "idade", "elevador", "piscina", "varanda", "vista_mar", "condominio", "iptu", "latitude", "longitude"].concat(P.variaveis.filter(function (x) { return x.origem !== "coleta"; }).map(function (x) { return x.campo; })); var d = dec(); baixa("amostras_numerico.csv", "﻿" + [ks.map(function (k) { return k === "id" ? "id" : IE.colDef(k).label; }).join(";")].concat(us.map(function (a) { return ks.map(function (k) { var x = k === "id" ? a.id : IE.valor(a, k); return x == null ? "" : (d === "," ? String(x).replace(".", ",") : x); }).join(";"); })).join("\n"), "text/csv;charset=utf-8"); });
    $("#xDic", v).addEventListener("click", function () { baixa("dicionario_variaveis.csv", dicionarioCSV(), "text/csv;charset=utf-8"); });
    $("#xJson", v).addEventListener("click", function () { IE.backup.gerar().then(function (t) { baixa("backup_" + IE.slug(P.nome) + ".json", t, "application/json"); }); });
    $("#xRelC", v).addEventListener("click", function () { relatorioCompleto($("#xRelR", v)); });
    function salvaFo() { var n = num($("#foV", v).value); IE.P.fator_oferta = n != null && n > 0 && n <= 1.5 ? { valor: n, justificativa: $("#foJ", v).value.trim() } : null; IE.salvar(); }
    $("#foV", v).addEventListener("change", salvaFo); $("#foJ", v).addEventListener("change", salvaFo);
    $("#xRel", v).addEventListener("click", relatorio); $("#xFic", v).addEventListener("click", function () { fichas(false); }); $("#xFot", v).addEventListener("click", function () { fichas(true); });
    $("#xXlsx", v).addEventListener("click", function () { var t = tabelaAmostras(us, "."), dic = [["Nome", "Nome técnico", "Tipo", "Papel", "Unidade", "Origem", "Transformação", "Descrição"]].concat(P.variaveis.map(function (x) { return [x.nome, x.tecnico, x.tipo, x.papel, x.unidade, x.origem, x.transformacao, x.descricao]; })), par = P.params_originais ? Object.keys(P.params_originais).map(function (k) { return [k, String(P.params_originais[k])]; }) : [["(sem coleta)", ""]];
      fetch("/api/exportar/xlsx", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ abas: [{ nome: "Amostras", cabecalho: t.cab, linhas: t.lin }, { nome: "Dicionário", cabecalho: dic[0], linhas: dic.slice(1) }, { nome: "Parâmetros", cabecalho: ["Parâmetro", "Valor"], linhas: par }] }) }).then(function (r) { if (!r.ok) throw new Error("Falha ao gerar o Excel."); return r.blob(); }).then(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "amostras_" + IE.slug(P.nome) + ".xlsx"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }).catch(function (e) { u.toast(e.message, true); }); });
  };
  IE.registrar("exportar", "Exportação", IE.mod.exportar);

  /* ================= Banco de dados imobiliário (local) ================= */
  IE.mod.banco = function (v) {
    var B = IE.banco.ler(), ks = Object.keys(B), P = IE.P, marc = {}, colF = "";
    function colecoes() { var c = {}; ks.forEach(function (k) { (B[k].colecoes || []).forEach(function (n) { c[n] = (c[n] || 0) + 1; }); }); return c; }
    var h = '<h2>Banco de dados imobiliário (neste navegador)</h2><p class="note">Todo anúncio que passa por um projeto é guardado aqui com a <b>data de referência</b> e o histórico de preços (uma linha por data/valor). Períodos distintos nunca são misturados em silêncio: cada registro mostra suas datas. O banco fica <b>no seu navegador</b> (você controla). Para guardar no <b>Google Drive</b>, baixe o backup e salve o arquivo na sua pasta do Drive; não há sincronização automática (exigiria autorizar uma conta Google, o que não foi implementado).</p>' +
      '<div class="card" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input type="search" id="bQ" placeholder="Buscar por cidade, bairro, texto…" style="border:1px solid var(--line-2);border-radius:7px;padding:5px 8px;min-width:220px;background:var(--surface)"><select id="bF"><option value="">Todas as finalidades</option><option value="VENDA">Venda</option><option value="LOCACAO">Locação</option></select><select id="bC"></select><input id="bQmin" inputmode="numeric" placeholder="quartos ≥" style="width:80px;border:1px solid var(--line-2);border-radius:7px;padding:5px;background:var(--surface)"><span class="chip info">' + ks.length + ' imóveis</span></div>' +
      '<div class="card" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn" id="bNovaCol">Criar coleção com os marcados</button><button class="btn" id="bAddCol">Adicionar marcados à coleção filtrada</button><button class="btn" id="bExpJ">Backup do banco (.json)</button><button class="btn" id="bExpC">Exportar lista (CSV)</button><label class="btn" style="cursor:pointer">Importar backup (.json)<input type="file" id="bImp" accept=".json,application/json" hidden></label><button class="btn" id="bReuse">Reaproveitar marcados no projeto</button></div><div id="bT"></div>';
    pagina(v, h);
    function selCol() { var c = colecoes(), n = Object.keys(c).sort(); $("#bC", v).innerHTML = '<option value="">Todas as coleções</option>' + n.map(function (x) { return "<option" + (x === colF ? " selected" : "") + ' value="' + esc(x) + '">' + esc(x) + " (" + c[x] + ")</option>"; }).join(""); }
    function filtrados() { var q = $("#bQ", v).value.trim().toLowerCase(), f = $("#bF", v).value, c = $("#bC", v).value, qm = u.parseNum($("#bQmin", v).value); return ks.filter(function (k) { var e = B[k]; if (f && e.finalidade !== f) return false; if (c && (e.colecoes || []).indexOf(c) < 0) return false; if (qm != null && !(num(e.quartos) >= qm)) return false; return !q || [e.cidade, e.bairro, e.titulo, e.fonte, e.tipo].join(" ").toLowerCase().indexOf(q) >= 0; }); }
    function lista() { var L = filtrados().slice(0, 300);
      $("#bT", v).innerHTML = '<div class="card" style="overflow:auto"><table class="t"><thead><tr><th></th><th>Imóvel</th><th>Local</th><th>Coleções</th><th class="n">Registros</th><th>Primeira data</th><th class="n">Primeiro preço</th><th>Última data</th><th class="n">Último preço</th><th class="n">Variação</th></tr></thead><tbody>' + L.map(function (k) { var e = B[k], a = e.hist[0], z = e.hist[e.hist.length - 1], var_ = a.v && z.v ? (z.v - a.v) / a.v * 100 : null; return '<tr><td><input type="checkbox" data-k="' + esc(k) + '"' + (marc[k] ? " checked" : "") + ' aria-label="Marcar"></td><td>' + (e.url ? '<a href="' + esc(e.url) + '" target="_blank" rel="noopener noreferrer">' + esc((e.titulo || e.url).slice(0, 48)) + "</a>" : esc((e.titulo || "").slice(0, 48))) + "</td><td>" + esc(e.bairro || "") + " · " + esc(e.cidade || "") + "/" + esc(e.uf || "") + "</td><td>" + esc((e.colecoes || []).join(", ")) + '</td><td class="n">' + e.hist.length + "</td><td>" + esc(a.d) + '</td><td class="n">' + (a.v ? nf0.format(a.v) : "–") + "</td><td>" + esc(z.d) + '</td><td class="n">' + (z.v ? nf0.format(z.v) : "–") + '</td><td class="n">' + (var_ == null ? "–" : (var_ > 0 ? "+" : "") + nf2.format(var_) + "%") + "</td></tr>"; }).join("") + "</tbody></table>" + (ks.length > 300 ? '<p class="note">Mostrando 300 de ' + ks.length + ".</p>" : "") + '<p class="note">Se o mesmo anúncio aparecer em datas diferentes, o histórico mostra a variação sem sobrescrever o dado antigo. “Atualizar anúncios” e detectar indisponibilidade exigem nova coleta (não há verificação automática por anúncio, para respeitar os limites das fontes).</p></div>'; }
    selCol(); lista(); ["bQ", "bF", "bQmin"].forEach(function (id) { $("#" + id, v).addEventListener("input", lista); }); $("#bC", v).addEventListener("change", function () { colF = this.value; lista(); });
    function marcados() { return Object.keys(marc).filter(function (k) { return marc[k]; }); }
    v.firstElementChild.addEventListener("change", function (ev) { var t = ev.target; if (t.matches("input[data-k]")) marc[t.dataset.k] = t.checked; });
    $("#bNovaCol", v).addEventListener("click", function () { var m = marcados(); if (!m.length) return u.toast("Marque imóveis na lista.", true); var n = prompt("Nome da coleção:"); if (!n || !n.trim()) return; n = n.trim(); m.forEach(function (k) { var c = B[k].colecoes = B[k].colecoes || []; if (c.indexOf(n) < 0) c.push(n); }); IE.banco.gravar(B); selCol(); lista(); u.toast("Coleção “" + n + "” com " + m.length + " imóveis"); });
    $("#bAddCol", v).addEventListener("click", function () { var m = marcados(), n = $("#bC", v).value; if (!n) return u.toast("Escolha uma coleção no filtro.", true); if (!m.length) return u.toast("Marque imóveis.", true); m.forEach(function (k) { var c = B[k].colecoes = B[k].colecoes || []; if (c.indexOf(n) < 0) c.push(n); }); IE.banco.gravar(B); selCol(); lista(); u.toast(m.length + " imóveis adicionados"); });
    $("#bExpJ", v).addEventListener("click", function () { baixa("banco_imobiliario_" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify({ tipo: "banco_ie", versao: 1, exportado: u.agora(), imoveis: B }), "application/json"); });
    $("#bExpC", v).addEventListener("click", function () { var q = function (x) { return '"' + String(x == null ? "" : x).replace(/"/g, '""') + '"'; }; var cab = ["Fonte", "Cidade", "UF", "Bairro", "Tipo", "Finalidade", "Quartos", "Vagas", "Coleções", "Link", "Data", "Preço (R$)", "Área (m²)"]; var lin = []; filtrados().forEach(function (k) { var e = B[k]; e.hist.forEach(function (x) { lin.push([e.fonte, e.cidade, e.uf, e.bairro, e.tipo, e.finalidade, e.quartos, e.vagas, (e.colecoes || []).join("|"), e.url, x.d, x.v, x.ar].map(q).join(";")); }); }); baixa("banco_lista.csv", "﻿" + [cab.map(q).join(";")].concat(lin).join("\n"), "text/csv;charset=utf-8"); });
    $("#bImp", v).addEventListener("change", function () { var f = this.files[0]; if (!f) return; f.text().then(function (t) { try { var j = JSON.parse(t); if (j.tipo !== "banco_ie" || !j.imoveis) throw new Error("Arquivo não é um backup do banco."); var n = 0, h2 = 0; Object.keys(j.imoveis).forEach(function (k) { var e = j.imoveis[k]; if (!B[k]) { B[k] = e; n++; } else { e.hist.forEach(function (x) { if (!B[k].hist.some(function (y) { return y.d === x.d && y.v === x.v && y.ar === x.ar; })) { B[k].hist.push(x); h2++; } }); B[k].hist.sort(function (a, b) { return a.d < b.d ? -1 : 1; }); (e.colecoes || []).forEach(function (c) { B[k].colecoes = B[k].colecoes || []; if (B[k].colecoes.indexOf(c) < 0) B[k].colecoes.push(c); }); } }); IE.banco.gravar(B); ks = Object.keys(B); u.toast(n + " imóveis novos e " + h2 + " registros de histórico mesclados (nada foi sobrescrito)."); IE.render(); } catch (e) { u.toast(e.message || "Arquivo inválido.", true); } }); });
    $("#bReuse", v).addEventListener("click", function () { if (!P) return u.toast("Abra um projeto antes.", true); var m = marcados(); if (!m.length) return u.toast("Marque imóveis.", true); var add = 0, dup = 0, lote = [];
      m.forEach(function (k) { var e = B[k]; if (e.url && P.amostras.some(function (a) { return a.url === e.url; })) { dup++; return; } var z = e.hist[e.hist.length - 1], id = P.amostras.reduce(function (mx, a) { return Math.max(mx, a.id || 0); }, 0) + 1;
        var a = IE.amostraDeRegistro({ id: id, fonte: e.fonte, data_coleta: z.d, natureza: "oferta", uf: e.uf, cidade: e.cidade, bairro: e.bairro, tipo: e.tipo, finalidade: e.finalidade, valor_total: z.v, area_privativa: z.ar, quartos: e.quartos, vagas: e.vagas, titulo: e.titulo, url: e.url, fotos: e.foto ? [e.foto] : [], alerta: "OK", fora_filtros: false, motivos: [] }); a.hist = [{ t: u.agora(), tipo: "reaproveitamento", nota: "Do banco local, dado de " + z.d }]; P.amostras.push(a); add++; });
      IE.commit([]); u.toast(add + " reaproveitadas" + (dup ? "; " + dup + " já estavam no projeto (não duplicadas)" : "") + ". A data original de cada dado foi preservada."); });
  };
  IE.registrar("banco", "Banco local", IE.mod.banco);

  /* ordem final dos módulos */
  var ordem = ["projetos", "avaliando", "pesquisa", "base", "variaveis", "exploratoria", "matriz", "modelo", "fatores", "geografia", "exportar", "banco", "ia"];
  IE.modulos.sort(function (a, b) { return ordem.indexOf(a.id) - ordem.indexOf(b.id); });
})(window.IE);
