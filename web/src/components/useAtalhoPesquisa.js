import { useEffect } from "react";

export function useAtalhoPesquisa(navigate, onSearchPage) {
  useEffect(() => {
    function abrirPesquisa(event) {
      if (
        event.key !== "/" || event.defaultPrevented || event.repeat || event.isComposing ||
        event.ctrlKey || event.metaKey || event.altKey ||
        event.target?.isContentEditable ||
        event.target?.closest?.("input, textarea, select, [role='textbox']") ||
        document.querySelector("dialog[open], [aria-modal='true']")
      ) return;
      event.preventDefault();
      const campo = onSearchPage && document.getElementById("pesquisa-titulos");
      if (campo) campo.focus();
      else navigate("/search", { state: { focarPesquisa: true } });
    }

    window.addEventListener("keydown", abrirPesquisa);
    return () => window.removeEventListener("keydown", abrirPesquisa);
  }, [navigate, onSearchPage]);
}
