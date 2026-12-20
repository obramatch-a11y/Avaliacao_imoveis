/* O banco anônimo permanece separado. Cada projeto contém sua própria base amostral. */
(function (IE) {
  "use strict";
  const url = "/auth/projetos", encoder = new TextEncoder();
  const timers = new Map(), issues = new Map(), bases = new Map(), hidden = new Set();
  let user, key, ready = false, stopped = false, queue = Promise.resolve(), message = "";
  const storage = id => "om.sync." + user.conta + "." + id;
  const path = id => url + "/" + encodeURIComponent(id);
  const same = (id,s) => !stopped && !hidden.has(id) && IEDB.proj(id) === s;
  function status(text) {
    message = text;
    const el = document.querySelector("#syncProjetos");
    if (!el) return;
    el.querySelector("output").textContent = text;
    el.querySelector("[data-recover]").hidden = !hidden.size;
    const list = el.querySelector("[data-erros]");
    list.replaceChildren();
    for (const [id, error] of issues) {
      const p = document.createElement("p");
      const item = IE.indice().find(x => x.id === id);
      p.textContent = (item?.nome || "Projeto") + " · " + error + " ";
      if (error === conflict) {
        const b = document.createElement("button");
        b.className = "btn"; b.textContent = "Manter as duas versões";
        b.onclick = () => {
          if (!confirm("Guardar as edições locais em uma cópia e carregar a versão da nuvem no projeto original?")) return;
          IE.flush();
          enqueue(() => reconcile(id, true));
        };
        p.append(b);
      }
      list.append(p);
    }
  }
  const conflict = "Edições diferentes neste dispositivo e na nuvem.";
  function finish() {
    status(issues.size ? "Há projetos pendentes. As cópias locais foram mantidas." :
      timers.size ? "Alterações pendentes…" : "Sincronização concluída às " + new Date().toLocaleTimeString("pt-BR"));
  }
  function enqueue(fn) {
    queue = queue.then(async () => {
      if (!ready || stopped) return;
      status("Sincronizando avaliações e amostras…");
      try { await fn(); finish(); }
      catch { status("Não foi possível sincronizar. Confira o login e a conexão e tente de novo."); }
    });
    return queue;
  }
  async function api(end, method="GET", body, version="") {
    const r = await fetch(end, {method, body, cache:"no-store", signal:AbortSignal.timeout(45000),
      headers:{"X-Conta":user.conta, "X-Versao":version}});
    if (!r.ok || stopped) throw Object.assign(Error(), {status:r.status});
    return r.json();
  }
  async function transform(data, stream) {
    const reader = new Blob([data]).stream().pipeThrough(stream).getReader();
    const chunks = [];
    let size = 0;
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 50000000) { await reader.cancel(); throw Error(); }
      chunks.push(value);
    }
    return new Blob(chunks).arrayBuffer();
  }
  const algorithm = (id,iv) => ({name:"AES-GCM",iv,additionalData:encoder.encode("avaliacao-v1/"+id)});
  async function encode(id, snapshot) {
    const zip = await transform(encoder.encode(snapshot),new CompressionStream("gzip"));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = new Uint8Array(await crypto.subtle.encrypt(algorithm(id,iv),key,zip));
    if (data.length+12 > 6000000) throw Object.assign(Error(),{status:413});
    let result = String.fromCharCode(...iv);
    for (let i=0;i<data.length;i+=16384) result += String.fromCharCode(...data.subarray(i,i+16384));
    return btoa(result);
  }
  async function decode(id,data) {
    const raw = Uint8Array.from(atob(data), c => c.charCodeAt(0));
    const zip = await crypto.subtle.decrypt(algorithm(id,raw.slice(0,12)),key,raw.slice(12));
    const text = new TextDecoder().decode(await transform(zip,new DecompressionStream("gzip")));
    if (text.length > IEDB.LIM.projeto_mb*1e6) throw Error();
    const p = JSON.parse(text,(k,v) => ["__proto__","constructor","prototype"].includes(k) ? undefined : v);
    if (p.id !== id || !Array.isArray(p.amostras) || p.amostras.length > IEDB.LIM.amostras ||
        !Array.isArray(p.historico_projeto) || typeof p.nome !== "string") throw Error();
    return p;
  }
  function note(id,versao,hash) {
    const info = {versao,hash};
    localStorage.setItem(storage(id),JSON.stringify(info));
    bases.set(id,info);
    issues.delete(id);
  }
  function failure(id,e) {
    issues.set(id, e.status === 409 ? conflict : e.status === 413 ?
      "Excede o limite da nuvem. Exporte um backup." : "Sincronização pendente. Tente novamente.");
  }
  async function upload(id) {
    const snapshot = IEDB.proj(id);
    if (!snapshot || !same(id,snapshot)) return;
    try {
      const base = bases.get(id);
      const hash = await IE.backup.sha(snapshot);
      if (hash === base?.hash) return;
      const coded = await encode(id,snapshot);
      if (!same(id,snapshot)) return;
      const r = await api(path(id),"PUT",coded,base?.versao || "");
      if (!hidden.has(id)) note(id,r.versao,hash);
    } catch (e) { failure(id,e); }
  }
  async function reconcile(id, keepBoth=false) {
    const prev = IEDB.proj(id);
    if (!same(id,prev)) return;
    try {
      const r = await api(path(id));
      const p = await decode(id,r.dados);
      const snapshot = JSON.stringify(p);
      const hash = await IE.backup.sha(snapshot);
      const localHash = prev && await IE.backup.sha(prev);
      if (!same(id,prev)) return;
      if (hash === localHash) return note(id,r.versao,hash);
      if (IE.P?.id === id && (IE.estSalvar === "salvando" || IE.estSalvar === "falha" ||
         document.activeElement?.matches("input,textarea,[contenteditable=true]"))) throw Error();
      if (prev && localHash !== bases.get(id)?.hash) {
        if (!keepBoth) return failure(id,{status:409});
        const copy = IE.duplicar(id);
        await IEDB.concluir();
        if (!copy || !IEDB.proj(copy) || !same(id,prev)) throw Error();
        await upload(copy);
        if (!bases.has(copy) || !same(id,prev)) throw Error();
      }
      if (IE.P?.id === id && IE.atual !== "projetos") {
        issues.set(id,"Há uma versão nova. Abra Projetos e sincronize para atualizar.");
        return;
      }
      await IEDB.receber(p,snapshot,prev);
      note(id,r.versao,hash);
      IE.banco.atualizar(p);
      if (IE.P?.id === id) IE.abrir(id);
      if (IE.atual === "projetos" || (!IE.P && document.querySelector(".project-list"))) IE.render();
    } catch (e) { failure(id,e); }
  }
  async function syncAll() {
    const {projetos} = await api(url);
    const seen = new Set();
    for (const {id,versao} of projetos) {
      if (stopped) return;
      if (hidden.has(id)) continue;
      seen.add(id);
      if (bases.get(id)?.versao !== versao || !IEDB.proj(id)) await reconcile(id);
      else { issues.delete(id); await upload(id); }
    }
    for (const {id} of IE.indice()) if (!seen.has(id) && !hidden.has(id)) await upload(id);
  }
  function refresh() {
    IE.flush();
    return enqueue(async () => { await IEDB.concluir(); await syncAll(); });
  }
  async function switchAccount() {
    if (stopped) return;
    stopped = true;
    document.body.inert = true;
    IE.flush();
    await IEDB.concluir();
    location.reload();
  }
  window.addEventListener("om-conta",switchAccount);
  window.addEventListener("storage", e => { if (e.key === "om-conta") switchAccount(); });
  window.addEventListener("focus", () => {
    if (ready && IE.atual === "projetos" && !timers.size && !document.activeElement?.matches("input,textarea")) refresh();
  });
  window.addEventListener("hashchange", e => {
    if (ready && new URL(e.oldURL).hash && location.hash === "#projetos") refresh();
  });
  window.addEventListener("online", () => { if (ready) refresh(); });
  IE.sync = {
    autenticado() { return !!user; },
    async acesso() {
      try {
        const r = await fetch(url+"/acesso",{method:"POST",cache:"no-store",signal:AbortSignal.timeout(9000)});
        if (r.status === 401) return;
        const login = await r.json();
        if (!/^[a-f0-9]{64}$/.test(login.conta) || !/^[a-f0-9]{64}$/.test(login.chave)) throw Error();
        user = {conta:login.conta,ativo:login.ativo};
        key = await crypto.subtle.importKey("raw",Uint8Array.from(login.chave.match(/../g),s=>parseInt(s,16)),
          "AES-GCM",false,["encrypt","decrypt"]);
        return user.conta;
      } catch {
        message = "Conta indisponível. Recarregue ao recuperar a conexão.";
        return user?.conta;
      }
    },
    iniciar() {
      if (!user) return;
      if (IEDB.modo !== "idb" || !user.ativo || !key) return status("Sincronização indisponível. Confira o armazenamento e a conta.");
      try {
        for (let i=0;i<localStorage.length;i++) {
          const k = localStorage.key(i);
          if (!k?.startsWith(storage(""))) continue;
          const id = k.slice(storage("").length), base = JSON.parse(localStorage.getItem(k));
          if (base.hidden) hidden.add(id);
          else bases.set(id,base);
        }
        ready = true;
        refresh();
      } catch { status("Não foi possível ler o histórico de sincronização."); }
    },
    agendar(id) {
      if (!ready || stopped) return;
      clearTimeout(timers.get(id));
      timers.set(id,setTimeout(() => {
        timers.delete(id);
        enqueue(() => upload(id));
      },1200));
      status("Salvo localmente. Sincronização pendente…");
    },
    ocultar(id) {
      if (!user) return;
      hidden.add(id);
      issues.delete(id);
      clearTimeout(timers.get(id));
      timers.delete(id);
      localStorage.setItem(storage(id),JSON.stringify({hidden:true}));
    },
    painel(v) {
      if (!user && !message) return;
      const panel = document.createElement("section");
      panel.className = "card";
      panel.id = "syncProjetos";
      panel.innerHTML = '<strong>Nuvem</strong> <output role="status"></output> ' +
        '<button class="btn" data-sync>Sincronizar agora</button> <button class="btn" data-recover hidden>Recuperar cópias da nuvem</button><div data-erros></div>';
      (v.querySelector(".project-list") || v.querySelector(".project-tools")).after(panel);
      panel.querySelector("[data-sync]").onclick = () => ready ? refresh() : location.reload();
      panel.querySelector("[data-recover]").onclick = () => {
        for (const id of hidden) { localStorage.removeItem(storage(id)); bases.delete(id); }
        hidden.clear();
        refresh();
      };
      status(message || "Abrindo a conta…");
    }
  };
})(window.IE);
