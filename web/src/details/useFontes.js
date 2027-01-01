// Fontes (embeds) e qual esta' aberta.
//
// O `playerIndex` tem de andar junto do `active`: e' o indice por onde o
// `Player` arranca. Quando so' o `active` mudava, a fonte escolhida ficava
// marcada no seletor mas o video comecava noutra.
//
// A fonte escolhida a mao trava o auto-fallback: sem isso, clicavas no VidLove
// e 15 s depois aparecia o VidLink sem teres pedido nada. So o auto-fallback
// inicial (sem escolha) e' que salta de fonte sozinho.
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client.js";
import useProviderHealth from "../components/useProviderHealth.js";

// A ultima fonte escolhida, POR TIPO (filme / serie / anime), das Definicoes.
//
// **Antes vivia numa chave que tinha o episodio dentro**
// (`...:${season}:${episode}`), o que anulava a ideia: a escolha de um episodio
// nunca aparecia no seguinte, que e' exactamente o que se queria evitar. Quem
// escolheu o MegaPlay porque e' o unico com legendas tinha de o escolher em
// cada episodio.
//
// So' vale se o provider ainda existir nesta lista de fontes; se foi removido
// ou mudou de id, cai na primeira viva como antes.
//
// E' uma funcao, e nao um valor calculado no render. Era um valor, e isso era o
// segundo bug: quando as fontes chegam (dentro do `.then`) o `embeds` do estado
// ainda era o antigo - vazio - logo a fonte guardada dava `null` e o player
// arrancava na primeira. O botao do seletor aparecia certo, porque esse e'
// desenhado num render seguinte, com a lista ja cheia. Da' a situacao mais
// enganadora que ha: "a fonte esta' marcada mas o video e' outro".
export function fonteGuardada(porTipo, tipo, lista) {
  if (!tipo || !porTipo || typeof porTipo !== "object") return null;
  const v = porTipo[tipo];
  if (typeof v !== "string" || !v) return null;
  return (lista || []).some((e) => e.provider === v) ? v : null;
}

const SEM_FONTES = [];

export function useFontes({ details, season, episode, animeAudio, settings, update, aReproduzir }) {
  const [resultado, setResultado] = useState(null);
  const [tentativa, setTentativa] = useState(0);
  const chave = JSON.stringify([details?.type, details?.id, season, episode, animeAudio, tentativa]);
  const atual = resultado?.chave === chave ? resultado : null;
  const embeds = atual?.embeds ?? SEM_FONTES;
  const [active, setActive] = useState(null);
  // Indice activo do player (para o Player fazer fallback/timeout a partir dele).
  const [playerIndex, setPlayerIndex] = useState(0);
  // A pessoa escolheu a fonte a mao?
  const [fonteManual, setFonteManual] = useState(false);
  // Watch Party: fonte (provider) que o host escolheu, para os convidados verem
  // a mesma — senao cada um fica no 1o provider, que pode estar partido.
  const wantedSourceRef = useRef(null);
  // Ultimo provider escolhido (ref, para nao reiniciar os timers de presenca).
  const activeProviderRef = useRef(null);
  // Health-check dos providers (ids mortos; null = ainda desconhecido).
  const deadProviders = useProviderHealth();

  // A mesma coisa, mas ja' com a lista do estado - e' o que o `SourceSelector`
  // recebe para pintar o botao certo.
  const fonteSalva = fonteGuardada(settings.lastSource, details?.type, embeds);

  // Titulo novo: solta-se a TRANCA do auto-fallback, mas nao a escolha. A fonte
  // continua guardada nas Definicoes e e' por onde o player arranca (ver
  // `abrirEscolhendo`) — o que muda e' que a partir de agora, se essa fonte nao
  // responder, o player salta para a seguinte em vez de ficar preso nela.
  useEffect(() => {
    setActive(null);
    setFonteManual(false);
  }, [details]);

  // Mantem o ref do ultimo provider escolhido a par do estado ativo (e' o que
  // o progresso manda ao servidor: "em que fonte e' que estavas").
  useEffect(() => {
    activeProviderRef.current = active?.provider ?? null;
  }, [active]);

  // Fonte inicial: a escolhida pelo host da watch party, ou a primeira viva
  // (salta os que o health-check marcou como mortos).
  const pickDefault = useCallback(
    (embedsList, saved) => {
      const want = wantedSourceRef.current;
      // Se ha uma fonte salva e nao esta morta pelo health-check, usa-a como
      // ponto de partida. Se nao existe ja (o provider foi removido ou mudou o
      // id), cai no primeiro vivo como antes.
      const alive = embedsList.filter((e) => !deadProviders?.has(e.provider));
      const aliveSaved = saved ? alive.find((e) => e.provider === saved) : null;
      return (
        (want &&
          (alive.find((e) => e.provider === want) || embedsList.find((e) => e.provider === want))) ||
        aliveSaved ||
        alive[0] ||
        embedsList[0] ||
        null
      );
    },
    [deadProviders]
  );

  // Escolhe a fonte inicial E posiciona o player nela.
  const abrirEscolhendo = useCallback(
    (embedsList) => {
      const escolhido = pickDefault(embedsList, fonteGuardada(settings.lastSource, details?.type, embedsList));
      setActive(escolhido);
      const idx = embedsList.findIndex((e) => e.provider === escolhido?.provider);
      setPlayerIndex(idx >= 0 ? idx : 0);
      return escolhido;
    },
    [pickDefault, settings.lastSource, details?.type]
  );

  // A escolha manual vale para esta reprodução. A preferência fica guardada
  // por tipo para que o episódio seguinte possa começar pela mesma fonte.
  function escolherFonte(e) {
    setActive(e);
    const idx = embeds.findIndex((x) => x.provider === e?.provider);
    setPlayerIndex(idx >= 0 ? idx : 0);
    setFonteManual(true);
    const tipo = details?.type;
    if (!e?.provider || !tipo) return;
    update({
      lastSource: {
        movie: "",
        tv: "",
        anime: "",
        // O que ja estava gravado, para nao perder a escolha de outro tipo. E os
        // tres chaves acima, para o objecto ter a forma certa mesmo que as
        // Definicoes venham de uma versao antiga sem `lastSource`.
        ...(settings.lastSource || {}),
        [tipo]: e.provider,
      },
    });
  }

  function tentarFontes() {
    setFonteManual(false);
    setTentativa((n) => n + 1);
  }

  // Carregar apenas quando se pede reprodução e descartar respostas de outro episódio.
  useEffect(() => {
    if (!details || !aReproduzir) return;
    let vivo = true;
    setActive(null);
    setFonteManual(false);
    const opts = details.isAnime
      ? {
          type: "anime",
          mal: details.malId,
          anilist: details.anilistId,
          episode: details.isMovie ? 1 : episode,
          audio: animeAudio,
        }
      : {
          type: details.type,
          tmdb: details.id,
          imdb: details.imdbId,
          ...(details.type === "tv" && { season, episode }),
        };
    api
      .sources(opts)
      .then((d) => {
        if (!vivo) return;
        const lista = (d.embeds || []).filter((e) => /^https?:\/\//i.test(String(e.embedUrl || "")));
        abrirEscolhendo(lista);
        setResultado({ chave, embeds: lista, erro: false });
      })
      .catch(() => { if (vivo) setResultado({ chave, erro: true }); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aReproduzir, details, chave]);

  return {
    embeds,
    active,
    setActive,
    playerIndex,
    setPlayerIndex,
    fonteManual,
    fonteSalva,
    escolherFonte,
    abrirEscolhendo,
    wantedSourceRef,
    activeProviderRef,
    deadProviders,
    aCarregarFontes: aReproduzir && !atual,
    erroFontes: Boolean(atual?.erro),
    tentarFontes,
  };
}
