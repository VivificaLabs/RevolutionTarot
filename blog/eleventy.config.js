import { readFileSync } from "node:fs";

const dataPtBr = (opcoes) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", ...opcoes });
const porExtenso = dataPtBr({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const mesExtenso = dataPtBr({ month: "long", year: "numeric" });
const curta = dataPtBr({ day: "2-digit", month: "2-digit" });

const tagsDe = (post) => [post.data.tags ?? []].flat().map(String);

const entidades = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const semHtml = (html) =>
  html
    .replace(/<figure[\s\S]*?<\/figure>/gi, " ") // legendas de foto não entram no resumo
    .replace(/<\/?(?:p|br|hr|li|ul|ol|h\d|blockquote|div|pre|table|tr|td|th)\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (tudo, nome) => {
      if (nome[0] !== "#") return entidades[nome.toLowerCase()] ?? tudo;
      const hex = nome[1].toLowerCase() === "x";
      return String.fromCodePoint(parseInt(nome.slice(hex ? 2 : 1), hex ? 16 : 10));
    })
    .replace(/\s+/g, " ")
    .trim();

// Resumo da chamada na página inicial: o campo "resumo" do post ou, se não tiver, o começo do texto.
const resumoDe = (post, limite = 220) => {
  if (post.data.resumo) return String(post.data.resumo);
  const texto = semHtml(post.content ?? "");
  if (texto.length <= limite) return texto;
  return texto.slice(0, texto.lastIndexOf(" ", limite)).replace(/[\s,;:.—–-]+$/, "") + "…";
};

// Foto de capa da chamada: o campo "capa" do post ou, se não tiver, a primeira imagem do texto.
const capaDe = (post) => post.data.capa || (post.content ?? "").match(/<img[^>]*\ssrc="([^"]+)"/i)?.[1] || "";

export default function (config) {
  config.addWatchTarget("./site.json");
  config.addWatchTarget("./agorinha.json");
  // Caixa "agorinha" da barra lateral. Lido a cada build, então é só editar o arquivo.
  config.addGlobalData("agorinha", () => JSON.parse(readFileSync("./agorinha.json", "utf8")));
  config.addGlobalData("site", () => ({
    ...JSON.parse(readFileSync("./site.json", "utf8")),
    // A Vercel informa o domínio de produção na hora do build. Os links do feed RSS usam esse endereço.
    url: process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:8080",
  }));

  config.ignores.add("README.md");
  config.ignores.add("agorinha.json");
  config.addPassthroughCopy("imagens");
  config.addPassthroughCopy({
    "tema/estatico": "estatico",
    "node_modules/@fontsource/silkscreen/files/*-{400,700}-normal.woff2": "estatico/fontes",
  });

  // Uma quebra de linha no .md vira uma quebra de linha no post.
  config.amendLibrary("md", (md) => md.set({ breaks: true, linkify: true }));

  config.addFilter("porExtenso", (data) => porExtenso.format(data));
  config.addFilter("curta", (data) => curta.format(new Date(data)));
  config.addFilter("tagsDe", tagsDe);
  config.addFilter("resumoDe", resumoDe);
  config.addFilter("capaDe", capaDe);
  config.addFilter("iso", (data) => data.toISOString());
  // Leitores de RSS precisam do endereço completo em links e imagens.
  config.addFilter("absoluto", (html, url) => html.replace(/(\s(?:href|src)=")\/(?!\/)/g, `$1${url}/`));
  config.addFilter("head", (lista, n) => lista.slice(0, n));

  // Do mais novo para o mais antigo.
  const posts = (api) => api.getFilteredByGlob("posts/*.md").reverse();
  config.addCollection("posts", posts);

  config.addCollection("meses", (api) => {
    const meses = new Map();
    for (const post of posts(api)) {
      const chave = post.date.toISOString().slice(0, 7);
      if (!meses.has(chave)) meses.set(chave, { chave, nome: mesExtenso.format(post.date), posts: [] });
      meses.get(chave).posts.push(post);
    }
    return [...meses.values()];
  });

  // Agrupa pelo endereço, para "Música" e "musica" caírem na mesma página.
  config.addCollection("etiquetas", (api) => {
    const slug = config.getFilter("slugify");
    const etiquetas = new Map();
    for (const post of posts(api)) {
      for (const nome of tagsDe(post)) {
        const chave = slug(nome);
        if (!etiquetas.has(chave)) etiquetas.set(chave, { chave, nome, posts: [] });
        const lista = etiquetas.get(chave).posts;
        if (!lista.includes(post)) lista.push(post);
      }
    }
    return [...etiquetas.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  });

  return {
    dir: { input: ".", includes: "tema/_includes", data: "tema/_data", output: "_site" },
    templateFormats: ["md", "njk"],
    // Markdown puro: dá para escrever {{ }} num post sem quebrar o site.
    markdownTemplateEngine: false,
  };
}
