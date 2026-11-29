import { useCallback } from "react";
import { useSettings } from "../settings/SettingsContext.jsx";
import {
  TAMANHOS,
  FONTES,
  OPACIDADE_MIN,
  OPACIDADE_MAX,
  OPACIDADE_DEF,
  limitar,
} from "./legendas.js";

// Preferencias de exibicao de legendas.
//
// Responsabilidade unica: ler/escrever tamanho, opacidade do FUNDO, fonte,
// contorno, cores e atraso via `useSettings`, com validacao de intervalos.
//
// O ATRASO nao esta aqui de proposito: e' por (fonte, titulo) e vive em
// `useAtrasoLegenda` + `storage/atrasosLegenda.js`.
//
// Devolve: { subTamanho, subOpacidade, subFonte, subContorno, subCorTexto,
//           subCorFundo, updateSubtitles }
export function useSubtitlePreferences() {
  const { settings, update } = useSettings();

  const subTamanho = settings.subTamanho || "normal";
  const subOpacidade = limitar(
    Number(settings.subOpacidade ?? OPACIDADE_DEF),
    OPACIDADE_MIN,
    OPACIDADE_MAX,
    OPACIDADE_DEF
  );
  const subFonte = settings.subFonte || "";
  const subContorno =
    settings.subContorno === undefined ? "sombra" : String(settings.subContorno);
  const subCorTexto = settings.subCorTexto || "branco";
  const subCorFundo = settings.subCorFundo || "preto";

  const updateSubtitles = useCallback(
    (campo, valor) => {
      update({ [campo]: valor });
    },
    [update]
  );

  return {
    subTamanho,
    subOpacidade,
    subFonte,
    subContorno,
    subCorTexto,
    subCorFundo,
    updateSubtitles,
    TAMANHOS,
    FONTES,
    OPACIDADE_MIN,
    OPACIDADE_MAX,
    OPACIDADE_DEF,
  };
}
