import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "../settings/SettingsContext.jsx";
import { preferredIndex } from "./subtitles.jsx";

// Qual legenda esta' a mostrar — e a garantia de que continua a mostrar depois
// de o atraso mudar.
//
// PORQUE NAO BASTA ESCOLHER UMA VEZ: o atraso vai no URL da faixa
// (`urlComAtraso`) e o React troca o `<track>` (a `key` tem o atraso). Uma
// faixa nova nasce DESLIGADA — sem `default` —, por isso mexer no atraso
// desligava a legenda que se estava a ver; so' voltava a clicar no menu.
// Reaplicar a escolha quando as faixas sao recriadas e' o que mantem a legenda
// no ecra enquanto se ajusta.
//
// Devolve { selecionada, selecionar }: o indice a mostrar (-1 = desligadas) e
// a accao manual do menu.
export function useSubtitleSelection({ videoRef, subtitles = [], delay = 0 }) {
  const { settings } = useSettings();
  const [selecionada, setSelecionada] = useState(-1);
  const escolhida = useRef(null); // escolha manual; null = ainda nao escolheu
  const assinaturaRef = useRef("");

  const aplicar = useCallback(
    (idx) => {
      const tracks = videoRef.current?.textTracks;
      if (tracks) {
        for (let k = 0; k < tracks.length; k++) {
          tracks[k].mode = k === idx ? "showing" : "hidden";
        }
      }
      setSelecionada((atual) => (atual === idx ? atual : idx));
    },
    [videoRef]
  );

  // A LISTA mudou (outra fonte, outro episodio): a escolha manual do titulo
  // anterior nao vale para esta. A assinatura e' feita dos URLs para o efeito
  // nao depender da identidade do array.
  const assinatura = subtitles.map((s) => s.url).join("|");
  const quantidade = subtitles.length;
  // A preferida do idioma nas Definicoes. Corre no render (e' barato) para o
  // efeito poder depender de um NUMERO: um array novo a cada render nao pode
  // cancelar o `requestAnimationFrame` que liga a legenda.
  const automatica = quantidade ? preferredIndex(subtitles, settings.subtitleLang) : -1;

  useEffect(() => {
    if (assinaturaRef.current !== assinatura) {
      assinaturaRef.current = assinatura;
      escolhida.current = null;
    }
    if (!quantidade) return;
    const idx = escolhida.current !== null ? escolhida.current : automatica;
    // `requestAnimationFrame`: as textTracks do <track> novo ainda nao estavam
    // registadas quando o efeito corre (era o que o `useAutoSubtitle` fazia).
    const id = requestAnimationFrame(() => aplicar(idx));
    return () => cancelAnimationFrame(id);
  }, [assinatura, quantidade, automatica, delay, aplicar]);

  // O `<video>` ganha o `src` DEPOIS de montar (`useHlsEngine`), e carregar um
  // recurso REINICIA as faixas de texto: a escolha aplicada no mount ficava a
  // "disabled" e a legenda so' aparecia quando se voltava a escolher no menu.
  // Reaplicar quando os metadados chegam cobre isso e a troca de episodio.
  const automaticaRef = useRef(automatica);
  automaticaRef.current = automatica;
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const aoCarregar = () => {
      const idx = escolhida.current !== null ? escolhida.current : automaticaRef.current;
      aplicar(idx);
    };
    video.addEventListener("loadedmetadata", aoCarregar);
    // Os metadados podem ter chegado antes de este efeito correr.
    if (video.readyState >= 1) aoCarregar();
    return () => video.removeEventListener("loadedmetadata", aoCarregar);
  }, [videoRef, aplicar]);

  const escolher = useCallback(
    (idx) => {
      escolhida.current = idx;
      aplicar(idx);
    },
    [aplicar]
  );

  return { selecionada, selecionar: escolher };
}
