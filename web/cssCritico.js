// Separa o `styles.css` em CSS critico (o que pinta a Home e a ficha de
// imediato) e CSS restante (rotas e componentes que nao estao no primeiro
// ecra). O critico e' injetado em linha no index.html; o restante sai num
// chunk proprio, pedido so' quando o conteudo util ja' esta' visivel.
//
// O ficheiro `styles.css` nao muda: os testes e o Styleguide continuam a ler
// a folha inteira. A divisao acontece so' nesta camada de build.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { transformSync } from "esbuild";

const FICHEIRO = fileURLToPath(new URL("./src/styles.css", import.meta.url));
const ID_VIRTUAL = "virtual:estilos-restantes.css";
const ID_RESOLVIDO = "\0" + ID_VIRTUAL;

// Classes que fazem parte do primeiro ecra: shell da app (fundo, nav, busca,
// perfil, conteudo), Home (hero, rows, cartoes, esqueletos, feed, continua a
// ver), ficha (detalhes, biblioteca, fontes/episodios, player) e sobreposicoes
// que aparecem sem clique (notificacoes, onboarding, arranque, nav de baixo).
// Tudo o que nao esteja aqui vai para o CSS restante.
const CLASSES_CRITICAS = [
  "app", "content", "catalog-page", "home", "hero", "row", "rows", "card",
  "media", "poster", "skeleton", "status", "loading", "error", "nav",
  "search", "profile", "avatar", "icon-btn", "back-btn", "muted", "tag",
  "btn", "chip", "boot", "notif", "onboarding", "ob-", "feed", "cw-",
  "details", "lib-", "addtolist", "trailer", "compare", "cmp-", "source",
  "sources", "external-btn", "episode", "episodes", "season", "ep-", "tf-chip",
  "mode-tabs", "anime-audio", "watch", "grid", "compact", "player",
  "body-text",
];

function classeCritica(nome) {
  return CLASSES_CRITICAS.some((p) =>
    p.endsWith("-") ? nome.startsWith(p) : nome === p || nome.startsWith(p + "-")
  );
}

function seletorCritico(seletor) {
  const classes = [...seletor.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);
  // Sem classes (html, body, :root, a, button, img, *) sao regras globais.
  if (!classes.length) return true;
  return classes.some(classeCritica);
}

// Le os nos de topo de um CSS (regras, @media, @font-face, @keyframes).
// Segue strings, comentarios e chavetas para nao partir em `{}` dentro de
// textos ou comentarios.
function lerNos(css) {
  const nos = [];
  const n = css.length;
  let i = 0;
  while (i < n) {
    // saltar espacos e comentarios entre nos
    for (;;) {
      while (i < n && /\s/.test(css[i])) i++;
      if (css[i] === "/" && css[i + 1] === "*") {
        const fim = css.indexOf("*/", i + 2);
        i = fim < 0 ? n : fim + 2;
        continue;
      }
      break;
    }
    if (i >= n) break;
    const inicio = i;
    let j = i;
    let aspas = null;
    while (j < n) {
      const ch = css[j];
      if (aspas) {
        if (ch === "\\") { j += 2; continue; }
        if (ch === aspas) aspas = null;
        j++;
        continue;
      }
      if (ch === '"' || ch === "'") { aspas = ch; j++; continue; }
      if (ch === "/" && css[j + 1] === "*") {
        const fim = css.indexOf("*/", j + 2);
        j = fim < 0 ? n : fim + 2;
        continue;
      }
      if (ch === "{" || ch === ";") break;
      j++;
    }
    if (j >= n) break;
    if (css[j] === ";") {
      nos.push({ tipo: "decl", texto: css.slice(inicio, j + 1) });
      i = j + 1;
      continue;
    }
    const cabecalho = css.slice(inicio, j).trim();
    let nivel = 1;
    let k = j + 1;
    aspas = null;
    while (k < n && nivel > 0) {
      const ch = css[k];
      if (aspas) {
        if (ch === "\\") { k += 2; continue; }
        if (ch === aspas) aspas = null;
        k++;
        continue;
      }
      if (ch === '"' || ch === "'") { aspas = ch; k++; continue; }
      if (ch === "/" && css[k + 1] === "*") {
        const fim = css.indexOf("*/", k + 2);
        k = fim < 0 ? n : fim + 2;
        continue;
      }
      if (ch === "{") nivel++;
      else if (ch === "}") nivel--;
      k++;
    }
    nos.push({
      tipo: "bloco",
      texto: css.slice(inicio, k),
      cabecalho,
      corpo: css.slice(j + 1, Math.max(j + 1, k - 1)),
    });
    i = k;
  }
  return nos;
}

const AT_RULES_CONTIDORAS = new Set(["media", "supports", "container", "layer", "document"]);

function classificarNos(css) {
  let critico = "";
  let restante = "";
  for (const no of lerNos(css)) {
    if (no.tipo === "decl") {
      critico += no.texto + "\n";
      continue;
    }
    if (no.cabecalho.startsWith("@")) {
      const nome = (no.cabecalho.match(/^@([\w-]+)/) || [])[1] || "";
      if (nome === "font-face" || /keyframes$/.test(nome)) {
        critico += no.texto + "\n";
        continue;
      }
      if (AT_RULES_CONTIDORAS.has(nome)) {
        const dentro = classificarNos(no.corpo);
        if (dentro.critico.trim()) critico += `${no.cabecalho} {\n${dentro.critico}}\n`;
        if (dentro.restante.trim()) restante += `${no.cabecalho} {\n${dentro.restante}}\n`;
        continue;
      }
      critico += no.texto + "\n";
      continue;
    }
    if (seletorCritico(no.cabecalho)) critico += no.texto + "\n";
    else restante += no.texto + "\n";
  }
  return { critico, restante };
}

const divisao = { valor: null, inline: null };

function dividirEstilos() {
  if (!divisao.valor) {
    const fonte = readFileSync(FICHEIRO, "utf8").replace(/\r\n/g, "\n");
    divisao.valor = classificarNos(fonte);
  }
  return divisao.valor;
}

export function cssCritico() {
  const caminho = FICHEIRO.replace(/\\/g, "/");
  return {
    name: "meida-css-critico",
    resolveId(id) {
      if (id === ID_VIRTUAL) return ID_RESOLVIDO;
      return null;
    },
    load(id) {
      const base = id.split("?")[0].replace(/\\/g, "/");
      // O CSS principal nao vira asset: o critico entra em linha no HTML
      // (transformIndexHtml) para nao bloquear a pintura nem entrar nas
      // dependencias de pre-carregamento dos chunks lazy.
      if (base === caminho) return "";
      if (id === ID_RESOLVIDO) return dividirEstilos().restante;
      return null;
    },
    transformIndexHtml: {
      order: "pre",
      handler() {
        if (divisao.inline == null) {
          divisao.inline = transformSync(dividirEstilos().critico, {
            loader: "css",
            minify: true,
          }).code;
        }
        return [
          {
            tag: "style",
            attrs: { "data-meida-critico": "" },
            children: divisao.inline,
            injectTo: "head-prepend",
          },
        ];
      },
    },
  };
}
