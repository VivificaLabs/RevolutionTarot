# Blog

O blog fica na pasta `blog/` do repositório do Revolution Tarot, separado do site principal. Rode todos os comandos abaixo de dentro dela (`cd blog`).

## Escrever um post

```sh
npm run novo "Título do post"
```

Isso cria `posts/AAAA-MM-DD-titulo-do-post.md`. Você também pode criar o arquivo na mão, só com a data (`2026-12-15.md`) ou com data e título. O cabeçalho é opcional:

```md
---
titulo: "Meu dia hoje"
resumo: "Uma ou duas frases que aparecem na página inicial."
capa: "/imagens/meu-dia-hoje/capa.jpg"
humor: "com sono"
ouvindo: "Pitty - Equalize"
tags: ["vida", "música"]
---

Texto do post.
```

Use aspas nos campos, para que dois-pontos e outros símbolos não deem erro.

Imagens vão na pasta `imagens` e entram no post assim: `![descrição](/imagens/foto.jpg)`

Vídeos e pins do Pinterest: cole o link sozinho numa linha, sem mais nada nela. Pode ser o link curto do botão "compartilhar" (`https://pin.it/1JShgMVFc`) ou o completo (`https://www.pinterest.com/pin/633248397598161927/`). No post, ele vira o vídeo. Se o link estiver no meio de uma frase, ele continua sendo um link normal.

Lista de dicas com emoji (vira uma caixinha lavanda, com uma linha pontilhada entre os itens): coloque a lista dentro de `<div class="lista">` e deixe **uma linha em branco** entre cada item e também depois do `<div>` e antes do `</div>`. Para ter um título na caixa, use `<div class="lista" data-titulo="minhas dicas">`.

```md
<div class="lista">

🤖 Primeiro item.

🧠 Segundo item.

</div>
```

### Página inicial

A página inicial não mostra o post inteiro. Ela mostra uma chamada com título, foto de capa e resumo, e o link leva pro post completo. São 10 posts por página, e depois disso aparecem os números das páginas.

- `resumo`: o texto da chamada. Se ficar vazio, entra o começo do post (umas 220 letras).
- `capa`: a foto da chamada. Se ficar vazia, entra a primeira imagem do post. Se o post não tiver imagem, a chamada fica sem foto.

Para publicar:

```sh
git add .
git commit -m "post: meu dia hoje"
git push
```

Escolha bem o nome do arquivo antes de publicar: ele vira o endereço do post, e renomear depois quebra links antigos.

## Ver no computador

```sh
npm install   # só na primeira vez
npm run dev
```

Abra http://localhost:8080.

## Testes

```sh
npm test
```

Os testes ficam na pasta `testes/` e rodam sozinhos no GitHub a cada PR. São três arquivos:

- `filtros.test.js`: as regras do resumo e da capa da página inicial (`filtros.js`).
- `paginas.test.js`: monta o blog com posts de mentira e confere a página inicial, a paginação, os posts, o arquivo, os assuntos e o feed.
- `site-real.test.js`: monta o blog com os posts de verdade e avisa se algum link ou imagem está quebrado, ou se algum post ficou sem página ou sem título. Vale rodar antes de publicar um post.

Ao mudar o jeito como o blog funciona, rode `npm test`. Se algo mudou de propósito, atualize o teste junto.

## Pasta `dados/`: tudo o que você atualiza na mão

Todos os JSONs que alimentam o blog ficam em `dados/`:

| Arquivo | O que muda no blog |
|---|---|
| `dados/site.json` | nome, descrição, "quem sou eu" e avatar |
| `dados/agorinha.json` | caixa "agorinha" |
| `dados/leituras.json` | caixa "leituras" (meta do ano, último lido, lendo) |
| `dados/wishlist.json` | caixa "wishlist" |
| `dados/biblioteca/livros.json` | aba "livros" da página /biblioteca/ |

Depois de editar, rode `npm test`: ele avisa se algum JSON ficou com erro.

### Caixa "wishlist"

```json
[
  { "descricao": "vinil do Tim Maia", "loja": "Tracks", "link": "https://...", "comprado": false, "comentario": "" }
]
```

- Aparecem até 5 itens não comprados e até 3 comprados. Os comprados ficam riscados e no fim da lista.
- Dentro de cada grupo vale a ordem do arquivo: coloque os mais importantes (ou os comprados mais recentes) em cima.
- `comentario` aparece pequeno embaixo do item. Vazio (`""`), não aparece.
- Sem `link`, o nome da loja aparece sem link.

### Caixa "agorinha"

A caixa "agorinha" da barra lateral vem do arquivo `dados/agorinha.json`:

```json
{
  "atualizado": "2026-12-16",
  "campos": {
    "humor": "com sono",
    "lendo": "Torto Arado"
  }
}
```

- `atualizado` é a data que aparece ao lado do título (AAAA-MM-DD). Lembre de mudar quando atualizar.
- Em `campos`, cada linha vira um item, na mesma ordem. Para criar um item, adicione uma linha. Para tirar, apague a linha. Para renomear, troque o texto antes dos dois-pontos.
- Itens com texto vazio (`""`) não aparecem.
- Cuidado com a vírgula: todas as linhas de `campos` terminam com vírgula, menos a última.

## Personalizar

- Nome, descrição, "quem sou eu" e avatar: `dados/site.json`
- Cores: começo de `tema/estatico/estilo.css`
- Estrutura das páginas: `tema/`

## Publicação na Vercel

O blog é um projeto próprio na Vercel, separado do site principal, mas no mesmo repositório. Para criar, só uma vez:

1. Na Vercel, **Add New → Project** e escolha o repositório do Revolution Tarot.
2. Em **Root Directory**, escolha `blog`. O resto (build e pasta `_site`) vem do `vercel.json`.
3. Em **Settings → Domains**, adicione `blog.revolutiontarot.com`.

Depois disso, cada `git push` publica o blog sozinho.
