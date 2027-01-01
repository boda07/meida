import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client.js";
import { absolutizarNativo, baseNativo } from "../lib/nativoWeb.js";
import { deveRetentar, esperaTentativa } from "./nativoTentativas.js";

// Fonte nativa de video (MegaPlay sem iframe).
//
// Responsabilidade unica: pedir ao servidor o m3u8 e as legendas em claro para
// uma fonte marcada com `native: true`, e gerir o estado nativo (url/data/erro).
//
// Devolve: { nativoPronto, codigo, detalhe, falhouPedido } — `codigo` diz porque
// e' que o nativo nao deu (o servidor devolve-o em `native: false`) e e' o
// cliente que o traduz; `detalhe` e' texto tecnico e fica SO' na consola.
// `falhouPedido` marca o caso em que o pedido nem chegou ao servidor (esse texto
// e' traduzido no Player).
export function useNativeVideoSource({ nativoUrl, audio, imdb, nativeParams }) {
  const [nativeState, setNativeState] = useState({
    url: null,
    data: null,
    codigo: null,
    detalhe: null,
    falhouPedido: false,
  });
  // Muda quando a pessoa carrega em "Tentar de novo": o efeito recomeca do
  // inicio (limpa o temporizador e pede ja', sem esperar pela espera crescente).
  const [repedido, setRepedido] = useState(0);
  const tentarDeNovo = useCallback(() => {
    setNativeState((atual) => ({ ...atual, data: null, codigo: null, detalhe: null, falhouPedido: false }));
    setRepedido((n) => n + 1);
  }, []);

  // Chave estavel dos parametros: o objecto `nativeParams` e' recriado em cada
  // render do Details, e usa-lo nas dependencias fazia um pedido por render.
  const chaveParams = nativeParams
    ? `${nativeParams.type}:${nativeParams.tmdb}:${nativeParams.season || ""}:${nativeParams.episode || ""}`
    : "";

  useEffect(() => {
    if (!nativoUrl) {
      setNativeState({
        url: null,
        data: null,
        codigo: null,
        detalhe: null,
        falhouPedido: false,
      });
      return;
    }
    let vivo = true;
    let timer = null;
    let tentativa = 0;

    // Falhou: guarda o codigo (para o iframe mostrar o aviso certo) e agenda
    // outra tentativa. O iframe fica a tocar entretanto; se o nativo voltar,
    // o Player troca para ele sozinho.
    function falhou(codigo, detalhe, falhouPedido) {
      if (!vivo) return;
      setNativeState({
        url: nativoUrl,
        data: null,
        codigo,
        detalhe,
        falhouPedido,
      });
      if (!deveRetentar(codigo)) return;
      const espera = esperaTentativa(tentativa);
      tentativa += 1;
      // i18n (log tecnico, nao interface)
      console.warn(`[nativo] nova tentativa em ${espera} ms`);
      timer = setTimeout(pedir, espera);
    }

    function pedir() {
      // Fonte nativa de FILME/SERIE: o servidor mandou `nativeParams` (tipo,
      // tmdb, temporada, episodio) e o pedido vai pela rota propria. Sem eles
      // e' o MegaPlay, que quer o URL do embed e o audio.
      const pedido = nativeParams
        ? api.filmeNativo(nativeParams)
        : api.animeMegaplay({ url: nativoUrl, audio, imdb });

      pedido
        .then((resposta) => {
          if (!vivo) return;
          // Na web o relay devolve caminhos relativos; sem os tornar absolutos
          // o hls.js pedia-os ao Render, que nao os serve.
          const d = absolutizarNativo(resposta, baseNativo());
          if (d?.native && d.sources?.length) {
            setNativeState({
              url: nativoUrl,
              data: d,
              codigo: null,
              detalhe: null,
              falhouPedido: false,
            });
          } else {
            // O servidor devolveu native:false ou sem sources. O codigo e' para
            // traduzir; o detalhe tecnico fica na consola (nunca no ecra).
            const codigo = d?.codigo || "sem_video";
            const detalhe = d?.detalhe || d?.error || null;
            console.warn("[nativo] extraction failed:", codigo, detalhe, {
              url: nativoUrl,
              audio,
            });
            falhou(codigo, detalhe, false);
          }
        })
        .catch((e) => {
          if (!vivo) return;
          // Sem codigo do servidor (o pedido nem chegou): a interface diz o que
          // aconteceu, e o texto fica no Player (que tem o `t`), nao aqui.
          console.warn("[nativo] request failed:", e?.message || e, {
            url: nativoUrl,
            audio,
          });
          falhou(null, null, true);
        });
    }

    setNativeState({
      url: nativoUrl,
      data: null,
      codigo: null,
      detalhe: null,
      falhouPedido: false,
    });
    pedir();

    return () => {
      vivo = false;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nativoUrl, audio, imdb, chaveParams, repedido]);

  // O m3u8 so vale para a fonte que o pediu.
  const atual = nativeState.url === nativoUrl ? nativeState : null;
  const nativoPronto = nativoUrl && atual?.data;
  const codigo = atual?.codigo || null;
  const detalhe = atual?.detalhe || null;
  const falhouPedido = Boolean(atual?.falhouPedido);

  return { nativoPronto, codigo, detalhe, falhouPedido, tentarDeNovo };
}
