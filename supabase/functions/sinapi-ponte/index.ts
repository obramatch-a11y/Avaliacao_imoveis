// Ponte SINAPI: roda no Supabase em São Paulo (sa-east-1), região que a CAIXA atende.
// Só repassa endereços SINAPI do próprio portal da CAIXA. Não altera o conteúdo.
const HOST = "www.caixa.gov.br";
const MAX = 40 * 1024 * 1024;

function permitido(alvo: URL): boolean {
  if (alvo.protocol !== "https:" || alvo.hostname !== HOST || alvo.port) return false;
  const p = decodeURIComponent(alvo.pathname);
  if (p.startsWith("/Downloads/") && p.toLowerCase().endsWith(".zip") && /sinapi/i.test(p)) return true;
  if (p === "/poder-publico/modernizacao-gestao/sinapi/Paginas/default.aspx") return true;
  return p.startsWith("/_api/web/lists/getbytitle('Downloads')/Items");
}

async function buscar(alvo: string, cab: Headers): Promise<Response> {
  // O edge da CAIXA às vezes responde 302 para a própria URL com Set-Cookie (desafio).
  // Repete com o cookie; até 3 rodadas, em conexão nova.
  const visto: string[] = [];
  for (let rodada = 0; rodada < 3; rodada++) {
    const r = await fetch(alvo, { headers: cab, redirect: "manual" });
    const volta = [301, 302, 303, 307, 308].includes(r.status) &&
      new URL(r.headers.get("location") ?? "", alvo).href === alvo;
    if (!volta) return r;
    visto.push(`${r.status} ${r.headers.get("location")} [${r.headers.getSetCookie().join(" | ")}]`);
    const par = (r.headers.getSetCookie()[0] ?? "").split(";")[0].trim();
    await r.body?.cancel();
    if (/^[A-Za-z0-9_.-]{1,40}=[A-Za-z0-9_.-]{0,80}$/.test(par)) cab.set("Cookie", par);
    await new Promise((ok) => setTimeout(ok, 400 * (rodada + 1)));
  }
  return new Response("a CAIXA repetiu o redirecionamento: " + visto.join(" ; "), { status: 503, headers: { "x-motivo": "auto302" } });
}

Deno.serve(async (req) => {
  const u = new URL(req.url).searchParams.get("u") ?? "";
  let alvo: URL;
  try { alvo = new URL(u); } catch { return new Response("endereço inválido", { status: 400 }); }
  if (!permitido(alvo)) return new Response("endereço não permitido", { status: 400 });
  const cab = new Headers();
  for (const h of ["range", "accept"]) { const v = req.headers.get(h); if (v) cab.set(h, v); }
  let r: Response;
  try { r = await buscar(alvo.href, cab); } catch (e) { return new Response(String(e), { status: 502 }); }
  const tam = Number(r.headers.get("content-length") ?? 0);
  if (tam > MAX) { await r.body?.cancel(); return new Response("arquivo grande demais", { status: 413 }); }
  const saida = new Headers({ "x-ponte-regiao": Deno.env.get("SB_REGION") ?? "", "x-caixa-status": String(r.status) });
  for (const h of ["content-type", "content-length", "content-range", "last-modified", "location"]) {
    const v = r.headers.get(h); if (v) saida.set(h, v);
  }
  return new Response(r.body, { status: r.status, headers: saida });
});
