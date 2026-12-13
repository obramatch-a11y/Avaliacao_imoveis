/* Gráficos de apoio à decisão (tela e relatório). SVG puro, sem bibliotecas. As cores têm valor padrão, então funcionam fora do app (relatório impresso). */
(function () {
  "use strict";
  var IE = window.IE = window.IE || {};
  var nf0 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }), nf2 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var AZ = "var(--accent,#17357f)", LR = "#c2410c", VD = "#0b7c72", CZ = "var(--muted,#5b6678)", LN = "var(--line-2,#c9d1de)";

  IE.CSS_GRAF = "svg.g{width:100%;height:auto;display:block}svg.g text{font:11px system-ui,sans-serif;fill:#4a5568}svg.g .t{font-weight:700;fill:#1b2433;font-size:12px}.gfig{margin:8px 0 14px;break-inside:avoid}.gpair{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px}.gpair svg.g{max-width:420px;margin:0 auto}.gfig h3{margin:0 0 2px;font-size:13px}.gfig .cap{font-size:11px;color:#5b6678;margin:2px 0 0}" +
    ".gpills{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.gpill{border-radius:999px;padding:3px 10px;font:600 11px system-ui,sans-serif;border:1px solid #ccd3e0;background:#f3f5f9;color:#1b2433}.gpill.ok{background:#e3f5ee;border-color:#9ad6c0;color:#075e50}.gpill.me{background:#fff4dc;border-color:#f0cf85;color:#7a4a00}.gpill.ru{background:#fde8e1;border-color:#f1b09a;color:#9b2c0c}";

  function lar(max) { var el = document.querySelector("main") || document.querySelector(".gfig") || document.body, w = el && el.clientWidth ? el.clientWidth - 40 : 540; return Math.round(Math.max(300, Math.min(max || 560, w))); }
  function ensureCss() { if (document.getElementById("css-graf")) return; var s = document.createElement("style"); s.id = "css-graf"; s.textContent = IE.CSS_GRAF; document.head.appendChild(s); }
  if (document.head) ensureCss(); else document.addEventListener("DOMContentLoaded", ensureCss);

  // inversa da normal padrão (Acklam)
  function qnorm(p) {
    var a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00],
      b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01],
      c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00],
      d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00], q, r;
    if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - 0.02425) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  function fig(titulo, svg, legenda) { return '<div class="gfig"><h3>' + esc(titulo) + "</h3>" + svg + (legenda ? '<p class="cap">' + legenda + "</p>" : "") + "</div>"; }
  function eixoX(x0, x1, sx, y, n) { var s = '<line x1="' + sx(x0) + '" x2="' + sx(x1) + '" y1="' + y + '" y2="' + y + '" stroke="' + LN + '"/>'; for (var i = 0; i <= n; i++) { var v = x0 + (x1 - x0) * i / n; s += '<line x1="' + sx(v) + '" x2="' + sx(v) + '" y1="' + y + '" y2="' + (y + 3) + '" stroke="' + LN + '"/><text x="' + sx(v) + '" y="' + (y + 13) + '" text-anchor="middle">' + nf0.format(v) + "</text>"; } return s; }

  var G = IE.G = {
    qnorm: qnorm,

    /* Valor estimado frente às amostras: o gráfico que responde "a estimativa faz sentido?" */
    estimativa: function (valores, o, unidade) {
      var ys = valores.filter(function (v) { return isFinite(v); }); if (ys.length < 3 || !o || o.estimativa == null) return "";
      var arb = [0.85 * o.estimativa, 1.15 * o.estimativa], ic = o.ic || [o.estimativa, o.estimativa];
      var x0 = Math.min.apply(null, ys.concat([arb[0], ic[0]])), x1 = Math.max.apply(null, ys.concat([arb[1], ic[1]])), pad = (x1 - x0) * 0.04; x0 -= pad; x1 += pad;
      var W = lar(540), H = 150, L = 22, R = 34, sx = function (x) { return L + (x - x0) / (x1 - x0 || 1) * (W - L - R); }, s = "";
      s += '<rect x="' + sx(arb[0]) + '" y="26" width="' + (sx(arb[1]) - sx(arb[0])) + '" height="78" fill="' + AZ + '" opacity=".07"/>';
      s += '<rect x="' + sx(ic[0]) + '" y="26" width="' + Math.max(2, sx(ic[1]) - sx(ic[0])) + '" height="78" fill="' + VD + '" opacity=".22"/>';
      var ord = ys.slice().sort(function (a, b) { return a - b; });
      ord.forEach(function (v, i) { s += '<circle cx="' + sx(v) + '" cy="' + (38 + (i % 5) * 13) + '" r="3.2" fill="' + AZ + '" opacity=".75"><title>' + nf0.format(v) + "</title></circle>"; });
      s += '<line x1="' + sx(o.estimativa) + '" x2="' + sx(o.estimativa) + '" y1="20" y2="108" stroke="' + LR + '" stroke-width="2.2"/><text class="t" x="' + sx(o.estimativa) + '" y="14" text-anchor="middle" style="fill:' + LR + '">estimativa ' + nf0.format(o.estimativa) + "</text>";
      s += eixoX(x0, x1, sx, 108, 5) + '<text x="' + (W / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(unidade || "") + "</text>";
      return fig("A estimativa frente às amostras", '<svg class="g" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Estimativa e amostras">' + s + "</svg>",
        "Cada ponto azul é uma amostra. A faixa verde é o intervalo de confiança do valor médio; a faixa clara é o campo de arbítrio (±15%). Se a estimativa cai longe da nuvem de pontos, revise os dados do avaliando e o modelo.");
    },

    /* Observado × ajustado com a linha de igualdade */
    obsAjust: function (obs, infoFn, fmt, un) {
      fmt = fmt || function (v) { return nf0.format(v); };
      var P = obs.filter(function (o) { return isFinite(o.y) && isFinite(o.ajustado); }); if (P.length < 3) return "";
      var vs = P.map(function (o) { return o.y; }).concat(P.map(function (o) { return o.ajustado; })), a = Math.min.apply(null, vs), b = Math.max.apply(null, vs), p = (b - a) * 0.05; a -= p; b += p;
      var W = Math.min(380, lar()), H = W - 30, L = 58, B = 30, T = 12, R = 14, sx = function (x) { return L + (x - a) / (b - a || 1) * (W - L - R); }, sy = function (y) { return H - B - (y - a) / (b - a || 1) * (H - B - T); }, s = "";
      s += '<line x1="' + sx(a) + '" y1="' + sy(a) + '" x2="' + sx(b) + '" y2="' + sy(b) + '" stroke="' + VD + '" stroke-width="1.6" stroke-dasharray="5 4"/>';
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="' + LN + '"/><line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (H - B) + '" stroke="' + LN + '"/>';
      for (var i = 0; i <= 4; i++) { var v = a + (b - a) * i / 4; s += '<text x="' + (L - 4) + '" y="' + (sy(v) + 3) + '" text-anchor="end">' + fmt(v) + '</text><text x="' + sx(v) + '" y="' + (H - B + 13) + '" text-anchor="middle">' + (i % 2 === 0 ? fmt(v) : "") + "</text>"; }
      P.forEach(function (o) { var fl = Math.abs(o.padronizado) > 2; s += '<circle class="gpt" data-id="' + esc(o.id) + '" data-info="' + esc(infoFn ? infoFn(o.id) : "#" + o.id) + '" data-nota="' + esc(fl ? "resíduo padronizado " + nf2.format(o.padronizado) : "") + '" cx="' + sx(o.ajustado) + '" cy="' + sy(o.y) + '" r="' + (fl ? 4.2 : 3.2) + '" fill="' + (fl ? LR : AZ) + '" opacity=".8"><title>' + esc(infoFn ? infoFn(o.id) : "#" + o.id) + "</title></circle>"; if (fl) s += '<text x="' + (sx(o.ajustado) + 6) + '" y="' + (sy(o.y) - 5) + '" style="fill:' + LR + ';font-weight:600">#' + esc(o.id) + "</text>"; });
      s += '<text x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle">o que o modelo previu</text><text x="12" y="' + (H / 2) + '" transform="rotate(-90 12 ' + (H / 2) + ')" text-anchor="middle">valor real da amostra</text>';
      return fig("Observado × ajustado", '<svg class="g" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Observado contra ajustado">' + s + "</svg>",
        (un ? "Valores em " + esc(un) + ". " : "") + "Pontos sobre a linha tracejada são bem explicados pelo modelo. Pontos laranja (resíduo acima de 2) são os que o modelo mais erra. Toque num ponto para ver qual amostra é.");
    },

    /* Q-Q dos resíduos padronizados contra a normal */
    qq: function (obs) {
      var r = obs.map(function (o) { return o.padronizado; }).filter(isFinite).sort(function (a, b) { return a - b; }), n = r.length; if (n < 5) return "";
      var pts = r.map(function (v, i) { return [qnorm((i + 0.5) / n), v]; }), m = Math.max(3, Math.ceil(Math.max.apply(null, pts.map(function (p) { return Math.max(Math.abs(p[0]), Math.abs(p[1])); }))));
      var W = Math.min(380, lar()), H = 300, L = 40, B = 30, T = 12, R = 14, sx = function (x) { return L + (x + m) / (2 * m) * (W - L - R); }, sy = function (y) { return H - B - (y + m) / (2 * m) * (H - B - T); }, s = "";
      s += '<line x1="' + sx(-m) + '" y1="' + sy(-m) + '" x2="' + sx(m) + '" y2="' + sy(m) + '" stroke="' + VD + '" stroke-dasharray="5 4" stroke-width="1.6"/>';
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="' + LN + '"/><line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (H - B) + '" stroke="' + LN + '"/>';
      for (var k = -m; k <= m; k += 1) s += '<text x="' + (L - 4) + '" y="' + (sy(k) + 3) + '" text-anchor="end">' + k + '</text><text x="' + sx(k) + '" y="' + (H - B + 13) + '" text-anchor="middle">' + k + "</text>";
      pts.forEach(function (p) { s += '<circle cx="' + sx(p[0]) + '" cy="' + sy(p[1]) + '" r="3" fill="' + AZ + '" opacity=".75"/>'; });
      s += '<text x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle">quantis esperados (normal)</text>';
      return fig("Normalidade dos resíduos (Q-Q)", '<svg class="g" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Gráfico Q-Q">' + s + "</svg>",
        "Se os pontos acompanham a linha tracejada, os resíduos são aproximadamente normais. Pontas que se afastam indicam valores atípicos.");
    },

    /* Importância das variáveis: |t| com a linha do limite de 10% */
    importancia: function (nomes, t, p, gl) {
      var it = []; for (var i = 1; i < nomes.length; i++) if (isFinite(t[i])) it.push({ n: nomes[i], t: Math.abs(t[i]), p: p[i] }); if (!it.length) return "";
      it.sort(function (a, b) { return b.t - a.t; }); it = it.slice(0, 14);
      var mx = Math.max(2.5, it[0].t) * 1.08, W = lar(540), rh = 22, H = it.length * rh + 34, L = Math.min(150, Math.round(W * 0.36)), sx = function (x) { return L + x / mx * (W - L - 66); }, s = "";
      var lim = 1.645; // referência bicaudal de 10% para amostras grandes
      it.forEach(function (o, i) { var y = 10 + i * rh, cor = o.p <= 0.10 ? VD : o.p <= 0.30 ? "#d19a1c" : LR; s += '<text x="' + (L - 6) + '" y="' + (y + 11) + '" text-anchor="end">' + esc(String(o.n).slice(0, W < 400 ? 14 : 26)) + '</text><rect x="' + L + '" y="' + (y + 2) + '" width="' + Math.max(1, sx(o.t) - L) + '" height="13" rx="2" fill="' + cor + '" opacity=".85"/><text x="' + (sx(o.t) + 4) + '" y="' + (y + 12) + '">p ' + (o.p < 0.0001 ? "<0,0001" : nf2.format(o.p)) + "</text>"; });
      s += '<line x1="' + sx(lim) + '" x2="' + sx(lim) + '" y1="4" y2="' + (H - 24) + '" stroke="' + CZ + '" stroke-dasharray="3 3"/><text x="' + sx(lim) + '" y="' + (H - 12) + '" text-anchor="middle">limite ≈ 10%</text>';
      return fig("Importância de cada variável no modelo", '<svg class="g" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Importância das variáveis">' + s + "</svg>",
        "Barra = força da variável (|t|). Verde: significativa a 10% ou menos; amarelo: até 30%; laranja: fraca. A variável mais fraca é a primeira candidata a sair ou a ser trocada.");
    },

    /* Distância de Cook por amostra */
    cook: function (obs, n, p, infoFn) {
      var P = obs.filter(function (o) { return isFinite(o.cook); }); if (P.length < 5) return "";
      var lim = 4 / n, mx = Math.max(lim * 1.6, Math.max.apply(null, P.map(function (o) { return o.cook; }))), W = lar(520), H = 170, L = 38, B = 22, T = 12, R = 8, bw = (W - L - R) / P.length;
      var sy = function (y) { return H - B - y / mx * (H - B - T); }, s = "";
      P.forEach(function (o, i) { var f = o.cook > lim; s += '<rect x="' + (L + i * bw + 0.5) + '" y="' + sy(o.cook) + '" width="' + Math.max(1, bw - 1) + '" height="' + (H - B - sy(o.cook)) + '" fill="' + (f ? LR : AZ) + '" opacity=".8"><title>' + esc(infoFn ? infoFn(o.id) : "#" + o.id) + " · Cook " + nf2.format(o.cook) + "</title></rect>"; });
      var top = P.filter(function (o) { return o.cook > lim; }).sort(function (a, b) { return b.cook - a.cook; }).slice(0, 5);
      top.forEach(function (o) { var i = P.indexOf(o); s += '<text x="' + (L + i * bw + bw / 2) + '" y="' + (sy(o.cook) - 3) + '" text-anchor="middle" style="fill:' + LR + ';font-weight:600">#' + esc(o.id) + "</text>"; });
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + sy(lim) + '" y2="' + sy(lim) + '" stroke="' + LR + '" stroke-dasharray="4 3"/><text x="' + (W - R) + '" y="' + (sy(lim) - 3) + '" text-anchor="end">limite 4/n</text><line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="' + LN + '"/>';
      s += '<text x="' + (L - 4) + '" y="' + (T + 8) + '" text-anchor="end">' + nf2.format(mx) + '</text><text x="' + (L - 4) + '" y="' + (H - B) + '" text-anchor="end">0</text><text x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle">amostras</text>';
      return fig("Influência de cada amostra (distância de Cook)", '<svg class="g" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Distância de Cook">' + s + "</svg>",
        "Barras laranja passam do limite 4/n: são amostras que sozinhas puxam o modelo. Confira o anúncio antes de decidir retirar.");
    },

    /* Dispersão com reta de tendência e correlação */
    dispReta: function (pts, nx, ny) {
      var P = pts.filter(function (p) { return isFinite(p[0]) && isFinite(p[1]); }); if (P.length < 4) return "";
      var n = P.length, mx = P.reduce(function (a, p) { return a + p[0]; }, 0) / n, my = P.reduce(function (a, p) { return a + p[1]; }, 0) / n, sxx = 0, syy = 0, sxy = 0;
      P.forEach(function (p) { sxx += (p[0] - mx) * (p[0] - mx); syy += (p[1] - my) * (p[1] - my); sxy += (p[0] - mx) * (p[1] - my); }); if (!sxx || !syy) return "";
      var b = sxy / sxx, a0 = my - b * mx, r = sxy / Math.sqrt(sxx * syy), xs = P.map(function (p) { return p[0]; }), ys = P.map(function (p) { return p[1]; });
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), py = (y1 - y0) * 0.06; y0 -= py; y1 += py;
      var W = lar(440), H = 280, L = 52, B = 30, T = 12, R = 30, sx = function (x) { return L + (x - x0) / (x1 - x0 || 1) * (W - L - R); }, sy = function (y) { return H - B - (y - y0) / (y1 - y0 || 1) * (H - B - T); }, s = "";
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="' + LN + '"/><line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (H - B) + '" stroke="' + LN + '"/>';
      for (var i = 0; i <= 4; i++) { var vx = x0 + (x1 - x0) * i / 4, vy = y0 + (y1 - y0) * i / 4; s += '<text x="' + sx(vx) + '" y="' + (H - B + 13) + '" text-anchor="middle">' + nf0.format(vx) + '</text><text x="' + (L - 4) + '" y="' + (sy(vy) + 3) + '" text-anchor="end">' + nf0.format(vy) + "</text>"; }
      P.forEach(function (p) { s += '<circle class="gpt" data-id="' + esc(p[2]) + '" data-info="#' + esc(p[2]) + '" data-nota="" cx="' + sx(p[0]) + '" cy="' + sy(p[1]) + '" r="3.2" fill="' + AZ + '" opacity=".7"><title>#' + esc(p[2]) + "</title></circle>"; });
      s += '<line x1="' + sx(x0) + '" y1="' + sy(a0 + b * x0) + '" x2="' + sx(x1) + '" y2="' + sy(a0 + b * x1) + '" stroke="' + LR + '" stroke-width="2"/>';
      s += '<text x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle">' + esc(nx) + '</text><text x="12" y="' + (H / 2) + '" transform="rotate(-90 12 ' + (H / 2) + ')" text-anchor="middle">' + esc(ny) + "</text>";
      var forca = Math.abs(r) >= 0.7 ? "forte" : Math.abs(r) >= 0.4 ? "moderada" : "fraca";
      return fig(ny + " × " + nx, '<svg class="g" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Dispersão com reta de tendência">' + s + "</svg>",
        "Reta de tendência em laranja. Correlação de Pearson r = " + nf2.format(r) + " (" + forca + (r >= 0 ? ", positiva" : ", negativa") + "). Uma correlação fraca indica que esta variável, sozinha, explica pouco o preço.");
    },

    /* Mediana do preço por grupo (bairro), com a quantidade de amostras */
    porGrupo: function (grupos, un) {
      var G2 = grupos.filter(function (g) { return g[1].length >= 2; }).map(function (g) { var a = g[1].slice().sort(function (x, y) { return x - y; }), m = a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; return { n: g[0], c: a.length, m: m, lo: a[0], hi: a[a.length - 1] }; }).sort(function (a, b) { return b.m - a.m; }).slice(0, 12);
      if (G2.length < 2) return "";
      var mx = Math.max.apply(null, G2.map(function (g) { return g.hi; })) * 1.05, mn = Math.min(0, Math.min.apply(null, G2.map(function (g) { return g.lo; }))), W = lar(520), rh = 26, H = G2.length * rh + 30, L = Math.min(140, Math.round(lar(520) * 0.34)), sx = function (x) { return L + (x - mn) / (mx - mn || 1) * (W - L - 12); }, s = "";
      G2.forEach(function (g, i) { var y = 6 + i * rh; s += '<text x="' + (L - 6) + '" y="' + (y + 13) + '" text-anchor="end">' + esc(String(g.n).slice(0, 20)) + " (" + g.c + ')</text><line x1="' + sx(g.lo) + '" x2="' + sx(g.hi) + '" y1="' + (y + 9) + '" y2="' + (y + 9) + '" stroke="' + LN + '" stroke-width="3" stroke-linecap="round"/><circle cx="' + sx(g.m) + '" cy="' + (y + 9) + '" r="5" fill="' + AZ + '"><title>mediana ' + nf0.format(g.m) + "</title></circle><text x=\"" + (sx(g.hi) + 5) + '" y="' + (y + 12) + '">' + nf0.format(g.m) + "</text>"; });
      s += eixoX(mn, mx, sx, H - 20, 4) + '<text x="' + (W - 6) + '" y="' + (H - 2) + '" text-anchor="end">' + esc(un || "") + "</text>";
      return fig("Preço por grupo (mediana e faixa)", '<svg class="g" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Mediana por grupo">' + s + "</svg>",
        "O ponto é a mediana e o traço vai do menor ao maior valor do grupo. Grupos com poucas amostras são pouco confiáveis; os que se sobrepõem muito podem ser agrupados (códigos alocados).");
    },


    /* Composição do valor evolutivo: terreno, benfeitorias depreciadas e depreciação */
    composicao: function (r) {
      var partes = [["Terreno", r.terreno, AZ], ["Benfeitorias (reedição)", r.custo_reedicao_total, VD], ["Depreciação", r.depreciacao_total, "#d19a1c"]], tot = r.terreno + r.custo_novo_total;
      if (!(tot > 0)) return ""; var W = lar(540), H = 86, L = 8, sx = function (x) { return L + x / tot * (W - 2 * L); }, x = L, s = "";
      partes.forEach(function (p) { var w = sx(p[1]) - L; if (w < 0.5) return; s += '<rect x="' + x + '" y="22" width="' + w + '" height="26" fill="' + p[2] + '" opacity=".85"/><text x="' + (x + w / 2) + '" y="40" text-anchor="middle" style="fill:#fff;font-weight:600">' + (w > 60 ? nf0.format(p[1] / tot * 100) + "%" : "") + '</text><text x="' + x + '" y="64">' + esc(p[0]) + '</text><text x="' + x + '" y="76">' + nf0.format(p[1]) + "</text>"; x += w; });
      return fig("Como o valor se compõe (custo novo total + terreno)", '<svg class="g" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Composição do valor">' + s + "</svg>", "A depreciação é a parte do custo novo que já foi consumida; o restante entra no valor.");
    },

    /* Pares de valores (A × B) de métodos diferentes */
    metodos: function (rows) {
      var R2 = rows.filter(function (r) { return isFinite(r[1]) && isFinite(r[2]); }); if (!R2.length) return "";
      var mx = Math.max.apply(null, [].concat.apply([], R2.map(function (r) { return [r[1], r[2]]; }))) * 1.12, W = lar(540), rh = 44, H = R2.length * rh + 18, L = 12, sx = function (x) { return L + Math.max(0, x) / mx * (W - L - 90); }, s = "";
      R2.forEach(function (r, i) { var y = 8 + i * rh; s += '<text x="' + L + '" y="' + (y + 9) + '" class="t">' + esc(r[0]) + '</text><rect x="' + L + '" y="' + (y + 14) + '" width="' + Math.max(1, sx(r[1]) - L) + '" height="9" fill="' + AZ + '" opacity=".85"/><text x="' + (sx(r[1]) + 4) + '" y="' + (y + 22) + '">A ' + nf0.format(r[1]) + '</text><rect x="' + L + '" y="' + (y + 26) + '" width="' + Math.max(1, sx(r[2]) - L) + '" height="9" fill="' + VD + '" opacity=".85"/><text x="' + (sx(r[2]) + 4) + '" y="' + (y + 34) + '">B ' + nf0.format(r[2]) + "</text>"; });
      return fig("Valores lado a lado", '<svg class="g" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Comparação entre métodos">' + s + "</svg>", "Azul = A, verde = B, conforme a tabela acima.");
    },

    /* Painel de decisão: um semáforo por critério, em linguagem direta */
    painel: function (itens) {
      return '<div class="gpills">' + itens.map(function (i) { return '<span class="gpill ' + i.c + '" title="' + esc(i.t || "") + '">' + esc(i.n) + ": " + esc(i.v) + "</span>"; }).join("") + "</div>";
    }
  };

  // toque/clique em um ponto mostra quem é (qualquer gráfico com .gpt)
  document.addEventListener("click", function (e) {
    var c = e.target.closest && e.target.closest("circle.gpt"); if (!c) return;
    var box = c.closest(".card, .gfig"); box = box && (box.querySelector(".infoPt") || (box.parentNode && box.parentNode.querySelector(".infoPt")));
    if (!box) return; box.innerHTML = "<b>" + esc(c.dataset.info) + "</b>" + (c.dataset.nota ? " — " + esc(c.dataset.nota) : ""); box.style.display = "block";
  });
})();
