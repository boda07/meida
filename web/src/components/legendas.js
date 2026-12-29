// Legendas: as opcoes que o utilizador controla.
//
// O `delay` (atraso) NAO e' resolvido aqui. O `<track>` do browser nao deixa
// mexer nos tempos das faixas — nao ha' API para isso. Como o servidor ja vai
// buscar o `.vtt` (e' o `/api/proxy`, que resolve o CORS e o `Referer` do
// site), o atraso e' um `&atraso=N` no URL: `server/src/services/legendas.js`.
//
// O que fica aqui e' o que e' CSS `::cue` — que e' o mecanismo que o MDN
// documenta para dar estilo as legendas de um `<video>` (cor, fundo, fonte,
// tamanho, sombra). Nao ha' biblioteca para isso.
//
// Este modulo e' PURO (sem React, sem DOM) para se poder partir por mutacao.
import {
  OPACIDADE_MIN,
  OPACIDADE_MAX,
  OPACIDADE_DEF,
  DELAY_MIN,
  DELAY_MAX,
  POSICAO_MIN,
  POSICAO_MAX,
  POSICAO_DEF,
} from "./legendasOpcoes.js";

export {
  OPACIDADE_MIN,
  OPACIDADE_MAX,
  OPACIDADE_DEF,
  DELAY_MIN,
  DELAY_MAX,
  POSICAO_MIN,
  POSICAO_MAX,
  POSICAO_DEF,
};

// O tamanho e' um ESCALA do tamanho que o browser escolhe, nao pixels: o
// tamanho nativo das legendas depende do tamanho do video, e um valor fixo em
// pixels ficaria gigante num ecra grande e ilegivel num pequeno.
export const TAMANHOS = [
  { id: "pequeno", valor: 0.75 },
  { id: "normal", valor: 1 },
  { id: "grande", valor: 1.35 },
  { id: "muito grande", valor: 1.8 },
];

export const FONTES = [
  { id: "", pilha: "" },
  { id: "sistema", pilha: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  { id: "serifada", pilha: 'Georgia, "Times New Roman", serif' },
  { id: "monoespacada", pilha: '"Consolas", "Courier New", monospace' },
];

// Os rotulos que o utilizador le. Sao SEPARADOS dos ids acima porque os ids
// sao internos (vao para o localStorage e para o `settings`) e nao se traduzem
// depois de escritos: um id diferente seria uma preferencia perdida.
export const ROTULO_TAMANHO = {
  pequeno: "Pequeno", // i18n: rotulo de tamanho de legenda
  normal: "Normal", // i18n: rotulo de tamanho de legenda
  grande: "Grande", // i18n: rotulo de tamanho de legenda
  "muito grande": "Muito grande", // i18n: rotulo de tamanho de legenda
};

export const ROTULO_FONTE = {
  "": "Do sistema", // i18n: rotulo de fonte de legenda
  sistema: "Sem serifa", // i18n: rotulo de fonte de legenda
  serifada: "Com serifa", // i18n: rotulo de fonte de legenda
  monoespacada: "Monoespaçada", // i18n: rotulo de fonte de legenda
};

// As cores do texto (`color` do `::cue`). Poucas e de alto contraste: um
// seletor de cores livre aqui dava texto escuro sobre caixa escura sem
// ninguem perceber porque.
export const CORES_TEXTO = [
  { id: "branco", cor: "#ffffff" },
  { id: "amarelo", cor: "#ffe680" },
  { id: "preto", cor: "#000000" },
];

// As cores da CAIXA (`background` do `::cue`). O `rgb` vai como texto para
// entrar numa `rgba(...)` montada em JS — ver `fundoRgba`.
export const CORES_FUNDO = [
  { id: "preto", rgb: "0, 0, 0" },
  { id: "cinza", rgb: "38, 38, 44" },
  { id: "branco", rgb: "255, 255, 255" },
  { id: "azul", rgb: "8, 32, 64" },
];

// O "contorno" das legendas de TV (Character Edge do ExoPlayer): o `::cue`
// aceita `text-shadow`, e e' com varias sombras deslocadas de 1 px que se faz
// um contorno. "Realcado" e' uma sombra dura para baixo (o Raised da
// screenshot), "sombra" e' a suave que ja existia.
export const CONTORNOS = [
  { id: "", sombra: "none" },
  { id: "sombra", sombra: "0 1px 3px rgba(0, 0, 0, 0.95)" },
  {
    id: "contorno",
    sombra:
      "1px 0 0 #000, -1px 0 0 #000, 0 1px 0 #000, 0 -1px 0 #000, 1px 1px 0 #000, -1px 1px 0 #000, 1px -1px 0 #000, -1px -1px 0 #000",
  },
  { id: "realcado", sombra: "0 2px 0 #000, 0 4px 8px rgba(0, 0, 0, 0.9)" },
];

export const ROTULO_COR_TEXTO = {
  branco: "Branco", // i18n: rotulo de cor de legenda
  amarelo: "Amarelo", // i18n: rotulo de cor de legenda
  preto: "Preto", // i18n: rotulo de cor de legenda
};

export const ROTULO_COR_FUNDO = {
  preto: "Preto", // i18n: rotulo de cor de legenda
  cinza: "Cinza", // i18n: rotulo de cor de legenda
  branco: "Branco", // i18n: rotulo de cor de legenda
  azul: "Azul", // i18n: rotulo de cor de legenda
};

export const ROTULO_CONTORNO = {
  "": "Nenhum", // i18n: rotulo de contorno de legenda
  sombra: "Sombra", // i18n: rotulo de contorno de legenda
  contorno: "Contorno", // i18n: rotulo de contorno de legenda
  realcado: "Realçado", // i18n: rotulo de contorno de legenda
};

// Normaliza codigos de idioma variados (pt, pt-BR, por, en, eng...).
// Devolve 0 (nao corresponde), 1 (corresponde) ou 2 (corresponde em
// portugues de Portugal / ingles exato) para a preferencia dada.
function langScore(lang, pref) {
  const l = String(lang || "").toLowerCase().trim();
  if (pref === "pt") {
    if (l === "pt" || l === "por" || l === "pt-pt" || l === "por-pt") return 2;
    if (l.startsWith("pt") || l.startsWith("por") || l.startsWith("pob") || l.startsWith("pb")) return 1;
    return 0;
  }
  if (pref === "en") {
    if (l === "en" || l === "eng") return 2;
    if (l.startsWith("en") || l.startsWith("eng")) return 1;
    return 0;
  }
  return 0;
}

function melhorIndice(subtitles, idioma) {
  let best = -1;
  let bestScore = 0;
  (subtitles || []).forEach((s, i) => {
    const sc = langScore(s.lang, idioma);
    if (sc > bestScore) {
      bestScore = sc;
      best = i;
    }
  });
  return best;
}

// Indice da melhor legenda que corresponde ao idioma preferido (-1 se nenhum).
// Com a preferencia em portugues, se nao houver faixa portuguesa cai para o
// ingles — melhor uma legenda legivel do que o video sem legendas.
export function preferredIndex(subtitles, pref) {
  if (pref === "off") return -1;
  const escolhida = melhorIndice(subtitles, pref);
  if (escolhida >= 0 || pref !== "pt") return escolhida;
  return melhorIndice(subtitles, "en");
}

/**
 * A escolha automatica tendo em conta as faixas que ja' falharam.
 *
 * Se a preferida falhar (Cinejoy: o `pt` existe na lista mas o `.vtt` nao
 * responde), tenta o ingles se existir e tambem nao tiver falhado. Se nenhuma
 * servir devolve -1 (desligadas). `off` nunca liga nada sozinho.
 */
export function indiceAutomatico(subtitles, preferencia, falhados = []) {
  const falhou = (i) => Array.isArray(falhados) && falhados.includes(i);
  const preferida = preferredIndex(subtitles, preferencia);
  if (preferida < 0 || !falhou(preferida)) return preferida;
  if (preferencia === "off") return -1;
  const ingles = preferredIndex(subtitles, "en");
  if (ingles >= 0 && ingles !== preferida && !falhou(ingles)) return ingles;
  return -1;
}

/**
 * O que fazer quando a faixa `indice` falha ao carregar.
 *
 * - Escolha manual: limpa o estado (-1), sem trocar de legenda sozinho.
 * - Escolha automatica: guarda a falha e tenta o ingles (ver
 *   `indiceAutomatico`); se nao houver, devolve -1 (limpa).
 */
export function indiceDepoisDeFalha(subtitles, preferencia, indice, { manual = false, falhados = [] } = {}) {
  const atuais = Array.isArray(falhados) ? [...falhados] : [];
  if (manual) return { indice: -1, falhados: atuais };
  if (!atuais.includes(indice)) atuais.push(indice);
  return { indice: indiceAutomatico(subtitles, preferencia, atuais), falhados: atuais };
}

/** Limita um numero ao intervalo [min, max]. Devolve `porOmissao` se nao for numero. */
export function limitar(valor, min, max, porOmissao) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return porOmissao;
  return Math.min(max, Math.max(min, n));
}

/**
 * O atraso depois de um passo de teclado (`[` e `]`). `direcao` +1 atrasa mais.
 *
 * O passo e' 0,5 s — o mesmo do slider — e o resultado e' arredondado a uma
 * casa: `0,1 + 0,2` nao da' `0,3` em binario, e esse lixo ia parar ao URL
 * (`&atraso=0.30000000000000004`) e ao localStorage.
 */
export function passoAtraso(atual, direcao, passo = 0.5) {
  const base = limitar(atual, DELAY_MIN, DELAY_MAX, 0);
  const sinal = Number(direcao) < 0 ? -1 : 1;
  const n = Math.round((base + sinal * passo) * 10) / 10;
  return limitar(n, DELAY_MIN, DELAY_MAX, 0);
}

/**
 * O atraso como se escreve em pt-PT: "+0,5 s", "-1 s", "0 s".
 *
 * E' uma so' funcao porque o menu e o aviso das teclas mostram o mesmo numero:
 * dois formatos davam dois valores diferentes para o mesmo atraso.
 */
export function formatarAtraso(segundos) {
  const arredondado = Math.round(limitar(segundos, DELAY_MIN, DELAY_MAX, 0) * 10) / 10;
  if (arredondado === 0) return "0 s";
  const sinal = arredondado > 0 ? "+" : "-";
  const corpo = String(Math.abs(arredondado)).replace(".", ",");
  return sinal + corpo + " s";
}

/** A posicao vertical como se escreve no menu: "0%", "↑ 20%" ou "↓ 10%". */
export function formatarPosicao(valor) {
  const p = Math.round(limitar(valor, POSICAO_MIN, POSICAO_MAX, POSICAO_DEF));
  if (p === 0) return "0%";
  return p > 0 ? `↑ ${p}%` : `↓ ${Math.abs(p)}%`;
}

/** O tamanho escolhido, em escala. Desconhecido -> 1. */
export function tamanhoEscala(valor) {
  const achado = TAMANHOS.find((t) => t.id === valor);
  return achado ? achado.valor : 1;
}

/** A pilha de fontes do `::cue`. Vazio = a do sistema. */
export function fontePilha(valor) {
  const achado = FONTES.find((f) => f.id === valor);
  return achado ? achado.pilha : "";
}

/** A cor do texto do `::cue`. Desconhecida -> branco. */
export function corTextoHex(valor) {
  const achado = CORES_TEXTO.find((c) => c.id === valor);
  return achado ? achado.cor : "#ffffff";
}

/**
 * A cor da caixa de fundo, ja' com a opacidade embutida (`rgba(...)`).
 *
 * E' uma string montada aqui, e nao `rgb(var(--x) / var(--y))` no CSS, porque
 * o `::cue` do Chromium e' o sitio onde uma sintaxe mais nova falha em
 * silencio: a legenda ficava sem caixa e ninguem sabia por que. Uma `rgba()`
 * com numeros montados em JS e' testavel sem browser.
 */
export function fundoRgba(valor, opacidade) {
  const achado = CORES_FUNDO.find((c) => c.id === valor);
  const rgb = achado ? achado.rgb : "0, 0, 0";
  const op = limitar(opacidade, OPACIDADE_MIN, OPACIDADE_MAX, OPACIDADE_DEF);
  // Duas casas bastam: o `::cue` nao distingue 0,333 de 0,33 e o slider da'
  // passos de 0,05 — assim o valor no CSS nao tem 17 digitos.
  return `rgba(${rgb}, ${Math.round(op * 100) / 100})`; // i18n: CSS, nao e' texto de interface
}

/** A sombra (contorno) do `::cue`. Desconhecido -> sem contorno. */
export function sombraContorno(valor) {
  const achado = CONTORNOS.find((c) => c.id === valor);
  return achado ? achado.sombra : "none";
}

/**
 * Acrescenta o atraso pedido ao URL de uma legenda.
 *
 * `atraso` em SEGUNDOS (fracionario aceite). Devolve o URL sem mexer quando o
 * atraso e' 0 ou invalido — assim o caso normal nao paga nada.
 *
 * O `atraso` vai como parametro do nosso proxy, nao como fragmento: e' o
 * servidor que desloca os tempos. Um `#` seria perdido no pedido HTTP.
 */
/**
 * A unica faixa que o `<video>` deve montar: a escolhida.
 *
 * Montar as 20 e poucas `<track>` de uma vez fazia o browser pedir todos os
 * `.vtt` ao mesmo tempo; numa fonte cujos outros idiomas nao respondem, esses
 * pedidos pendurados prendiam as ligacoes e o video (HLS) ficava sem rede.
 * Devolve `null` quando o indice nao existe (ou esta' desligada).
 */
export function faixaAtiva(subtitles, selecionada) {
  if (!Array.isArray(subtitles)) return null;
  if (selecionada === null || selecionada === undefined || selecionada === "") return null;
  const i = Number(selecionada);
  if (!Number.isInteger(i) || i < 0 || i >= subtitles.length) return null;
  return subtitles[i];
}

export function urlComAtraso(url, atraso) {
  const base = String(url || "");
  const s = Number(atraso);
  if (!base || !Number.isFinite(s) || Math.round(s * 1000) === 0) return base;
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}atraso=${encodeURIComponent(String(s))}`;
}

/**
 * Os valores de CSS para o `::cue`, a partir das preferencias.
 *
 * Devolve um objecto com `--sub-*`, que o CSS consome. Tudo dentro dos limites:
 * um valor estragado nas Definicoes (ou escrito a mao no localStorage) nao pode
 * tornar a legenda invisivel ou ocupar o ecra inteiro.
 */
export function cssLegendas({
  tamanho = "normal",
  opacidade = OPACIDADE_DEF,
  fonte = "",
  contorno = "sombra",
  corTexto = "branco",
  corFundo = "preto",
  posicao = POSICAO_DEF,
} = {}) {
  const escala = tamanhoEscala(tamanho);
  const pilha = fontePilha(fonte);
  // Positivo no menu sobe; no CSS `translateY` negativo e' que sobe.
  const altura = Math.round(limitar(posicao, POSICAO_MIN, POSICAO_MAX, POSICAO_DEF));
  const deslocamento = altura === 0 ? 0 : -altura;
  return {
    // O `font-size` do `::cue` e' uma percentagem da ALTURA do video. O 5% e' o
    // valor por omissao do Chrome, para que "normal" seja o que era antes.
    "--sub-tamanho": String(escala),
    // O TEXTO e' sempre opaco: a opacidade agora e' a da caixa.
    "--sub-cor": corTextoHex(corTexto),
    "--sub-fundo": fundoRgba(corFundo, opacidade),
    "--sub-sombra": sombraContorno(contorno),
    "--sub-posicao": `${deslocamento}%`,
    ...(pilha ? { "--sub-fonte": pilha } : {}),
  };
}
