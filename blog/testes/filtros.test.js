import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { capaDe, estrelas, wishlistDe, idDoPin, opcoesBiblioteca, incorporarPinterest, ordenarEtiquetas, porcentagem, preenchidos, TAMANHO_PADRAO, tamanhoDoPin, resumoDe, semHtml, tagsDe } from "../filtros.js";

const postCom = (data = {}, content = "") => ({ data, content });

describe("semHtml", () => {
  test("tira as tags sem deixar espaço sobrando no meio da frase", () => {
    assert.equal(semHtml("<p>vi o filme <em>Verity</em>. Gostei.</p>"), "vi o filme Verity. Gostei.");
  });

  test("separa parágrafos, quebras de linha e citações com espaço", () => {
    assert.equal(semHtml("<p>um<br>dois</p><blockquote><p>três</p></blockquote><p>quatro</p>"), "um dois três quatro");
  });

  test("ignora fotos e legendas", () => {
    assert.equal(semHtml('<p>antes</p><figure><img src="/a.jpg"><figcaption>legenda</figcaption></figure><p>depois</p>'), "antes depois");
  });

  test("converte códigos como &quot; e &#8212; de volta em letras", () => {
    assert.equal(semHtml("<p>&quot;oi&quot; &amp; tchau &#8212; &#x2728; &lt;3</p>"), '"oi" & tchau — ✨ <3');
  });

  test("deixa códigos desconhecidos como estão", () => {
    assert.equal(semHtml("<p>&naoexiste;</p>"), "&naoexiste;");
  });

  test("não quebra com um código de letra que não existe", () => {
    assert.equal(semHtml("<p>&#99999999;</p>"), "&#99999999;");
  });
});

describe("resumoDe", () => {
  test("usa o campo resumo quando ele existe", () => {
    assert.equal(resumoDe(postCom({ resumo: "Meu resumo." }, "<p>Texto longo.</p>")), "Meu resumo.");
  });

  test("sem resumo, usa o texto inteiro quando ele é curto", () => {
    assert.equal(resumoDe(postCom({}, "<p>Texto <strong>curto</strong>.</p>")), "Texto curto.");
  });

  test("sem resumo, corta texto longo no fim de uma palavra e coloca reticências", () => {
    const palavras = Array.from({ length: 80 }, (_, i) => `palavra${i}`).join(" ");
    const resumo = resumoDe(postCom({}, `<p>${palavras}</p>`));
    assert.ok(resumo.endsWith("…"));
    assert.ok(resumo.length <= 221, `resumo com ${resumo.length} letras`);
    assert.match(resumo, /palavra\d+…$/, "não pode cortar uma palavra no meio");
  });

  test("não deixa vírgula ou ponto antes das reticências", () => {
    const texto = "a".repeat(200) + " fim, " + "b".repeat(50);
    assert.equal(resumoDe(postCom({}, `<p>${texto}</p>`)), "a".repeat(200) + " fim…");
  });

  test("corta mesmo quando não há espaço nenhum (ex.: um link enorme)", () => {
    const resumo = resumoDe(postCom({}, `<p>${"x".repeat(500)}</p>`));
    assert.equal(resumo, "x".repeat(220) + "…");
  });

  test("aceita um limite diferente", () => {
    assert.equal(resumoDe(postCom({}, "<p>um dois três quatro</p>"), 10), "um dois…");
  });

  test("post sem texto não quebra", () => {
    assert.equal(resumoDe(postCom()), "");
    assert.equal(resumoDe({ data: {} }), "");
  });
});

describe("capaDe", () => {
  test("usa o campo capa quando ele existe", () => {
    assert.equal(capaDe(postCom({ capa: "/imagens/capa.jpg" }, '<img src="/imagens/outra.jpg">')), "/imagens/capa.jpg");
  });

  test("sem capa, usa a primeira imagem do texto", () => {
    const html = '<p>oi</p><img width="300" src="/imagens/primeira.jpg"><img src="/imagens/segunda.jpg">';
    assert.equal(capaDe(postCom({}, html)), "/imagens/primeira.jpg");
  });

  test("sem capa e sem imagem, não tem foto", () => {
    assert.equal(capaDe(postCom({}, "<p>só texto</p>")), "");
    assert.equal(capaDe({ data: {} }), "");
  });

  test("não confunde data-src com src", () => {
    assert.equal(capaDe(postCom({}, '<img data-src="/errada.jpg" src="/certa.jpg">')), "/certa.jpg");
  });
});

describe("tagsDe", () => {
  test("aceita lista, texto sozinho ou nada", () => {
    assert.deepEqual(tagsDe(postCom({ tags: ["a", "b"] })), ["a", "b"]);
    assert.deepEqual(tagsDe(postCom({ tags: "sozinha" })), ["sozinha"]);
    assert.deepEqual(tagsDe(postCom({})), []);
  });
});

describe("Pinterest", () => {
  const ID = "633248397598161927";
  const player = `src="https://assets.pinterest.com/ext/embed.html?id=${ID}"`;
  const OEMBED = `https://www.pinterest.com/oembed.json?url=https://www.pinterest.com/pin/${ID}/`;
  // fetch de mentira: o link curto "redireciona" para o pin completo, como o pin.it faz,
  // e o oEmbed responde o tamanho do player.
  const buscar = async (url) => {
    if (url === "https://pin.it/1JShgMVFc") return { url: `https://www.pinterest.com/pin/${ID}/sent/?invite_code=abc` };
    if (url === OEMBED) return { json: async () => ({ width: 450, height: 652 }) };
    throw new Error("sem internet");
  };
  const semAviso = (t) => t.mock.method(console, "warn", () => {});

  test("acha o número do pin em links completos", () => {
    assert.equal(idDoPin(`https://www.pinterest.com/pin/${ID}/`), ID);
    assert.equal(idDoPin(`https://br.pinterest.com/pin/${ID}/sent/?x=1`), ID);
    assert.equal(idDoPin(`https://pinterest.com/pin/nome-do-pin--${ID}/`), ID);
    assert.equal(idDoPin("https://www.pinterest.com/fulana/"), null);
  });

  test("link curto sozinho na linha vira o player", async () => {
    const saida = await incorporarPinterest("antes\n\nhttps://pin.it/1JShgMVFc\n\ndepois", buscar);
    assert.ok(saida.includes(player));
    assert.ok(!saida.includes("pin.it"));
    assert.ok(saida.startsWith("antes") && saida.endsWith("depois"));
  });

  test("link completo vira o player sem precisar abrir o link", async () => {
    const buscou = [];
    const saida = await incorporarPinterest(`https://www.pinterest.com/pin/${ID}/`, async (url) => (buscou.push(url), buscar(url)));
    assert.ok(saida.includes(player));
    assert.deepEqual(buscou, [OEMBED], "só pergunta o tamanho");
  });

  test("o player usa o tamanho que o Pinterest informa", async () => {
    const saida = await incorporarPinterest("https://pin.it/1JShgMVFc", buscar);
    assert.ok(saida.includes('width="450" height="652"'));
  });

  test("se o Pinterest não informar o tamanho, usa o padrão", async (t) => {
    semAviso(t);
    assert.deepEqual(await tamanhoDoPin("1", buscar), TAMANHO_PADRAO);
    assert.deepEqual(await tamanhoDoPin(ID, async () => ({ json: async () => ({ erro: "x" }) })), TAMANHO_PADRAO);
  });

  test("link no meio de uma frase ou dentro de bloco de código não muda", async () => {
    const frase = "olha esse vídeo https://pin.it/1JShgMVFc que lindo";
    assert.equal(await incorporarPinterest(frase, buscar), frase);
    const codigo = "```\nhttps://pin.it/1JShgMVFc\n```";
    assert.equal(await incorporarPinterest(codigo, buscar), codigo);
  });

  test("se o link curto não abrir, fica como link normal", async (t) => {
    semAviso(t);
    assert.equal(await incorporarPinterest("https://pin.it/naoexiste", buscar), "https://pin.it/naoexiste");
  });
});

describe("ordenarEtiquetas", () => {
  const etiqueta = (nome, quantos) => ({ nome, posts: Array(quantos).fill({}) });

  test("mais posts primeiro; empate em ordem alfabética", () => {
    const ordem = ordenarEtiquetas([etiqueta("vida", 1), etiqueta("Música", 3), etiqueta("cinema", 1), etiqueta("ávila", 1), etiqueta("livros", 5)]);
    assert.deepEqual(ordem.map((e) => e.nome), ["livros", "Música", "ávila", "cinema", "vida"]);
  });
});

describe("porcentagem", () => {
  test("arredonda e fica entre 0 e 100", () => {
    assert.equal(porcentagem(0, 16), 0);
    assert.equal(porcentagem(1, 16), 6);
    assert.equal(porcentagem(8, 16), 50);
    assert.equal(porcentagem(20, 16), 100);
    assert.equal(porcentagem(-1, 16), 0);
  });

  test("não quebra com meta zerada ou vazia", () => {
    assert.equal(porcentagem(3, 0), 0);
    assert.equal(porcentagem("", ""), 0);
  });
});

describe("preenchidos", () => {
  test("tira itens vazios e aceita texto solto ou nada", () => {
    assert.deepEqual(preenchidos(["a", "", "  ", "b"]), ["a", "b"]);
    assert.deepEqual(preenchidos("um livro"), ["um livro"]);
    assert.deepEqual(preenchidos(undefined), []);
  });
});

describe("biblioteca", () => {
  test("opções dos filtros: anos do mais novo, gêneros em ordem alfabética, tags das mais usadas", () => {
    const livros = [
      { ano: 2025, genero: "terror", tags: ["autoras", "contos"] },
      { ano: 2026, genero: "romance", tags: ["autoras", ""] },
      { ano: 2026, genero: "", tags: ["brasileiros"] },
      { ano: 2024, genero: "contos" },
    ];
    assert.deepEqual(opcoesBiblioteca(livros), {
      anos: [2026, 2025, 2024],
      generos: ["contos", "romance", "terror"],
      tags: ["autoras", "brasileiros", "contos"],
    });
    assert.deepEqual(opcoesBiblioteca(), { anos: [], generos: [], tags: [] });
  });

  test("estrelas de 1 a 5; sem nota ou nota inválida fica vazio", () => {
    assert.equal(estrelas(4), "★★★★☆");
    assert.equal(estrelas(5), "★★★★★");
    assert.equal(estrelas("3"), "★★★☆☆");
    assert.equal(estrelas(null), "");
    assert.equal(estrelas(0), "");
    assert.equal(estrelas(7), "");
  });
});

describe("wishlistDe", () => {
  const i = (descricao, comprado = false) => ({ descricao, comprado });

  test("não comprados primeiro (até 5), comprados no fim (até 3), na ordem do JSON", () => {
    const lista = [i("c1", true), i("a"), i("b"), i("c2", true), i("c"), i("d"), i("e"), i("f"), i("c3", true), i("c4", true)];
    assert.deepEqual(wishlistDe(lista).map((x) => x.descricao), ["a", "b", "c", "d", "e", "c1", "c2", "c3"]);
  });

  test("ignora itens sem descrição e aceita lista vazia", () => {
    assert.deepEqual(wishlistDe([i(""), i("  "), {}, i("ok")]).map((x) => x.descricao), ["ok"]);
    assert.deepEqual(wishlistDe([]), []);
    assert.deepEqual(wishlistDe(), []);
  });
});
