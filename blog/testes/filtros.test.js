import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { capaDe, idDoPin, incorporarPinterest, TAMANHO_PADRAO, tamanhoDoPin, resumoDe, semHtml, tagsDe } from "../filtros.js";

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
