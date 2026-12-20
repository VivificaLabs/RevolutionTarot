// Configuração de todos os posts desta pasta. Não precisa mexer aqui.
export default {
  layout: "post.njk",
  permalink: ({ page }) => {
    const [ano, mes] = page.date.toISOString().split("-");
    return `/${ano}/${mes}/${page.fileSlug}/`;
  },
  eleventyComputed: {
    // "||" e não "??": sem título no cabeçalho, o Eleventy entrega "" em vez de undefined.
    titulo: ({ titulo, page }) => String(titulo || page.fileSlug.replaceAll("-", " ")),
  },
};
