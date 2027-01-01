// Página /biblioteca/: abas, filtros dos livros e a janelinha com a review.
// Sem este arquivo a página continua funcionando: tudo aparece de uma vez.

// ---------- abas ----------
const abas = [...document.querySelectorAll('.abas [role="tab"]')];
const paineis = abas.map((aba) => document.getElementById(aba.getAttribute("aria-controls")));

function abrirAba(id, focar = false) {
  const escolhida = abas.find((aba) => aba.getAttribute("aria-controls") === id) ?? abas[0];
  abas.forEach((aba, i) => {
    const ativa = aba === escolhida;
    aba.setAttribute("aria-selected", ativa);
    aba.tabIndex = ativa ? 0 : -1;
    paineis[i].hidden = !ativa;
  });
  if (focar) escolhida.focus();
}

if (abas.length) {
  document.querySelector(".abas").hidden = false;
  document.querySelectorAll(".painel-titulo").forEach((t) => t.classList.add("so-leitor"));
  abas.forEach((aba, i) => {
    aba.addEventListener("click", (e) => {
      e.preventDefault();
      history.replaceState(null, "", aba.hash);
      abrirAba(aba.getAttribute("aria-controls"));
    });
    // setinhas do teclado trocam de aba
    aba.addEventListener("keydown", (e) => {
      const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!passo) return;
      const proxima = abas[(i + passo + abas.length) % abas.length];
      history.replaceState(null, "", proxima.hash);
      abrirAba(proxima.getAttribute("aria-controls"), true);
    });
  });
  abrirAba(location.hash.slice(1));
  addEventListener("hashchange", () => abrirAba(location.hash.slice(1)));
}

// ---------- filtros dos livros ----------
const form = document.querySelector(".filtros");
const livros = [...document.querySelectorAll(".estante .livro")];

function filtrar() {
  const f = new FormData(form);
  const ano = f.get("ano");
  const genero = f.get("genero");
  const nota = Number(f.get("nota") || 0);
  const soFavoritos = f.has("favorito");
  const tags = f.getAll("tag");
  let visiveis = 0;
  for (const livro of livros) {
    const d = livro.dataset;
    const tagsDoLivro = d.tags ? d.tags.split("|") : [];
    const passa =
      (!ano || d.ano === ano) &&
      (!genero || d.genero === genero) &&
      Number(d.nota) >= nota &&
      (!soFavoritos || d.favorito === "sim") &&
      tags.every((tag) => tagsDoLivro.includes(tag)); // várias tags: o livro precisa ter todas
    livro.hidden = !passa;
    if (passa) visiveis++;
  }
  form.querySelector(".contagem b").textContent = visiveis;
  form.querySelector(".contagem span").lastChild.textContent = visiveis === 1 ? " livro" : " livros";
  document.querySelector(".nada").hidden = visiveis > 0;
}

if (form) {
  form.hidden = false;
  form.addEventListener("change", filtrar);
  form.addEventListener("reset", () => setTimeout(filtrar)); // espera o navegador limpar os campos
  filtrar();
}

// ---------- janelinha da review ----------
const janela = document.querySelector(".janela-review");
const corpo = janela?.querySelector(".janela-corpo");

document.querySelector(".estante")?.addEventListener("click", (e) => {
  const botao = e.target.closest(".livro-capa");
  const review = botao?.parentElement.querySelector("template.review");
  if (!review || !janela) return;
  corpo.replaceChildren(review.content.cloneNode(true));
  janela.showModal();
});

janela?.querySelector(".fechar").addEventListener("click", () => janela.close());
// clicar fora da janela (no fundo escurecido) também fecha
janela?.addEventListener("click", (e) => {
  if (e.target === janela) janela.close();
});
