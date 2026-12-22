// Monta o blog com os posts de verdade e procura coisas quebradas:
// links e imagens que não existem, posts sem página, cabeçalhos com erro.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { construir, limpar, principal, RAIZ, todos } from "./construir.js";

after(limpar);

describe("blog de verdade", () => {
  let site;
  before(async () => {
    site = await construir();
  });

  test("todo post da pasta posts/ virou uma página na data certa", () => {
    const arquivos = readdirSync(join(RAIZ, "posts")).filter((f) => f.endsWith(".md"));
    assert.ok(arquivos.length > 0);
    for (const arquivo of arquivos) {
      const [, ano, mes, resto] = arquivo.match(/^(\d{4})-(\d{2})-\d{2}-?(.*)\.md$/) ?? [];
      assert.ok(ano, `${arquivo}: o nome do arquivo precisa começar com a data (AAAA-MM-DD)`);
      const url = `/${ano}/${mes}/${resto || arquivo.replace(/\.md$/, "")}/`;
      assert.ok(site.existe(url), `${arquivo}: não achei a página ${url}`);
    }
  });

  test("todo post tem título e aparece na página inicial ou nas próximas", () => {
    const paginas = ["/", ...Array.from({ length: 50 }, (_, i) => `/pagina/${i + 2}/`)].filter(site.existe);
    const naInicial = paginas.flatMap((p) => todos(principal(site.ler(p)), /<h2><a href="([^"]+)"/g));
    const posts = site.paginasHtml().filter((f) => /^\d{4}\/\d{2}\//.test(f));
    assert.equal(naInicial.length, posts.length);
    for (const arquivo of posts) {
      assert.doesNotMatch(site.ler(`/${arquivo}`), /<h1>\s*<\/h1>/, `${arquivo} está sem título`);
    }
  });

  test("nenhum link ou imagem aponta para algo que não existe", () => {
    const quebrados = [];
    for (const arquivo of site.paginasHtml()) {
      const html = site.ler(`/${arquivo}`);
      for (const endereco of todos(html, /\s(?:href|src)="(\/[^/"][^"]*|\/)"/g)) {
        // /_vercel/ é servido pelo próprio Vercel em produção (ex.: Analytics), não existe no _site
        if (endereco.startsWith("/_vercel/")) continue;
        if (!site.existe(endereco)) quebrados.push(`${arquivo} → ${endereco}`);
      }
    }
    assert.deepEqual(quebrados, [], `links quebrados:\n${quebrados.join("\n")}`);
  });

  test("nenhuma página mostra 'undefined' ou '[object Object]'", () => {
    for (const arquivo of site.paginasHtml()) {
      assert.doesNotMatch(site.ler(`/${arquivo}`), /undefined|\[object Object\]|NaN/, arquivo);
    }
  });

  test("a caixa 'agorinha' tem data válida", () => {
    assert.match(site.ler("/"), /<time class="atualizado" datetime="\d{4}-\d{2}-\d{2}">\d{2}\/\d{2}<\/time>/);
  });

  test("feed RSS e página 404 existem", () => {
    assert.ok(site.ler("/feed.xml").includes("<feed"));
    assert.ok(site.existe("/404.html"));
  });
});
