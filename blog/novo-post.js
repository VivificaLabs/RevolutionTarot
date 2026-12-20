// Uso: npm run novo "Título do post"
import { writeFileSync } from "node:fs";

const titulo = process.argv.slice(2).join(" ").trim();
if (!titulo) {
  console.error('Faltou o título. Exemplo: npm run novo "Meu dia hoje"');
  process.exit(1);
}

const agora = new Date();
const data = [
  agora.getFullYear(),
  String(agora.getMonth() + 1).padStart(2, "0"),
  String(agora.getDate()).padStart(2, "0"),
].join("-");
const slug = titulo
  .normalize("NFD")
  .replace(/[̀-ͯ]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");
const arquivo = `posts/${data}${slug && `-${slug}`}.md`;

try {
  writeFileSync(
    arquivo,
    `---\ntitulo: ${JSON.stringify(titulo)}\nresumo: ""\ncapa: ""\nhumor: ""\nouvindo: ""\ntags: []\n---\n\nEscreva aqui.\n`,
    { flag: "wx" }, // nunca sobrescreve um post
  );
  console.log(`Criado: ${arquivo}`);
} catch (erro) {
  if (erro.code !== "EEXIST") throw erro;
  console.error(`Já existe: ${arquivo}`);
  process.exit(1);
}
