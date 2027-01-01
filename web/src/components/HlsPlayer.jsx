import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SubtitleTracks, SubtitleMenu, AtrasoLegendaAviso } from "./subtitles.jsx";
import PlayerControls from "./PlayerControls.jsx";
import QualityMenu from "./QualityMenu.jsx";
import SourceMenu from "./SourceMenu.jsx";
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
import { usePlayerGestos } from "./usePlayerGestos.js";
import { chaveDaRecap } from "./recapPlayer.js";
import MiniBarra from "./MiniBarra.jsx";
import { api } from "../api/client.js";

// Player HLS próprio (sem anúncios) com legendas.
//
// `startAt` (s): retoma nessa posicao. `onProgress(p, d)`: chamado ~1x/5s.
// `onLoaded()`: chamado quando o video tem metadados.
// `intro` / `outro`: `{start, end}` em segundos, como o MegaPlay devolve.
// `pularIntro.js` — a logica e' pura e esta testada por mutacao.
export default function HlsPlayer({
  autoIniciar = false,
  sources = [],
  subtitles = [],
  startAt,
  onProgress,
  onLoaded,
  onErro, // falha fatal irrecuperavel: o Player passa para a fonte seguinte
  erro: erroFonte = null, // nome da fonte que falhou (mostra o aviso dentro do player)
  onTentar, // (tempo) => void — o Player recria o hls.js e tenta outra vez
  intro = null,
  outro = null,
  recap = null,
  fonte = "", // quem serve este video (o atraso das legendas e' por fonte)
  tipo = "", // "movie" | "tv" | "anime" — com o `id`, identifica o titulo
  id = "",
  season = null,
  episode = null,
  fontes = [], // nomes das fontes disponiveis (para trocar dentro do player)
  fonteIndice = -1, // indice da que esta' a dar
  onEscolherFonte, // (i, tempoAtual) => void — escolhe a fonte i da lista
  titulo = "", // titulo do conteudo (para o mini-player)
  provedor = "", // provider da fonte (para o progresso no mini-player)
  onMiniInfo, // (info) => void — entrega a fonte atual ao mini-player
  mini = false, // modo compacto do mini-player
  temProximo = false,
  pedirConfirmacao = false, // no fim, pergunta "Ainda estás a ver?" em vez de contar
  onProximo, // (auto) => void — ir para o episodio seguinte
  tempoVivoRef = null, // ref com o segundo atual (para trocar de fonte/mini sem perder o ponto)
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
  const { selecionada, selecionar, aoFalhar } = useSubtitleSelection({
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
    saltoSegundos: settings.saltoSegundos,
    // `[` / `]` / `\`: atraso das legendas, com o valor no ecra.
    onAtraso: (direcao) => mostrarAvisoAtraso(ajustar(direcao)),
  });
  const gestos = usePlayerGestos({ videoRef, containerRef, ativo: !mini, saltoSegundos: settings.saltoSegundos });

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
    const aplicar = () => {
      if (startAt != null && video.currentTime < 2) video.currentTime = startAt;
    };
    const pronto = () => onLoaded?.();
    video.addEventListener("loadedmetadata", aplicar);
    video.addEventListener("canplay", pronto);
    // O `startAt` pode chegar depois dos metadados (ex.: abrir a ficha vindo do
    // mini-player, que procura o progresso guardado): se o video ainda esta'
    // no inicio, aplica-se ja' em vez de esperar por outro loadedmetadata.
    if (video.readyState >= 1) aplicar();
    if (video.readyState >= 3) pronto();
    return () => {
      video.removeEventListener("loadedmetadata", aplicar);
      video.removeEventListener("canplay", pronto);
    };
  }, [src, startAt, onLoaded]);

  // Segundo atual sempre a mao: o clique na fonte ou a saida da ficha leem o
  // tempo exato em vez do ultimo progresso (que chega a cada ~5 s).
  const ultimoTempo = useRef(null);
  useEffect(() => {
    ultimoTempo.current = null;
    const video = videoRef.current;
    if (!video) return undefined;
    const aoTempo = () => {
      // Ao desmontar a fonte, o hls.js pode emitir um último timeupdate a zero.
      if (video.readyState < 1) return;
      ultimoTempo.current = video.currentTime;
      if (tempoVivoRef) tempoVivoRef.current = video.currentTime;
    };
    video.addEventListener("timeupdate", aoTempo);
    video.addEventListener("seeked", aoTempo);
    return () => {
      video.removeEventListener("timeupdate", aoTempo);
      video.removeEventListener("seeked", aoTempo);
    };
  }, [tempoVivoRef, src]);

  // Mini-player: entrega a fonte atual ao Details (que a guarda para quando
  // se sair da ficha). Nao corre no proprio mini para nao haver eco.
  useEffect(() => {
    if (!onMiniInfo || mini) return;
    onMiniInfo({
      sources,
      subtitles,
      fonte,
      tipo,
      id,
      season,
      episode,
      titulo,
      provedor,
    });
  }, [onMiniInfo, mini, sources, subtitles, fonte, tipo, id, season, episode, titulo, provedor]);

  // Fim do episodio: uma so' sobreposicao no ecra — `null`, "pergunta"
  // ("Ainda estás a ver?", na maratona) ou os segundos que faltam para o
  // proximo episodio (conta 5 s e passa ao seguinte, se nao cancelares).
  const [fim, setFim] = useState(null);
  const onProximoRef = useRef(onProximo);
  useEffect(() => {
    onProximoRef.current = onProximo;
  }, [onProximo]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    const aoFim = () => {
      if (mini || !temProximo || !onProximoRef.current) return;
      setFim(pedirConfirmacao ? "pergunta" : 5);
    };
    const aoMexer = () => setFim(null);
    video.addEventListener("ended", aoFim);
    video.addEventListener("play", aoMexer);
    video.addEventListener("seeking", aoMexer);
    return () => {
      video.removeEventListener("ended", aoFim);
      video.removeEventListener("play", aoMexer);
      video.removeEventListener("seeking", aoMexer);
    };
  }, [src, mini, temProximo, pedirConfirmacao]);

  useEffect(() => {
    if (typeof fim !== "number") return undefined;
    if (fim <= 0) {
      setFim(null);
      onProximoRef.current?.(true);
      return undefined;
    }
    const id = setTimeout(() => {
      setFim((n) => (typeof n === "number" ? n - 1 : n));
    }, 1000);
    return () => clearTimeout(id);
  }, [fim]);

  let avisoGesto = null;
  if (gestos.aviso) {
    if (gestos.aviso.tipo === "seek") {
      const n = Math.abs(gestos.aviso.delta);
      avisoGesto = gestos.aviso.delta < 0 ? t("Retroceder {n} segundos", { n }) : t("Avançar {n} segundos", { n });
    } else {
      const rotulo = gestos.aviso.tipo === "brilho" ? t("Brilho") : t("Volume");
      avisoGesto = `${rotulo} ${gestos.aviso.valor}%`;
    }
  }

  const posicaoAtual = () => {
    const video = videoRef.current;
    return video?.readyState >= 1 ? video.currentTime : ultimoTempo.current ?? startAt ?? 0;
  };

  if (!src) return mini ? null : <p className="muted">{t("Sem fonte.")}</p>;

  if (mini) {
    return (
      <div
        className="player mini-player-video"
        ref={containerRef}
        onClick={(e) => {
          if (e.target.closest("button, input, select, .player-erro")) return;
          const v = videoRef.current;
          if (!v) return;
          if (v.paused) v.play().catch(() => {});
          else v.pause();
        }}
      >
        <video ref={videoRef} autoPlay crossOrigin="anonymous" playsInline>
          <SubtitleTracks subtitles={todasAsLegendas} delay={atrasoAplicado} selecionada={selecionada} onFalha={aoFalhar} />
        </video>
        {erroFonte && (
          <div className="player-erro" role="alert">
            <span className="player-erro-texto">{t("Não foi possível carregar o vídeo.")}</span>
            {onTentar && (
              <button
                type="button"
                className="player-reload"
                onClick={onTentar}
                title={t("Tentar de novo")}
              >
                {t("Tentar de novo")}
              </button>
            )}
          </div>
        )}
        {!erroFonte && <MiniBarra videoRef={videoRef} />}
      </div>
    );
  }

  return (
    <div className="vplayer">
      <div
        className="player"
        ref={containerRef}
        // Tocar no video alterna play/pausa. Sem `controls` nao ha' botao do
        // browser para isso, e o toque no video e' o gesto que toda a gente faz.
        // No ecra tatil o toque simples passa pelo gancho dos gestos (com
        // atraso para dar lugar ao duplo toque); `foiToque` ignora o clique
        // sintetico que vinha logo a seguir e alternava duas vezes.
        onClick={(e) => {
          if (gestos.foiToque()) return;
          if (
            e.target.closest(
              "button, input, select, .pc-seek, .pc-pop, .player-proximo, .player-erro"
            )
          )
            return;
          const v = videoRef.current;
          if (!v) return;
          if (v.paused) v.play().catch(() => {});
          else v.pause();
        }}
      >
        {/* SEM `controls`: a barra e' nossa (ver `PlayerControls.jsx`). */}
        <video ref={videoRef} autoPlay={settings.autoplay || autoIniciar} crossOrigin="anonymous" playsInline>
          <SubtitleTracks subtitles={todasAsLegendas} delay={atrasoAplicado} selecionada={selecionada} onFalha={aoFalhar} />
        </video>
        {gestos.brilho < 1 && (
          <div
            className="player-brilho"
            style={{ opacity: 1 - gestos.brilho }}
            aria-hidden="true"
          />
        )}
        {erroFonte && (
          <div className="player-erro" role="alert">
            <span className="player-erro-texto">{t("{fonte} falhou", { fonte: erroFonte })}</span>
            {onTentar && (
              <button
                type="button"
                className="player-reload"
                onClick={() => onTentar(posicaoAtual())}
                title={t("Tentar de novo")}
              >
                {t("Tentar de novo")}
              </button>
            )}
            {fontes.length > 1 && onEscolherFonte && (
              <button type="button" className="player-reload"
                onClick={() => onEscolherFonte((fonteIndice + 1) % fontes.length, posicaoAtual())}>
                {t("Mudar de fonte")}
              </button>
            )}
          </div>
        )}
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
        {gestos.aviso && (
          <div className={`player-gesto player-gesto-${gestos.aviso.tipo}`} role="status">
            {avisoGesto}
          </div>
        )}
        {fim != null && temProximo && (
          <div
            className={fim === "pergunta" ? "player-proximo player-maratona" : "player-proximo"}
            role={fim === "pergunta" ? "dialog" : "status"}
            aria-label={fim === "pergunta" ? t("Ainda estás a ver?") : undefined}
          >
            <p className="player-proximo-texto">
              {fim === "pergunta"
                ? t("Ainda estás a ver?")
                : t("Próximo episódio em {n} s", { n: fim })}
            </p>
            <div className="player-proximo-acoes">
              <button
                type="button"
                className="player-proximo-ver"
                onClick={() => {
                  setFim(null);
                  onProximoRef.current?.();
                }}
              >
                {fim === "pergunta" ? t("Continuar a ver") : t("Ver agora")}
              </button>
              <button
                type="button"
                className="player-proximo-cancelar"
                onClick={() => setFim(null)}
              >
                {fim === "pergunta" ? t("Parar") : t("Cancelar")}
              </button>
            </div>
          </div>
        )}
        <PlayerControls
          videoRef={videoRef}
          src={src}
          isM3U8={isM3U8 !== false}
          intro={intro}
          outro={outro}
          recap={recap}
          chaveRecap={chaveDaRecap(tipo, id, season, episode)}
          erro={erroFonte}
          opcoes={(
            <>
              <SourceMenu
                fontes={fontes}
                fonteIndice={fonteIndice}
                onEscolher={(i) =>
                  onEscolherFonte?.(i, videoRef.current?.currentTime ?? null)
                }
              />
              <QualityMenu
                niveis={niveis}
                nivelAuto={nivelAuto}
                ativo={ativo}
                onMudar={mudarQualidade}
              />
            </>
          )}
        >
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
