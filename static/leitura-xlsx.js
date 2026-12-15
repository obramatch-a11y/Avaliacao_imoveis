// Leitor local para uma folha de valores. Não executa fórmulas, vínculos ou macros.
export async function planilha(file) {
  const buffer = await file.arrayBuffer(),
    v = new DataView(buffer),
    u16 = (i) => v.getUint16(i, true),
    u32 = (i) => v.getUint32(i, true);
  const stop = (reason) => {
    throw Error(reason + " Exporte uma única aba como CSV UTF-8.");
  };
  const decode = (b) => new TextDecoder("utf-8", { fatal: true }).decode(b);
  const end = buffer.byteLength - 22;
  if (end < 0 || u32(end) !== 0x06054b50 || u16(end + 10) > 256)
    stop("ZIP inválido ou com extensões não suportadas.");
  const files = new Map();
  let offset = u32(end + 16);
  for (let i = 0; i < u16(end + 10); i++) {
    if (u32(offset) !== 0x02014b50 || u16(offset + 8) & 1)
      stop("Arquivo protegido ou inválido.");
    const name = decode(
      buffer.slice(offset + 46, offset + 46 + u16(offset + 28)),
    );
    if (files.has(name) || /vbaProject/i.test(name))
      stop("Conteúdo não suportado.");
    files.set(name, offset);
    offset += 46 + u16(offset + 28) + u16(offset + 30) + u16(offset + 32);
  }
  async function xml(name) {
    const pos = files.get(name),
      local = u32(pos + 42),
      length = u32(pos + 24),
      method = u16(pos + 10);
    if (
      length > 6000000 ||
      ![0, 8].includes(method) ||
      u32(local) !== 0x04034b50
    )
      stop("Aba muito grande ou inválida.");
    const start = local + 30 + u16(local + 26) + u16(local + 28);
    const src = file.slice(start, start + u32(pos + 20)).stream();
    const reader = (
      method ? src.pipeThrough(new DecompressionStream("deflate-raw")) : src
    ).getReader();
    const bytes = new Uint8Array(length);
    let n = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (n + value.length > length) {
        await reader.cancel();
        stop("Tamanho inconsistente.");
      }
      bytes.set(value, n);
      n += value.length;
    }
    let crc = -1;
    for (const byte of bytes) {
      crc ^= byte;
      for (let j = 0; j < 8; j++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    if (n !== length || ~crc >>> 0 !== u32(pos + 16))
      stop("Falha de integridade.");
    const raw = decode(bytes);
    if (/<!DOCTYPE|<!ENTITY/i.test(raw)) stop("XML não suportado.");
    const doc = new DOMParser().parseFromString(raw, "application/xml");
    if (doc.querySelector("parsererror,f")) stop("Use valores sem fórmulas.");
    return doc;
  }
  const sheets = [...files.keys()].filter((x) =>
    /^xl\/worksheets\/sheet\d+\.xml$/.test(x),
  );
  if (sheets.length !== 1) stop("Separe a aba desejada.");
  const strings = files.has("xl/sharedStrings.xml")
    ? [...(await xml("xl/sharedStrings.xml")).querySelectorAll("si")].map(
        (s) => s.textContent,
      )
    : [];
  const doc = await xml(sheets[0]),
    rows = [];
  let width = 0;
  for (const row of doc.querySelectorAll("sheetData row")) {
    const arr = [];
    for (const c of row.querySelectorAll("c")) {
      const address = c.getAttribute("r")?.match(/^([A-Z])\d+$/);
      if (!address) stop("Use até 26 colunas.");
      const col = address[1].charCodeAt(0) - 65,
        type = c.getAttribute("t") || "n";
      const raw = c.querySelector("v")?.textContent;
      if (type === "n" && !raw) continue;
      const value =
        type === "s"
          ? strings[Number(raw)]
          : type === "inlineStr"
            ? c.textContent
            : type === "n"
              ? raw.replace(".", ",")
              : null;
      if (value == null || /[\t\r\n]/.test(value) || arr[col] != null)
        stop("Célula incompatível.");
      arr[col] = value;
    }
    if (arr.length) {
      rows.push(arr);
      width = Math.max(width, arr.length);
    }
  }
  return rows
    .map((r) => {
      r.length = width;
      return r.join("\t");
    })
    .join("\n");
}
