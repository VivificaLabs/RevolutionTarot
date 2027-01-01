// Monta o blog numa pasta temporária e devolve funções para ler as páginas geradas.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Eleventy } from "@11ty/eleventy";

export const RAIZ = resolve(import.meta.dirname, "..");

const pastasCriadas = [];
export const limpar = () => {
  for (const pasta of pastasCriadas.splice(0)) rmSync(pasta, { recursive: true, force: true });
};

// Sem "posts": usa o blog de verdade. Com "posts" ({ "2026-01-01-nome.md": "texto" }): usa só esses posts,
// com o mesmo tema, para os testes não dependerem do que está publicado.
export async function construir({ posts, dados = {} } = {}) {
  const temp = mkdtempSync(join(tmpdir(), "blog-teste-"));
  pastasCriadas.push(temp);
  const saida = join(temp, "_site");
  let entrada = RAIZ;

  if (posts) {
    entrada = join(temp, "blog");
    mkdirSync(join(entrada, "posts"), { recursive: true });
    for (const arquivo of ["eleventy.config.js", "filtros.js", "dados", "posts/posts.11tydata.js"]) {
      cpSync(join(RAIZ, arquivo), join(entrada, arquivo), { recursive: true });
    }
    cpSync(join(RAIZ, "tema"), join(entrada, "tema"), { recursive: true });
    mkdirSync(join(entrada, "imagens"));
    symlinkSync(join(RAIZ, "node_modules"), join(entrada, "node_modules"), "dir");
    for (const [nome, texto] of Object.entries(posts)) writeFileSync(join(entrada, "posts", nome), texto);
    // "dados" troca JSONs da pasta dados/ só neste teste: { "wishlist.json": [...] }
    for (const [nome, valor] of Object.entries(dados)) writeFileSync(join(entrada, "dados", nome), JSON.stringify(valor));
  }

  const antes = process.cwd();
  process.chdir(entrada); // o config lê os JSONs de dados/ a partir da pasta atual
  try {
    // source "cli" faz a pasta de saída daqui valer mais que a do config, como o --output.
    const eleventy = new Eleventy(".", saida, { quietMode: true, configPath: "eleventy.config.js", source: "cli" });
    eleventy.disableLogger?.();
    await eleventy.write();
  } finally {
    process.chdir(antes);
  }

  const arquivoDe = (url) => join(saida, decodeURI(url.split(/[?#]/)[0]).replace(/\/$/, "/index.html"));
  return {
    saida,
    existe: (url) => existsSync(arquivoDe(url)),
    ler: (url) => readFileSync(arquivoDe(url), "utf8"),
    paginasHtml: () => readdirSync(saida, { recursive: true }).filter((f) => f.endsWith(".html")),
  };
}

// Atalhos para olhar o HTML gerado sem precisar de biblioteca.
export const contar = (html, trecho) => html.split(trecho).length - 1;
export const principal = (html) => html.slice(html.indexOf("<main>"), html.indexOf("</main>"));
export const todos = (html, regex) => [...html.matchAll(regex)].map((m) => m[1]);

// Cabeçalho de post no formato do blog.
export const post = (cabecalho, texto = "Texto do post.") =>
  `---\n${Object.entries(cabecalho).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n")}\n---\n\n${texto}\n`;
