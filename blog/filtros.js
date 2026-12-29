// Regras usadas pelos templates. Ficam aqui separadas para os testes conseguirem usar.

export const tagsDe = (post) => [post.data.tags ?? []].flat().map(String);

const entidades = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export const semHtml = (html) =>
  html
    .replace(/<figure[\s\S]*?<\/figure>/gi, " ") // legendas de foto não entram no resumo
    .replace(/<\/?(?:p|br|hr|li|ul|ol|h\d|blockquote|div|pre|table|tr|td|th)\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (tudo, nome) => {
      if (nome[0] !== "#") return entidades[nome.toLowerCase()] ?? tudo;
      const hex = nome[1].toLowerCase() === "x";
      const codigo = parseInt(nome.slice(hex ? 2 : 1), hex ? 16 : 10);
      return codigo <= 0x10ffff ? String.fromCodePoint(codigo) : tudo;
    })
    .replace(/\s+/g, " ")
    .trim();

// Resumo da chamada na página inicial: o campo "resumo" do post ou, se não tiver, o começo do texto.
export const resumoDe = (post, limite = 220) => {
  if (post.data.resumo) return String(post.data.resumo);
  const texto = semHtml(post.content ?? "");
  if (texto.length <= limite) return texto;
  const espaco = texto.lastIndexOf(" ", limite);
  const corte = espaco > 0 ? espaco : limite; // sem espaço nenhum (ex.: um link enorme), corta no limite
  return texto.slice(0, corte).replace(/[\s,;:.—–-]+$/, "") + "…";
};

// Foto de capa da chamada: o campo "capa" do post ou, se não tiver, a primeira imagem do texto.
export const capaDe = (post) => post.data.capa || (post.content ?? "").match(/<img[^>]*\ssrc="([^"]+)"/i)?.[1] || "";

// Vídeos e pins do Pinterest: um link sozinho numa linha do .md vira o player do Pinterest.
// Aceita o link completo (pinterest.com/pin/123...) e o curto (pin.it/abc), que é aberto na hora do build.
const LINK_PIN = /^https?:\/\/(?:[\w-]+\.)?pinterest\.[a-z.]+\/pin\/(?:[^/\s]*--)?(\d+)/i;
const LINK_CURTO = /^https?:\/\/pin\.it\/[\w-]+\/?$/i;

export const idDoPin = (url) => url.match(LINK_PIN)?.[1] ?? null;

// Tamanho usado quando o Pinterest não responde.
export const TAMANHO_PADRAO = { largura: 345, altura: 714 };

export const htmlDoPin = (id, { largura, altura } = TAMANHO_PADRAO) =>
  `<figure class="pinterest"><iframe src="https://assets.pinterest.com/ext/embed.html?id=${id}" width="${largura}" height="${altura}" title="Pin do Pinterest" loading="lazy" frameborder="0" scrolling="no"></iframe></figure>`;

// Cada pin tem uma altura (vídeo em pé, deitado...). O oEmbed do Pinterest diz o tamanho certo do player.
export async function tamanhoDoPin(id, buscar = fetch) {
  try {
    const resposta = await buscar(`https://www.pinterest.com/oembed.json?url=https://www.pinterest.com/pin/${id}/`);
    const { width, height } = await resposta.json();
    if (Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0) return { largura: width, altura: height };
  } catch {}
  console.warn(`[pinterest] não consegui o tamanho do pin ${id}; usando ${TAMANHO_PADRAO.largura}x${TAMANHO_PADRAO.altura}`);
  return TAMANHO_PADRAO;
}

// "buscar" é o fetch; os testes passam um de mentira para não depender da internet.
export async function incorporarPinterest(texto, buscar = fetch) {
  let emCodigo = false;
  const linhas = [];
  for (const linha of texto.split("\n")) {
    const limpa = linha.trim().replace(/^<(.*)>$/, "$1");
    if (/^(```|~~~)/.test(limpa)) emCodigo = !emCodigo;
    let id = emCodigo ? null : idDoPin(limpa);
    if (!emCodigo && !id && LINK_CURTO.test(limpa)) {
      try {
        id = idDoPin((await buscar(limpa, { method: "HEAD", redirect: "follow" })).url);
      } catch {}
      if (!id) console.warn(`[pinterest] não consegui abrir ${limpa}; o link fica como link normal`);
    }
    linhas.push(id ? `\n${htmlDoPin(id, await tamanhoDoPin(id, buscar))}\n` : linha); // linhas em branco: o texto em volta continua sendo Markdown
  }
  return linhas.join("\n");
}
