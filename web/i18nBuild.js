// Build dos idiomas: o bloco `pt` e' so' identidade (chave = valor) e o
// `traduzir()` nunca o le'; o bloco `en` so' faz falta a quem usa ingles.
//
// Os dois saem do bundle principal: o `pt` fica vazio e o `en` passa para um
// chunk proprio (`virtual:dicionario-ingles.js`), pedido pelo `main.jsx` so'
// quando o idioma detectado e' ingles. O HTML ganha um modulepreload desse
// chunk apenas para EN (um script em linha le o idioma antes do bundle
// principal executar), para o pedido arrancar em paralelo com o bundle.
//
// O build emite tambem `dicionario-en.json`: o servidor usa-o para inlinar o
// dicionario no HTML quando o browser pede ingles (`Accept-Language`), o que
// evita o pedido extra e os ~2 KB de cabecalhos/compressao separada nesse caso.
// Quem escolhe EN com o browser em PT continua a receber o chunk por preload.
//
// O ficheiro `traducoes.js` nao muda: os testes e os scripts continuam a ler
// o original com os dois blocos completos.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FICHEIRO = fileURLToPath(new URL("./src/i18n/traducoes.js", import.meta.url));
const ID_VIRTUAL = "virtual:dicionario-ingles.js";
const ID_RESOLVIDO = "\0" + ID_VIRTUAL;

const cache = { fonte: null, objeto: null, json: null };

function fonteOriginal() {
  if (cache.fonte == null) {
    cache.fonte = readFileSync(FICHEIRO, "utf8").replace(/\r\n/g, "\n");
  }
  return cache.fonte;
}

// Devolve o literal `{ ... }` do bloco `en` (com as chaves de fora).
function blocoIngles() {
  const src = fonteOriginal();
  const ini = src.indexOf("  en: {");
  const fim = src.indexOf("\n  },", ini);
  if (ini < 0 || fim < 0) throw new Error("bloco en nao encontrado em traducoes.js");
  return src.slice(ini + "  en: ".length, fim + "\n  }".length);
}

// Objeto EN serializavel (o literal tem comentarios, por isso nao e' JSON
// direto). So' corre na build, sobre o ficheiro do proprio repositorio.
function objetoIngles() {
  if (cache.objeto == null) cache.objeto = new Function(`return (${blocoIngles()});`)();
  return cache.objeto;
}

// Esvazia os blocos `pt` e `en` no runtime (os testes leem o ficheiro original).
function semDicionarios(codigo) {
  let out = codigo.replace(/\r\n/g, "\n");
  for (const idioma of ["pt", "en"]) {
    const ini = out.indexOf(`  ${idioma}: {`);
    const fim = out.indexOf("\n  },", ini);
    if (ini < 0 || fim < 0) throw new Error(`bloco ${idioma} nao encontrado em traducoes.js`);
    out = out.slice(0, ini) + `  ${idioma}: {}` + out.slice(fim + "\n  }".length);
  }
  return out;
}

// Le o idioma da mesma forma que `idiomaSalvo()`/`detectarIdioma()`:
// escolha guardada em `localStorage`, senao a ordem de `navigator.languages`.
const PRELOAD_SCRIPT = (url) =>
  `<script data-meida-preload-ingles>(function(){try{var l=null;try{l=localStorage.getItem("meida:idioma")}catch(e){}if(l!=="pt"&&l!=="en"){l="pt";var a=Array.isArray(navigator.languages)&&navigator.languages.length?navigator.languages:[navigator.language||""];for(var i=0;i<a.length;i++){var c=String(a[i]||"").slice(0,2).toLowerCase();if(c==="pt"||c==="en"){l=c;break}}}if(l==="en"&&!window.__MEIDA_DICIONARIO_EN__&&!window.__MEIDA_DICIONARIO_EN_EMBUTIDO__){var k=document.createElement("link");k.rel="modulepreload";k.crossOrigin="";k.href="${url}";document.head.appendChild(k)}}catch(e){}})();</script>`;

export function idiomasEmBuild() {
  const caminho = FICHEIRO.replace(/\\/g, "/");
  return {
    name: "meida-idiomas-em-build",
    enforce: "pre",
    resolveId(id) {
      if (id === ID_VIRTUAL) return ID_RESOLVIDO;
      return null;
    },
    load(id) {
      if (id === ID_RESOLVIDO) return `export default ${blocoIngles()};\n`;
      return null;
    },
    transform(codigo, id) {
      if (id.split("?")[0].replace(/\\/g, "/") !== caminho) return null;
      return { code: semDicionarios(codigo), map: null };
    },
    generateBundle: {
      order: "post",
      handler(_opcoes, bundle) {
        // Copia JSON para o servidor inlinar em pedidos EN (excluida do precache).
        if (!bundle["dicionario-en.json"]) {
          if (cache.json == null) cache.json = JSON.stringify(objetoIngles());
          bundle["dicionario-en.json"] = {
            type: "asset",
            fileName: "dicionario-en.json",
            source: cache.json,
          };
        }
        const html = Object.values(bundle).find(
          (item) => item.type === "asset" && item.fileName === "index.html"
        );
        if (!html) return;
        const chunk = Object.values(bundle).find(
          (item) =>
            item.type === "chunk" &&
            (item.moduleIds?.includes(ID_RESOLVIDO) || /dicionario-ingles/.test(item.name || ""))
        );
        const nome = chunk ? chunk.fileName : Object.keys(bundle).find((k) => /dicionario-ingles-[^/]+\.js$/.test(k));
        if (!nome) return;
        const url = "/" + String(nome).replace(/^\/+/, "");
        const fonte = String(html.source);
        if (!fonte.includes("data-meida-preload-ingles")) {
          html.source = fonte.replace("</head>", PRELOAD_SCRIPT(url) + "</head>");
        }
      },
    },
  };
}
