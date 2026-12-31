import { useEffect, useState } from "react";
import { api, imageUrl } from "../api/client.js";

export function chaveLogo(item) {
  return ["movie", "tv"].includes(item?.type) && /^\d+$/.test(String(item.id))
    ? `${item.type}:${item.id}`
    : "";
}

export function useLogosTitulos(chaves, idioma, idiomaTitulo) {
  const [logos, setLogos] = useState({});
  const prefixo = `${idiomaTitulo}:${idioma}:`;
  useEffect(() => {
    let ativo = true;
    for (const chave of new Set(chaves.split(",").filter(Boolean))) {
      const [type, id] = chave.split(":");
      api.logo(type, id).then(async (dados) => {
        const src = imageUrl(dados?.logo, "w500");
        if (!src || !ativo) return null;
        const img = new Image();
        img.src = src;
        await img.decode();
        return src;
      }).catch(() => null).then((src) => {
        if (ativo) setLogos((antes) => ({ ...antes, [prefixo + chave]: src }));
      });
    }
    return () => { ativo = false; };
  }, [chaves, prefixo]);
  return (chave) => chave ? logos[prefixo + chave] : null;
}
