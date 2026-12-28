// A camada de traducao da interface.
//
// PORQUE ISTO EXISTE (2026-10-10): a app era toda em portugues hardcoded, o que
// deixava de fora qualquer pessoa que so' falasse ingles. Este modulo e' a
// infrastructure que falta: deteta o idioma, guarda a escolha e traduz.
//
// COMO FUNCIONA — tres pecas:
//   1. `DICIONARIO` (em `traducoes.js`) tem as duas linguas. O portugues e' a
//      lingua de origem: a chave e' o proprio texto em portugues.
//   2. `detectarIdioma()` le o que o browser pede (`navigator.language`).
//   3. `I18nProvider` (aqui) junta as duas e da o `t()` a toda a app.
//
// A CHAVE E' O PROPRIO TEXTO EM PORTUGUES, e nao um identificador tipo "nav.home".
// Parece menos limpo, mas e' o que torna isto barato e impossible de errar: se a
// chave nao existe no ingles, o `t()` devolve o portugues — a interface nunca
// fica com um `nav.home` a nu no ecra. O preco e' que se um dia se mudar uma
// palavra no interface sem mudar a chave, essa linha volta ao portugues; por isso
// o `testar-i18n.mjs` avisa quando um texto em portugues nao tem traducao.
//
// SO' INGLES E PORTUGUES de momento. Acrescentar uma terceira e' meter um bloco
// novo em `traducoes.js` e o codigo do pais em `detectarIdioma` — mais nada.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DICIONARIO, IDIOMAS, registarDicionarioIngles } from "./traducoes.js";
// A MESMA funcao que o `api/client.js` usa para as mensagens de erro do
// servidor. Importar em vez de reimplementar: se os dois divergissem, o `t()` e
// a traducao do erro dariam resultados diferentes para o mesmo texto.
import { traduzir } from "./traduzir.js";

export { traduzir };

// Exportado para o `ErrorBoundary`, que e' uma `class` e por isso nao pode usar
// o hook `useT()`: uma class le' o contexto por `static contextType`.
export const I18nContext = createContext(null);

const CHAVE_IDIOMA = "meida:idioma";

/**
 * O idioma pedido pelo browser. `navigator.language` vem tipo "en-GB" ou
 * "pt-PT"; so interessa a parte antes do "-".
 *
 * O que o browser pede NAO e' o que a pessoa prefere necessarily (alguem com o
 * browser em portugues a ver series em ingles), por isso isto e' so' o ponto de
 * partida — e' por isso que a escolha fica guardada e ganha a este valor.
 */
export function detectarIdioma() {
  if (typeof navigator === "undefined") return "pt";
  // `languages` e' a lista por ordem de preferencia; o primeiro que a app sabe
  // e' o melhor palpite. O `language` e' o fallback para browsers antigos.
  const lista =
    Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language || ""];
  for (const bruto of lista) {
    const curto = String(bruto || "").slice(0, 2).toLowerCase();
    if (IDIOMAS.includes(curto)) return curto;
  }
  return "pt";
}

/** O idioma guardado, ou o do browser se nunca houve escolha. */
export function idiomaSalvo() {
  try {
    const g = localStorage.getItem(CHAVE_IDIOMA);
    if (g && IDIOMAS.includes(g)) return g;
  } catch {
    /* modo privado sem localStorage */
  }
  return detectarIdioma();
}

// O `t()` que os componentes usam vem do `useT()` abaixo. A funcao pura
// `traduzir` vem de `traduzir.js` (importada acima e reexportada), para o
// `api/client.js` usar exactamente a mesma sem duplicar o codigo.
//
// Para usar nos componentes: `t("texto em portugues", { n: 12 })`. A chave tem de
// ser um LITERAL — `t(variavel)` traduz, `t("texto")` traduz; `t(algo)` calculado
// nao encontra nada e devolve o que recebeu.

export function I18nProvider({ children }) {
  const [idioma, definirIdioma] = useState(() => idiomaSalvo());

  // Na build o bloco EN sai do bundle principal: quem comeca em PT e troca
  // para EN nas Definicoes tem de carregar o chunk (ou usar a copia que o
  // servidor inlinou no HTML) antes de o React voltar a desenhar com EN.
  const garantirDicionarioIngles = useCallback(async () => {
    const embutido = typeof window !== "undefined" ? window.__MEIDA_DICIONARIO_EN__ : null;
    if (embutido && typeof embutido === "object") {
      registarDicionarioIngles(embutido);
      return;
    }
    if (Object.keys(DICIONARIO.en || {}).length) return;
    try {
      const mod = await import("virtual:dicionario-ingles.js");
      registarDicionarioIngles(mod.default);
    } catch {
      /* sem dicionario ingles: a chave PT fica como texto */
    }
  }, []);

  const mudarIdioma = useCallback(
    async (novo) => {
      if (!IDIOMAS.includes(novo)) return;
      if (novo === "en") await garantirDicionarioIngles();
      definirIdioma(novo);
      try {
        localStorage.setItem(CHAVE_IDIOMA, novo);
      } catch {
        /* modo privado sem localStorage: o idioma dura so' esta sessao */
      }
      // O `lang` do <html> e' o que o leitor de ecra usa para escolher a voz, e
      // o que o browser usa para `spellcheck`. Sem isto, o texto english ficava
      // com a pronuncia portuguesa.
      document.documentElement.lang = novo;
    },
    [garantirDicionarioIngles]
  );

  // Apanha o idioma logo a abrir, antes do primeiro render util: sem este efeito
  // havia um instante com a interface em portugues e depois em ingles.
  useEffect(() => {
    document.documentElement.lang = idioma;
  }, [idioma]);

  // O valor e' um objecto novo de cada vez que o idioma muda, para os
  // componentes que so' usam `t()` re-renderizarem. O `t` e' memoizado para nao
  // mudar de identidade a cada render (isso rebateria a app inteira).
  const valor = useMemo(() => {
    const t = (texto, valores) => traduzir(texto, valores, idioma);
    t.idioma = idioma;
    t.mudarIdioma = mudarIdioma;
    t.linguas = IDIOMAS;
    return t;
  }, [idioma, mudarIdioma]);

  return <I18nContext.Provider value={valor}>{children}</I18nContext.Provider>;
}

/** Atalho: `const t = useT()` e depois `t("Início")`. */
export function useT() {
  return useContext(I18nContext);
}