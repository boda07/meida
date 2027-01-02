import { useState } from "react";
import { useT } from "../i18n/I18nContext.jsx";
import { carregaFontes, carregaImagem } from "./CartaoAno.jsx";
import { CARTAO_L, CARTAO_A, fonteDe, tamanhoQueCabe } from "./cartao.js";

export function imagemWrapped(poster) {
  if (!poster) return undefined;
  return poster.startsWith("/") ? `https://image.tmdb.org/t/p/w342${poster}` : poster;
}

function desenharImagem(ctx, img, x, y, w, h) {
  if (!img) return;
  const escala = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const largura = w / escala;
  const altura = h / escala;
  ctx.drawImage(img, (img.naturalWidth - largura) / 2, (img.naturalHeight - altura) / 2, largura, altura, x, y, w, h);
}

export default function WrappedCard({ dados, tempo, username }) {
  const t = useT();
  const [mostrarNome, setMostrarNome] = useState(false);
  const [estado, setEstado] = useState("idle");
  const filme = `${dados.contagem.filmes} ${dados.contagem.filmes === 1 ? t("filme") : t("filmes")}`;
  const episodios = `${dados.contagem.episodios} ${dados.contagem.episodios === 1 ? t("episódio") : t("episódios")}`;
  const nome = mostrarNome ? username : null;
  const genero = dados.generos[0]?.[0];
  const cartazes = dados.cartazes;

  async function guardar() {
    setEstado("a");
    try {
      const [, imagens] = await Promise.all([
        carregaFontes(),
        Promise.all(cartazes.map((item) => carregaImagem(imagemWrapped(item.poster)))),
      ]);
      const canvas = document.createElement("canvas");
      canvas.width = CARTAO_L;
      canvas.height = CARTAO_A;
      const ctx = canvas.getContext("2d");
      const estilo = getComputedStyle(document.documentElement);
      ctx.fillStyle = estilo.getPropertyValue("--bg-surface").trim();
      ctx.fillRect(0, 0, CARTAO_L, CARTAO_A);
      ctx.fillStyle = estilo.getPropertyValue("--accent").trim();
      ctx.fillRect(0, 0, 24, CARTAO_A);
      ctx.fillStyle = estilo.getPropertyValue("--text").trim();
      ctx.font = fonteDe("700", 42, "titulo");
      ctx.fillText("MEIDA WRAPPED", 86, 145);
      ctx.font = fonteDe("800", 185, "titulo");
      ctx.fillText(String(dados.ano), 80, 334);
      const linhas = [nome && `@${nome}`, `${filme} · ${episodios}`, tempo, genero].filter(Boolean);
      linhas.forEach((linha, i) => {
        const destaque = linha === `${filme} · ${episodios}`;
        ctx.font = fonteDe("700", tamanhoQueCabe(linha, 900, destaque ? 66 : 46, 22));
        ctx.fillText(linha, 88, 444 + i * (linhas.length > 3 ? 87 : 112), 900);
      });
      for (let i = 0; i < imagens.length; i++) {
        const x = (CARTAO_L - (imagens.length * 310 - 30)) / 2 + i * 310;
        ctx.fillStyle = estilo.getPropertyValue("--bg-surface3").trim();
        ctx.fillRect(x, 794, 280, 420);
        desenharImagem(ctx, imagens[i], x, 794, 280, 420);
        if (!imagens[i] && cartazes[i].title) {
          ctx.fillStyle = estilo.getPropertyValue("--text").trim();
          ctx.font = fonteDe("700", 27);
          ctx.fillText(cartazes[i].title, x + 16, 1000, 248);
        }
      }
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("PNG");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      // i18n: nome de ficheiro
      link.download = `meida-wrapped-${dados.ano}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setEstado("ok");
    } catch {
      setEstado("erro");
    }
  }

  return (
    <div className="wrapped-export">
      <div className="wrapped-preview">
        <span>{t("MEIDA Wrapped").toUpperCase()}</span>
        <strong>{dados.ano}</strong>
        {nome && <span>@{nome}</span>}
        <span>{filme} · {episodios}</span>
        {tempo && <span>{tempo}</span>}
        {genero && <span>{genero}</span>}
        <div className="wrapped-art">
          {cartazes.map((item) => <img key={`${item.type}:${item.tmdbId}`} src={imagemWrapped(item.poster)} alt={item.title || ""} />)}
        </div>
      </div>
      <div className="wrapped-export-actions">
        {username && (
          <label><input type="checkbox" checked={mostrarNome} onChange={(e) => setMostrarNome(e.target.checked)} /> {t("Incluir o meu nome de utilizador")}</label>
        )}
        <button type="button" className="btn" onClick={guardar} disabled={estado === "a"}>
          {estado === "a" ? t("A desenhar…") : t("Guardar PNG")}
        </button>
        {estado === "ok" && <span role="status">{t("Descarregado")}</span>}
        {estado === "erro" && <span role="alert">{t("Não consegui desenhar")}</span>}
      </div>
    </div>
  );
}
