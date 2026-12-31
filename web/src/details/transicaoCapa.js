let proximaCapa = 0;
let capaAtiva = null;
const DESTINO = ".details-backdrop[data-capa-partilhada]";

export function capaEmTransicao(capa) {
  return capa != null && capa.id === capaAtiva;
}

function esperarCapa() {
  if (document.querySelector(DESTINO)) return Promise.resolve(true);
  return new Promise((resolve) => {
    function terminar(montada) {
      observer.disconnect();
      clearTimeout(timer);
      resolve(montada);
    }
    const observer = new MutationObserver(() => {
      if (document.querySelector(DESTINO)) terminar(true);
    });
    const timer = setTimeout(() => terminar(false), 200);
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

export function abrirComTransicaoCapa(event, navigate, path, title, source) {
  if (
    event.defaultPrevented || event.button !== 0 ||
    event.metaKey || event.altKey || event.ctrlKey || event.shiftKey ||
    typeof document.startViewTransition !== "function" ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) return;
  if (!source?.complete || !source.naturalWidth) return;

  event.preventDefault();
  if (capaAtiva != null) return;
  const capa = { id: ++proximaCapa, src: source.currentSrc || source.src, title };
  capaAtiva = capa.id;
  source.dataset.capaPartilhada = "";

  function limpar() {
    capaAtiva = null;
    delete source.dataset.capaPartilhada;
    document.querySelector(DESTINO)?.removeAttribute("data-capa-partilhada");
  }

  try {
    // O snapshot da ficha usa a imagem que já estava no cartão, mesmo quando
    // o módulo da rota ou os dados do catálogo ainda estão a carregar.
    const transition = document.startViewTransition(async () => {
      navigate(path, { state: { capa } });
      if (!(await esperarCapa())) {
        transition.skipTransition();
        return;
      }
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.querySelector(".details-head h1")?.focus({ preventScroll: true });
    });
    transition.ready.catch(() => {});
    transition.finished.then(limpar, limpar);
  } catch {
    limpar();
    navigate(path);
  }
}
