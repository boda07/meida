import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const entradaCss = fileURLToPath(new URL("./src/styles.css", import.meta.url));

// O índice só admite módulos locais. Build e verificações seguem a mesma ordem.
export function lerEstilos(entrada = entradaCss) {
  const indice = readFileSync(entrada, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const modulos = new Set();
  for (const linha of indice.split(/\r?\n/)) {
    if (!linha.trim()) continue;
    const caminho = /^@import\s+["'](\.\/styles\/[\w/-]+\.css)["'];$/.exec(linha.trim())?.[1];
    if (!caminho || modulos.has(caminho)) throw new Error(`Import CSS inválido ou duplicado: ${linha}`);
    modulos.add(caminho);
  }
  return [...modulos].map((nome) => readFileSync(resolve(dirname(entrada), nome), "utf8")).join("\n");
}
