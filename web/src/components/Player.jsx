import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FullscreenButton from "./FullscreenButton.jsx";
import HlsPlayer from "./HlsPlayer.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { usePlayerFallback } from "./usePlayerFallback.js";
import { useNativeVideoSource } from "./useNativeVideoSource.js";
import { useEmbedSync } from "./useEmbedSync.js";
import { adicionarInicioNoEmbed } from "../lib/embedSync.js";
import { mensagemNativo, mensagemNativoFilme } from "./mensagemNativo.js";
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
  // O VidRift usa `autoplay=0` para esperar por um clique; com `false` ignorava
  // o valor ("bad value is ignored") e tocava sozinho com o autoplay desligado.
  const val = autoplay ? "true" : /embed\.vidrift\.net/i.test(url) ? "0" : "false";
  if (/autoplay=/i.test(url)) {
    url = url.replace(/(autoplay|autoPlay)=(true|false|0|1)/gi, (_, chave) => `${chave}=${val}`);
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
  autoIniciar = false,
  startAt,
  onProgress,
  audio,
  imdb = "", // anime: IMDb do titulo, para o OpenSubtitles completar pt
  tipo = "", // "movie" | "tv" | "anime" — com o `id`, identifica o titulo
  id = "", //   para o atraso das legendas ser guardado por (fonte, titulo)
  season = null, // episodio atual (para a retoma e a saude da fonte)
  episode = null,
  onEscolherFonte, // (embed, tempoAtual) => void — trocar de fonte no player nativo
  onFonteAtiva, // (embed) => void — a fonte ativa mudou (inclui auto-fallback)
  onMiniInfo, // (info) => void — estado para o mini-player global
  temProximo = false,
  pedirConfirmacao = false, // no fim, pergunta "Ainda estás a ver?" em vez de contar
  onProximo, // (auto) => void — ir para o episodio seguinte
  tempoVivoRef = null, // ref com o segundo atual do video nativo
}) {
  const t = useT();
  const iframeRef = useRef(null);
  const { settings } = useSettings();
  const autoplay = settings.autoplay || autoIniciar;

  // Com o autoplay DESLIGADO, o iframe so nasce depois de um clique.
  const [arrancado, setArrancado] = useState(() => autoplay);
  const [posicaoFallback, setPosicaoFallback] = useState(null);

  // Só entram fontes com URL http(s) — um `data:` URL não é um player.
  const lista = useMemo(
    () => (embeds || []).filter((e) => ePlayerValido(e.embedUrl)),
    [embeds]
  );

  // Fonte nova (episodio novo, titulo novo, trocar de audio): o portao volta a
  // aparecer se o autoplay estiver desligado. Nao se mexe quando so o indice muda,
  // para o auto-fallback de 15s poder trocar de fonte sem pedir outro clique.
  useEffect(() => {
    setArrancado(autoplay);
  }, [lista, autoplay]);

  useEffect(() => setPosicaoFallback(null), [lista, startIndex, manual]);

  const {
    index, active, loaded, reloadKey, erro, marcarCarregado, mudarAposFalha, tentarDeNovo,
  } = usePlayerFallback({ lista, deadIds, startIndex, manual, arrancado });
  const erroFonte = erro ? active?.name || active?.provider || true : null;
  const inicio = posicaoFallback ?? startAt;

  // Avisa a ficha quando a fonte ativa muda sozinha (timeout/health-check),
  // para o seletor marcar a que esta mesmo a dar. Nao e' escolha manual: quem
  // grava `lastSource` e trava o fallback e' `onEscolherFonte`.
  useEffect(() => {
    if (active) onFonteAtiva?.(active);
  }, [active, onFonteAtiva]);

  // O VixSrc aceita `startAt` no URL; no VidRift a retoma vai por postMessage.
  const finalSrc = active
    ? adicionarInicioNoEmbed(applyPlaybackPrefs(active.embedUrl, { autoplay, autoskip: settings.autoskip }), inicio)
    : null;

  // Fonte nativa: o servidor devolve o m3u8 (ou mp4) e as legendas em claro.
  // O MegaPlay quer o URL do embed; o filme/serie nativo (Cinejoy) quer os
  // `nativeParams` que o servidor mandou junto com a fonte.
  //
  // Na versao WEB nao ha' servidor local: o pedido vai para o relay
  // (`baseNativo()`, o servidor de dados), que alcanca o CDN e assina o proxy.
  // Sem relay configurado, o iframe da fonte abre de imediato — e' o leitor que
  // o site sempre teve.
  const nativoUrl =
    arrancado && active?.native && (!noBrowser() || baseNativo()) ? active.embedUrl : null;
  const {
    nativoPronto,
    codigo: nativoCodigo,
    falhouPedido: nativoFalhouPedido,
    tentarDeNovo: tentarNativo,
  } = useNativeVideoSource({
    nativoUrl,
    audio,
    imdb,
    nativeParams: active?.nativeParams,
  });
  const isNativoPronto = Boolean(nativoPronto);
  const falhouNativo = Boolean(nativoCodigo || nativoFalhouPedido);
  // Espera pelo vídeo nativo antes de montar conteúdo de um fornecedor externo.
  const podeMontarIframe = arrancado && !erro && (!nativoUrl || (manual && falhouNativo));

  // Sincronizacao por postMessage dos players em iframe (VidRift/VixSrc):
  // progresso para "Continua a ver" e play/pausa do Watch Party. So' atua
  // quando ha' um iframe montado e o dominio e' um dos reconhecidos.
  useEmbedSync({
    iframeRef,
    active,
    startAt: inicio,
    onProgress,
    reloadKey,
    montado: podeMontarIframe && !isNativoPronto,
  });

  // O texto do "pedido falhou" e a traducao do codigo vivem aqui (e nao no
  // gancho) porque sao interface. O texto tecnico do servidor fica na
  // consola: mostra-lo no ecra dava frases em portugues sem acentos, mesmo em
  // ingles (B2).
  // As mensagens de `mensagemNativo` falam do MegaPlay (foram escritas para o
  // anime). Um filme/serie nativo (Cinejoy) que falhe nao pode dizer "o
  // MegaPlay respondeu com um erro": nesse caso usa `mensagemNativoFilme`, que
  // diz o motivo sem nomear outra fonte.
  const nativoMensagem = nativoFalhouPedido
    ? t("O pedido ao servidor falhou.")
    : nativoCodigo
      ? active?.nativeParams
        ? mensagemNativoFilme(nativoCodigo, t)
        : mensagemNativo(nativoCodigo, t)
      : null;

  // Sem fonte nativa a dar (iframe, erro ou autoplay desligado) nao ha' mini-player.
  useEffect(() => {
    if (!arrancado || !isNativoPronto || erroFonte) onMiniInfo?.(null);
  }, [arrancado, isNativoPronto, erroFonte, onMiniInfo]);

  const onErroNativo = useCallback(() => {
    const tempo = tempoVivoRef?.current;
    if (Number.isFinite(tempo) && tempo > 1) setPosicaoFallback(tempo);
    mudarAposFalha();
  }, [mudarAposFalha, tempoVivoRef]);

  useEffect(() => {
    if (arrancado && !manual && nativoUrl && falhouNativo) onErroNativo();
  }, [arrancado, manual, nativoUrl, falhouNativo, onErroNativo]);

  function repetir(tempo) {
    if (Number.isFinite(tempo) && tempo > 1) setPosicaoFallback(tempo);
    if (nativoUrl) tentarNativo();
    tentarDeNovo();
  }

  if (!active) return null;

  return (
    <>
      {arrancado && isNativoPronto ? (
        <HlsPlayer
          key={`${nativoUrl}-${audio || "sub"}-${reloadKey}`}
          sources={nativoPronto.sources}
          subtitles={nativoPronto.subtitles || []}
          fonte={active?.name || ""}
          tipo={tipo}
          id={id}
          startAt={inicio}
          autoIniciar={autoIniciar}
          onProgress={onProgress}
          onLoaded={marcarCarregado}
          onErro={onErroNativo}
          erro={erroFonte}
          onTentar={repetir}
          intro={nativoPronto.intro}
          outro={nativoPronto.outro}
          recap={nativoPronto.recap}
          season={season}
          episode={episode}
          titulo={title}
          provedor={active?.provider || ""}
          onMiniInfo={onMiniInfo}
          temProximo={temProximo}
          pedirConfirmacao={pedirConfirmacao}
          onProximo={onProximo}
          tempoVivoRef={tempoVivoRef}
          fontes={lista.map((e) => e.name || e.provider || "")}
          fonteIndice={index}
          onEscolherFonte={
            onEscolherFonte
              ? (i, tempoAtual) => {
                  const escolhida = lista[i];
                  if (escolhida) onEscolherFonte(escolhida, tempoAtual);
                }
              : undefined
          }
        />
      ) : (
        <div className="player">
        {manual && nativoMensagem && (
          <details className="player-aviso">
            <summary>{t("Detalhes da fonte")}</summary>
            <p>{nativoMensagem}</p>
            <button type="button" className="player-aviso-btn" onClick={() => repetir()}>
              {t("Tentar de novo")}
            </button>
          </details>
        )}
          {podeMontarIframe ? (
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
              onError={mudarAposFalha}
              allow={`${autoplay ? "autoplay; " : ""}encrypted-media; fullscreen; picture-in-picture`}
            />
          ) : !arrancado ? (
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
          ) : null}
          {podeMontarIframe && (
            <button
              type="button"
              className="player-reload"
              title={t("Recarregar fonte")}
              aria-label={t("Recarregar fonte")}
              onClick={() => repetir()}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="23 4 23 10 17 10" />
                <polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 0 14.85-3.36L23 10M1 14l4.64 4.36A20.49 15 0 0 0 20.49 15" />
              </svg>
            </button>
          )}
          {arrancado && !loaded && !erroFonte && (
            <div className="player-a-preparar" role="status">{t("A preparar o vídeo…")}</div>
          )}
          {arrancado && erroFonte && (
            <div className="player-erro" role="alert">
              <span className="player-erro-texto">{t("Não foi possível carregar o vídeo.")}</span>
              <button
                type="button"
                className="player-reload"
                onClick={() => repetir()}
                title={t("Tentar de novo")}
              >
                {t("Tentar de novo")}
              </button>
            </div>
          )}
          {podeMontarIframe && <FullscreenButton targetRef={iframeRef} />}
        </div>
      )}
    </>
  );
}
