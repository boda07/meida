import { useCallback, useEffect, useRef, useState } from "react";

// O `hls.js` (~543 KB min, o maior pedaco do bundle) entra por import dinamico
// dentro do efeito: so' e' descarregado quando ha' mesmo uma fonte HLS para
// tocar. Antes vinha estaticamente e obrigava toda a abertura da app (Home,
// ficha, listas) a transferir e interpretar o player antes de mostrar nada.
// Ficheiros progressivos (isM3U8 === false) e fontes vazias continuam a sair
// de forma sincrona, sem tocar no hls.js.
//
// Engine hls.js com recuperacao de erros.
//
// Responsabilidade unica: criar a instancia hls.js, carregar a fonte, expor
// os niveis de qualidade e tentar recuperar de erros fatais (rede/media) antes
// de desistir e chamar onErro.
//
// `isM3U8` vem SEPARADO de `src`: `src` e' a string que o `loadSource` aceita,
// e um `src.isM3U8` (como ja' esteve) e' sempre `undefined` numa string — o que
// fazia os ficheiros progressivos (mp4) irem parar ao hls.js.
//
// Devolve: { hls, niveis, nivelAuto, ativo, mudarQualidade, setNiveis }
export function useHlsEngine({ src, isM3U8, videoRef, onErro }) {
  const hlsRef = useRef(null);
  const errosRef = useRef({ network: 0, media: 0 });
  const onErroRef = useRef(onErro);
  onErroRef.current = onErro;

  const [niveis, setNiveis] = useState([]); // rotulos, ou [] quando nao ha o que escolher
  const [nivelAuto, setNivelAuto] = useState(true);
  const [ativo, setAtivo] = useState(0);

  // Escolha de qualidade do utilizador (null = auto, numero = nivel fixo).
  // Persiste entre episodios (localStorage) para nao perder a fixacao.
  const nivelEscolhidoRef = useRef(null);

  // Qualidade escolhida pelo utilizador, guardada em localStorage.
  const QUALIDADE_KEY = "meida:qualidade";

  // Ler a escolha guardada no arranque do hook.
  useEffect(() => {
    try {
      const v = localStorage.getItem(QUALIDADE_KEY);
      if (v != null) {
        const n = Number(v);
        if (Number.isFinite(n)) nivelEscolhidoRef.current = n;
      }
    } catch (e) {
      // localStorage indisponível (modo privado, etc.): ignora.
    }
  }, []);

  const mudarQualidade = useCallback((valor) => {
    const hls = hlsRef.current;
    if (!hls) return;
    const auto = valor === "auto";
    const n = auto ? null : Number(valor);
    nivelEscolhidoRef.current = n;
    setNivelAuto(auto);
    hls.currentLevel = auto ? -1 : n;
    // Lembrar a escolha para episodios seguintes.
    try {
      if (n == null) localStorage.removeItem(QUALIDADE_KEY);
      else localStorage.setItem(QUALIDADE_KEY, String(n));
    } catch {
      // localStorage indisponivel (modo privado, etc.): a escolha fica para
      // esta sessao, que e' onde ela faz falta.
    }
  }, []);

  useEffect(() => {
    const video = videoRef.current;

    // O AirPlay precisa de um URL de vídeo que a TV consiga reproduzir.
    const hlsAirPlay = typeof video?.webkitShowPlaybackTargetPicker === "function" &&
      video.canPlayType("application/vnd.apple.mpegurl");
    if (!src || isM3U8 === false || hlsAirPlay) {
      const falhou = () => onErroRef.current?.();
      if (hlsAirPlay) video.addEventListener("error", falhou);
      if (video) video.src = src || "";
      hlsRef.current = null;
      setNiveis([]);
      setNivelAuto(true);
      setAtivo(0);
      return hlsAirPlay ? () => video.removeEventListener("error", falhou) : undefined;
    }

    let cancelado = false;
    let hls = null;

    const iniciar = (Hls) => {
      if (cancelado) return;
      if (!Hls.isSupported()) {
        // Safari (HLS nativo): o <video> toca o m3u8 sozinho.
        if (video) video.src = src;
        hlsRef.current = null;
        setNiveis([]);
        setNivelAuto(true);
        setAtivo(0);
        return;
      }

      // Novo episodio: o hls.js arranca sempre em Auto, por isso resetamos o
      // estado do React para nao ficar dessincronizado. A escolha do utilizador
      // e' reaplicada abaixo em MANIFEST_PARSED.
      errosRef.current = { network: 0, media: 0 };
      setNivelAuto(true);
      setAtivo(0);

      // O hls.js, por omissao, comeca pela qualidade MAIS BAIXA (360p) e so'
      // depois mede a rede e sobe — o filme abria em 360p durante ~6 s mesmo numa
      // ligacao rapida (medido a 2026-12-15 no filme 598: 360p -> 720p aos 2 s ->
      // 1080p so' aos 6 s). Com `testBandwidth: false` e uma estimativa inicial
      // de 10 Mbps (o nivel de 1080p deste tipo de filme pede ~8,1 Mbps), o
      // primeiro fragmento ja' e' pedido em 1080p; o ABR continua a medir e desce
      // sozinho se a rede nao aguentar.
      hls = new Hls({
        enableWorker: true,
        testBandwidth: false,
        abrEwmaDefaultEstimate: 10_000_000,
      });
      // **Sem `attachMedia` o hls.js descarrega a master e a playlist e nao pede
      // um unico segmento**: nao ha' MediaSource ligado ao `<video>`, portanto o
      // video fica em `readyState 0`, parado em 0:00, e sem erro nenhum. Tem de
      // vir antes do `loadSource`.
      if (video) hls.attachMedia(video);
      hls.loadSource(src);
      hlsRef.current = hls;

      hls.on(Hls.Events.MANIFEST_PARSED, (_e, dados) => {
        const nivel = dados?.levels?.length || 0;
        setNiveis(nivel > 1 ? dados.levels.map((l, i) => rotuloNivel(l, i)) : []);
        // Reaplicar a escolha guardada do utilizador, se o nivel existir aqui.
        // Se o nivel exato nao existir (outro episodio com menos variantes),
        // escolhe o mais proximo abaixo para nao sobrecarregar a ligacao.
        const guardado = nivelEscolhidoRef.current;
        if (guardado != null && nivel > 0) {
          let alvo = guardado;
          if (alvo >= nivel) alvo = nivel - 1;
          hls.currentLevel = alvo;
          setNivelAuto(false);
          setAtivo(alvo);
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_e, dados) => setAtivo(dados?.level ?? 0));

      // Repõe o contador de erros de rede quando um segmento carrega com sucesso.
      // Uma rede instável pode gerar erros esporádicos ao longo de um filme longo;
      // sem esta reposição, três erros ao longo de todo o vídeo bastam para
      // trocar de fonte. Assim, apenas erros consecutivos contam para o limite.
      hls.on(Hls.Events.FRAG_LOADED, () => {
        errosRef.current.network = 0;
      });

      // Erro fatal: tenta recuperar conforme o tipo. Se esgotar as tentativas,
      // destroi o hls e avisa o chamador para passar à fonte seguinte.
      hls.on(Hls.Events.ERROR, (_event, dados) => {
        if (!dados || !dados.fatal) return;
        const hlsInst = hlsRef.current;
        if (!hlsInst) return;
        // O manifesto (master) nao volta com `startLoad()`: depois de uma falha
        // fatal aqui o hls.js ficava sem manifesto e o video preso em 0:00, sem
        // erro nem troca de fonte (visto a forcar um 404 no proxy a 2026-12-15).
        // O proprio hls.js ja' fez as repeticoes que faziam sentido (4xx nao se
        // repete, 5xx/rede tem o loadPolicy); segue direto para o onErro.
        const erroDeManifesto =
          dados.details === Hls.ErrorDetails?.MANIFEST_LOAD_ERROR ||
          dados.details === Hls.ErrorDetails?.MANIFEST_LOAD_TIMEOUT ||
          dados.details === Hls.ErrorDetails?.MANIFEST_PARSING_ERROR;
        if (dados.type === Hls.ErrorTypes.NETWORK_ERROR && !erroDeManifesto) {
          if (errosRef.current.network < 3) {
            errosRef.current.network += 1;
            hlsInst.startLoad();
            return;
          }
        } else if (dados.type === Hls.ErrorTypes.MEDIA_ERROR) {
          if (errosRef.current.media < 1) {
            errosRef.current.media += 1;
            hlsInst.recoverMediaError();
            return;
          }
        }
        hlsInst.destroy();
        hlsRef.current = null;
        onErroRef.current?.();
      });
    };

    (async () => {
      let Hls;
      try {
        ({ default: Hls } = await import("hls.js"));
      } catch {
        // Sem o chunk do hls.js (rede em baixo): fica o src directo e avisa-se
        // o chamador para tentar a fonte seguinte.
        if (!cancelado) {
          if (video) video.src = src;
          onErroRef.current?.();
        }
        return;
      }
      iniciar(Hls);
    })();

    return () => {
      cancelado = true;
      hls?.destroy();
      hlsRef.current = null;
    };
    // `onErro` de proposito FORA das dependencias: o callback muda de identidade
    // a cada render do `Player`, e cada mudanca destruia e recriava o hls (o
    // video voltava ao inicio). O `onErroRef` ja' serve o valor atualizado.
  }, [src, isM3U8, videoRef]);

  return { hls: hlsRef.current, niveis, nivelAuto, ativo, mudarQualidade, setNiveis };
}

// Rotulo de um nivel de qualidade para o menu.
function rotuloNivel(level, index) {
  const h = level.height ?? index;
  return h ? `${h}p` : `Qualidade ${index + 1}`;
}
