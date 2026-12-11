import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SubtitleTracks, SubtitleMenu, AtrasoLegendaAviso } from "./subtitles.jsx";
import PlayerControls from "./PlayerControls.jsx";
import QualityMenu from "./QualityMenu.jsx";
import { usePlayerShortcuts } from "./usePlayerShortcuts.js";
import { useVideoSync } from "../watchparty/useVideoSync.js";
import { useSettings } from "../settings/SettingsContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { pularVisivel, autoskipDestino, formatarTempo } from "./pularIntro.js";
import { useHlsEngine } from "./useHlsEngine.js";
import { useVideoProgress } from "./useVideoProgress.js";
import { useAtrasoLegenda } from "./useAtrasoLegenda.js";
import { useValorAdiado } from "./useValorAdiado.js";
import { useSubtitleSelection } from "./useSubtitleSelection.js";
import { useAvisoRapido } from "./useAvisoRapido.js";
import { useLegendasProprias } from "./useLegendasProprias.js";
import { api } from "../api/client.js";

// Player HLS próprio (sem anúncios) com legendas.
//
// `startAt` (s): retoma nessa posicao. `onProgress(p, d)`: chamado ~1x/5s.
// `onLoaded()`: chamado quando o video tem metadados.
// `intro` / `outro`: `{start, end}` em segundos, como o MegaPlay devolve.
// `pularIntro.js` — a logica e' pura e esta testada por mutacao.
export default function HlsPlayer({
  sources = [],
  subtitles = [],
  startAt,
  onProgress,
  onLoaded,
  onErro, // falha fatal irrecuperavel: o Player passa para a fonte seguinte
  intro = null,
  outro = null,
  fonte = "", // quem serve este video (o atraso das legendas e' por fonte)
  tipo = "", // "movie" | "tv" | "anime" — com o `id`, identifica o titulo
  id = "",
  season = null,
  episode = null,
}) {
  const t = useT();
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const { settings } = useSettings();
  // A resolucao do atraso vive aqui e nao no menu porque as <track> tambem
  // precisam dele (e' o URL delas que leva o `atraso`).
  const { atraso, definir: definirAtraso, ajustar } = useAtrasoLegenda({ fonte, tipo, id });
  // Legendas do utilizador: vivem no IndexedDB e entram na mesma lista das do
  // servidor. Sem isto, o PT-PT que falta no OpenSubtitles nao tinha solucao.
  const {
    extras: legendasProprias,
    carregar: carregarPropria,
    remover: removerPropria,
    erro: erroPropria,
    carregando: aCarregarPropria,
  } = useLegendasProprias({ tipo, id, season, episode });
  const todasAsLegendas = useMemo(
    () => [...subtitles, ...legendasProprias],
    [subtitles, legendasProprias]
  );
  // As <track> levam o atraso no URL: sem este adiamento, cada passo do teclado
  // (ou do slider) recarregava o .vtt. O menu e o aviso mostram `atraso` (o
  // imediato); so' o URL espera pelo fim do gesto.
  const atrasoAplicado = useValorAdiado(atraso, 250);
  const { selecionada, selecionar } = useSubtitleSelection({
    videoRef,
    subtitles: todasAsLegendas,
    delay: atrasoAplicado,
  });

  // Escolher a legenda recem-carregada. O `useSubtitleSelection` limpa a escolha
  // quando a lista muda (e' o que evita herdar a legenda de outro episodio), por
  // isso a escolha tem de ser pedida DEPOIS de a faixa existir.
  const pendenteRef = useRef(null);
  useEffect(() => {
    if (!pendenteRef.current) return;
    const idx = todasAsLegendas.findIndex((s) => s.id === pendenteRef.current);
    if (idx >= 0) {
      selecionar(idx);
      pendenteRef.current = null;
    }
  }, [todasAsLegendas, selecionar]);

  const carregarLegenda = useCallback(
    async (ficheiro) => {
      const novo = await carregarPropria(ficheiro);
      if (novo) pendenteRef.current = novo;
    },
    [carregarPropria]
  );

  const removerLegenda = useCallback(
    (idLegenda) => {
      if (todasAsLegendas[selecionada]?.id === idLegenda) selecionar(-1);
      removerPropria(idLegenda);
    },
    [todasAsLegendas, selecionada, selecionar, removerPropria]
  );
  const [avisoAtraso, mostrarAvisoAtraso] = useAvisoRapido();
  const src = sources[0]?.url;
  // `src` e' string: o `isM3U8` tem de ir a parte, senao o hook nunca o ve'.
  const isM3U8 = sources[0]?.isM3U8;
  useVideoSync(videoRef); // Watch Party: sincroniza play/pause/seek
  usePlayerShortcuts(videoRef, containerRef, {
    // `[` / `]` / `\`: atraso das legendas, com o valor no ecra.
    onAtraso: (direcao) => mostrarAvisoAtraso(ajustar(direcao)),
  });

  // ── Engine hls.js (qualidade + recuperacao de erros) ──
  const { niveis, nivelAuto, ativo, mudarQualidade } = useHlsEngine({
    src,
    isM3U8,
    videoRef,
    onErro,
  });

  // ── Reportar progresso ──
  useVideoProgress({ videoRef, onProgress });

  // ── Saude da fonte ──
  // Uma sessao por fonte: tempo ate' ao primeiro frame, travagens e se chegou
  // ao fim. E' enviada ao sair ou ao trocar de fonte, nao a cada segundo. So'
  // existe no player nativo — num iframe nao ha' eventos para medir.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src || !fonte || !tipo || !id) return undefined;
    const sessao = {
      inicio: performance.now(),
      primeiro: null,
      travagens: 0,
      terminou: false,
    };
    const aoDar = () => {
      if (sessao.primeiro == null) sessao.primeiro = performance.now() - sessao.inicio;
    };
    const aoEsperar = () => {
      sessao.travagens++;
    };
    const aoTerminar = () => {
      sessao.terminou = true;
    };
    video.addEventListener("playing", aoDar);
    video.addEventListener("waiting", aoEsperar);
    video.addEventListener("ended", aoTerminar);
    return () => {
      video.removeEventListener("playing", aoDar);
      video.removeEventListener("waiting", aoEsperar);
      video.removeEventListener("ended", aoTerminar);
      // Sem primeiro frame nao houve sessao: abrir a fonte e sair nao conta.
      if (sessao.primeiro == null) return;
      api
        .playSession({
          type: tipo,
          tmdbId: id,
          season,
          episode,
          source: fonte,
          startMs: Math.round(sessao.primeiro),
          stalls: sessao.travagens,
          completed: sessao.terminou,
        })
        .catch(() => {});
    };
  }, [src, fonte, tipo, id, season, episode]);

  // ── Pular a abertura e o fim ──
  // `tempo` e' o `currentTime`, mas NAO o metemos num `setState` a cada
  // `timeupdate`. So' se re-renderiza quando a decisao muda (aparece/
  // desaparece/salta).
  const [pulando, setPulando] = useState(null); // {tipo, destino} ou null
  const jaSaltou = useRef(new Set());

  const decidir = useCallback((video) => {
    if (!video) return;
    const tempo = video.currentTime;
    const duracao = video.duration;

    // Autoskip ligado: salta sozinho, uma vez, e sem mostrar botao.
    if (settings.autoskip) {
      const destino = autoskipDestino({
        intro,
        tempo,
        jaSaltou: jaSaltou.current,
        duracao,
      });
      if (destino != null) {
        saltarPara(destino, "intro");
        return;
      }
    }

    const v = pularVisivel({
      intro,
      outro,
      tempo,
      jaSaltou: jaSaltou.current,
      duracao,
    });
    setPulando((atual) => {
      if (!v) return atual === null ? atual : null;
      if (atual && atual.tipo === v.tipo && atual.destino === v.destino) return atual;
      return v;
    });
  }, [intro, outro, settings.autoskip]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onMeta = () => decidir(video);
    const onTime = () => decidir(video);
    video.addEventListener("loadedmetadata", onMeta);
    video.addEventListener("durationchange", onMeta);
    video.addEventListener("timeupdate", onTime);
    return () => {
      video.removeEventListener("loadedmetadata", onMeta);
      video.removeEventListener("durationchange", onMeta);
      video.removeEventListener("timeupdate", onTime);
    };
  }, [decidir]);

  // Episodio novo: o que se saltou no anterior nao vale para este.
  useEffect(() => {
    jaSaltou.current = new Set();
    setPulando(null);
  }, [src]);

  const saltarPara = (destino, tipo) => {
    const video = videoRef.current;
    if (!video) return;
    jaSaltou.current.add(tipo);
    video.currentTime = destino;
    setPulando(null);
    // O Watch Party tem de saber: um seek nosso que nao passa pelo `seeked`
    // do outro jogador deixa os participantes dessincronizados.
    video.dispatchEvent(new Event("seeked"));
  };

  // Retoma a meio (posicao guardada do "continua a ver") e avisa que ja ha video.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onMeta = () => {
      if (startAt != null && video.currentTime < 2) video.currentTime = startAt;
      onLoaded?.();
    };
    video.addEventListener("loadedmetadata", onMeta);
    return () => video.removeEventListener("loadedmetadata", onMeta);
  }, [src, startAt, onLoaded]);

  if (!src) return <p className="muted">{t("Sem fonte.")}</p>;

  return (
    <div className="vplayer">
      <div
        className="player"
        ref={containerRef}
        // Tocar no video alterna play/pausa. Sem `controls` nao ha' botao do
        // browser para isso, e o toque no video e' o gesto que toda a gente faz.
        onClick={(e) => {
          if (e.target.closest("button, input, .pc-seek, .pc-pop")) return;
          const v = videoRef.current;
          if (!v) return;
          if (v.paused) v.play().catch(() => {});
          else v.pause();
        }}
      >
        {/* SEM `controls`: a barra e' nossa (ver `PlayerControls.jsx`). */}
        <video ref={videoRef} autoPlay={settings.autoplay} crossOrigin="anonymous" playsInline>
          <SubtitleTracks subtitles={todasAsLegendas} delay={atrasoAplicado} />
        </video>
        {pulando && (
          <button
            type="button"
            className="skip-btn"
            onClick={() => saltarPara(pulando.destino, pulando.tipo)}
          >
            {pulando.tipo === "intro"
              ? t("Saltar a abertura")
              : t("Saltar o fim")}
            <span className="skip-btn-sub">{t("Ir para {t}", { t: formatarTempo(pulando.destino) })}</span>
          </button>
        )}
        {avisoAtraso !== null && <AtrasoLegendaAviso segundos={avisoAtraso} />}
        <PlayerControls videoRef={videoRef}>
          <QualityMenu
            niveis={niveis}
            nivelAuto={nivelAuto}
            ativo={ativo}
            onMudar={mudarQualidade}
          />
          <SubtitleMenu
            videoRef={videoRef}
            subtitles={todasAsLegendas}
            delay={atraso}
            onDelay={definirAtraso}
            selecionada={selecionada}
            onSelecionar={selecionar}
            onCarregar={carregarLegenda}
            onRemover={removerLegenda}
            carregando={aCarregarPropria}
            erroFicheiro={erroPropria}
          />
        </PlayerControls>
      </div>
    </div>
  );
}
