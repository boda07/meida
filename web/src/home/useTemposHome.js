import { useEffect, useRef } from "react";
import { diagnosticoArranqueAtivo, marcarArranque } from "../lib/temposArranque.js";

export function useTemposHome({ loading, error }) {
  const raiz = useRef(null);
  useEffect(() => {
    if (!diagnosticoArranqueAtivo() || loading) return undefined;
    if (error) {
      marcarArranque("home-erro");
      return undefined;
    }

    // As filas de catálogo têm link «Ver todos». Mede as duas primeiras com
    // cartões e uma capa carregada por fila, sem obrigar imagens lazy a carregar.
    const filas = [...(raiz.current?.querySelectorAll(".rows > .row") ?? [])]
      .filter((fila) => fila.querySelector('.row-more[href^="/all/"]') && fila.querySelector(".card-poster"))
      .slice(0, 2);
    if (!filas.length) return undefined;
    marcarArranque("home-filas");

    const limpar = () => {
      for (const fila of filas) fila.removeEventListener("load", verificar, true);
      clearTimeout(prazo);
    };
    const verificar = () => {
      if (!filas.every((fila) => [...fila.querySelectorAll(".card-poster img")].some((img) => img.complete && img.naturalWidth > 0))) return;
      marcarArranque("home-capas");
      limpar();
    };
    const prazo = setTimeout(limpar, 90_000);
    for (const fila of filas) fila.addEventListener("load", verificar, true);
    verificar();
    return limpar;
  }, [loading, error]);
  return raiz;
}
