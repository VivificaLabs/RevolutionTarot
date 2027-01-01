import { readFileSync } from "node:fs";
import { capaDe, estrelas, incorporarPinterest, opcoesBiblioteca, ordenarEtiquetas, porcentagem, preenchidos, resumoDe, tagsDe, wishlistDe } from "./filtros.js";

const dataPtBr = (opcoes) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", ...opcoes });
const porExtenso = dataPtBr({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const mesExtenso = dataPtBr({ month: "long", year: "numeric" });
const curta = dataPtBr({ day: "2-digit", month: "2-digit" });

export default function (config) {
  // Todos os JSONs que alimentam o blog ficam na pasta dados/. É só editar lá.
  const dados = (arquivo) => JSON.parse(readFileSync(`./dados/${arquivo}`, "utf8"));
  config.addWatchTarget("./dados/");
  // Caixa "agorinha" da barra lateral. Lido a cada build, então é só editar o arquivo.
  config.addGlobalData("agorinha", () => dados("agorinha.json"));
  // Caixa "leituras" da coluna da direita (meta do ano, último lido, lendo). Também é só editar o arquivo.
  config.addGlobalData("leituras", () => dados("leituras.json"));
  // Caixa "wishlist" da coluna da direita: até 5 itens não comprados e 3 comprados (riscados, no fim).
  config.addGlobalData("wishlist", () => wishlistDe(dados("wishlist.json")));
  // Página /biblioteca/: um JSON por aba, na pasta dados/biblioteca/. Por enquanto só a aba de livros.
  config.addGlobalData("biblioteca", () => {
    const livros = dados("biblioteca/livros.json");
    return { livros, opcoes: opcoesBiblioteca(livros) };
  });
  config.addGlobalData("site", () => ({
    ...dados("site.json"),
    // A Vercel informa o domínio de produção na hora do build. Os links do feed RSS usam esse endereço.
    url: process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:8080",
  }));

  config.ignores.add("README.md");
  config.ignores.add("testes/**");
  config.ignores.add("dados/**");
  config.addPassthroughCopy("imagens");
  config.addPassthroughCopy({
    "tema/estatico": "estatico",
    "node_modules/@fontsource/silkscreen/files/*-{400,700}-normal.woff2": "estatico/fontes",
  });

  // Uma quebra de linha no .md vira uma quebra de linha no post.
  config.amendLibrary("md", (md) => md.set({ breaks: true, linkify: true }));

  // Link do Pinterest sozinho numa linha vira o vídeo/pin incorporado (ver filtros.js).
  config.addPreprocessor("pinterest", "md", (data, content) => incorporarPinterest(content));

  config.addFilter("porExtenso", (data) => porExtenso.format(data));
  config.addFilter("curta", (data) => curta.format(new Date(data)));
  config.addFilter("tagsDe", tagsDe);
  config.addFilter("resumoDe", resumoDe);
  config.addFilter("capaDe", capaDe);
  config.addFilter("porcentagem", porcentagem);
  config.addFilter("preenchidos", preenchidos);
  config.addFilter("estrelas", estrelas);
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
    return ordenarEtiquetas(etiquetas.values());
  });

  return {
    dir: { input: ".", includes: "tema/_includes", data: "tema/_data", output: "_site" },
    templateFormats: ["md", "njk"],
    // Markdown puro: dá para escrever {{ }} num post sem quebrar o site.
    markdownTemplateEngine: false,
  };
}
