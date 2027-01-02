import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { imageUrl } from "../api/client.js";
import { useSettings } from "../settings/SettingsContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useWatchParty } from "../watchparty/WatchPartyContext.jsx";
import SourceSelector from "../components/SourceSelector.jsx";
import MenuReproducao from "../components/MenuReproducao.jsx";
import { createPortal } from "react-dom";
import { DestinoFontes } from "../components/painelLeitor.js";
import LibraryControls from "../components/LibraryControls.jsx";
import CompareRating from "../components/CompareRating.jsx";
import Trailer from "../components/Trailer.jsx";
import AddToList from "../components/AddToList.jsx";
import ProgressoVisual from "../components/ProgressoVisual.jsx";
import { PlayIcon } from "../components/icons.jsx";
import MediaRow from "../components/MediaRow.jsx";
import Comments from "../components/Comments.jsx";
import CreditosAnime from "../components/CreditosAnime.jsx";
import CreditosFilme from "../components/CreditosFilme.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { nomeEpisodio, nomeTemporada } from "../details/nomes.js";
import EpisodeList from "../details/EpisodeList.jsx";
import { useRetoma } from "../details/useRetoma.js";
import { resumeLink } from "../details/retomaLink.js";
import CapaFicha from "../details/CapaFicha.jsx";
import { chaveLogo, useLogosTitulos } from "../components/useLogosTitulos.js";
import FichaACarregar from "../details/FichaACarregar.jsx";
import { useDetalhes } from "../details/useDetalhes.js";
import { useAudiosAnime } from "../details/useAudiosAnime.js";
import { useAudioTitulo } from "../details/useAudioTitulo.js";
import { useAbasPlayer } from "../details/useAbasPlayer.js";
import { useFontes } from "../details/useFontes.js";
import { usePresenca } from "../details/usePresenca.js";
import { useProgresso } from "../details/useProgresso.js";
import { useProgressoEpisodios } from "../details/useProgressoEpisodios.js";
import { useDiario } from "../details/useDiario.js";
import { useWatchPartySync } from "../details/useWatchPartySync.js";
import { useBlocos, EP_BLOCK } from "../details/useBlocos.js";
import { useMiniPlayer } from "../miniplayer/MiniPlayerContext.jsx";
import { protocoloDoEmbed } from "../lib/embedSync.js";
import { chaveDaRecap } from "../components/recapPlayer.js";

// O player (HlsPlayer + controlos + legendas, ~55 KB / 17 KB br) e' o maior
// peso da ficha e so' faz falta depois de o titulo e a sinopse aparecerem.
// Em import estatico o chunk era pedido antes do conteudo; agora so' carrega
// quando a area do player e' montada (ou quando se abre o extractor).
const Player = lazy(() => import("../components/Player.jsx"));
const Extract = lazy(() => import("../components/Extract.jsx"));
const AnimeExtract = lazy(() => import("../components/AnimeExtract.jsx"));
const Torrents = lazy(() => import("../components/Torrents.jsx"));

// Aviso "Ainda estás a ver?": depois de N episodios abertos sozinhos em
// sequencia, o fim do episodio pergunta antes de abrir o seguinte.
const LIMITE_AUTOPLAY = 3;

// A ordem dos ganchos nao e' livre: cada um precisa do que o de cima devolve.
//   useRetoma -> useDetalhes -> useAudioTitulo -> useAbasPlayer -> useFontes
//   -> usePresenca -> useProgresso -> useDiario -> useWatchPartySync
export default function Details() {
  const { pathname, search } = useLocation();
  return <Ficha key={pathname + search} />;
}

function Ficha() {
  const t = useT();
  const capa = useLocation().state?.capa;
  const navigate = useNavigate();
  const { type, id } = useParams();
  const [searchParams] = useSearchParams();
  const pediuPlay = searchParams.get("play") === "1";
  const pediuRetoma = searchParams.get("resume") === "1";
  const [arrancou, setArrancou] = useState(pediuPlay && !pediuRetoma);
  const { settings, update } = useSettings();
  const { user } = useAuth();
  const party = useWatchParty();
  const aReproduzir = arrancou || Boolean(party?.active);
  const { abrir: abrirMini, fechar: fecharMini } = useMiniPlayer();
  const abrirMiniRef = useRef(abrirMini);
  useEffect(() => {
    abrirMiniRef.current = abrirMini;
  }, [abrirMini]);
  // Entrar numa ficha fecha o mini-player: o video passa a ser o desta pagina.
  useEffect(() => {
    fecharMini();
  }, [fecharMini]);

  const retoma = useRetoma(searchParams);
  const {
    details,
    error,
    season,
    setSeason,
    episodes,
    episodesLoading,
    setEpisodes,
    episode,
    setEpisode,
    animeSeasons,
    similar,
  } = useDetalhes({
    type,
    id,
    user,
    settings,
    idioma: t.idioma,
    t,
    retoma,
  });
  const chaveDoTitulo = chaveLogo(type === "anime" ? details?.logoTmdb : { type, id });
  const logoDaFicha = useLogosTitulos(chaveDoTitulo, t.idioma, settings.titleLang)(chaveDoTitulo);
  // Sub/dub por episodio, do catalogo do Anikoto. Uma chamada por serie; sem
  // resposta, a lista fica sem etiquetas e continua a funcionar.
  const audiosAnime = useAudiosAnime(details);

  const { animeAudio, escolherAudio } = useAudioTitulo({
    details,
    animeAudioDefault: settings.animeAudio,
  });
  const { mode, setMode, extractOn, animeExtractorOn } = useAbasPlayer();
  const {
    embeds,
    active,
    setActive: setActiveFonte,
    playerIndex,
    setPlayerIndex: setPlayerIndexFonte,
    fonteManual,
    fonteSalva,
    escolherFonte: escolherFonteBase,
    wantedSourceRef,
    activeProviderRef,
    deadProviders,
    aCarregarFontes,
    erroFontes,
    tentarFontes,
  } = useFontes({ details, season, episode, animeAudio, settings, update, aReproduzir });

  // O VidRift sincroniza o play/pausa no Watch Party por postMessage; nas
  // outras fontes em iframe o aviso continua a fazer sentido.
  const protocoloFonteAtiva = protocoloDoEmbed(active?.embedUrl);

  const { reportPos, posAtual } = usePresenca({
    user,
    details,
    active,
    season,
    episode,
    activeProviderRef,
  });
  const { saved, startAt, nextEpisodePos } = useProgresso({
    user,
    details,
    season,
    episode,
    active,
    activeProviderRef,
    embeds,
    wantedSourceRef,
    setActive: setActiveFonte,
    setPlayerIndex: setPlayerIndexFonte,
    animeSeasons,
    episodes,
    resumeAtRef: retoma.resumeAtRef,
  });
  const { progress, updateEpisode } = useProgressoEpisodios({ user, details, season, saved });

  const { finishing, finishMsg, isMovieLike, markFinished } = useDiario({
    details,
    season,
    episode,
    t,
    nextEpisodePos,
  });

  useWatchPartySync({
    party,
    season,
    episode,
    mode,
    active,
    embeds,
    wantedSourceRef,
    setSeason,
    setEpisode,
    setMode,
    setActive: setActiveFonte,
    setPlayerIndex: setPlayerIndexFonte,
  });

  const { epStart, setEpStart, manyEps, epRanges, visibleEpisodes } = useBlocos(episodes, episode);

  // ── Trocar de fonte sem perder o minuto ──
  // A posicao atual vive num ref (o progresso chega a cada ~5 s) e o clique
  // dentro do player manda o tempo exato. `startAtEfetivo` passa-o a fonte
  // seguinte; limpa-se quando muda o episodio/titulo.
  const [posicaoTroca, setPosicaoTroca] = useState(null);
  const posicaoRef = useRef(null);
  const tempoVivoRef = useRef(0);
  const miniInfoRef = useRef(null);

  const aoProgresso = useCallback(
    (position, duration) => {
      reportPos(position, duration);
      updateEpisode(episode, { position, duration });
      posicaoRef.current = position;
      if (miniInfoRef.current) {
        miniInfoRef.current = {
          ...miniInfoRef.current,
          tempo: position,
          duracao: duration,
          em: Date.now(),
        };
      }
    },
    [reportPos, updateEpisode, episode]
  );

  const aoMiniInfo = useCallback(
    (info) => {
      if (!info) {
        miniInfoRef.current = null;
        return;
      }
      miniInfoRef.current = {
        ...info,
        title: details?.title || info.titulo || "",
        poster: details?.poster || null,
        tipo: info.tipo || details?.type || "",
        id: info.id ?? details?.id,
        season: details?.type === "tv" ? season : null,
        episode: details?.type === "movie" ? null : episode,
        provider: info.provedor || null,
        tempo: posicaoRef.current ?? 0,
        em: Date.now(),
      };
    },
    [details, season, episode]
  );

  useEffect(() => {
    setPosicaoTroca(null);
    posicaoRef.current = null;
    tempoVivoRef.current = 0;
    miniInfoRef.current = null;
  }, [details?.id, details?.type, season, episode]);

  function escolherFonte(e, tempoAtual) {
    const exato = Number(tempoAtual);
    const vivo = Number(tempoVivoRef.current);
    const pos =
      Number.isFinite(exato) && exato > 0
        ? exato
        : vivo > 0
          ? vivo
          : posicaoRef.current;
    if (pos != null && pos > 1) setPosicaoTroca(pos);
    escolherFonteBase(e);
  }

  function escolherModo(novo) {
    const tempo = tempoVivoRef.current || posicaoRef.current;
    if (Number.isFinite(tempo) && tempo > 1) setPosicaoTroca(tempo);
    if (novo === "providers" && (fonteManual || mode === "providers")) tentarFontes();
    setMode(novo);
  }

  // O tempo exato do player nativo (`tempoVivoRef`) so' vale enquanto essa
  // fonte esta' ativa: ao trocar para um iframe (VidRift/VixSrc), limpa-se para
  // nao passar a fonte seguinte o tempo antigo do nativo em vez da posicao
  // atual que os iframes reportam por onProgress (`posicaoRef`).
  useEffect(() => {
    tempoVivoRef.current = 0;
  }, [active?.provider]);

  const startAtEfetivo = posicaoTroca ?? startAt;

  // Sair da ficha com o video nativo recente a dar -> mini-player global.
  // Para outra ficha nao abre (a ficha nova fecha-o e arranca o dela).
  useEffect(
    () => () => {
      const info = miniInfoRef.current;
      if (!info || !info.sources?.length) return;
      if (window.location.pathname.startsWith("/details/")) return;
      const tempo = Number(tempoVivoRef.current) || Number(info.tempo) || 0;
      if (tempo < 3) return;
      if (Date.now() - (info.em || 0) > 15000) return;
      if (info.duracao && tempo >= info.duracao - 1) return;
      setTimeout(() => abrirMiniRef.current?.({ ...info, tempo }), 0);
    },
    []
  );

  // Proximo episodio (contagem no fim do video). O `nextEpisodePos` devolve
  // null enquanto a lista nao chegou: nesse caso nao se promete nada.
  const proximoEp = details ? nextEpisodePos() : null;
  const temProximo = Boolean(
    proximoEp &&
      proximoEp.fim !== true &&
      !(details?.isMovie || details?.type === "movie")
  );
  // Maratona em autoplay: conta os avancos automaticos seguidos. Ao chegar ao
  // limite, o fim do episodio pergunta "Ainda estás a ver?" em vez de abrir o
  // seguinte sozinho. Escolher outro episodio ou titulo a mao recomeca a conta.
  const [autoplaySeguidos, setAutoplaySeguidos] = useState(0);
  const avancouAutoRef = useRef(false);
  useEffect(() => {
    if (avancouAutoRef.current) {
      avancouAutoRef.current = false;
      return;
    }
    setAutoplaySeguidos(0);
  }, [details?.id, details?.type, season, episode]);
  const pedirConfirmacao = autoplaySeguidos >= LIMITE_AUTOPLAY;
  // `auto` e' true quando o avanco vem da contagem do player; `Ver agora` e
  // escolher um episodio a mao recomecam a contagem.
  function irParaProximoEpisodio(auto = false) {
    const next = nextEpisodePos();
    if (!next || next.fim) return;
    if (auto) setAutoplaySeguidos((n) => n + 1);
    else setAutoplaySeguidos(0);
    avancouAutoRef.current = auto;
    if (details?.type === "tv" && next.season != null && next.season !== season) {
      setSeason(next.season);
    }
    if (details?.type === "tv" || details?.type === "anime") {
      setEpStart(Math.floor((Math.max(1, next.episode) - 1) / EP_BLOCK) * EP_BLOCK);
      setEpisode(next.episode);
    }
  }

  // Comparar avaliacao (botao proprio, com a sessao iniciada).
  const [compareOpen, setCompareOpen] = useState(false);

  // Ficha: o botao "Reproduzir" do hero chega com `?play=1`; rola ate' ao
  // player e poe o foco la'. A sinopse longa fica recolhida em 5 linhas.
  const watchRef = useRef(null);
  const scrollFeitoRef = useRef(null);
  const [painelFontes, setPainelFontes] = useState(null);
  const escolhaFeita = useRef(searchParams.has("e") || searchParams.has("s"));
  const { loadedSeasonRef } = retoma;
  useEffect(() => {
    if (escolhaFeita.current || party?.active || !details || episodesLoading ||
        saved?.status !== "watching" || !saved.episode || isMovieLike) return;
    if (details.type === "tv" && saved.season != null && saved.season !== season) {
      if (!details.seasons?.some((s) => s.seasonNumber === saved.season)) return;
      setSeason(saved.season);
      return;
    }
    // A seleção só é válida quando a lista já pertence à temporada guardada.
    if (details.type === "tv" && loadedSeasonRef.current !== season) return;
    const bloco = animeSeasons.find((s) => s.episodes.some((ep) => ep.episodeNumber === saved.episode));
    if (bloco) {
      setSeason(bloco.seasonNumber);
      setEpisodes(bloco.episodes);
    } else if (!episodes.some((ep) => ep.episodeNumber === saved.episode)) return;
    escolhaFeita.current = true;
    setEpisode(saved.episode);
  }, [details, episodesLoading, saved, party?.active, isMovieLike, season, episodes,
    animeSeasons, loadedSeasonRef, setSeason, setEpisodes, setEpisode]);
  const [sinopseAberta, setSinopseAberta] = useState(false);
  const iniciaRetoma = pediuRetoma &&
    (!searchParams.has("s") || Number(searchParams.get("s")) === season) &&
    (!searchParams.has("e") || Number(searchParams.get("e")) === episode);
  const overview = details?.overview || "";
  const sinopseLonga = overview.length > 320;

  useEffect(() => {
    if (details && iniciaRetoma) setArrancou(true);
  }, [details, iniciaRetoma]);

  useEffect(() => {
    if (!details || !pediuPlay || !aReproduzir) return;
    const chave = `${details.type}-${details.id}`;
    if (scrollFeitoRef.current === chave) return;
    const alvo = watchRef.current;
    if (!alvo) return;
    scrollFeitoRef.current = chave;
    const suave = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    alvo.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
    alvo.focus({ preventScroll: true });
  }, [details, pediuPlay, aReproduzir]);

  useEffect(() => {
    if (details && capa && document.activeElement === document.body) {
      document.querySelector(".details-head h1")?.focus({ preventScroll: true });
    }
  }, [details, capa]);

  if (error) return <p className="status error">{error}</p>;
  if (!details) return <FichaACarregar />;

  const backdrop = imageUrl(details.backdrop, "w1280") || imageUrl(details.poster, "w780");
  const continuar = saved?.status === "watching";
  const episodioGuardado = continuar && saved.episode != null && !isMovieLike
    ? saved.season != null
      ? t("T{s} E{e}", { s: saved.season, e: saved.episode })
      : t("Ep. {n}", { n: saved.episode })
    : null;
  const acaoPrincipal = episodioGuardado
    ? t("Continuar {episodio}", { episodio: episodioGuardado })
    : continuar ? t("Continuar") : t("Reproduzir");
  const tipoTitulo = details.isAnime ? t("Anime") : details.type === "tv" ? t("Série") : t("Filme");
  const duracaoTitulo = typeof details.runtime === "number"
    ? t("{n} min", { n: details.runtime })
    : details.runtime;
  const tituloEpisodio = nomeEpisodio(episodes.find((ep) => ep.episodeNumber === episode)?.name, t);
  const numeroEpisodio = details.type === "tv"
    ? t("T{s} E{e}", { s: season, e: episode })
    : t("Episódio {n}", { n: episode });
  const minutosRestantes = continuar && saved.position > 20 && saved.duration - saved.position > 30
    ? Math.ceil((saved.duration - saved.position) / 60)
    : 0;
  const temporadas = details.type === "tv" ? details.seasons ?? [] : animeSeasons;
  const seletorTemporada = (details.type === "tv" ? temporadas.length > 0 : temporadas.length > 1) && (
    <div className="season-picker">
      <label htmlFor="ficha-temporada">{t("Temporada:")}</label>
      <select
        id="ficha-temporada"
        value={season}
        onChange={(event) => {
          const n = Number(event.target.value);
          escolhaFeita.current = true;
          setSeason(n);
          setEpisode(1);
          if (details.isAnime) {
            const lista = animeSeasons.find((s) => s.seasonNumber === n)?.episodes;
            if (lista?.length) {
              setEpisodes(lista);
              setEpisode(lista[0].episodeNumber);
            }
          }
        }}
      >
        {temporadas.map((s) => (
          <option key={s.seasonNumber} value={s.seasonNumber}>
            {nomeTemporada(s, t)}
          </option>
        ))}
      </select>
    </div>
  );

  const coincide = continuar && episode === saved.episode &&
    (details.type !== "tv" || season === saved.season);

  function irParaPlayer() {
    const destino = resumeLink({
      type: details.type,
      tmdbId: details.id,
      season: continuar && saved.season != null ? saved.season : details.type === "tv" ? season : null,
      episode: isMovieLike ? null : continuar ? saved.episode ?? episode : episode,
      position: continuar ? saved.position : null,
      duration: continuar ? saved.duration : null,
    });
    if (destino.search !== `?${searchParams}` || !iniciaRetoma) {
      navigate(destino, { replace: true });
      return;
    }
    const alvo = watchRef.current;
    const suave = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    alvo?.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
    alvo?.focus({ preventScroll: true });
  }

  const menuFontes = (
    <MenuReproducao
      mode={mode}
      onModo={escolherModo}
      manual={fonteManual}
      extrator={details.isAnime ? animeExtractorOn : extractOn}
      torrents={Boolean(details.imdbId)}
    >
      {(fechar) => (
        <>
          {details.isAnime && (
            <div className="mode-tabs" role="group" aria-label={t("Áudio deste título:")}>
              {["sub", "dub"].map((audio) => (
                <button key={audio} type="button" aria-pressed={animeAudio === audio} onClick={() => { escolherAudio(audio); fechar(); }}>
                  {audio === "sub" ? t("Legendado") : t("Dobrado")}
                </button>
              ))}
            </div>
          )}
          <SourceSelector
            embeds={embeds}
            active={active}
            savedSource={fonteSalva}
            onSelect={(fonte) => {
              escolherFonte(fonte);
              setMode("providers");
              fechar();
            }}
            deadIds={deadProviders}
            title={details.title}
            isMovie={isMovieLike}
            season={season}
            episode={episode}
          />
          {mode === "providers" && active && !active.native && (
            <p className="muted">{t("Nas fontes em iframe a legenda é a da página externa: as opções de aspeto — tamanho, cor e fundo — não lhe chegam.")}</p>
          )}
          {party?.active && mode === "providers" && active && !active.native && protocoloFonteAtiva !== "vidrift" && (
            <p className="muted">{t("Esta fonte não sincroniza a reprodução com o grupo. Experimenta outra opção do player.")}</p>
          )}
        </>
      )}
    </MenuReproducao>
  );

  return (
    <div className="details">
      <header className="details-head">
        <CapaFicha src={backdrop} capa={capa} />
        <div className="details-meta">
          <p className="ficha-tipo">{tipoTitulo}</p>
          <h1 tabIndex={-1} className={logoDaFicha ? "details-title-logo" : undefined}>
            {logoDaFicha ? <img src={logoDaFicha} alt={details.title} /> : details.title}
          </h1>
          <ul className="details-tags">
            {details.rating > 0 && <li className="ficha-nota"><span aria-hidden="true">★</span> {details.rating} / 10</li>}
            {details.year && <li>{details.year}</li>}
            {duracaoTitulo && <li>{duracaoTitulo}</li>}
            {details.genres?.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
          <div className={`details-overview${sinopseLonga && !sinopseAberta ? " curta" : ""}`}>
            <p>{details.overview || t("Sem sinopse.")}</p>
            {sinopseLonga && (
              <button
                type="button"
                className="details-ler-mais"
                aria-expanded={sinopseAberta}
                onClick={() => setSinopseAberta((v) => !v)}
              >
                {sinopseAberta ? t("Ler menos") : t("Ler mais")}
              </button>
            )}
          </div>
          {details.collection && (
            <p className="details-collection">
              <Link
                className="details-collection-link"
                to={`/collection/${details.collection.id}`}
              >
                {t("Parte de {nome}", { nome: details.collection.name })}
                <span aria-hidden="true"> →</span>
              </Link>
            </p>
          )}
          <div className="details-actions">
            <button type="button" className="btn-play details-play" onClick={irParaPlayer}>
              <PlayIcon />
              {acaoPrincipal}
            </button>
            <Trailer src={details.trailer} />
            <AddToList details={details} />
          </div>
          {minutosRestantes > 0 && (
            <div className="ficha-retoma">
              <ProgressoVisual position={saved.position} duration={saved.duration} />
              <span>{minutosRestantes === 1 ? t("Falta 1 min") : t("Faltam {n} min", { n: minutosRestantes })}</span>
            </div>
          )}
        </div>
      </header>

      {(details.type === "tv" || (details.isAnime && !details.isMovie)) && (
        <section className="episodes" aria-labelledby="ficha-episodios">
          <EpisodeList
            fallbackRuntime={details.isAnime ? Number(/^\s*(\d+)\s*min\b/i.exec(details.runtime)?.[1]) : undefined}
            episodes={visibleEpisodes}
            selected={episode}
            audioByEpisode={audiosAnime}
            progress={progress}
            onSelect={(n) => {
              escolhaFeita.current = true;
              setEpisode(n);
              setArrancou(true);
              const suave = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
              watchRef.current?.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
              watchRef.current?.focus({ preventScroll: true });
            }}
            headingId="ficha-episodios"
            loading={episodesLoading}
            seasonPicker={seletorTemporada}
          >
            {manyEps && (
              <div className="ep-ranges">
                {epRanges.map((start) => (
                  <button
                    key={start}
                    type="button"
                    className={`tf-chip ${epStart === start ? "active" : ""}`}
                    aria-pressed={epStart === start}
                    onClick={() => setEpStart(start)}
                  >
                    {episodes[start].episodeNumber}–{episodes[Math.min(start + EP_BLOCK, episodes.length) - 1].episodeNumber}
                  </button>
                ))}
              </div>
            )}
          </EpisodeList>
        </section>
      )}

      <section className="watch" ref={watchRef} hidden={isMovieLike && !aReproduzir} tabIndex={-1} aria-labelledby="ficha-reproducao">
        <header className="ficha-section-head">
          <h2 id="ficha-reproducao">{t("Reprodução")}</h2>
          {!isMovieLike && (
            <p className="ficha-leitor-episodio">
              <strong>{numeroEpisodio}</strong>
              {tituloEpisodio && tituloEpisodio !== t("Episódio {n}", { n: episode }) && (
                <span>{tituloEpisodio}</span>
              )}
            </p>
          )}
        </header>
        {aReproduzir ? (
          <div className="watch-player" data-mode={mode}>
            <DestinoFontes.Provider value={setPainelFontes}>
            <Suspense fallback={<div className="player player-estado" role="status">{t("A preparar o vídeo…")}</div>}>
              {mode === "torrents" && details.imdbId ? (
                <Torrents
                  type={details.isAnime ? (isMovieLike ? "movie" : "tv") : details.type}
                  imdb={details.imdbId}
                  title={details.title}
                  season={details.isAnime ? 1 : season}
                  episode={isMovieLike ? 1 : episode}
                  anime={details.isAnime}
                  defaultAudio={animeAudio}
                  chaveRecap={chaveDaRecap(details.type, details.id, season, isMovieLike ? null : episode)}
                  onAudioChange={escolherAudio}
                  startAt={startAtEfetivo}
                  onProgress={aoProgresso}
                />
              ) : mode === "extract" && details.isAnime && animeExtractorOn ? (
                <AnimeExtract
                  details={details}
                  episode={isMovieLike ? 1 : episode}
                  startAt={startAtEfetivo}
                  onProgress={aoProgresso}
                  audio={animeAudio}
                  onEscolherFonte={escolherFonte}
                />
              ) : mode === "extract" && !details.isAnime && extractOn ? (
                <Extract
                  details={details}
                  season={season}
                  episode={episode}
                  startAt={startAtEfetivo}
                  onProgress={aoProgresso}
                />
              ) : embeds.length ? (
                <Player
                  embeds={embeds}
                  deadIds={deadProviders}
                  title={details.title}
                  tipo={details.type || (details.isMovie ? "movie" : "tv")}
                  id={details.id}
                  startIndex={playerIndex}
                  manual={fonteManual}
                  autoIniciar={arrancou}
                  startAt={startAtEfetivo}
                  onProgress={aoProgresso}
                  audio={animeAudio}
                  imdb={details.imdbId}
                  season={details.type === "tv" ? season : null}
                  episode={isMovieLike ? null : episode}
                  onEscolherFonte={escolherFonte}
                  onFonteAtiva={setActiveFonte}
                  onMiniInfo={aoMiniInfo}
                  temProximo={temProximo}
                  pedirConfirmacao={pedirConfirmacao}
                  onProximo={irParaProximoEpisodio}
                  tempoVivoRef={tempoVivoRef}
                />
              ) : (
                <div className="player player-estado">
                  {aCarregarFontes ? (
                    <p role="status">{t("A preparar o vídeo…")}</p>
                  ) : (
                    <>
                      <p role="status">{erroFontes ? t("Não foi possível carregar o vídeo.") : t("Este vídeo não está disponível de momento.")}</p>
                      <button type="button" className="btn" onClick={tentarFontes}>{t("Tentar de novo")}</button>
                    </>
                  )}
                </div>
              )}
            </Suspense>
            </DestinoFontes.Provider>
            {painelFontes ? createPortal(menuFontes, painelFontes) : menuFontes}
          </div>
        ) : (
          <button type="button" className="btn" disabled={episodesLoading && !isMovieLike}
            onClick={() => {
              escolhaFeita.current = true;
              setArrancou(true);
              watchRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
              watchRef.current?.focus({ preventScroll: true });
            }}>
            <PlayIcon /> {coincide ? acaoPrincipal : t("Reproduzir {episodio}", { episodio: numeroEpisodio })}
          </button>
        )}

      {user && (
        <div className="scrobble-bar">
          <button
            className="scrobble-btn"
            onClick={async () => {
              if (await markFinished()) updateEpisode(episode, { completed: true });
            }}
            disabled={finishing || (!isMovieLike && episodesLoading)}
          >
            {finishing
              ? t("A guardar...")
              : isMovieLike
              ? t("Registar sessão no diário")
              : t("✓ Terminei {episodio}", { episodio: numeroEpisodio })}
          </button>
          {!isMovieLike && (
            <span className="muted" style={{ fontSize: 12 }}>
              {t("Guarda no diário e avança o {b} para o próximo episódio{mal}", {
                // O `{b}` e' o nome de um botao/separador, portanto tem de passar
                // pelo tradutor. Estava em portugues hardcoded (`"Continua a
                // ver"`), e com a interface em ingles o texto de fora traduzia e
                // este de dentro nao — lia-se 'moves "Continua a ver" to the
                // next episode' (2026-10-12).
                b: t("Continua a ver"),
                mal: details.isAnime ? " " + t("(e marca no MAL)") : "",
              })}
              .
            </span>
          )}
          {finishMsg && (
            <span className="muted" style={{ fontSize: 12 }}>
              {finishMsg}
            </span>
          )}
        </div>
      )}
      </section>

      <div className="ficha-extras">
        {user ? (
          <section className="ficha-biblioteca" aria-labelledby="ficha-biblioteca">
            <header className="ficha-section-head">
              <h2 id="ficha-biblioteca">{t("Biblioteca e avaliação")}</h2>
              <button type="button" className="lib-trailer" onClick={() => setCompareOpen(true)}>
                {t("⚖ Comparar avaliação")}
              </button>
            </header>
            <LibraryControls details={details} />
          </section>
        ) : <LibraryControls details={details} />}

        {details.isAnime && <CreditosAnime details={details} />}
        {!details.isAnime && <CreditosFilme details={details} />}
        {similar.length > 0 && <MediaRow title={t("Se gostaste disto")} items={similar} />}
        <Comments
          type={details.type}
          tmdbId={details.id}
          season={details.type === "tv" ? season : null}
          episode={details.type === "anime" || details.type === "tv" ? episode : null}
          posAtual={posAtual}
          title={details.title}
          poster={details.poster}
        />
      </div>

      {compareOpen && (
        <CompareRating details={details} onClose={() => setCompareOpen(false)} />
      )}
    </div>
  );
}
