// Logica da paleta de comandos (Ctrl/Cmd+K).
//
// Ficheiro PURO: nao toca em React, no DOM nem na rede. Como no `navBaixo.js`,
// aqui ficam so' os ids e os destinos — os rotulos vivem no gancho e no JSX,
// dentro de `t("...")`, para o auditor de traducao os ver.
//
// A paleta junta duas coisas na mesma lista:
//   - paginas da app (filtradas pelo que se escreve, sem acentos e sem caixa);
//   - titulos do catalogo (os primeiros resultados do `/api/search`).
// O "Ver todos os resultados" leva a pesquisa completa quando os 6 nao chegam.

export const PAGINAS = [
  { id: "inicio", to: "/" },
  { id: "filmes", to: "/movies" },
  { id: "series", to: "/series" },
  { id: "anime", to: "/anime" },
  { id: "feed", to: "/feed" },
  { id: "calendario", to: "/calendar" },
  { id: "biblioteca", to: "/library" },
  { id: "historico", to: "/history" },
  { id: "diario", to: "/diary" },
  { id: "estatisticas", to: "/stats" },
  { id: "conquistas", to: "/achievements" },
  { id: "pick", to: "/pick" },
  { id: "comparar", to: "/compare" },
  { id: "pessoas", to: "/users" },
  { id: "definicoes", to: "/settings" },
];

/** Numero minimo de letras para pedir titulos ao catalogo. */
export const MIN_LETRAS_PESQUISA = 2;

/** Quantos titulos a paleta mostra (o resto fica no "Ver todos"). */
export const MAX_RESULTADOS = 6;

/**
 * A tecla e' o atalho da paleta? Ctrl+K no Windows/Linux, Cmd+K no macOS.
 * Ignora Alt (AltGr) e nao liga a teclas sem modificador.
 */
export function atalhoPaleta(e) {
  if (!e || !(e.ctrlKey || e.metaKey) || e.altKey) return false;
  return String(e.key || "").toLowerCase() === "k";
}

/** Texto para comparar: sem acentos, em minusculas, sem espacos nas pontas. */
export function normalizar(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Paginas que batem com a consulta. Sem consulta voltam todas, por ordem.
 * Quem comeca pela consulta vem primeiro; depois quem a tem no meio.
 */
export function filtrarPaginas(paginas, consulta) {
  const lista = Array.isArray(paginas) ? paginas : [];
  const q = normalizar(consulta);
  if (!q) return lista.slice();
  const comeca = [];
  const contem = [];
  for (const p of lista) {
    const nome = normalizar(p && p.rotulo);
    if (!nome) continue;
    if (nome.startsWith(q)) comeca.push(p);
    else if (nome.includes(q)) contem.push(p);
  }
  return [...comeca, ...contem];
}

/**
 * Proximo indice com a seta para baixo (`passo = 1`) ou para cima (`-1`),
 * a dar a volta. `atual` fora da lista (ex.: a lista encolheu) cai no primeiro
 * para baixo e no ultimo para cima.
 */
export function proximoIndice(atual, passo, total) {
  if (!Number.isFinite(total) || total <= 0) return 0;
  const dentro = Number.isInteger(atual) && atual >= 0 && atual < total;
  const base = dentro ? atual : passo > 0 ? -1 : 0;
  return (((base + passo) % total) + total) % total;
}

/** Ja' vale a pena pedir titulos ao catalogo? */
export function podePesquisar(consulta) {
  return normalizar(consulta).length >= MIN_LETRAS_PESQUISA;
}

// `encodeURIComponent` lanca `URIError` com um substituto isolado (uma metade
// de par que ficou sozinha, ex.: depois de um corte a meio de um emoji). A
// paleta chamava isto DURANTE o render e o erro subia ate' a raiz, deixando a
// app inteira em branco. Troca-se so' o substituto isolado por U+FFFD e os
// pares validos (emojis) ficam inteiros.
function codificarUrl(texto) {
  const s = String(texto ?? "");
  let seguro = "";
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const prox = s.charCodeAt(i + 1);
      if (prox >= 0xdc00 && prox <= 0xdfff) {
        seguro += s[i] + s[i + 1];
        i++;
      } else {
        seguro += "\uFFFD";
      }
    } else if (c >= 0xdc00 && c <= 0xdfff) {
      seguro += "\uFFFD";
    } else {
      seguro += s[i];
    }
  }
  return encodeURIComponent(seguro);
}

/** URL da pesquisa completa (o "Ver todos os resultados"). */
export function rotaPesquisa(consulta) {
  const q = String(consulta ?? "").trim();
  return q ? `/search?q=${codificarUrl(q)}` : "/search";
}

const TIPOS = new Set(["movie", "tv", "anime"]); // i18n: nomes de tipo da API

/**
 * Resultados do `/api/search` -> opcoes da paleta. So' entram titulos com tipo
 * e id conhecidos: um resultado partido nao pode gerar uma rota invalida.
 * O rotulo do tipo fica para o JSX (`t("Filme")`, ...), porque e' interface.
 */
export function resultadosParaOpcoes(resultados, max = MAX_RESULTADOS) {
  const lista = Array.isArray(resultados) ? resultados : [];
  const saida = [];
  const vistos = new Set();
  for (const r of lista) {
    if (saida.length >= max) break;
    if (!r || !TIPOS.has(r.type)) continue;
    const id = r.id ?? r.tmdbId ?? r.malId;
    if (id === undefined || id === null || String(id).trim() === "") continue;
    const chave = `${r.type}:${id}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    saida.push({
      chave: "t:" + chave,
      tipo: r.type,
      rotulo: String(r.title || r.name || "").trim() || chave,
      ano: r.year ? String(r.year) : "",
      poster: r.poster || null,
      to: `/details/${r.type}/${codificarUrl(String(id))}`,
    });
  }
  return saida;
}
