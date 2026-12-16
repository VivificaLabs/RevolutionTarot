// Configuração de todos os posts desta pasta. Não precisa mexer aqui.
export default {
  layout: "post.njk",
  permalink: ({ page }) => {
    const [ano, mes] = page.date.toISOString().split("-");
    return `/${ano}/${mes}/${page.fileSlug}/`;
  },
  eleventyComputed: {
    titulo: ({ titulo, page }) => String(titulo ?? page.fileSlug.replaceAll("-", " ")),
  },
};
