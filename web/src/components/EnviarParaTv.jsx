import { useEffect, useState } from "react";
import { useT } from "../i18n/I18nContext.jsx";
import { carregarGoogleCast, urlParaTv } from "./googleCast.js";

export default function EnviarParaTv({ videoRef, src, isM3U8 }) {
  const t = useT();
  const url = src ? urlParaTv(src, window.location.href) : null;
  const [airPlay, setAirPlay] = useState(null);
  const [cast, setCast] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    setAirPlay(null);
    setCast(null);
    setErro(false);
    if (!video || !url) return;

    if (typeof video.webkitShowPlaybackTargetPicker === "function") {
      const atualizar = () => setAirPlay(video.webkitCurrentPlaybackTargetIsWireless ? "ligado" : "disponivel");
      video.addEventListener("webkitcurrentplaybacktargetiswirelesschanged", atualizar);
      atualizar();
      return () => video.removeEventListener("webkitcurrentplaybacktargetiswirelesschanged", atualizar);
    }

    if (!window.isSecureContext || !window.chrome || !window.PresentationRequest || window.electronAPI) return;
    let ativo = true;
    let limpar;

    carregarGoogleCast().then((apis) => {
      if (!ativo || !apis) return;
      const { framework, contexto } = apis;
      const atualizar = () => {
        const sessao = contexto.getCurrentSession();
        const ligado = sessao?.getMediaSession()?.media?.contentId === url;
        setCast(contexto.getCastState() === framework.CastState.NO_DEVICES ? null : { ...apis, ligado });
      };
      const eventos = [framework.CastContextEventType.CAST_STATE_CHANGED, framework.CastContextEventType.SESSION_STATE_CHANGED];
      eventos.forEach((evento) => contexto.addEventListener(evento, atualizar));
      limpar = () => eventos.forEach((evento) => contexto.removeEventListener(evento, atualizar));
      atualizar();
    });

    return () => {
      ativo = false;
      limpar?.();
    };
  }, [url, videoRef]);

  if (!url || (!airPlay && !cast)) return null;

  async function enviar() {
    const video = videoRef.current;
    if (!video) return;
    setErro(false);
    if (airPlay) {
      try {
        video.webkitShowPlaybackTargetPicker();
      } catch {
        setErro(true);
      }
      return;
    }

    const { sdk, contexto, ligado } = cast;
    const srcLocal = video.currentSrc;
    setOcupado(true);
    try {
      if (ligado) {
        const sessao = contexto.getCurrentSession();
        const tempo = sessao?.getMediaSession()?.getEstimatedTime();
        contexto.endCurrentSession(true);
        if (Number.isFinite(tempo)) video.currentTime = tempo;
        setCast((valor) => valor && { ...valor, ligado: false });
        return;
      }

      if (!contexto.getCurrentSession()) await contexto.requestSession();
      const sessao = contexto.getCurrentSession();
      if (!sessao || videoRef.current !== video || srcLocal !== video.currentSrc) return;
      const media = new sdk.media.MediaInfo(url, isM3U8 ? "application/x-mpegURL" : "video/mp4");
      media.streamType = sdk.media.StreamType.BUFFERED;
      const pedido = new sdk.media.LoadRequest(media);
      pedido.currentTime = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      pedido.autoplay = true;
      await sessao.loadMedia(pedido);
      if (videoRef.current === video && srcLocal === video.currentSrc) video.pause();
      setCast((valor) => valor && { ...valor, ligado: true });
    } catch (falha) {
      if (falha !== sdk.ErrorCode.CANCEL && falha?.code !== sdk.ErrorCode.CANCEL) setErro(true);
    } finally {
      setOcupado(false);
    }
  }

  const ligado = airPlay === "ligado" || Boolean(cast?.ligado);
  const nome = airPlay ? t("Enviar por AirPlay") : ligado ? t("Parar Chromecast") : t("Enviar para Chromecast");
  return (
    <div className="pc-tv">
      {erro && <span className="pc-tv-erro" role="status">{t("Não foi possível enviar este vídeo para a TV.")}</span>}
      <button type="button" className="pc-btn pc-tv-btn" disabled={ocupado} onClick={enviar} title={nome} aria-label={nome} data-ligado={ligado}>
        <span className="pc-tv-icone" aria-hidden="true" />
      </button>
    </div>
  );
}
