/* Histórico nacional do CUB (P02.e), guardado no navegador (IndexedDB).
   Regras:
   - A chave é UF + competência + projeto-padrão + classe do regime + fonte. Regimes diferentes nunca se misturam.
   - Nada é interpolado: mês ausente vira lacuna e a variação correspondente fica em branco.
   - Um registro com a mesma chave e valor ou SHA-256 diferente NÃO sobrescreve: volta como conflito para o engenheiro decidir.
   - Cada registro guarda origem (fonte, URL https, SHA-256 quando houver) e se foi conferido por humano. */
(function () {
  "use strict";
  const MES = /^20\d\d-(0[1-9]|1[0-2])$/;
  const UF = /^[A-Z]{2}$/;
  const PROJ = /^[A-Z0-9]{1,5}(-[BNA])?$/;

  // Classe do regime a partir do rótulo do boletim. "indefinido" nunca é comparado com as outras.
  function classeRegime(texto) {
    const t = String(texto || "")
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();
    if (/\bsem\s+desonera|\bnao\s+desonera|encargos\s+sociais\s+integrais/.test(t)) return "sem_desoneracao";
    if (/\bcom\s+desonera|\bdesonerad/.test(t)) return "com_desoneracao";
    return "indefinido";
  }
  const chave = (r) => [r.uf, r.mes, r.projeto, r.regime_classe, r.fonte].join("|");

  function registro(boletim, projeto, agora) {
    const e = (m) => {
      throw new Error(m);
    };
    const uf = String(boletim.uf || "").toUpperCase(),
      mes = String(boletim.mes || ""),
      valor = boletim.projetos?.[projeto];
    if (!UF.test(uf)) e("UF inválida.");
    if (!MES.test(mes)) e("Competência inválida (use AAAA-MM).");
    if (!PROJ.test(projeto || "")) e("Projeto-padrão inválido.");
    if (typeof valor !== "number" || !Number.isFinite(valor) || valor <= 0) e("O boletim não traz valor positivo para " + projeto + ".");
    if (!boletim.fonte) e("Informe a fonte do boletim.");
    if (!/^https:\/\//.test(boletim.url || "")) e("A URL de origem deve ser https.");
    const r = {
      uf, mes, projeto, valor,
      regime: String(boletim.regime || ""),
      regime_classe: classeRegime(boletim.regime),
      fonte: String(boletim.fonte),
      url: boletim.url,
      sha256: /^[0-9a-f]{64}$/i.test(boletim.sha256 || "") ? boletim.sha256.toLowerCase() : null,
      verificacao: String(boletim.verificacao || ""),
      conferido: false,
      salvo_em: agora || new Date().toISOString(),
    };
    r.chave = chave(r);
    return r;
  }

  const idx = (mes) => Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1;
  const pct = (a, b) => Math.round((a / b - 1) * 1e6) / 1e4; // 4 casas, em %

  // Série de uma só combinação UF + projeto + classe + fonte. Mistura de regimes ou fontes é recusada.
  function serie(registros) {
    const ch = new Set(registros.map((r) => [r.uf, r.projeto, r.regime_classe, r.fonte].join("|")));
    if (ch.size > 1) throw new Error("Série mistura UF, projeto, regime ou fonte diferentes.");
    const lista = registros.slice().sort((a, b) => a.mes.localeCompare(b.mes));
    const porMes = new Map(lista.map((r) => [idx(r.mes), r]));
    const pontos = lista.map((r) => {
      const ant = porMes.get(idx(r.mes) - 1),
        ano = porMes.get(idx(r.mes) - 12);
      return {
        mes: r.mes, valor: r.valor, conferido: r.conferido,
        mensal: ant ? pct(r.valor, ant.valor) : null,
        doze_meses: ano ? pct(r.valor, ano.valor) : null,
      };
    });
    const lacunas = [];
    for (let i = 1; i < lista.length; i++) {
      const faltam = idx(lista[i].mes) - idx(lista[i - 1].mes) - 1;
      if (faltam > 0) lacunas.push({ depois_de: lista[i - 1].mes, antes_de: lista[i].mes, meses_ausentes: faltam });
    }
    return { pontos, lacunas };
  }

  // Agrupa tudo o que está guardado em séries comparáveis.
  function series(registros) {
    const g = new Map();
    for (const r of registros) {
      const k = [r.uf, r.projeto, r.regime_classe, r.fonte].join("|");
      if (!g.has(k)) g.set(k, []);
      g.get(k).push(r);
    }
    return [...g.entries()]
      .map(([k, lista]) => ({ k, uf: lista[0].uf, projeto: lista[0].projeto, regime: lista[0].regime, regime_classe: lista[0].regime_classe, fonte: lista[0].fonte, ...serie(lista) }))
      .sort((a, b) => a.k.localeCompare(b.k));
  }

  // backend: { get(chave), put(registro), todos(), remover(chave) }, todas devolvendo Promise.
  function historico(backend) {
    return {
      async guardar(boletim, projeto, { substituir = false } = {}) {
        const novo = registro(boletim, projeto),
          antigo = await backend.get(novo.chave);
        if (antigo) {
          const igual = antigo.valor === novo.valor && (antigo.sha256 || null) === (novo.sha256 || null);
          if (igual) return { status: "ja_existia", registro: antigo };
          if (!substituir) return { status: "conflito", registro: antigo, novo };
          novo.substitui = { valor: antigo.valor, sha256: antigo.sha256, salvo_em: antigo.salvo_em };
        }
        await backend.put(novo);
        return { status: antigo ? "substituido" : "salvo", registro: novo };
      },
      async conferir(k, conferido) {
        const r = await backend.get(k);
        if (!r) throw new Error("Registro não encontrado.");
        r.conferido = !!conferido;
        await backend.put(r);
        return r;
      },
      remover: (k) => backend.remover(k),
      async series() {
        return series(await backend.todos());
      },
      async exportar() {
        return JSON.stringify({ tipo: "om-cub-historico", versao: 1, registros: await backend.todos() }, null, 1);
      },
      // Importa respeitando as mesmas regras: registros inválidos são rejeitados e conflitos não sobrescrevem.
      async importar(texto) {
        let j;
        try {
          j = JSON.parse(texto);
        } catch {
          throw new Error("Arquivo inválido.");
        }
        if (j?.tipo !== "om-cub-historico" || !Array.isArray(j.registros)) throw new Error("Não é um histórico do CUB.");
        const res = { salvos: 0, ja_existiam: 0, conflitos: 0, rejeitados: [] };
        for (const r of j.registros.slice(0, 20000)) {
          try {
            const out = await this.guardar({ ...r, projetos: { [r.projeto]: r.valor } }, r.projeto);
            if (out.status === "salvo") {
              if (r.conferido) await this.conferir(out.registro.chave, true);
              res.salvos++;
            } else if (out.status === "ja_existia") res.ja_existiam++;
            else res.conflitos++;
          } catch (err) {
            res.rejeitados.push(String(err.message).slice(0, 80));
          }
        }
        return res;
      },
    };
  }

  function backendMemoria() {
    const m = new Map();
    return {
      get: async (k) => (m.has(k) ? structuredClone(m.get(k)) : null),
      put: async (r) => void m.set(r.chave, structuredClone(r)),
      todos: async () => [...m.values()].map((r) => structuredClone(r)),
      remover: async (k) => void m.delete(k),
    };
  }

  function backendIndexedDB(idb) {
    const abrir = () =>
      new Promise((ok, no) => {
        const q = idb.open("om-cub-historico-v1", 1);
        q.onupgradeneeded = () => q.result.createObjectStore("registros", { keyPath: "chave" });
        q.onsuccess = () => ok(q.result);
        q.onerror = () => no(q.error);
      });
    const op = async (modo, fn) => {
      const db = await abrir();
      return new Promise((ok, no) => {
        const tx = db.transaction("registros", modo),
          q = fn(tx.objectStore("registros"));
        tx.oncomplete = () => (db.close(), ok(q?.result ?? null));
        tx.onerror = tx.onabort = () => (db.close(), no(tx.error || new Error("Falha ao gravar o histórico.")));
      });
    };
    return {
      get: (k) => op("readonly", (s) => s.get(k)),
      put: (r) => op("readwrite", (s) => s.put(r)),
      todos: () => op("readonly", (s) => s.getAll()).then((x) => x || []),
      remover: (k) => op("readwrite", (s) => s.delete(k)),
    };
  }

  const api = { classeRegime, registro, serie, series, historico, backendMemoria, backendIndexedDB };
  if (typeof module !== "undefined") module.exports = api;
  if (typeof window !== "undefined") window.cubHistorico = api;
})();
