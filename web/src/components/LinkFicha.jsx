import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { carregarFicha } from "../details/carregarFicha.js";

const ATRASO = 180;

export default function LinkFicha({ to, onFocus, onBlur, onPointerEnter, onPointerLeave, ...props }) {
  const timer = useRef(null);
  const caminho = typeof to === "string" ? to : to.pathname;

  useEffect(() => () => clearTimeout(timer.current), [caminho]);

  function agendar() {
    clearTimeout(timer.current);
    const rede = navigator.connection;
    if (rede?.saveData || /^(slow-)?2g$/.test(rede?.effectiveType)) return;
    const ficha = /^\/details\/(movie|tv|anime)\/([^/?#]+)(?:[?#]|$)/.exec(caminho);
    if (!ficha) return;
    const [, type, id] = ficha;
    timer.current = setTimeout(() => {
      carregarFicha().catch(() => {});
      api.details(type, id).catch(() => {});
    }, ATRASO);
  }

  return (
    <Link
      {...props}
      to={to}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (event.pointerType === "mouse") agendar();
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (document.activeElement !== event.currentTarget) clearTimeout(timer.current);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        if (event.target === event.currentTarget) agendar();
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.matches(":hover")) clearTimeout(timer.current);
      }}
    />
  );
}
