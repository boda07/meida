import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "../settings/SettingsContext.jsx";
import { indiceAutomatico, indiceDepoisDeFalha } from "./legendas.js";

// Qual legenda esta' a mostrar — e a garantia de que continua a mostrar depois
// de o atraso mudar, e que uma faixa que falha nao deixa o estado preso.
//
// PORQUE NAO BASTA ESCOLHER UMA VEZ: o atraso vai no URL da faixa
// (`urlComAtraso`) e o texto e' buscado de novo. Uma faixa nova nasce
// DESLIGADA — sem `default` —, por isso mexer no atraso desligava a legenda
// que se estava a ver; so' voltava a clicar no menu.
// Reaplicar a escolha quando as faixas sao recriadas e' o que mantem a legenda
// no ecra enquanto se ajusta.
//
// FALHA DA PREFERIDA: se o `pt` existe na lista mas o `.vtt` nao carrega
// (Cinejoy), `indiceDepoisDeFalha` tenta o ingles; se nenhuma faixa carregar,
// o indice fica -1 (Desligadas) em vez de mostrar uma legenda que nao existe.
//
// Devolve { selecionada, selecionar, aoFalhar }: o indice a mostrar (-1 =
// desligadas), a accao manual do menu e o aviso de que uma faixa falhou.
export function useSubtitleSelection({ videoRef, subtitles = [], delay = 0 }) {
  const { settings } = useSettings();
  const [selecionada, setSelecionada] = useState(-1);
  const escolhida = useRef(null); // null = automatica; -1 = desligadas; >=0 = manual
  const assinaturaRef = useRef("");
  const falhados = useRef([]); // indices que falharam nesta lista
  const preferenciaRef = useRef(settings.subtitleLang);

  const aplicar = useCallback(
    (idx) => {
      const tracks = videoRef.current?.textTracks;
      if (tracks) {
        // So' existe uma `<track>` montada (a escolhida): o indice `idx` e' o
        // da lista de legendas, nao o da textTracks. Por isso mostra-se a unica
        // que la' esta' quando ha' escolha, em vez de comparar posicoes.
        for (let k = 0; k < tracks.length; k++) {
          tracks[k].mode = idx >= 0 ? "showing" : "disabled";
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
  // Se a lista ou o idioma preferido mudou, as falhas anteriores nao contam
  // para esta escolha.
  const listaMudou = assinaturaRef.current !== assinatura;
  const preferenciaMudou = preferenciaRef.current !== settings.subtitleLang;
  const falhadosContam = listaMudou || preferenciaMudou ? [] : falhados.current;
  // A preferida do idioma nas Definicoes, com recurso ao ingles se a
  // preferida ja' falhou. Corre no render (e' barato) para o efeito poder
  // depender de um NUMERO: um array novo a cada render nao pode cancelar o
  // `requestAnimationFrame` que liga a legenda.
  const automatica = quantidade
    ? indiceAutomatico(subtitles, settings.subtitleLang, falhadosContam)
    : -1;
  // Enquanto a lista e' nova, o indice guardado e' do titulo anterior: nao
  // pode renderizar a faixa errada (nem pedir o `.vtt` dela).
  const selecionadaEfetiva =
    !quantidade || listaMudou || selecionada >= quantidade ? -1 : selecionada;

  // Estado atual para o callback de falha (que chega depois de um fetch).
  const atualRef = useRef({});
  atualRef.current = {
    subtitles,
    assinatura,
    quantidade,
    preferencia: settings.subtitleLang,
    selecionada: selecionadaEfetiva,
  };

  useEffect(() => {
    if (assinaturaRef.current !== assinatura) {
      assinaturaRef.current = assinatura;
      escolhida.current = null;
      falhados.current = [];
    }
    if (preferenciaRef.current !== settings.subtitleLang) {
      preferenciaRef.current = settings.subtitleLang;
      falhados.current = [];
    }
    if (!quantidade) {
      setSelecionada(-1);
      return;
    }
    const idx = escolhida.current !== null ? escolhida.current : automatica;
    // `requestAnimationFrame`: as textTracks do <track> novo ainda nao estavam
    // registadas quando o efeito corre (era o que o `useAutoSubtitle` fazia).
    const id = requestAnimationFrame(() => aplicar(idx));
    return () => cancelAnimationFrame(id);
  }, [assinatura, quantidade, automatica, settings.subtitleLang, delay, selecionada, aplicar]);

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

  // O `SubtitleTracks` avisa quando o `.vtt` da faixa escolhida falha (timeout,
  // 522, rede). So' interessa se ainda for a faixa atual desta lista.
  const aoFalhar = useCallback(
    (idx) => {
      const dados = atualRef.current;
      if (!dados.quantidade || idx !== dados.selecionada) return;
      if (dados.assinatura !== assinaturaRef.current) return;
      const manual = escolhida.current !== null;
      const r = indiceDepoisDeFalha(dados.subtitles, dados.preferencia, idx, {
        manual,
        falhados: falhados.current,
      });
      falhados.current = r.falhados;
      // Escolha manual que falhou fica desligada (nao volta a tentar sozinha);
      // a automatica pode cair para o ingles ou para -1.
      if (manual) escolhida.current = -1;
      aplicar(r.indice);
    },
    [aplicar]
  );

  return { selecionada: selecionadaEfetiva, selecionar: escolher, aoFalhar };
}
