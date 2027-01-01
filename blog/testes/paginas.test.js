// Monta o blog com posts de mentira e confere as páginas geradas.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { construir, contar, limpar, post, principal, todos } from "./construir.js";

after(limpar);

const textoLongo = [
  "Primeiro parágrafo do post longo, que deve aparecer no resumo da página inicial.",
  "<figure>\n<img src=\"/imagens/longo/foto.jpg\">\n<figcaption>legenda que não entra no resumo</figcaption>\n</figure>",
  ...Array.from({ length: 30 }, (_, i) => `Parágrafo ${i} com bastante texto para o post ficar comprido de verdade.`),
  "FRASE-DO-FINAL que só aparece no post completo.",
].join("\n\n");

describe("página inicial e posts", () => {
  let site;
  before(async () => {
    site = await construir({
      posts: {
        "2026-03-01-longo.md": post({ titulo: "Post longo", tags: ["Música", "vida"], humor: "feliz", ouvindo: "Pitty" }, textoLongo),
        "2026-03-02-com-capa.md": post({ titulo: "Com capa e resumo", resumo: "Resumo escrito à mão.", capa: "/imagens/capa.jpg", tags: ["musica"] }, "Texto qualquer.\n\n![foto](/imagens/outra.jpg)"),
        "2026-03-03-sem-foto.md": post({ titulo: "Sem foto" }, "Só texto, nada de imagem."),
        "2026-02-10.md": "Post sem cabeçalho nenhum.\n",
        "2026-02-11-chaves.md": post({ titulo: "Com chaves" }, "Escrevi {{ isto }} e {% isto %} no texto."),
      },
    });
  });

  test("a página inicial mostra chamadas, não o post completo", () => {
    const inicio = principal(site.ler("/"));
    assert.equal(contar(inicio, 'class="post chamada"'), 5);
    assert.ok(inicio.includes("Primeiro parágrafo do post longo"));
    assert.ok(!inicio.includes("FRASE-DO-FINAL"), "o fim do post não pode aparecer na página inicial");
    assert.ok(!inicio.includes("legenda que não entra no resumo"));
    assert.ok(!inicio.includes('class="texto"'), "a página inicial não pode ter o corpo do post");
  });

  test("cada chamada tem título com link, resumo e 'continuar lendo'", () => {
    const inicio = principal(site.ler("/"));
    assert.ok(inicio.includes('<h2><a href="/2026/03/longo/">Post longo</a></h2>'));
    assert.ok(inicio.includes('<a class="ler-mais" href="/2026/03/longo/">continuar lendo'));
    assert.ok(inicio.includes('<p class="resumo">Resumo escrito à mão.</p>'));
  });

  test("a capa vem do campo capa, senão da primeira foto, senão não tem foto", () => {
    const inicio = principal(site.ler("/"));
    const capas = todos(inicio, /class="capa" href="([^"]+)"/g);
    assert.deepEqual(capas.sort(), ["/2026/03/com-capa/", "/2026/03/longo/"]);
    assert.ok(inicio.includes('src="/imagens/capa.jpg"'));
    assert.ok(!inicio.includes('src="/imagens/outra.jpg"'), "com o campo capa, a foto do texto não é usada");
    assert.ok(inicio.includes('src="/imagens/longo/foto.jpg"'));
  });

  test("posts aparecem do mais novo para o mais antigo", () => {
    const urls = todos(principal(site.ler("/")), /<h2><a href="([^"]+)"/g);
    assert.deepEqual(urls, ["/2026/03/sem-foto/", "/2026/03/com-capa/", "/2026/03/longo/", "/2026/02/chaves/", "/2026/02/2026-02-10/"]);
  });

  test("a página do post tem o texto completo, data e rodapé", () => {
    const pagina = site.ler("/2026/03/longo/");
    assert.ok(pagina.includes("<h1>Post longo</h1>"));
    assert.ok(pagina.includes("FRASE-DO-FINAL"));
    assert.ok(pagina.includes("domingo, 1 de março de 2026"));
    assert.ok(pagina.includes("<b>humor:</b> feliz"));
    assert.ok(pagina.includes("<b>ouvindo:</b> Pitty"));
    assert.ok(pagina.includes('<a href="/assunto/musica/">Música</a>'));
    assert.ok(!pagina.includes("continuar lendo"));
  });

  test("post sem título usa o nome do arquivo", () => {
    assert.ok(site.ler("/2026/02/2026-02-10/").includes("<h1>2026 02 10</h1>"));
  });

  test("{{ }} escrito num post aparece como texto", () => {
    assert.ok(site.ler("/2026/02/chaves/").includes("Escrevi {{ isto }} e {% isto %} no texto."));
  });

  test("o resumo vira a descrição da página (Google e redes sociais)", () => {
    assert.ok(site.ler("/2026/03/com-capa/").includes('<meta name="description" content="Resumo escrito à mão.">'));
    assert.ok(site.ler("/2026/03/longo/").includes('<meta name="description" content="revivendo'), "sem resumo, usa a descrição do blog");
  });

  test("assuntos com e sem acento caem na mesma página", () => {
    const musica = principal(site.ler("/assunto/musica/"));
    assert.equal(contar(musica, "<li>"), 2);
    assert.ok(site.existe("/assunto/vida/"));
  });

  test("arquivo geral e páginas de cada mês", () => {
    const arquivo = principal(site.ler("/arquivo/"));
    assert.ok(arquivo.includes("março de 2026") && arquivo.includes("fevereiro de 2026"));
    assert.equal(contar(principal(site.ler("/arquivo/2026-03/")), "<li>"), 3);
    assert.equal(contar(principal(site.ler("/arquivo/2026-02/")), "<li>"), 2);
    assert.ok(!site.ler("/").includes("<h2>arquivo</h2>"), "a caixa de arquivo saiu da barra lateral (o menu já leva pro arquivo)");
  });

  test("o feed RSS tem os posts completos com links absolutos", () => {
    const feed = site.ler("/feed.xml");
    assert.ok(feed.startsWith('<?xml version="1.0" encoding="utf-8"?>'));
    assert.equal(contar(feed, "<entry>"), 5);
    assert.ok(feed.includes("FRASE-DO-FINAL"), "o feed leva o texto inteiro");
    assert.ok(feed.includes("src=&quot;http://localhost:8080/imagens/longo/foto.jpg&quot;"));
  });

  test("com poucos posts não aparece paginação", () => {
    assert.ok(!site.ler("/").includes('class="paginas"'));
    assert.ok(!site.existe("/pagina/2/"));
  });

  test("existe o livro de visitas, com o Atabook e link no menu", () => {
    const pagina = site.ler("/livro-de-visitas/");
    assert.ok(pagina.includes('<iframe class="livro-de-visitas" src="https://revolutiontarot.atabook.org/"'));
    assert.ok(site.ler("/").includes('<a href="/livro-de-visitas/"><img src="/estatico/icones/livro-de-visitas.svg" alt="" width="48" height="48">livro de visitas</a>'));
  });

  test("só a home tem a meta tag de verificação do WidgetStar", () => {
    const tag = '<meta name="kicya-site-verification" content="e7d8e00eb49795572feea7f5e2afe64c32e342045eab3fdea9b3830a751a1c32">';
    assert.ok(site.ler("/").includes(tag));
    assert.ok(!site.ler("/arquivo/").includes(tag));
  });

  test("o menu tem ícone + nome em cada item e não tem mais o rss", () => {
    const menu = site.ler("/").match(/<nav id="menu"[\s\S]*?<\/nav>/)[0];
    assert.equal(contar(menu, "<img "), 4);
    assert.ok(menu.includes('<a href="/biblioteca/"><img src="/estatico/icones/biblioteca.svg"'));
    assert.ok(menu.includes('<a href="/arquivo/"><img src="/estatico/icones/arquivo.svg" alt="" width="48" height="48">arquivo</a>'));
    assert.ok(!menu.includes("feed.xml"));
  });

  test("o topo fica fora da caixa da página, para ocupar a tela toda", () => {
    const html = site.ler("/");
    assert.ok(html.indexOf('<header id="topo">') < html.indexOf('<div id="pagina">'));
  });

  test("o rodapé tem as duas frases separadas pela bolota", () => {
    const rodape = site.ler("/").match(/<footer>[\s\S]*?<\/footer>/)[0];
    assert.match(rodape, /feito com carinho e html<\/span>\s*<span class="bolota" aria-hidden="true"><\/span>\s*<span>melhor visualizado na tela do laptop, igual nos anos 2000/);
  });

  test("caixa de leituras na coluna da direita, com meta, barrinha e link pra biblioteca", () => {
    const direita = site.ler("/").match(/<aside class="direita">[\s\S]*?<\/aside>/)[0];
    assert.match(direita, /<b>Meta \d{4}:<\/b> \d+\/\d+ livros/);
    assert.match(direita, /<div class="barra" role="progressbar"[^>]*><span style="width: \d+%"><\/span><\/div>\s*<span class="porcentagem">\d+%<\/span>/);
    assert.ok(direita.includes('<a href="/biblioteca/">'));
    assert.ok(site.existe("/biblioteca/"));
  });

  test("com mais de um livro na lista, fica 'lendo 1', 'lendo 2'...", () => {
    const direita = site.ler("/").match(/<aside class="direita">[\s\S]*?<\/aside>/)[0];
    const lendo = todos(direita, /<b>(lendo[^:]*):<\/b>/g);
    assert.ok(lendo.length > 0);
    assert.deepEqual(lendo, lendo.length === 1 ? ["lendo"] : lendo.map((_, i) => `lendo ${i + 1}`));
  });

  test("biblioteca: abas, filtros montados a partir do JSON e um item por livro", () => {
    const pagina = principal(site.ler("/biblioteca/"));
    assert.deepEqual(todos(pagina, /<a role="tab" href="#(\w+)"/g), ["livros", "posts", "podcasts", "filmes", "musica"]);
    assert.equal(contar(pagina, "em construção"), 4, "posts, podcasts, filmes e música ainda em construção");
    const livros = todos(pagina, /<li class="livro" ([^>]+)>/g);
    assert.ok(livros.length > 0);
    for (const attrs of livros) assert.match(attrs, /data-ano="\d*" data-genero="[^"]*" data-nota="[0-5]" data-favorito="(sim|nao)" data-tags="[^"]*"/);
    assert.equal(contar(pagina, '<template class="review">'), livros.length - contar(pagina, 'aria-disabled="true"'), "só livro com review abre a janelinha");
    assert.ok(pagina.includes('<dialog class="janela-review"'));
    assert.ok(pagina.includes('<script src="/estatico/biblioteca.js" defer></script>'));
  });

  test("biblioteca: a review sai como HTML, não como texto escapado", () => {
    const pagina = principal(site.ler("/biblioteca/"));
    assert.ok(!pagina.includes("&lt;strong&gt;"));
  });

  test("existe a página de erro 404", () => {
    assert.ok(site.ler("/404.html").includes("ops, não achei essa página"));
  });
});

describe("vídeo do Pinterest", () => {
  test("link do Pinterest sozinho numa linha vira o player, e o texto em volta continua Markdown", async () => {
    const site = await construir({
      posts: { "2026-04-01-pin.md": post({ titulo: "Com pin" }, "antes\nhttps://www.pinterest.com/pin/633248397598161927/\n**depois**") },
    });
    const pagina = site.ler("/2026/04/pin/");
    assert.ok(pagina.includes('<figure class="pinterest"><iframe src="https://assets.pinterest.com/ext/embed.html?id=633248397598161927"'));
    assert.ok(pagina.includes("<strong>depois</strong>"));
    assert.ok(!principal(site.ler("/")).includes("<iframe"), "a chamada da página inicial não mostra o player");
  });
});

describe("wishlist", () => {
  const item = (descricao, comprado = false, extra = {}) => ({ descricao, loja: "Loja", link: "https://loja.example/", comprado, ...extra });
  let site;
  before(async () => {
    site = await construir({
      posts: { "2026-01-01-um.md": post({ titulo: "Um" }) },
      dados: {
        "wishlist.json": [
          item("comprado 1", true, { comentario: "chegou!" }),
          ...["a", "b", "c", "d", "e", "f"].map((l) => item(`quero ${l}`)),
          item("comprado 2", true), item("comprado 3", true), item("comprado 4", true),
          { descricao: "sem loja" },
        ],
      },
    });
  });
  const caixa = () => site.ler("/").match(/<section class="caixa wishlist">[\s\S]*?<\/section>/)[0];

  test("até 5 não comprados, depois até 3 comprados, riscados e no fim", () => {
    const itens = todos(caixa(), /<li[^>]*>([\s\S]*?)<\/li>/g).map((t) => t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
    assert.deepEqual(itens.map((t) => t.replace(/^comprado: /, "").split(" Loja")[0]), ["quero a", "quero b", "quero c", "quero d", "quero e", "comprado 1", "comprado 2", "comprado 3"]);
    assert.equal(contar(caixa(), '<li class="comprado">'), 3);
    assert.equal(contar(caixa(), "<s>"), 3);
  });

  test("descrição, bolota e a loja com link; comentário embaixo", () => {
    assert.match(caixa(), /quero a\s*<span class="bolota" aria-hidden="true"><\/span>\s*<a href="https:\/\/loja.example\/" target="_blank" rel="noopener">Loja<\/a>/);
    assert.ok(caixa().includes('<small class="comentario">chegou!</small>'));
  });
});

describe("paginação", () => {
  let site;
  before(async () => {
    const posts = {};
    for (let i = 1; i <= 23; i++) {
      const dia = String(i).padStart(2, "0");
      // O post i tem os assuntos de 1 até i: o "w" fica em todos os posts, o "a" só no último.
      // Assim, a ordem por quantidade é o contrário da ordem alfabética.
      const tags = Array.from({ length: i }, (_, k) => `assunto ${String.fromCharCode(119 - k)}`);
      posts[`2026-01-${dia}-post-${dia}.md`] = post({ titulo: `Post ${dia}`, tags });
    }
    site = await construir({ posts });
  });

  test("a barra lateral mostra só os 10 assuntos com mais posts, do maior para o menor", () => {
    const caixa = site.ler("/").match(/<h2>assuntos<\/h2>[\s\S]*?<\/ul>/)[0];
    const nomes = todos(caixa, /<a href="\/assunto\/[^"]+">([^<]+)<\/a>/g);
    assert.deepEqual(nomes, ["w", "v", "u", "t", "s", "r", "q", "p", "o", "n"].map((l) => `assunto ${l}`));
    assert.ok(caixa.includes("assunto w</a> (23)"));
    assert.ok(site.existe("/assunto/assunto-a/"), "os assuntos fora da caixa continuam com página");
  });

  test("10 posts por página", () => {
    assert.equal(contar(principal(site.ler("/")), 'class="post chamada"'), 10);
    assert.equal(contar(principal(site.ler("/pagina/2/")), 'class="post chamada"'), 10);
    assert.equal(contar(principal(site.ler("/pagina/3/")), 'class="post chamada"'), 3);
    assert.ok(!site.existe("/pagina/4/"));
  });

  test("nenhum post some ou se repete entre as páginas", () => {
    const urls = ["/", "/pagina/2/", "/pagina/3/"].flatMap((p) => todos(principal(site.ler(p)), /<h2><a href="([^"]+)"/g));
    assert.equal(urls.length, 23);
    assert.equal(new Set(urls).size, 23);
    assert.equal(urls[0], "/2026/01/post-23/");
    assert.equal(urls.at(-1), "/2026/01/post-01/");
  });

  test("os números das páginas aparecem, com a atual marcada", () => {
    const meio = site.ler("/pagina/2/");
    assert.ok(meio.includes('<b aria-current="page">2</b>'));
    assert.ok(meio.includes('<a href="/">1</a>'));
    assert.ok(meio.includes('<a href="/pagina/3/">3</a>'));
  });

  test("links 'mais novos' e 'mais antigos' só aparecem quando fazem sentido", () => {
    const [primeira, meio, ultima] = ["/", "/pagina/2/", "/pagina/3/"].map((p) => site.ler(p));
    assert.ok(!primeira.includes("mais novos") && primeira.includes('href="/pagina/2/">mais antigos'));
    assert.ok(meio.includes('href="/">&laquo; mais novos') && meio.includes('href="/pagina/3/">mais antigos'));
    assert.ok(ultima.includes('href="/pagina/2/">&laquo; mais novos') && !ultima.includes("mais antigos"));
  });

  test("o feed RSS mostra só os 20 mais novos", () => {
    assert.equal(contar(site.ler("/feed.xml"), "<entry>"), 20);
  });
});

describe("blog vazio", () => {
  test("monta sem erro e avisa que não tem posts; wishlist vazia não mostra a caixa", async () => {
    const site = await construir({ posts: {}, dados: { "wishlist.json": [] } });
    assert.ok(site.ler("/").includes("Nenhum post ainda"));
    assert.ok(!site.ler("/").includes("<h2>wishlist</h2>"));
  });
});
