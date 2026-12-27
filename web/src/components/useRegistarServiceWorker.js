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
        wb.addEventListener("waiting", () => {
          // Nova versao do SW pronta: recarrega para aplicar (update).
          wb.addEventListener("controlling", () => window.location.reload());
          // Workbox 7 nao tem `activate()` (dava "wb.activate is not a function"
          // ao atualizar o SW): pede-se ao SW em espera para saltar para ativo.
          wb.messageSkipWaiting();
        });
        wb.register().catch(() => {});
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [pronto]);
}
