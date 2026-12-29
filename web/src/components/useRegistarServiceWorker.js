import { useEffect } from "react";
import { useConteudoUtilPronto } from "./useConteudoUtilPronto.js";

// Regista o service worker do PWA (workbox) apenas na web — fora do Electron,
// onde o Electron gere o caching e o SW pode conflitar.
//
// Porque espera pelo conteudo util: o precache tem ~710 KiB e, registado no
// arranque, competia com o JS/API/fonte na primeira visita (em 3G lento
// atrasava os cartoes ~2 s, porque o browser descarregava o bundle principal
// outra vez durante a instalacao do SW). Depois de o ecra estar visivel, o
// precache corre em segundo plano sem atrasar nada.
export function useRegistarServiceWorker() {
  const pronto = useConteudoUtilPronto();

  useEffect(() => {
    if (!pronto) return undefined;
    if (typeof window === "undefined" || !("serviceWorker" in navigator) || window.electronAPI) {
      return undefined;
    }
    let vivo = true;
    import("workbox-window")
      .then(({ Workbox }) => {
        if (!vivo) return;
        const wb = new Workbox("/sw.js");
        // O SW novo pode ficar a espera: pede-se para saltar para ativo.
        // Workbox 7 nao tem `activate()` (dava "wb.activate is not a function").
        wb.addEventListener("waiting", () => wb.messageSkipWaiting());
        // O listener de `controlling` fica FORA do `waiting`: o SW pode
        // ativar/claimar a pagina sem passar pelo evento de espera (ou o
        // evento chegar depois). So' recarrega quando a pagina ja' estava
        // controlada (isUpdate), para nao recarregar na primeira instalacao.
        wb.addEventListener("controlling", (evento) => {
          if (evento?.isUpdate) window.location.reload();
        });
        wb.register().catch(() => {});
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [pronto]);
}
