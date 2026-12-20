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
