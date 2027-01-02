import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useT } from "../i18n/I18nContext.jsx";
// O pedido de ecra inteiro passa pelo modulo para o erro deixar de ir para o
// lixo. O nome local abaixo (`ecraInteiro_`) e' para nao chocar com o import.
import { ecraInteiro as ecraInteiro_ } from "./ecraInteiro.js";
import { useVideoState } from "./useVideoState.js";
import { useVolumeMemory } from "./useVolumeMemory.js";
import { ligarEventosDaBarra } from "./barraPlayer.js";
import PlayerSettings from "./PlayerSettings.jsx";
import EnviarParaTv from "./EnviarParaTv.jsx";
import { useVelocidade } from "./useVelocidade.js";
import { useAspeto } from "./useAspeto.js";
import { useTemporizadorSono } from "./useTemporizadorSono.js";
import { destinoDoSalto, intervaloSalto } from "./tempoPlayer.js";
import { useSettings } from "../settings/SettingsContext.jsx";
import { destinoRecap, guardarRecap, lerRecap, recapNoVideo } from "./recapPlayer.js";

import { formatarTempo } from "./pularIntro.js";

// Barra de controlos do player, NOSSA.
//
// PORQUE NAO USAR OS DO BROWSER: a barra que o `<video controls>` desenha
// pertence ao browser. Nao e' DOM, nao tem posicao que se possa ler, e nao ha'
// CSS nem biblioteca que meta um botao dentro dela — era exactamente o
// problema do botao de legendas, que ficava a chocar com os botoes do volume
// porque os dois tentavam ocupar o mesmo sitio. Aqui a barra e' nossa e cada
// botao esta' onde o quisermos.
//
// O `<video>` fica SEM `controls`. Tudo o que se perderia (play, volume, seek,
// ecra inteiro) e' reimplementado aqui em cima do `videoRef`, que ja existia.
//
// O que fica de fora, de proposito: a barra de "atraso" do seek. Nao ha'
// nada no site que a use e seria mais um controlo numa barra ja' apertada.
//
// O preenchimento da barra do seek e' actualizado por um REF (via
// `useVideoState`) e nao por estado: o `timeupdate` dispara ~4x por segundo,
// e um render por quarto de segundo faria o componente inteiro redesenhar-se.

const OCULTAR_MS = 2600;

export default function PlayerControls({ videoRef, children, opcoes, intro, outro, erro, src, isM3U8, recap, chaveRecap }) {
  const t = useT();
  const { settings, update } = useSettings();
  const salto = intervaloSalto(settings.saltoSegundos);
  const [recapManual, setRecapManual] = useState(null);
  const [marcaRecap, setMarcaRecap] = useState(null);
  const recapGuardado = useMemo(() => chaveRecap ? lerRecap(chaveRecap) : null, [chaveRecap]);
  const [aDar, setADar] = useState(true); // a reproduzir? (para esconder a barra)
  const [barraVisivel, setBarraVisivel] = useState(true);

  // Definicoes do leitor: velocidade, encaixe/brilho e temporizador de sono.
  // Cada gancho trata da sua parte (lembrar e aplicar ao <video>).
  const { velocidade, definir: definirVelocidade } = useVelocidade(videoRef);
  const { aspeto, mudarAspeto, brilho, mudarBrilho } = useAspeto(videoRef);
  const {
    minutos: sonoMinutos,
    restante: sonoRestante,
    definir: definirSono,
  } = useTemporizadorSono(videoRef);

  // Estado do video (duracao, segundo, volume, mudo, buffering, piP) +
  // refs da barra de seek e zona carregada. Sincronizado por `useVideoState`.
  const {
    duracao,
    segundo,
    volume,
    mudo,
    buffering,
    piP,
    preenchimentoRef,
    bolinhaRef,
    carregadoRef,
    arrastoRef,
    pintar,
  } = useVideoState(videoRef);
  const intervaloManual = recapManual && recapManual.chave === chaveRecap ? recapManual.valor : recapGuardado;
  const janelaRecap = recapNoVideo(intervaloManual ?? recap, duracao);
  const pularRecap = destinoRecap(janelaRecap, segundo, duracao);
  const inicioRecap = marcaRecap?.chave === chaveRecap ? marcaRecap?.tempo : null;

  function marcarInicioRecap() {
    const tempo = videoRef.current?.currentTime;
    if (Number.isFinite(tempo)) setMarcaRecap({ chave: chaveRecap, tempo });
  }

  function alterarRecap(valor) {
    if (!chaveRecap) return;
    guardarRecap(chaveRecap, valor);
    setRecapManual({ chave: chaveRecap, valor });
    setMarcaRecap(null);
  }

  function marcarFimRecap() {
    if (inicioRecap == null) return;
    const video = videoRef.current;
    const janela = recapNoVideo({ start: inicioRecap, end: video?.currentTime }, video?.duration);
    if (janela) alterarRecap(janela);
  }

  function saltarRecap() {
    const video = videoRef.current;
    if (!video) return;
    const destino = destinoRecap(janelaRecap, video.currentTime, video.duration);
    if (destino == null) return;
    video.currentTime = destino;
    video.dispatchEvent(new Event("seeked"));
  }

  // Persiste volume/mudo no localStorage e restaura ao montar um video novo.
  useVolumeMemory(videoRef);

  const ultimoVolumeRef = useRef(1); // volume antes de se por a 0 / mudo
  const temporizadorRef = useRef(null);

  // ---- mostrar/esconder ----------------------------------------------------
  // Esconde-se quando esta' a dar e o rato esta' parado. Quando esta' em pausa
  // fica sempre a mostra — senao nao ha' como carregar no play.
  const mostrar = useCallback(() => {
    setBarraVisivel(true);
    clearTimeout(temporizadorRef.current);
    temporizadorRef.current = setTimeout(() => {
      const v = videoRef.current;
      // So' esconde se estiver a dar. Mexer o rato (ou tocar) reinicia este
      // temporizador; em pausa o video nao esta' a dar, por isso fica a' vista.
      if (v && !v.paused) setBarraVisivel(false);
    }, OCULTAR_MS);
  }, [videoRef]);

  useEffect(() => {
    mostrar();
    return () => clearTimeout(temporizadorRef.current);
  }, [mostrar]);

  // O alvo dos eventos e' o CONTENTOR do player, e nao a barra: escondida, a
  // barra tem `pointer-events: none` e nunca recebia o `mousemove` que a havia
  // de mostrar — ficava escondida para sempre (B1). O `.player` continua a
  // receber o rato por cima do <video>.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const alvo = video.closest(".player") || video.parentElement || video;
    // O `aDar` tambem estava sempre a `true` (ninguem o atualizava): o botao
    // mostrava sempre "Pausar", mesmo com o video parado.
    setADar(!video.paused);
    return ligarEventosDaBarra({
      alvo,
      video,
      mostrar,
      aoPlay: () => setADar(true),
      aoPause: () => setADar(false),
    });
  }, [mostrar, videoRef]);

  // ---- seek ----------------------------------------------------------------
  const fracaoDoPonteiro = (e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    if (r.width <= 0) return 0;
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  };

  const previaRef = useRef(null);
  const mostrarTempo = (e) => {
    const f = fracaoDoPonteiro(e);
    const previa = previaRef.current;
    if (duracao && previa) {
      previa.hidden = false;
      previa.style.setProperty("--posicao", (f * 100) + "%");
      previa.textContent = formatarTempo(f * duracao);
    }
    if (arrastoRef.current !== null) {
      arrastoRef.current = f;
      pintar();
    }
  };

  const aoArrancar = (e) => {
    if (!duracao || !e.isPrimary || e.button !== 0) return;
    arrastoRef.current = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    mostrarTempo(e);
  };

  const terminar = (e) => {
    if (!e.isPrimary) return;
    const f = arrastoRef.current;
    arrastoRef.current = null;
    previaRef.current.hidden = true;
    const video = videoRef.current;
    if (f !== null && e.type === "pointerup" && video && duracao) {
      video.currentTime = f * duracao;
      video.dispatchEvent(new Event("seeked"));
    }
    pintar();
    mostrar();
  };

  // ---- acoes ---------------------------------------------------------------
  // Saltar 10 s para tras/frente. A conta (limites 0 e duracao) esta' em
  // `tempoPlayer.js`, pura e testada.
  const saltar = (delta) => {
    const video = videoRef.current;
    if (!video) return;
    const destino = destinoDoSalto(video.currentTime, video.duration, delta);
    if (!Number.isFinite(destino)) return;
    video.currentTime = destino;
  };

  const alternarPlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  const alternarMudo = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted || video.volume === 0) {
      // Repõe o som: tira o mudo e, se o volume estava a 0, devolve o ultimo
      // volume (ou 0.5 se nunca houve um).
      video.muted = false;
      if (video.volume === 0) {
        const v = ultimoVolumeRef.current || 0.5;
        video.volume = v;
      }
    } else {
      // Guarda o volume atual e silencia.
      ultimoVolumeRef.current = video.volume;
      video.muted = true;
    }
    // O evento `volumechange` (capturado por `useVideoState`) atualiza o
    // estado React (volume/mudo) e o `useVolumeMemory` persiste no localStorage.
  };

  const mudarVolume = (e) => {
    const video = videoRef.current;
    if (!video) return;
    const v = Number(e.target.value);
    video.volume = v;
    ultimoVolumeRef.current = v;
    // Tocar no volume tira o mudo — como em qualquer player.
    if (v > 0) video.muted = false;
    // O evento `volumechange` (capturado por `useVideoState`) atualiza o
    // estado React (volume/mudo) e o `useVolumeMemory` persiste no localStorage.
  };

  const ecraInteiro = () => {
    const v = videoRef.current;
    const alvo = v?.closest(".player") || v;
    if (!alvo) return;
    ecraInteiro_(alvo);
  };

  // Velocidade de reproducao: o botao cicla entre 0.5x, 1x, 1.5x e 2x; o
  // painel de definicoes tem a lista toda e usa o mesmo estado.
  const VELOCIDADES = [0.5, 1, 1.5, 2];
  const alternarVelocidade = () => {
    const video = videoRef.current;
    if (!video) return;
    const atual = video.playbackRate || 1;
    const prox = VELOCIDADES.find((v) => v > atual) || VELOCIDADES[0];
    definirVelocidade(prox);
  };

  // Picture-in-picture: sai do video para uma janela flutuante.
  const alternarPiP = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (piP) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch (e) {
      // Nao suportado ou bloqueado pelo browser: ignora silenciosamente.
    }
  };

  return (
    <>
      {buffering && !erro && (
        <div role="status" className="pc-espera">
          <span className="pc-buffering" aria-hidden="true" />
          {t("A carregar…")}
        </div>
      )}
      <div onFocus={mostrar} className={`pc-barra ${barraVisivel ? "visivel" : "escondida"}`}>
        {/* A barra do seek e' a coisa mais larga de toda a barra: e' onde o rato
            vai por defeito, e e' o que o browser faz. */}
        <div
          className="pc-seek"
          onPointerDown={aoArrancar}
          onPointerMove={(e) => e.isPrimary && mostrarTempo(e)}
          onPointerLeave={() => { if (arrastoRef.current === null) previaRef.current.hidden = true; }}
          onPointerUp={terminar}
          onPointerCancel={terminar}
          onKeyDown={(e) => {
            if (!duracao || e.altKey || e.ctrlKey || e.metaKey) return;
            const passos = { ArrowRight: salto, ArrowUp: salto, ArrowLeft: -salto, ArrowDown: -salto, Home: -duracao, End: duracao };
            if (!Object.hasOwn(passos, e.key)) return;
            e.preventDefault();
            e.stopPropagation();
            saltar(passos[e.key]);
          }}
          role="slider"
          tabIndex={0}
          aria-label={t("Posição no vídeo")}
          aria-valuemin={0}
          aria-valuemax={Math.max(0, Math.floor(duracao))}
          aria-valuenow={segundo}
          aria-valuetext={formatarTempo(segundo)}
        >
          <span ref={previaRef} className="pc-previa" hidden />
          <div className="pc-seek-trilho">
            {/* Zona carregada (buffered), atras da barra de progresso. */}
            <div className="pc-seek-carregado" ref={carregadoRef} />
            <div className="pc-seek-cheio" ref={preenchimentoRef} />
            {[intro, outro].map((parte, i) => parte && parte.start >= 0 && parte.start < duracao && parte.end > parte.start && (
              <span key={i} className="pc-marca" aria-hidden="true"
                style={{ left: (parte.start / duracao * 100) + "%", width: ((Math.min(parte.end, duracao) - parte.start) / duracao * 100) + "%" }} />
            ))}
            <div className="pc-seek-bolinha" ref={bolinhaRef} />
          </div>
        </div>

        <div className="pc-linha">
          <button
            type="button"
            className="pc-btn"
            onClick={alternarPlay}
            title={aDar ? t("Pausar vídeo") : t("Reproduzir")}
            aria-label={aDar ? t("Pausar vídeo") : t("Reproduzir")}
          >
            {aDar ? <IconPausa /> : <IconPlay />}
          </button>

          <button
            type="button"
            className="pc-btn pc-btn-skip"
            onClick={() => saltar(-salto)}
            title={t("Retroceder {n} segundos", { n: salto })}
            aria-label={t("Retroceder {n} segundos", { n: salto })}
          >
            <IconSaltar segundos={salto} />
          </button>
          <button
            type="button"
            className="pc-btn pc-btn-skip"
            onClick={() => saltar(salto)}
            title={t("Avançar {n} segundos", { n: salto })}
            aria-label={t("Avançar {n} segundos", { n: salto })}
          >
            <IconSaltar avancar segundos={salto} />
          </button>

          <span className="pc-tempo">
            {formatarTempo(segundo)}
            <span className="pc-tempo-de">/{formatarTempo(duracao)}</span>
          </span>

          {sonoMinutos > 0 && (
            <span className="pc-sono" title={t("Temporizador de sono")}>
              <IconSono />
              {formatarTempo(sonoRestante)}
            </span>
          )}

          <div className="pc-vazio" />

          {/* Os botoes que o `children` traz (o de legendas) entram aqui, na
              ordem que o `Player` quiser — e' a barra que decide a posicao. */}
          {children}

          <div className="pc-volume">
            <button
              type="button"
              className="pc-btn"
              onClick={alternarMudo}
              title={mudo || volume === 0 ? t("Com som") : t("Sem som")}
              aria-label={mudo || volume === 0 ? t("Com som") : t("Sem som")}
            >
              {mudo || volume === 0 ? <IconMudo /> : <IconVolume />}
            </button>
            <input
              type="range"
              className="pc-volume-tilho"
              min="0"
              max="1"
              step="0.05"
              value={mudo ? 0 : volume}
              onChange={mudarVolume}
              aria-label={t("Volume")}
            />
          </div>

          <PlayerSettings
            opcoes={opcoes}
            onLegendas={() => {
              const atalho = videoRef.current?.closest(".player")?.querySelector(".sub-cc-btn");
              atalho?.focus({ preventScroll: true });
              atalho?.click();
            }}
            salto={salto}
            onSalto={(valor) => update({ saltoSegundos: valor })}
            recap={chaveRecap ? {
              janela: janelaRecap,
              manual: Boolean(intervaloManual),
              inicio: inicioRecap,
              podeMarcar: Number.isFinite(duracao) && duracao > 0,
              podeFechar: inicioRecap != null && Boolean(recapNoVideo({ start: inicioRecap, end: segundo }, duracao)),
              marcarInicio: marcarInicioRecap,
              marcarFim: marcarFimRecap,
              limpar: () => alterarRecap(null),
            } : null}
            ciclo={(
              <button
                type="button"
                className="pc-btn pc-btn-vel"
                onClick={alternarVelocidade}
                title={`x${velocidade} ${t("Velocidade")}`}
                aria-label={`x${velocidade} ${t("Velocidade")}`}
              >
                <IconVelocidade velocidade={velocidade} />
              </button>
            )}
            janela={document.pictureInPictureEnabled && (
              <button
                type="button"
                className="pc-btn pc-btn-pip"
                onClick={alternarPiP}
                title={piP ? t("Sair do picture-in-picture") : t("Picture-in-picture")}
                aria-label={piP ? t("Sair do picture-in-picture") : t("Picture-in-picture")}
              >
                <IconPiP ativo={piP} />
                {piP ? t("Sair do picture-in-picture") : t("Picture-in-picture")}
              </button>
            )}
            velocidade={velocidade}
            onVelocidade={definirVelocidade}
            aspeto={aspeto}
            onAspeto={mudarAspeto}
            brilho={brilho}
            onBrilho={mudarBrilho}
            sono={sonoMinutos}
            sonoRestante={sonoRestante}
            onSono={definirSono}
          />
          <EnviarParaTv key={src} videoRef={videoRef} src={src} isM3U8={isM3U8} />
          <button
            type="button"
            className="pc-btn"
            onClick={ecraInteiro}
            title={t("Ecra inteiro")}
            aria-label={t("Ecra inteiro")}
          >
            <IconEcraInteiro />
          </button>
        </div>
      </div>
      {pularRecap != null && !erro && (
        <button type="button" className="skip-btn pc-saltar-recap" onClick={saltarRecap}>
          {t("Saltar recapitulação")}
        </button>
      )}
    </>
  );
}

/* Os icones sao SVG inline (como os de `icons.jsx`), para a barra nao depender
   de um ficheiro partilhado so para estes quatro. */

function IconPlay() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function IconPausa() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
    </svg>
  );
}

function IconVolume() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

function IconMudo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none" />
      <path d="m16 9 5 6M21 9l-5 6" />
    </svg>
  );
}

function IconEcraInteiro() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" />
    </svg>
  );
}

function IconVelocidade({ velocidade }) {
  // So' o multiplicador, sem triangulo: o triangulo era exactamente o icone
  // do play e, com as linhas e o texto por cima, parecia um segundo play
  // avariado. O botao ja' tem o nome "Velocidade" no title e no aria-label.
  return <span className="pc-velocidade">{velocidade}x</span>;
}

function IconPiP({ ativo }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="13" height="13" />
      <rect x="8" y="8" width="13" height="13" />
      {ativo && <path d="M12 15l-3-3 3-3" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

// Seta circular com o "10" por dentro. O desenho base e' o "replay" classico:
// seta a apontar para TRAS (para a esquerda). `avancar` espelha-o para a frente.
// Estava ao contrario: o botao de retroceder recebia a seta espelhada (para a
// frente) e o de avancar a seta para tras.
function IconSaltar({ avancar = false, segundos }) {
  return (
    <span className="pc-skip" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
        <g transform={avancar ? "translate(24 0) scale(-1 1)" : undefined}>
          <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" />
        </g>
      </svg>
      <span className="pc-skip-n">{segundos}</span>
    </span>
  );
}

function IconSono() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}
