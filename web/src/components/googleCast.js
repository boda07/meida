const SDK_URL = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";
let pedido;

export function carregarGoogleCast() {
  if (!pedido) {
    pedido = new Promise((resolve) => {
      const script = document.createElement("script");
      function terminar(disponivel) {
        clearTimeout(timeout);
        delete window.__onGCastApiAvailable;
        const framework = window.cast?.framework;
        const sdk = window.chrome?.cast;
        if (!disponivel || !framework || !sdk) {
          script.remove();
          resolve(null);
          return;
        }
        try {
          const contexto = framework.CastContext.getInstance();
          contexto.setOptions({
            receiverApplicationId: sdk.media.DEFAULT_MEDIA_RECEIVER_APP_ID,
            autoJoinPolicy: sdk.AutoJoinPolicy.ORIGIN_SCOPED,
          });
          resolve({ sdk, framework, contexto });
        } catch {
          resolve(null);
        }
      }

      const timeout = setTimeout(() => terminar(false), 8000);
      window.__onGCastApiAvailable = terminar;
      script.src = SDK_URL;
      script.async = true;
      script.onerror = () => terminar(false);
      document.head.append(script);
    }).then((cast) => {
      if (!cast) pedido = null;
      return cast;
    });
  }
  return pedido;
}

export function urlParaTv(src, base) {
  try {
    const url = new URL(src, base);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    const host = url.hostname.replace(/\.$/, "");
    if (/^(?:localhost|127\.|0\.0\.0\.0$|\[::1\]$)/.test(host) || host.endsWith(".localhost")) return null;
    if (/\.(?:mkv|avi|wmv)$/i.test(url.pathname)) return null;
    return url.href;
  } catch {
    return null;
  }
}
