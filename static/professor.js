(() => {
  "use strict";
  // Rótulos pela matriz canônica (static/curriculo.js). As chaves m01…m16b são estáveis e não mudam.
  const Curriculo = (typeof window !== "undefined" && window.Curriculo) || require("./curriculo.js");
  const titulos = {
    m01: "M01 · Data-base",
    m01b: "M01 · Variação entre duas datas",
    m02: "M02 · Amostra mínima",
    m02b: "M02 · Inventário de evidências",
    m03: "M03 · Pesquisa",
    m03b: "M03 · Desconto observado",
    m04: "M04 · Vistoria",
    m04b: "M04 · Área inacessível",
    m05: "M05 · Descritiva",
    m05b: "M05 · Dispersão relativa",
    m06: "M06 · Intervalos",
    m06b: "M06 · Erro padrão da média",
    m07: "M07 · Elasticidade",
    m07b: "M07 · Efeito marginal",
    m08: "M08 · Influência",
    m08b: "M08 · Erro fora da amostra",
    m09: "M09 · Fatores",
    m09b: "M09 · Homogeneização conjunta",
    m10: "M10 · Reedição",
    m10b: "M10 · Sensibilidade ao FC",
    m11: "M11 · Renda",
    m11b: "M11 · Vacância",
    m12: "M12 · Prioridades",
    m12b: "M12 · Extensão das manchas",
    m13: "M13 · Reparo",
    m13b: "M13 · Reparo localizado",
    m14: "M14 · Composições",
    m14b: "M14 · Consumo do insumo",
    m15: "M15 · Precisão",
    m15b: "M15 · Largura do intervalo",
    m16: "M16 · Integração",
    m16b: "M16 · Conciliação de custos",
  };
  const lessons = Object.fromEntries(
    Object.keys(titulos)
      .map((k, n) => [k, n, Curriculo.modulos.findIndex((m) => m.id === Curriculo.atividades[k])])
      .sort((a, b) => a[2] - b[2] || a[1] - b[1])
      .map(([k]) => [k, Curriculo.atividades[k] + " · " + titulos[k].replace(/^M\d\d · /, "")]),
  );
  const enc = new TextEncoder(),
    days = [1, 3, 7, 15, 30],
    day = 86400000;
  const binary = (bytes) => Array.from(bytes).join(","),
    bytes = (str) => Uint8Array.from(str.split(",").map(Number));
  const identity = async (name) =>
    "oma.prof.v1." +
    binary(
      new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          enc.encode(name.trim().normalize("NFC")),
        ),
      ),
    );
  async function keyFor(pass, id, salt) {
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(pass),
      "PBKDF2",
      false,
      ["deriveKey"],
    );
    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        iterations: 600000,
        salt: enc.encode(id + "|" + salt),
      },
      key,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
  }
  async function seal(key, salt, data) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      enc.encode(JSON.stringify(data)),
    );
    return JSON.stringify({
      v: 1,
      salt,
      iv: binary(iv),
      cipher: binary(new Uint8Array(cipher)),
    });
  }
  async function unseal(key, envelope) {
    const { iv, cipher } = JSON.parse(envelope);
    return JSON.parse(
      new TextDecoder().decode(
        await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: bytes(iv) },
          key,
          bytes(cipher),
        ),
      ),
    );
  }
  function decimal(text) {
    const s = String(text).trim();
    if (
      !/^\d+(?:[.,]\d+)?$/.test(s) ||
      !Number.isFinite(Number(s.replace(",", ".")))
    )
      throw Error("Use números positivos, sem separador de milhar.");
    return Number(s.replace(",", "."));
  }
  function respostaBR(input,id) {
    let s=String(input).trim().replace(/\u00a0/g," ");
    const percentual=/^(m15|m0[1-5]b|m12b)$/.test(id);
    const dinheiro=/^(m01|m03|m05|m06|m07|m09|m10|m11|m13|m14|m16|m06b|m07b|m08b|m10b|m11b|m13b|m15b|m16b)$/.test(id);
    if(percentual)s=s.replace(/\s*%$/,"");
    if(dinheiro)s=s.replace(/^R\$\s*/,"");
    if(/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)&&!/^[-+]?0\./.test(s))s=s.replaceAll(".","");
    if(!/^[+-]?\d+(?:[.,]\d+)?$/.test(s)||!Number.isFinite(Number(s.replace(",","."))))
      throw Error("Confira o sinal e a unidade. Use vírgula decimal e ponto para milhares.");
    return Number(s.replace(",","."));
  }
  function score(a, b, prior, at = Date.now(), intervals=days) {
    const grade = (a ? 7 : 0) + (b ? 3 : 0),
      pass = grade > 7 && b;
    const level =
      pass && prior?.pass
        ? Math.min(4, prior.level + (at >= prior.due ? 1 : 0))
        : 0;
    return {
      a,
      b,
      grade,
      pass,
      at,
      level,
      due:
        pass && prior?.pass && at < prior.due
          ? prior.due
          : at + intervals[level] * day,
    };
  }
  const fmt = (n) => n.toLocaleString("pt-BR", { maximumFractionDigits: 4 });
  const date = (at) => new Date(at).toLocaleDateString("pt-BR");
  function feedback(a, l) {
    if (!a) return "Ainda não há tentativa registrada nesta aula.";
    return (
      a.grade +
      "/10 · " +
      (a.pass
        ? "Critérios desta atividade demonstrados."
        : "Pratique outra vez. " +
          (!a.a ? l.remedy + " " : "") +
          (!a.b ? l.pitfall : "")) +
      " Revisão em " +
      date(a.due) +
      "."
    );
  }
  function reply(cmd, l, s, at = Date.now()) {
    const id = s.current,
      a = s.history.filter((x) => x.id === id),
      last = a.at(-1);
    const performance = Object.keys(lessons)
      .map((k) => {
        const h = s.history.filter((x) => x.id === k);
        return (
          lessons[k] +
          " · " +
          (h.length
            ? h.length +
              " tentativa(s), última nota " +
              h.at(-1).grade +
              "/10, revisão " +
              date(h.at(-1).due)
            : "sem tentativa")
        );
      })
      .join("\n");
    const review = Object.keys(lessons)
      .filter((k) => s.history.filter((x) => x.id === k).at(-1)?.due <= at)
      .map((k) => lessons[k]);
    const prior = last ? l.task(last.variant) : null;
    return (
      {
        "/explicar": l.simple + " " + l.theory[0],
        "/aprofundar": l.theory.slice(1).join("\n"),
        "/simplificar": l.simple,
        "/exemplo": l.example,
        "/excel": l.excel,
        "/formula": l.formula,
        "/demonstrar": l.example + " " + l.app,
        "/simular": l.caveat,
        "/interpretar": l.summary + " " + l.pitfall,
        "/diagnosticar": feedback(last, l),
        "/norma":
          "Nenhum enquadramento normativo é atribuído a este exercício. Confira as normas aplicáveis ao objeto. Referência didática · " +
          l.source,
        "/fonte": l.source + " · " + l.url,
        "/exercicio": l.guided,
        "/corrigir": prior
          ? "Sua resposta · "+(last.result??"sem registro")+" · "+(last.choice??"")+" "+(last.diagnostico||"")+" "+prior.steps +
            " Resultado · " +
            fmt(prior.result) +
            ". " +
            prior.right +
            " " +
            feedback(last, l)
          : feedback(null, l),
        "/revisar": l.summary + " " + l.remedy,
        "/prova": l.task(a.length).prompt,
        "/casopratico": l.context + " " + l.aim,
        "/laudo": l.report,
        "/orcamento":
          id === "m14"
            ? l.formula + " " + l.pitfall
            : "Selecione M14 para exercitar composição de custos sem alterar projetos reais.",
        "/continuar": last
          ? feedback(last, l) + " " + (last.pass ? l.report : l.guided)
          : l.aim,
        "/meudesempenho": performance,
        "/minhasduvidas": (s.duvidas || []).filter((x) => x.id === id).length
          ? "Suas dúvidas nesta aula: " + (s.duvidas || []).filter((x) => x.id === id).slice(-5).map((x) => "«" + x.pergunta + "» (" + date(x.at) + ")").join("; ") + ". Retome-as com /revisar."
          : "Nenhuma dúvida registrada nesta aula.",
        "/minhasdificuldades": a.length
          ? "Nesta aula, " +
            a.filter((x) => !x.a).length +
            " erro(s) de cálculo e " +
            a.filter((x) => !x.b).length +
            " erro(s) de interpretação em " +
            a.length +
            " tentativa(s)."
          : feedback(null, l),
        "/planodeestudos":
          (() => {
            const pendentes = Object.keys(lessons).filter((k) => {
              const h = s.history.filter((x) => x.id === k);
              return h.length && !h.at(-1).pass;
            });
            const novas = Object.keys(lessons).filter((k) => !s.history.some((x) => x.id === k));
            return (pendentes.length ? "Refaça (última nota abaixo do mínimo): " + pendentes.map((k) => lessons[k]).join(", ") + ". " : "") +
              (novas.length ? "Próxima aula nova: " + lessons[novas[0]] + ". " : "");
          })() +
          (review.length
            ? "Revisões vencidas · " + review.join(", ")
            : "Nenhuma revisão vencida.") +
          " " +
          (last?.pass
            ? "Justifique a aplicação no laudo. " + l.report
            : last
              ? "Retome o exemplo e faça a recuperação. " + l.remedy
              : l.aim),
      }[cmd] || "Escolha um comando do professor local."
    );
  }
  // Horas de planejamento, nunca créditos obtidos ou tempo comprovado.
  const percurso = [
    [20,1,"Termo de escopo","Separe preço pedido, data da oferta e data de referência. Redija o objetivo em uma frase.","Que mudança de mercado impediria atualizar o preço por um índice geral?"],
    [20,8,"Matriz de evidências","Conte apenas os registros efetivamente usados. Liste cada variável e a evidência que sustenta sua codificação.","Quais conclusões mudam se uma ficha incompleta sair da amostra?"],
    [25,1,"Pesquisa de mercado","Monte uma tabela de origem, data, natureza e área. Marque duplicatas e explique como verificaria uma venda.","Por que duas ofertas do mesmo imóvel não são duas vendas independentes?"],
    [20,2,"Ficha de vistoria","Desenhe o terreno e identifique áreas medidas, declaradas e inacessíveis. Vincule cada ressalva à sua fonte.","O que a visita deixou sem confirmação?"],
    [25,1,"Análise exploratória","Calcule mediana e média dos preços unitários. Ordene os dados e discuta o efeito de uma oferta extrema.","Qual evidência justificaria retirar o extremo?"],
    [35,8,"Memória de inferência","Monte um exemplo em Excel com as funções de média e desvio amostral. Separe erro padrão, margem e intervalo.","A faixa estimada para a média serve para prever uma venda individual?"],
    [40,7,"Especificação da regressão","Para pesquisar o preço de venda das unidades, proponha duas regressoras, indique unidades e sinais esperados e descreva um mecanismo de confundimento.","Em que ponto do mercado você interpretaria a elasticidade?"],
    [30,8,"Diagnóstico do ajuste","Reconstitua as exclusões. Planeje a validação por grupos e compare o erro de previsão com uma referência simples.","Que vazamento ocorreria ao separar anúncios repetidos entre treino e validação?"],
    [30,1,"Parecer comparativo","Justifique a fonte e a validade dos fatores. Mostre a sequência dos ajustes e teste retirar um fator por vez.","Como você reconheceria a dupla correção de uma característica?"],
    [25,3,"Memória do evolutivo","Separe terreno, custo novo, depreciação e comercialização. Refaça o cenário alterando somente o fator de comercialização.","Que pesquisa de mercado sustentaria o fator escolhido?"],
    [20,6,"Fluxo de renda e viabilidade","Uniformize os períodos e separe vacância de despesa. Compare com a lógica de receita e custo do caso 7.","O que muda se a renda anual cair enquanto a taxa permanece constante?"],
    [35,4,"Mapa de manifestações","Delimite as manchas, desconte sobreposições e proponha duas hipóteses concorrentes. Descreva como distingui-las.","Que evidência falta para passar de observação a diagnóstico?"],
    [20,5,"Resposta a quesitos","Defina o objeto da inspeção, a extensão observada e as limitações. Escreva uma resposta verificável com referência à ficha.","O que exigiria uma investigação complementar?"],
    [30,5,"Orçamento rastreável","Monte uma memória de quantidades por superfície. Vincule unidade, fonte, competência e regime. Separe custos diretos e BDI.","Como a ausência de um preço altera a interpretação do total?"],
    [20,9,"Revisão do laudo","Concilie área documental e medida. Registre a premissa adotada e liste requisitos pendentes antes da emissão.","Que conclusão ficaria comprometida se a ampliação não fosse regularizável?"],
    [25,10,"Defesa técnica","Apresente o cálculo, exponha as limitações e reconcilie reparo e depreciação. Defenda sua opção e uma alternativa.","Qual nova evidência faria você revisar o parecer?"]
  ];
  function percursoAluno(history, now=Date.now()) {
    const ids = Object.keys(lessons);
    const last = new Map();
    for (const h of history) if (Object.hasOwn(lessons,h.id)) last.set(h.id,h);
    const all = [...last.values()];
    const retry = all.filter(x=>!x.pass).sort((a,b)=>a.at-b.at)[0];
    const due = all.filter(x=>x.pass && x.due<=now).sort((a,b)=>a.due-b.due)[0];
    const fresh = ids.find(id=>!last.has(id));
    const id = retry?.id || due?.id || fresh || null;
    return {id, reason:retry?"Recuperação":due?"Revisão vencida":fresh?"Próxima aula":"Revisões em dia",
      passed:all.filter(x=>x.pass).length};
  }
  function foco(history,id) {
    const recent=history.filter(x=>x.id===id).slice(-3);
    if(!recent.length) return "Introduza o conceito e resolva um exemplo antes da prática.";
    if(recent.at(-1).pass) return "Proponha uma variação e peça uma defesa da decisão técnica.";
    const a=recent.filter(x=>!x.a).length, b=recent.filter(x=>!x.b).length;
    return a>b ? "Retome o cálculo passo a passo, conferindo unidades e a fórmula no Excel." :
      b>a ? "Priorize a interpretação. Contraste duas decisões e peça a justificativa." :
      "Combine a revisão do cálculo com a explicação do significado do resultado.";
  }
  // Sem identidade, notas livres, perguntas ou respostas do participante.
  function pilot(state) {
    return percurso.map(([hours,caseNo,title],i)=>{
      const code="m"+String(i+1).padStart(2,"0");
      const lessons=[code,code+"b"].map(id=>{
        const attempts=state.history.filter(x=>x.id===id);
        const first=attempts.findIndex(x=>x.pass);
        return {aula:id,tempoSalvoMs:state.tempos?.[id]||0,tentativas:attempts.length,
          primeiraAprovacao:first<0?null:first+1,ultimaAprovada:attempts.at(-1)?.pass??null,
          errosCalculo:attempts.filter(x=>x.a===false).length,
          errosInterpretacao:attempts.filter(x=>x.b===false).length};
      });
      return {modulo:code,titulo:title,casoProposto:caseNo,horasPlanejadas:hours,aulas:lessons};
    });
  }
  if (typeof window === "undefined") {
    module.exports = { pilot, percurso, percursoAluno, foco, identity, keyFor, seal, unseal, score, reply, decimal, respostaBR };
    return;
  }
  const e = window.IE.u.esc;
  const commands =
    "explicar aprofundar simplificar exemplo excel formula demonstrar simular interpretar diagnosticar norma fonte exercicio corrigir revisar prova casopratico laudo orcamento continuar meudesempenho minhasdificuldades minhasduvidas planodeestudos".split(
      " ",
    );
  function trocaConta() {
    document.querySelectorAll(".omprof").forEach(mount);
  }
  window.addEventListener("om-conta", trocaConta);
  window.addEventListener("storage", ev => {
    if (ev.key === "om-conta") trocaConta();
  });
  window.addEventListener("online", () => {
    document.querySelectorAll(".omprof [data-refresh]").forEach(btn => btn.dispatchEvent(new Event("reconnect")));
  });
  window.professor = function (root) {
    const section = document.createElement("section");
    section.className = "omprof";
    root.append(section);
    mount(section);
  };
  function mount(section) {
    const host = document.createElement("div");
    section.replaceChildren(host);
    const q = (sel) => host.querySelector(sel);
    let id, key, salt, state, record;
    function alert(message) {
      q("[role=alert]").textContent = message;
    }
    let cloud;
    function showSync(c, text) {
      c.message = text;
      if (cloud !== c || !host.isConnected) return;
      const out = q("[data-sync]");
      if (!out) return;
      out.textContent = text;
      q("[data-local]").hidden = !c.conflict;
      q("[data-refresh]").textContent = c.conflict ? "Usar versão da nuvem" : "Sincronizar agora";
    }
    async function requestSync(c, body) {
      const response = await fetch("/auth/professor/caderno", {
        method:body ? "PUT" : "GET", cache:"no-store",
        headers:{"X-Caderno":c.user.id, "Content-Type":"application/json"},
        body:body && JSON.stringify(body), signal:AbortSignal.timeout(18000)
      });
      if (!response.ok) throw Object.assign(Error(), {status:response.status});
      return response.json();
    }
    function syncError(c, err) {
      const message = {
        401:"Entre novamente com Google.",
        403:"Conta alterada. Reabra a Academia.",
        409:"Outro dispositivo salvou antes. Sincronize para comparar as versões.",
        413:"Caderno grande demais para a nuvem. Exporte uma cópia."
      }[err.status] || "Quando a conexão voltar, tente sincronizar novamente.";
      showSync(c, "Salvo apenas neste navegador. " + message);
    }
    function markSynced(c, remote) {
      c.version = remote.versao;
      c.conflict = false;
      localStorage.setItem(c.id+".base", JSON.parse(remote.registro).iv);
      showSync(c, "Sincronizado com sua conta Google.");
    }
    function push(c) {
      if (!c || c.conflict || c.sending || c.version == null) return;
      c.sending = (async () => {
        try {
          while (cloud === c && localStorage.getItem(c.id) === record) {
            const current = record;
            showSync(c, "Sincronizando…");
            const remote = await requestSync(c, {versao:c.version, registro:current});
            if (cloud !== c) return;
            markSynced(c, remote);
            if (record === current) return;
          }
        } catch (err) {
          if (err.status === 409) c.version = null;
          syncError(c, err);
        } finally { c.sending = null; }
      })();
      return c.sending;
    }
    async function sync(c, choice) {
      if (cloud !== c || !host.isConnected) return;
      const prev = record;
      try {
        if (c.sending) await c.sending;
        const remote = await requestSync(c);
        if (cloud !== c || !host.isConnected || prev !== record) return;
        if (localStorage.getItem(id) !== record) {
          showSync(c, "Outra aba alterou o caderno. Reabra a Academia.");
          return;
        }
        if (remote.registro === record) return markSynced(c, remote);
        const base = localStorage.getItem(id+".base");
        const localIV = JSON.parse(record).iv;
        const remoteIV = remote.registro && JSON.parse(remote.registro).iv;
        const empty = state.current === "m01" && !state.history.length && !state.log.length &&
          !state.duvidas?.length && !state.oficinaV7 && !state.revisoesV7 && !Object.values(state.pratica||{}).some(Boolean) && !Object.keys(state.notes).length &&
          !Object.keys(state.profile).length && !Object.keys(state.tempos || {}).length;
        const changedBoth = remote.registro && base !== remoteIV && base !== localIV && !(empty && !base);
        if (changedBoth && (!choice || remote.versao !== c.seen)) {
          c.seen = remote.versao;
          c.conflict = true;
          showSync(c, "Há duas versões. A nuvem foi atualizada em " +
            new Date(c.seen).toLocaleString("pt-BR") + ". Exporte o caderno local antes de escolher qual manter.");
          return;
        }
        if (changedBoth && !confirm(choice === "local" ?
          "Substituir a cópia da nuvem pela deste navegador?" :
          "Substituir a cópia deste navegador pela da nuvem?")) return;
        if (remote.registro && (changedBoth ? choice === "remote" : base !== remoteIV)) {
          const nextSalt = JSON.parse(remote.registro).salt;
          const nextKey = await keyFor(c.user.chave, id, nextSalt);
          const next = await unseal(nextKey, remote.registro);
          if (!Object.hasOwn(lessons,next.current) || !Array.isArray(next.history)) throw Error();
          if (!host.isConnected || cloud !== c || prev !== localStorage.getItem(id)) return;
          localStorage.setItem(id, remote.registro);
          state = next;
          key = nextKey;
          salt = nextSalt;
          record = remote.registro;
          markSynced(c, remote);
          return;
        }
        c.conflict = false;
        c.version = remote.versao;
        await push(c);
      } catch (err) { syncError(c, err); }
    }
    function lock() {
      cloud = null;
      id = key = salt = record = state = null;
      host.innerHTML = `
        <nav class="atalhos-professor"><strong>Professor ObraMatch</strong><a href="/static/professor.html">Abrir aulas práticas do Professor</a><a href="/static/estudo.html#decidir">Treinar decisões e gráficos</a><a href="/static/competencias.html">Prática de competências</a><a href="/static/professor.html#experimentos">Abrir ${window.OFICINA_V7_N?'os '+window.OFICINA_V7_N+' experimentos':'os experimentos'}</a></nav>
        <div class="study-banner"><p>Etapa 1 de 4 · Fundamentos e vistoria</p><strong>01 · Data-base</strong><p>Abra seu caderno para começar ou recuperar o progresso nas 32 aulas.</p></div>
        <p data-login-dica>Para sincronizar entre aparelhos, entre com Google pelo botão “Fazer login” no topo da página. Sem login, crie um caderno local abaixo.</p>
        <button data-google>Continuar com a conta conectada</button>
        <p role="alert"></p>
        <details open><summary>Estudar neste navegador sem Google</summary>
        <p>Use a frase original para abrir um caderno antigo. Não há recuperação da frase.</p>
        <form><label>Identificador pessoal<input name="student" required maxlength="64" autocomplete="off"></label>
        <label>Frase secreta (mínimo 12 caracteres)<input name="secret" type="password" minlength="12" required autocomplete="off"></label>
        <button>Abrir caderno</button><button value="new">Criar caderno</button></form></details>`;
      q("[data-google]").onclick = automatic;
      const form = q("form");
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        if (host.inert) return;
        host.inert = true;
        try {
          if (!crypto.subtle)
            throw Error("Use HTTPS ou localhost para abrir a memória cifrada.");
          const { student, secret } = Object.fromEntries(new FormData(form));
          if (!student.trim() || secret.trim().length < 12)
            throw Error("Confira identificador e frase secreta.");
          id = await identity(student);
          record = localStorage.getItem(id);
          const create = ev.submitter?.value === "new";
          if (create && record)
            throw Error(
              "O identificador já existe. Abra o caderno ou escolha outro nome.",
            );
          if (!create && !record) throw Error("Caderno local não encontrado.");
          salt = create
            ? binary(crypto.getRandomValues(new Uint8Array(16)))
            : JSON.parse(record).salt;
          key = await keyFor(secret, id, salt);
          try {
            state = create
              ? {
                  student: student.trim(),
                  history: [],
                  notes: {},
                  profile: {},
                  log: [],
                  current: "m01",
                }
              : await unseal(key, record);
          } catch {
            throw Error("Confira a frase secreta ou a integridade do caderno.");
          }
          if (create) await save();
          await draw();
        } catch (err) {
          alert(err.message);
        } finally {
          host.inert = false;
        }
      };
    }
    async function automatic() {
      host.inert = true;
      host.innerHTML = '<p role="status">Abrindo seu caderno…</p>';
      try {
        const response = await fetch("/auth/professor", {
          method:"POST", cache:"no-store", signal:AbortSignal.timeout(8000)
        });
        if (response.status === 401) {
          lock();
          q("[data-google]").hidden = true;
          fetch("/auth/config").then(r => r.json()).then(c => {
            const d = q("[data-login-dica]");
            if (d && !c.login) d.textContent = "O login com Google não está disponível agora. Crie ou abra um caderno local abaixo.";
          }).catch(() => {});
          return;
        }
        if (!response.ok) throw Error();
        const user = await response.json();
        if (![user.id,user.chave].every(v => /^[a-f0-9]{64}$/.test(v))) throw Error();
        id = "oma.prof.google.v1." + user.id;
        record = localStorage.getItem(id);
        salt = record === null ? binary(crypto.getRandomValues(new Uint8Array(16))) : JSON.parse(record).salt;
        key = await keyFor(user.chave, id, salt);
        state = record === null
          ? {student:user.nome, history:[], notes:{}, profile:{}, log:[], current:"m01"}
          : await unseal(key, record);
        if (!host.isConnected) return;
        if (record === null) await save();
        cloud = {user, id, message:"Sincronizando…"};
        await sync(cloud);
        await draw();
      } catch {
        lock();
        alert("Não foi possível abrir o caderno Google. Confira a conexão e tente novamente. Os dados anteriores foram preservados.");
      } finally {
        host.inert = false;
      }
    }
    async function save() {
      if (!host.isConnected) throw Error("Caderno fechado.");
      const next = await seal(key, salt, state);
      if (!host.isConnected || localStorage.getItem(id) !== record)
        throw Error("Outra aba alterou este caderno. Feche e abra novamente.");
      localStorage.setItem(id, next);
      record = next;
      if (cloud && cloud.version == null && !cloud.conflict)
        showSync(cloud, "Salvo neste navegador. Sincronização pendente.");
      push(cloud);
    }
    async function draw() {
      const current = state.current;
      if (!Object.hasOwn(lessons,current)) throw Error("Aula desconhecida.");
      const l = current.endsWith("b")
        ? (await import("./licoes-v5/aplicacoes.mjs")).aplicacao(Number(current.slice(1,3)))
        : (await import("./licoes-v5/" + current + ".mjs")).lesson;
      const attempts = state.history.filter((x) => x.id === current),
        last = attempts.at(-1);
      const variant = attempts.length,
        task = l.task(variant),
        choices = [...task.wrong];
      choices.splice(
        (variant + Object.keys(lessons).indexOf(current) + 1) % 3,
        0,
        task.right,
      );
      host.innerHTML =
        "<h2>ObraMatch Professor · " +
        e(state.student) +
        '</h2><p>Simulação educacional · curso livre. Use dados fictícios nas atividades.</p><p role="alert"></p><button data-action="close">Fechar caderno</button><label>Aula<select class="switch">' +
        Object.entries(lessons)
          .map(
            ([k, v]) =>
              '<option value="' +
              k +
              '" ' +
              (k === current ? "selected" : "") +
              ">" +
              v +
              "</option>",
          )
          .join("") +
        "</select></label>" +
        "<article><small>1 · Entenda a aula</small><h2>" +
        e(l.title) +
        "</h2><p>" +
        e(l.aim) +
        "</p><p>" +
        e(l.context) +
        "</p><strong>" +
        e(l.simple) +
        "</strong>" +
        l.theory.map((t) => "<p>" + e(t) + "</p>").join("") +
        "<aside>" +
        e(l.formula) +
        "</aside><h3>Exemplo resolvido</h3><p>" +
        e(l.example) +
        "</p><p>" +
        e(l.excel) +
        "</p><p>" +
        e(l.app) +
        '</p><a rel="noopener noreferrer" target="_blank" href="' +
        e(l.url) +
        '">' +
        e(l.source) +
        "</a></article>" +
        "<h3>2 · Treine sem nota</h3><p>Altere os valores e recalcule o exemplo. A nota vem na próxima etapa.</p><p>" +
        e(l.guided) +
        '</p><form class="lab">' +
        l.parameters
          .map(
            ([k, v], i) =>
              "<label>" +
              e(k) +
              '<input required name="p' +
              i +
              '" inputmode="decimal" value="' +
              String(v).replace(".", ",") +
              '"></label>',
          )
          .join("") +
        '<button>Recalcular cenário</button><output class="wide"></output></form><p>' +
        e(l.caveat) +
        "</p><p>Erro frequente · " +
        e(l.pitfall) +
        "</p><p>Aplicação no laudo · " +
        e(l.report) +
        "</p><aside>" +
        e(l.summary) +
        "</aside>" +
        "<h3>3 · Prática independente · vale nota</h3><p>Responda à conta (7 pontos), escolha a interpretação (3 pontos) e justifique. Para passar, acerte as duas partes. A justificativa é obrigatória e fica para revisão humana.</p>" +
        '<div class="correction" role="status" tabindex="-1">' +
        e(last ? reply("/corrigir", l, state) : feedback(null, l)) +
        "</div>" +
        '<form class="exam"><label class="wide">' +
        e(task.prompt) +
        ' Use vírgula para decimais. Arredonde a duas casas ou informe mais dígitos.<input name="result" inputmode="decimal" required></label><fieldset class="wide"><legend>' +
        e((current.endsWith("b")?l.context+" ":"")+task.critical) +
        "</legend>" +
        choices
          .map(
            (x, i) =>
              '<label><input required type="radio" name="choice" value="' +
              i +
              '"> ' +
              e(x) +
              "</label>",
          )
          .join("") +
        '</fieldset><label class="wide">'+e(window.AvaliacaoPratica?.perguntaDeCampo?.(current)||"Como você explicaria a decisão ao revisor? Cite um dado desta ficha.")+'<textarea rows="4" placeholder="Escreva como responderia ao colega que vai conferir sua conta." name="reason" required maxlength="1500"></textarea></label><button>Corrigir e ver minha nota</button></form>' +
        '<h3>Ajuda e comandos opcionais</h3><p>Use /corrigir para enviar sua resposta ou rever a nota. Use /continuar para ir à avaliação ou avançar após a aprovação.</p><form class="ask"><label>Comando<input name="command" list="omprof-commands" value="/continuar" autocomplete="off"></label><datalist id="omprof-commands">' +
        commands.map((c) => '<option value="/' + c + '"></option>').join("") +
        '</datalist><button>Consultar</button><output class="wide"></output></form><details><summary>Comandos disponíveis</summary>' +
        commands
          .map((c) => '<button data-command="/' + c + '">/' + c + "</button>")
          .join(" ") +
        "</details>" +
        '<details><summary>Perguntar ao Professor IA</summary><p>Requer login e IA ativa. Ao enviar, o provedor recebe sua pergunta e o conteúdo desta aula. Não inclua nomes, endereços ou dados do cliente. O provedor também recebe uma orientação de estudo calculada localmente, sem suas notas ou tentativas. O caderno Google é sincronizado com a nuvem de forma cifrada. Cadernos por frase ficam neste navegador.</p>' +
        '<form class="tutor"><label class="wide">Qual é sua dúvida?<textarea required maxlength="600" name="duvida" placeholder="Como confiro esse cálculo no Excel?"></textarea></label><button>Enviar pergunta à IA</button><output class="wide" aria-live="polite"></output></form></details>' +
        '<details><summary>Meu caderno e minhas revisões</summary><p class="progress">' +
        e(reply("/meudesempenho", l, state)) +
        '</p><form class="notes">' +
        Object.entries({
          training: "Formação",
          goal: "Objetivo",
          preference: "Preferência didática",
        })
          .map(
            ([k, v]) =>
              "<label>" +
              v +
              '<input name="' +
              k +
              '" maxlength="300" value="' +
              e(state.profile[k]) +
              '"></label>',
          )
          .join("") +
        '<label class="wide">Anotações desta aula<textarea name="note" maxlength="5000">' +
        e(state.notes[current]) +
        "</textarea></label><button>Salvar anotações</button><output></output></form>" +
        "<h3>Histórico de atividades</h3>" +
        state.history
          .map(
            (x) =>
              "<p>" +
              e(lessons[x.id]) +
              " · " +
              date(x.at) +
              " · " +
              x.grade +
              "/10 · " +
              e(x.reason) +
              "</p>",
          )
          .join("") +
        "<p>Consultas recentes · " +
        e(state.log.map((x) => x.id + " " + x.cmd).join(", ")) +
        '</p><button data-action="export">Exportar memória sem cifra</button> <button data-action="delete">Excluir caderno</button></details>';
      /* Excel em passo a passo e avaliação prática de fixação (6 questões). Falhas aqui não afetam o resto da aula. */
      try {
        const xp = window.ExcelPassos, dados = l.excelPassos || (window.ExcelProfessor || {})[current];
        const ex = Array.from(host.querySelectorAll("article p")).find((p) => p.textContent === l.excel);
        if (xp && dados && ex) {
          const bloco=xp.bloco(dados);
          for(const [txt,resolvida] of [["Baixar planilha inicial (.xlsx)",false],["Baixar planilha resolvida (.xlsx)",true]]){
            const p=document.createElement("p"),a=document.createElement("a");
            a.textContent=txt;a.href="/api/academia/professor/"+current+"/planilha?resolvida="+resolvida;p.append(a);bloco.append(p);
          }
          ex.after(bloco);
        }
      } catch {}
      const AP = window.AvaliacaoPratica;
      if (AP && AP.carregarLicoes && AP.registrarLicao) {
        const ajuda = Array.from(host.querySelectorAll("h3")).find((h) => h.textContent.startsWith("Ajuda e comandos"));
        if (ajuda) {
          const slot = document.createElement("section");
          ajuda.before(slot);
          try {
            const todas = await AP.carregarLicoes();
            const nome = AP.registrarLicao(current, l, Object.values(todas).map((x) => x.pitfall));
            state.pratica ||= {};
            const est = { pratica: { 0: state.pratica[current] } };
            let fila = Promise.resolve();
            const salvar = () => {
              state.pratica[current] = est.pratica[0];
              fila = fila.then(() => save()).catch(() => {});
            };
            const titulo = document.createElement("h3");
            titulo.textContent = "4 · Avaliação prática de fixação · 6 questões (treino)";
            const aviso = document.createElement("p");
            aviso.textContent = "Complementa a prática independente acima, que é a que vale nota. Aqui você treina com números novos a cada tentativa.";
            slot.append(titulo, aviso, AP.montar(slot, 0, est, salvar, () => {}, nome));
          } catch { slot.remove(); }
        }
      }
      if (id.startsWith("oma.prof.google.")) {
        const close = q('[data-action="close"]');
        close.textContent = "Abrir caderno antigo";
        const notice = document.createElement("p");
        notice.innerHTML = '<span role="status" data-sync></span> <button data-refresh>Sincronizar agora</button> <button data-local hidden>Manter este navegador</button>';
        q('[data-action="delete"]').textContent = "Remover cópia deste navegador";
        close.before(notice);
        const c = cloud;
        showSync(c, c.message);
        async function refresh(choice) {
          if (host.inert || cloud !== c) return;
          if (running) return alert("Pare e salve o bloco de estudo antes de sincronizar.");
          if (q(".notes").dataset.edited) return alert("Salve suas anotações antes de sincronizar.");
          host.inert = true;
          try {
            const before = record;
            await sync(c, c.conflict ? choice : null);
            if (before !== record && host.isConnected) await draw();
          } finally { host.inert = false; }
        }
        q("[data-refresh]").onclick = () => refresh("remote");
        q("[data-refresh]").addEventListener("reconnect", () => {
          if (!running && !c.conflict && !q(".notes").dataset.edited && !c.sending) refresh(null);
        });
        q("[data-local]").onclick = () => refresh("local");
        q(".notes").oninput = ev => ev.currentTarget.dataset.edited = "1";
      }
      const route=percursoAluno(state.history);
      const moduleNo=Number(current.slice(1,3));
      const [hours,caseNo,title,brief,question]=percurso[moduleNo-1];
      const plan=document.createElement("section");
      plan.className="plano-aluno";
      plan.innerHTML=
        '<details><summary>Trabalho desta lição · '+e(title)+'</summary><p>Escritório virtual · caso '+caseNo+
        '. Use apenas dados simulados. '+e(brief)+'</p><p>'+e(question)+'</p>'+
        '<p>Entregue a memória de cálculo, a fonte das premissas e a limitação da conclusão. Registre os pontos para discutir com o revisor nas notas do caderno.</p>'+
        '<button data-case type="button">Abrir caso '+caseNo+'</button>'+
        '<p>Módulo '+Curriculo.atividades[current]+'. A duração real depende do piloto. O parecer exige revisão humana.</p></details>'+
        '<details><summary>Plano dos 14 módulos e tempo registrado</summary><p>'+Curriculo.horas+' h planejadas. O cronômetro mede apenas os blocos salvos.</p>'+
        Curriculo.modulos.map(m=>{
          const ms=Object.keys(lessons).filter(k=>Curriculo.atividades[k]===m.id).reduce((s,k)=>s+(state.tempos?.[k]||0),0);
          return "<p>"+m.id+" · "+e(m.nome)+" · "+m.horas+" h previstas · "+Math.floor(ms/60000)+" min registrados</p>";
        }).join("")+'<p>O relatório inclui as tentativas, os erros por tipo e o tempo salvo em cada aula. O caso proposto ainda precisa de avaliação humana. Revise o arquivo antes de compartilhar.</p><button type="button" data-pilot>Baixar relatório do piloto</button></details>';
      q(".exam").after(plan);
      plan.querySelector("[data-pilot]").onclick=()=>{
        const a=document.createElement("a");
        a.href=URL.createObjectURL(new Blob([JSON.stringify(pilot(state),null,2)],{type:"application/json"}));
        a.download="piloto-academia.json";
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1500);
      };

      plan.querySelector("[data-case]").onclick=()=>{
        const target=section.parentElement.querySelector(".casos-v5");
        if (!target) return alert("Abra o Escritório virtual na Academia.");
        if (running) return alert("Pare e salve o bloco de estudo antes de abrir o caso.");
        target.dispatchEvent(new CustomEvent("abrir-caso",{detail:caseNo}));
      };
      const ids=Object.keys(lessons),latest=new Map(state.history.map(h=>[h.id,h]));
      const groups=Curriculo.modulos.map(m=>m.id+" · "+m.nome);
      const boundaries=Curriculo.modulos.reduce((b,m)=>[...b,b.at(-1)+ids.filter(k=>Curriculo.atividades[k]===m.id).length],[0]);
      const pct=Math.round(100*route.passed/ids.length);
      const target=route.id||current;
      const phase=groups.findIndex((_,i)=>ids.indexOf(target)<boundaries[i+1]);
      const journey=document.createElement("section");
      journey.className="journey";
      journey.innerHTML=`<div class="study-banner">
        <div class="meter"><b>${pct}%</b><span>${route.passed} de 32 aulas aprovadas</span></div>
        <progress max="32" value="${route.passed}" aria-label="Aulas aprovadas"></progress>
        <div class="study-stage">Módulo ${phase+1} de 14 · ${groups[phase]}</div>
        <p>${state.history.length?route.reason:"Comece aqui"} · Aula ${ids.indexOf(target)+1} de 32</p>
        <strong>${e(lessons[target])}</strong>
        <button type="button" data-go="${target}">${!state.history.length?"Começar a primeira aula":route.reason==="Recuperação"?"Rever a aula":route.reason==="Revisão vencida"?"Fazer revisão":route.id?"Continuar estudos":"Revisar aula atual"} →</button>
      </div><details class="study-map"><summary>Ver trilha completa${window.Curriculo?' · '+Curriculo.modulos.length+' módulos':''}</summary>
        <p>A aprovação depende da última tentativa de cada aula. As revisões vencidas continuam aprovadas até nova tentativa.</p>
        ${groups.map((name,i)=>{
          const group=ids.slice(boundaries[i],boundaries[i+1]);
          return `<h3>${i+1}. ${name} · ${group.filter(k=>latest.get(k)?.pass).length}/${group.length}</h3>`+
            group.map(k=>{
              const h=latest.get(k);
              const label=h?.pass?(h.due<=Date.now()?"Revisar":"✓ Aprovada"):h?"Refazer":k===target?"Próxima":"Pendente";
              return `<button type="button" data-go="${k}" aria-current="${k===current?"step":"false"}"><span>${e(lessons[k])}</span><b>${label}</b></button>`;
            }).join("");
        }).join("")}</details>`;
      host.prepend(journey);
      const steps=document.createElement("nav");
      steps.className="v9-lesson";
      steps.setAttribute("aria-label","Etapas da aula");
      for (const [txt,node] of [["Conceito",q("article")],["Exemplo",q("article h3")],["Prática",q(".lab")],["Avaliação",q(".exam")]]) {
        if(!node)continue;
        const button=document.createElement("button");
        button.type="button";button.textContent=txt;
        button.onclick=()=>{
          for(let a=node.parentElement;a&&a!==host;a=a.parentElement)if(a.tagName==="DETAILS")a.open=true;
          node.tabIndex=-1;node.focus({preventScroll:true});node.scrollIntoView({block:"start"});
        };
        steps.append(button);
      }
      journey.querySelector(".study-banner").after(steps);
      const jump=()=>{const article=q("article");article.tabIndex=-1;article.focus({preventScroll:true});article.scrollIntoView({block:"start"});};
      const openLesson=k=>{
        if(k===current)return jump();
        update(()=>{state.current=k},async()=>{await draw();jump()});
      };
      journey.querySelectorAll("[data-go]").forEach(btn=>btn.onclick=()=>openLesson(btn.dataset.go));
      const later=ids.slice(ids.indexOf(current)+1).find(k=>!latest.get(k)?.pass);
      const nextLesson=later||ids.find(k=>!latest.get(k)?.pass);
      const exam=q(".exam"), resultBox=q(".correction");
      const startPractice=()=>{
        exam.scrollIntoView({block:"center"});
        exam.elements.result.focus({preventScroll:true});
      };
      const proceed=()=>{
        if(!last?.pass)return startPractice();
        if(nextLesson)return openLesson(nextLesson);
        journey.querySelector("details").open=true;
        journey.scrollIntoView({block:"start"});
      };
      if(last){
        const title=document.createElement("strong");
        title.textContent=(last.pass?"Você foi aprovado nesta etapa.":"Vamos reforçar os assuntos que precisam de mais atenção.")+" · "+last.grade+"/10";
        const points=document.createElement("p");
        points.textContent="Cálculo "+(last.a?7:0)+"/7 · Interpretação "+(last.b?3:0)+"/3 · "+route.passed+"/32 aulas aprovadas";
        const explanation=document.createElement("details");
        explanation.innerHTML="<summary>Ver correção da última tentativa</summary>";
        explanation.append(resultBox.textContent);
        if(last.reason){
          const original=document.createElement("p"),compare=document.createElement("p");
          original.textContent="Sua justificativa na última tentativa — "+last.reason;
          compare.textContent="Compare seu argumento com esta orientação da aula — "+l.report;
          explanation.append(original,compare);
        }
        explanation.open=true;
        const onward=document.createElement("button");
        onward.type="button";onward.className="onward";
        onward.textContent=!last.pass?"Tentar novamente →":nextLesson?
          (later?"Continuar para a próxima aula · ":"Retomar pendência · ")+lessons[nextLesson]+" →":"Trilha concluída · Ver progresso";
        onward.onclick=proceed;
        resultBox.replaceChildren(title,points,onward);
        if(last.pass && current.endsWith("b") && latest.get(current.slice(0,3))?.pass){
          const work=document.createElement("button");
          work.type="button";work.textContent="Praticar o caso "+caseNo+" deste módulo";
          work.onclick=()=>{const brief=plan.querySelector("details");brief.open=true;brief.scrollIntoView({block:"center"})};
          resultBox.append(work);
        }
        resultBox.append(explanation);
        if(last.pass){
          const repeat=document.createElement("details");
          repeat.innerHTML="<summary>Refazer a avaliação · a nova nota valerá para o progresso</summary>";
          exam.before(repeat);repeat.append(exam);
        }
      }else resultBox.textContent="Preencha os três campos abaixo e clique em Corrigir e ver minha nota.";
      const evaluate=document.createElement("button");
      evaluate.type="button";evaluate.textContent=last?"Ver minha nota":"Ir à avaliação";
      evaluate.onclick=()=>resultBox.scrollIntoView({block:"center"});
      q("article").append(evaluate);
      window.OMVideos?.mount(q("article"),current);
      const timer = document.createElement("details");
      timer.innerHTML = '<summary>Tempo de estudo desta aula</summary><p>Inicie um bloco de estudo. Só os períodos com esta página visível e em foco entram na contagem. Salve antes de trocar de aula ou sair. A medição é pessoal e não certifica carga horária.</p><button type="button">Iniciar bloco</button> <output></output>';
      q(".switch").closest("label").after(timer);
      const wasOpen=section.dataset.tools==="open";
      const tools=document.createElement("details");
      tools.className="study-tools";
      tools.innerHTML="<summary>Caderno, sincronização e troca de aula</summary>";
      const controlRow=q("[data-action=close]");
      const syncRow=q("[data-sync]")?.parentElement;
      journey.after(tools);
      tools.append(q("h2"),controlRow,q(".switch").closest("label"));
      if(syncRow) journey.after(syncRow);
      tools.open=wasOpen;
      tools.addEventListener("toggle",()=>{if(tools.isConnected)section.dataset.tools=tools.open?"open":"closed"});
      const counter = timer.querySelector("output"), control = timer.querySelector("button");
      let tick, running = false, pending = 0, previous = performance.now();
      const elapsed = () => (state.tempos?.[current] || 0);
      const show = () => {
        const total = Math.floor((elapsed()+pending)/1000);
        counter.textContent = Math.floor(total/60)+" min "+total%60+" s · "+(running?"em andamento":"salvo no caderno");
      };
      show();
      control.onclick = async () => {
        if (!running) {
          running = true;
          previous = performance.now();
          control.textContent = "Parar e salvar";
          show();
          tick = setInterval(()=>{
            if (!running || !timer.isConnected || section.hidden) {
              clearInterval(tick);
              if (running && timer.isConnected) control.click();
              return;
            }
            const now = performance.now();
            if (!document.hidden && document.hasFocus() && now-previous<2000) pending+=now-previous;
            previous=now;
            show();
          },500);
        } else {
          clearInterval(tick);
          running=false;
          await update(()=>{
            state.tempos ||= {};
            state.tempos[current]=Math.floor(elapsed()+pending);
          },()=>{pending=0;});
          control.textContent="Iniciar bloco";
          show();
        }
      };
      const lab = q(".lab"),
        ask = q(".ask");
      function calc() {
        const out = lab.querySelector("output");
        try {
          out.textContent = Object.entries(
            l.calculate([...new FormData(lab).values()].map(decimal)),
          )
            .map(([k, v]) => {
              if (!Number.isFinite(v))
                throw Error("Reduza a escala dos dados.");
              return k + " · " + fmt(v);
            })
            .join("\n");
        } catch (err) {
          out.textContent = err.message;
        }
      }
      calc();
      lab.onsubmit = (ev) => {
        ev.preventDefault();
        calc();
      };
      lab.oninput = () =>
        (lab.querySelector("output").textContent = "Recalcule após editar.");
      async function update(fn, then) {
        if (host.inert) return;
        host.inert = true;
        const prev = structuredClone(state);
        try {
          const delta = running ? pending : 0;
          if (delta) {
            state.tempos ||= {};
            state.tempos[current]=Math.floor(elapsed()+delta);
          }
          fn();
          await save();
          pending=Math.max(0,pending-delta);
          if (then) await then();
          return true;
        } catch (err) {
          state = prev;
          alert(err.message);
          q("[role=alert]").scrollIntoView();
        } finally {
          host.inert = false;
        }
      }
      const agenda=document.createElement("details");
      agenda.innerHTML='<summary>Configurar próximas revisões</summary><label>Intervalos em dias, do menor para o maior<input inputmode="text"></label><button type="button">Salvar intervalos</button><p role="status"></p>';
      const dias=agenda.querySelector("input");
      dias.value=(state.revisoesV7||days).join(", ");
      agenda.querySelector("button").onclick=async()=>{
        const lista=dias.value.split(",").map(Number),status=agenda.querySelector("p");
        if(lista.length!==5||!lista.every((v,i)=>Number.isInteger(v)&&v>0&&v<=365&&(!i||v>lista[i-1]))){
          status.textContent="Informe cinco dias crescentes entre 1 e 365. Exemplo 1, 3, 7, 14, 30.";return;
        }
        if(await update(()=>{state.revisoesV7=lista}))status.textContent="Salvo para novas revisões. As datas já agendadas continuam iguais.";
      };
      tools.append(agenda);
      window.ProfessorV7?.(q("article"),l,current,state.oficinaV7?.[current]||{},patch=>update(()=>{
        state.oficinaV7 ||= {};
        state.oficinaV7[current]={...state.oficinaV7[current],...patch};
      }));
      q(".switch").onchange = (ev) =>
        update(() => (state.current = ev.target.value), draw);
      const checklist=document.createElement("p");
      checklist.setAttribute("role","status");
      exam.prepend(checklist);
      function showPending(){
        const missing=["result","choice","reason"].flatMap((k,i)=>exam.elements[k].value.trim()?[]:[["cálculo","interpretação","justificativa"][i]]);
        checklist.textContent="1 questão · "+(3-missing.length)+"/3 campos · nota > 7. "+(missing.length?"Falta preencher "+missing.join(", "):"Agora clique em Corrigir e ver minha nota.")+" A justificativa fica registrada para revisão humana.";
      }
      // Local only. Bind drafts to this encrypted notebook and task variant.
      const draftKey=id+".draft."+current;
      const draftNotice=document.createElement("small");
      exam.append(draftNotice);
      let revision=0;
      try {
        const stored=localStorage.getItem(draftKey);
        if(stored){
          const draft=await unseal(key,stored);
          if(draft.variant===variant && draft.current===current){
            for(const k of ["result","choice","reason"])exam.elements[k].value=draft[k]??"";
            draftNotice.textContent="Rascunho local recuperado.";
          }
        }
      }catch{draftNotice.textContent="Rascunho indisponível. Confira os campos."}
      exam.addEventListener("input",async()=>{
        showPending();
        const seq=++revision;
        draftNotice.textContent="Salvando rascunho…";
        try{
          const payload=await seal(key,salt,{current,variant,...Object.fromEntries(new FormData(exam))});
          if(seq!==revision||!exam.isConnected)return;
          localStorage.setItem(draftKey,payload);
          draftNotice.textContent="Rascunho cifrado neste navegador.";
        }catch{draftNotice.textContent="Não foi possível salvar o rascunho."}
      });
      showPending();
      q(".exam").onsubmit = (ev) => {
        ev.preventDefault();
        const x = Object.fromEntries(new FormData(ev.target));
        update(
          () => {
            if (!x.reason.trim()) throw Error("Justifique a decisão.");
            const valor=respostaBR(x.result,current);
            const a = Math.abs(valor - task.result) <= 0.005000001;
            const diagnostico=a?"":Math.abs(valor+task.result)<0.005?"Confira o sinal da variação.":
              Math.abs(valor*100-task.result)<0.005||Math.abs(valor/100-task.result)<0.005?"Confira se confundiu fração e percentual.":
              Math.abs(valor*1000-task.result)<0.005||Math.abs(valor/1000-task.result)<0.005?"Confira se misturou reais e milhares.":
              Math.abs(valor-task.result)<0.05?"Evite arredondar as contas intermediárias.":"Confira a ordem da substituição e a unidade.";
            state.history.push({
              ...score(a, choices[x.choice] === task.right, last, Date.now(), state.revisoesV7||days),
              diagnostico,
              id: current,
              variant,
              reason: x.reason,
              result: x.result,
              choice: choices[x.choice],
            });
          },
          async () => {
            window.OMVideos?.outcome(current,state.history.at(-1).pass);
            revision++;
            try{localStorage.removeItem(draftKey)}catch{}
            await draw();
            q(".correction").focus({preventScroll:true});
            q(".correction").scrollIntoView({block:"center"});
          },
        );
      };
      q(".notes").onsubmit = (ev) => {
        ev.preventDefault();
        const { note, ...profile } = Object.fromEntries(
          new FormData(ev.target),
        );
        update(
          () => {
            state.profile = profile;
            state.notes[current] = note;
          },
          () => {
            delete q(".notes").dataset.edited;
            q(".notes output").textContent = "Caderno salvo.";
          },
        );
      };
      const tutor = q(".tutor");
      tutor.onsubmit = async (ev) => {
        ev.preventDefault();
        const pergunta = tutor.elements.duvida.value.trim();
        const out = tutor.querySelector("output"), send = tutor.querySelector("button");
        if (!pergunta || send.disabled) return;
        send.disabled = true;
        // Histórico de dúvidas no caderno cifrado do aluno.
        update(() => (state.duvidas = [...(state.duvidas || []), { id: current, pergunta, at: Date.now() }].slice(-100)));
        out.textContent = "Preparando explicação…";
        try {
          const dados = {pergunta, orientacao:foco(state.history,current), aula: lessons[current], conceito: l.simple, teoria: l.theory,
            exemplo: l.example, excel: l.excel, formula: l.formula, cuidado: l.caveat};
          const res = await fetch("/api/ia/texto", {method:"POST", headers:{"Content-Type":"application/json"},
            body:JSON.stringify({tipo:"professor", dados}), signal:AbortSignal.timeout(95000)});
          const data = await res.json();
          if (!res.ok || !data.texto) throw Error(data.erro || "IA indisponível.");
          out.textContent = (data.numeros_fora?.length ? "Confira os números sem correspondência na aula. " : "Resposta de IA para conferência. ") + data.texto;
        } catch (err) {
          out.textContent = err.message + " Orientação local · " + l.simple + " " + l.example;
        } finally { send.disabled = false; }
      };
      ask.onsubmit = (ev) => {
        ev.preventDefault();
        const cmd = ask.elements.command.value.trim().toLowerCase();
        if(cmd==="/continuar")return proceed();
        if(cmd==="/corrigir"){
          if(exam.elements.result.value || exam.elements.choice.value || exam.elements.reason.value){
            if(exam.parentElement.tagName==="DETAILS")exam.parentElement.open=true;
            exam.requestSubmit();
          }else if(last){
            resultBox.querySelector("details").open=true;
            resultBox.scrollIntoView({block:"center"});
          }else startPractice();
          return;
        }
        ask.querySelector("output").textContent = reply(cmd, l, state);
        if (commands.includes(cmd.slice(1)) && cmd.startsWith("/"))
          update(
            () =>
              (state.log = [
                ...state.log,
                { id: current, cmd, at: Date.now() },
              ].slice(-50)),
          );
      };
      host.querySelectorAll("[data-command]").forEach(
        (b) =>
          (b.onclick = () => {
            ask.elements.command.value = b.dataset.command;
            ask.scrollIntoView();
            ask.requestSubmit();
          }),
      );
      q('[data-action="close"]').onclick = lock;
      q('[data-action="export"]').onclick = () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify(state, null, 2)], {
            type: "application/json",
          }),
        );
        a.download = "caderno-obramatch.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      };
      q('[data-action="delete"]').onclick = () => {
        if (!confirm(cloud ? "Remover a cópia local? Alterações pendentes serão perdidas. A cópia na nuvem permanecerá disponível." : "Excluir definitivamente apenas este caderno local?"))
          return;
        if (record !== localStorage.getItem(id))
          return alert("O caderno mudou em outra aba. Abra-o novamente.");
        for(const lessonId of Object.keys(lessons))localStorage.removeItem(id+".draft."+lessonId);
        localStorage.removeItem(id);
        if (cloud) localStorage.removeItem(id+".base");
        lock();
      };
    }
    automatic();
  };
})();
