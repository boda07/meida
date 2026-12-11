import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FullscreenButton from "./FullscreenButton.jsx";
import HlsPlayer from "./HlsPlayer.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { usePlayerFallback } from "./usePlayerFallback.js";
import { useNativeVideoSource } from "./useNativeVideoSource.js";
import { mensagemNativo } from "./mensagemNativo.js";
import { noBrowser } from "../lib/web.js";
import { baseNativo } from "../lib/nativoWeb.js";

// Um provider pode devolver um `data:` URL (vi um a servir
// `data:application/pdf;base64,...` — um PDF disfarçado de página). Não é um
// player: o Chromium aborta o carregamento, o iframe nunca dispara `load`, e o
// auto-fallback acabava a trocar de fonte sozinho. Também não dá para acrescentar
// `?autoplay=` a um data: URL (vira lixo). Recusamos à partida.
function ePlayerValido(url) {
  return /^https?:\/\//i.test(String(url || ""));
}

function applyPlaybackPrefs(src, { autoplay, autoskip }) {
  let url = src;
  const val = autoplay ? "true" : "false";
  if (/autoplay=/i.test(url)) {
    url = url.replace(/(autoplay|autoPlay)=(true|false)/gi, `$1=${val}`);
  } else {
    url += (url.includes("?") ? "&" : "?") + `autoplay=${val}&autoPlay=${val}`;
  }
  if (autoskip && !/autoSkipIntro=/i.test(url)) {
    url += (url.includes("?") ? "&" : "?") + "autoSkipIntro=true&autoSkip=true";
  }
  return url;
}

export default function Player({
  embeds,
  deadIds,
  title,
  startIndex = 0,
  manual = false,
  startAt,
  onProgress,
  audio,
  imdb = "", // anime: IMDb do titulo, para o OpenSubtitles completar pt
  tipo = "", // "movie" | "tv" | "anime" — com o `id`, identifica o titulo
  id = "", //   para o atraso das legendas ser guardado por (fonte, titulo)
  season = null, // episodio atual (para a retoma e a saude da fonte)
  episode = null,
}) {
  const t = useT();
  const iframeRef = useRef(null);
  const { settings } = useSettings();

  // Com o autoplay DESLIGADO, o iframe so nasce depois de um clique.
  const [arrancado, setArrancado] = useState(() => settings.autoplay);

  // Só entram fontes com URL http(s) — um `data:` URL não é um player.
  const lista = useMemo(
    () => (embeds || []).filter((e) => ePlayerValido(e.embedUrl)),
    [embeds]
  );

  // Fonte nova (episodio novo, titulo novo, trocar de audio): o portao volta a
  // aparecer se o autoplay estiver desligado. Nao se mexe quando so o indice muda,
  // para o auto-fallback de 15s poder trocar de fonte sem pedir outro clique.
  useEffect(() => {
    setArrancado(settings.autoplay);
  }, [lista, settings.autoplay]);

  // Auto-fallback de fontes: index, active, loaded, reloadKey, trocada, marcarCarregado.
  // O hook gere o index (troca por timeout, health-check ou erro fatal) e devolve
  // o active correspondente. O Player nao calcula active sozinho antes do hook.
  const {
    index,
    active,
    loaded,
    reloadKey,
    trocada,
    marcarCarregado,
    setIndex,
    setLoaded,
    setTrocada,
    setReloadKey,
    nextAlive,
  } = usePlayerFallback({
    lista,
    deadIds,
    startIndex,
    manual,
    arrancado,
  });

  const finalSrc = active ? applyPlaybackPrefs(active.embedUrl, settings) : null;

  // Fonte nativa: o servidor devolve o m3u8 (ou mp4) e as legendas em claro.
  // O MegaPlay quer o URL do embed; o VidLink (filmes/series) quer os
  // `nativeParams` que o servidor mandou junto com a fonte.
  //
  // Na versao WEB nao ha' servidor local: o pedido vai para o relay
  // (`baseNativo()`, o servidor de dados), que alcanca o CDN e assina o proxy.
  // Sem relay configurado, o iframe da fonte abre de imediato — e' o leitor que
  // o site sempre teve.
  const nativoUrl =
    active?.native && (!noBrowser() || baseNativo()) ? active.embedUrl : null;
  const {
    nativoPronto,
    codigo: nativoCodigo,
    falhouPedido: nativoFalhouPedido,
  } = useNativeVideoSource({
    nativoUrl,
    audio,
    imdb,
    nativeParams: active?.nativeParams,
  });
  const isNativoPronto = Boolean(nativoPronto);
  // O texto do "pedido falhou" e a traducao do codigo vivem aqui (e nao no
  // gancho) porque sao interface. O `detalhe` tecnico do servidor fica na
  // consola: mostra-lo no ecra dava frases em portugues sem acentos, mesmo em
  // ingles (B2).
  // As mensagens de `mensagemNativo` falam do MegaPlay (foram escritas para o
  // anime). Um filme/serie nativo (VidLink) que falhe nao pode dizer "o MegaPlay
  // respondeu com um erro": nesse caso fica a mensagem generica, que e' verdade
  // sem nomear a fonte errada.
  const nativoMensagem = nativoFalhouPedido
    ? t("O pedido ao servidor falhou.")
    : nativoCodigo
      ? active?.nativeParams
        ? t("Nativo indisponível: não foi possível reproduzir agora.")
        : mensagemNativo(nativoCodigo, t)
      : null;

  // Erro fatal do hls.js na fonte nativa: mesma logica do timeout de 15s.
  const onErroNativo = useCallback(() => {
    const proximo = nextAlive(index, lista, deadIds);
    if (proximo === index) {
      // Sem alternativa: fica com a fonte partida e mostra o botao de tentar
      // de novo. Nao faz sentido marcar loaded, senão o player fica parado.
      setErroFonte(active?.name || null);
      setLoaded(false);
      return;
    }
    setTrocada(active?.name || null);
    setIndex(proximo);
    setReloadKey((k) => k + 1);
    setLoaded(false);
    setErroFonte(null);
  }, [index, lista, deadIds, active, nextAlive, setIndex, setLoaded, setTrocada, setReloadKey]);

  // Estado de erro da fonte nativa (separado do fallback).
  const [erroFonte, setErroFonte] = useState(null);

  if (!active) return null;

  return (
    <>
      {arrancado && isNativoPronto ? (
        <HlsPlayer
          key={`${nativoUrl}-${audio || "sub"}`}
          sources={nativoPronto.sources}
          subtitles={nativoPronto.subtitles || []}
          fonte={active?.name || ""}
          tipo={tipo}
          id={id}
          startAt={startAt}
          onProgress={onProgress}
          onLoaded={marcarCarregado}
          onErro={onErroNativo}
          intro={nativoPronto.intro}
          outro={nativoPronto.outro}
          season={season}
          episode={episode}
        />
      ) : (
        <div className="player">
          {arrancado ? (
            <iframe
              key={reloadKey}
              ref={iframeRef}
              src={finalSrc}
              title={title || active.name || "player"}
              allowFullScreen
              referrerPolicy="origin"
              // Nao tem `sandbox`: provedores de video gratis precisam de abrir
              // popups e navegar o proprio iframe para funcionar, e o sandbox
              // quebra todos eles. A defesa contra anúncios que levam a app para
              // fora fica no processo principal (`electron/navegacao.cjs`):
              // o `will-redirect` do iframe nunca bloqueia, e o frame principal
              // para fora e' bloqueado SEM abrir o browser. Os popups ja sao
              // negados pelo `setWindowOpenHandler` do Electron.
              onLoad={marcarCarregado}
              allow={`${settings.autoplay ? "autoplay; " : ""}encrypted-media; fullscreen; picture-in-picture`}
            />
          ) : (
            <button
              type="button"
              className="player-arrancar"
              onClick={() => setArrancado(true)}
              title={t("Carregar o vídeo")}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" width="34" height="34" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>{t("Carregar vídeo")}</span>
            </button>
          )}
          {arrancado && (
            <button
              type="button"
              className="player-reload"
              title={t("Recarregar fonte (se não carregar / erro 520)")}
              aria-label={t("Recarregar fonte")}
              onClick={() => {
                setReloadKey((k) => k + 1);
                setLoaded(false);
              }}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="23 4 23 10 17 10" />
                <polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 0 14.85-3.36L23 10M1 14l4.64 4.36A20.49 15 0 0 0 20.49 15" />
              </svg>
            </button>
          )}
          {arrancado && !loaded && active.name && (
            <span className="player-loading-hint muted" style={{ position: "absolute", right: 8, bottom: 8, fontSize: 12 }}>
              {t("{nome} · a carregar...", { nome: active.name })}
            </span>
          )}
          {arrancado && trocada && loaded && (
            <span className="player-loading-hint muted" style={{ position: "absolute", left: 8, bottom: 8, fontSize: 12 }}>
              {t("{fonte} não carregou · a usar {nome}", {
                fonte: trocada,
                nome: active?.name,
              })}
            </span>
          )}
          {arrancado && active?.native && nativoMensagem && (
            <span className="player-loading-hint muted" style={{ position: "absolute", left: 8, top: 8, fontSize: 12 }}>
              {nativoMensagem}
            </span>
          )}
          {arrancado && erroFonte && !loaded && (
            <div className="player-erro">
              <span className="player-erro-texto">{t("{fonte} falhou", { fonte: erroFonte })}</span>
              <button
                type="button"
                className="player-reload"
                onClick={() => {
                  setErroFonte(null);
                  setReloadKey((k) => k + 1);
                  setLoaded(false);
                }}
                title={t("Tentar de novo")}
              >
                {t("Tentar de novo")}
              </button>
            </div>
          )}
          {arrancado && <FullscreenButton targetRef={iframeRef} />}
        </div>
      )}
    </>
  );
}
