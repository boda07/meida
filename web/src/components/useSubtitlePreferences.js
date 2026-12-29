import { useCallback } from "react";
import { useSettings } from "../settings/SettingsContext.jsx";
import {
  TAMANHOS,
  FONTES,
  OPACIDADE_MIN,
  OPACIDADE_MAX,
  OPACIDADE_DEF,
  POSICAO_MIN,
  POSICAO_MAX,
  POSICAO_DEF,
  limitar,
} from "./legendas.js";
import { valoresDeLegenda } from "./subPresets.js";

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
  const subPosicao = Math.round(
    limitar(Number(settings.subPosicao ?? POSICAO_DEF), POSICAO_MIN, POSICAO_MAX, POSICAO_DEF)
  );

  const updateSubtitles = useCallback(
    (campo, valor) => {
      update({ [campo]: valor });
    },
    [update]
  );

  // Um preset grava os seis valores num so' patch. Seis chamadas a
  // `updateSubtitles` davam seis escritas no localStorage e seis renders.
  const aplicarPreset = useCallback(
    (valores) => {
      if (valores) update({ ...valores });
    },
    [update]
  );

  const presetGuardado =
    settings.subPresetGuardado && typeof settings.subPresetGuardado === "object"
      ? settings.subPresetGuardado
      : null;

  // "Guardar atual" copia o que esta' no ecra para um preset com nome proprio.
  // Nao mexe nos tres presets fixes, que sao o ponto de partida.
  const guardarPresetAtual = useCallback(() => {
    update({ subPresetGuardado: valoresDeLegenda(settings) });
  }, [update, settings]);

  return {
    subTamanho,
    subOpacidade,
    subFonte,
    subContorno,
    subCorTexto,
    subCorFundo,
    subPosicao,
    updateSubtitles,
    aplicarPreset,
    presetGuardado,
    guardarPresetAtual,
    TAMANHOS,
    FONTES,
    OPACIDADE_MIN,
    OPACIDADE_MAX,
    OPACIDADE_DEF,
  };
}
