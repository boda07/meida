import { useState } from "react";
import { imageUrl } from "../api/client.js";

const FORMATOS = {
  poster: { width: 184, height: 272, base: "w185", tamanhos: ["w92", "w154", "w185", "w342", "w500"] },
  horizontal: { width: 320, height: 180, base: "w300", tamanhos: ["w300", "w500", "w780"] },
  episodio: { width: 320, height: 180, base: "w300", tamanhos: ["w92", "w185", "w300"] },
};

function Imagem({ path, alternativo, formato, formatoAlternativo, sizes, alt, fallback }) {
  const [falhou, setFalhou] = useState(false);
  const [falhouAlternativa, setFalhouAlternativa] = useState(false);
  const escolha = falhou || !path ? alternativo : path;
  if (!escolha || falhouAlternativa) return fallback;

  const { width, height } = FORMATOS[formato];
  const { base, tamanhos } = FORMATOS[escolha === alternativo ? formatoAlternativo : formato];
  const srcSet = escolha.startsWith("/") && sizes
    ? tamanhos.map((size) => `${imageUrl(escolha, size)} ${size.slice(1)}w`).join(", ")
    : undefined;

  return (
    <img
      key={escolha}
      className="imagem-capa"
      src={imageUrl(escolha, base)}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={({ currentTarget }) => { currentTarget.dataset.carregada = ""; }}
      onError={() => {
        if (escolha === alternativo || !alternativo) setFalhouAlternativa(true);
        else setFalhou(true);
      }}
    />
  );
}

export default function ImagemCapa({
  path, alternativo, formato = "poster", formatoAlternativo = "poster", sizes, largura = 184, alt = "", fallback = null,
}) {
  const larguraPoster = Math.max(1, Number(largura) || 184);
  const tamanhos = sizes || `(max-width: 600px) min(${larguraPoster}px, 38vw), ${larguraPoster}px`;
  return (
    <Imagem
      key={JSON.stringify([path, alternativo])}
      path={path}
      alternativo={alternativo}
      formato={formato}
      formatoAlternativo={formatoAlternativo}
      sizes={tamanhos}
      alt={alt}
      fallback={fallback}
    />
  );
}
