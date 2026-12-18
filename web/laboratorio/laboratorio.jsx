// Laboratorio do player — pagina de DEV, nao faz parte da app.
//
// PORQUE EXISTE: o atraso das legendas so' se experimenta com um `<video>` a
// dar e um `.vtt` a serio; sem chave do TMDB nao ha' episodio para abrir. Esta
// pagina grava ~5 s de canvas (nao ha' ffmpeg na maquina) e monta o
// **`HlsPlayer` VERDADEIRO** sobre esse ficheiro, com o `.vtt` local.
//
// E' o mesmo componente que a app usa, por isso o que se ve aqui — o menu, o
// atraso guardado por titulo, o adiamento do URL e as teclas `[` / `]` / `\`
// com o valor no ecra — e' o que se ve no episodio.
//
// Nao entra no build: o `vite build` so' usa o `index.html` da raiz.
import React from "react";
import ReactDOM from "react-dom/client";
import { useEffect, useState } from "react";
import "../src/styles.css";
import { I18nProvider } from "../src/i18n/I18nContext.jsx";
import { SettingsProvider } from "../src/settings/SettingsContext.jsx";
import HlsPlayer from "../src/components/HlsPlayer.jsx";

const LEGENDA = [
  { url: "/laboratorio/legendas-teste.vtt", lang: "pt", label: "Português" },
];

// Grava ~5 s de canvas num webm e devolve um object URL. Sem `ffmpeg`, e' a
// unica forma de ter um `<video>` a serio — e o `::cue` so' pinta com media.
async function gravarVideoDeTeste() {
  // O canvas tem a MESMA proporcao alta do palco (0,4375). O `.player video`
  // do `styles.css` usa `object-fit: contain`: um canvas 16/9 num palco alto
  // ficava com barras pretas e a legenda caia em cima do PRETO, onde a
  // opacidade da caixa nao se ve nem se mede.
  const L = 700;
  const A = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = L;
  canvas.height = A;
  const ctx = canvas.getContext("2d");
  const t0 = performance.now();
  let raf = 0;

  function desenhar() {
    // Cinza uniforme: e' o fundo que fica por tras da legenda e o valor com que
    // a caixa translucida se mistura.
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, L, A);

    const t = (performance.now() - t0) / 1000;
    ctx.fillStyle = "#c90303";
    ctx.fillRect(40 + ((t * 60) % 500), 250, 110, 110);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.fillText("Episódio de teste", 40, 470);
    ctx.font = "24px system-ui, sans-serif";
    ctx.fillText("fundo #808080 para medir a caixa", 40, 510);

    raf = requestAnimationFrame(desenhar);
  }
  desenhar();

  const stream = canvas.captureStream(30);
  const tipos = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  const mimeType = tipos.find((t) => window.MediaRecorder?.isTypeSupported?.(t));
  const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const pedacos = [];
  rec.ondataavailable = (e) => {
    if (e.data.size) pedacos.push(e.data);
  };
  const parado = new Promise((resolver) => {
    rec.onstop = resolver;
  });

  rec.start();
  await new Promise((r) => setTimeout(r, 5000));
  rec.stop();
  await parado;
  cancelAnimationFrame(raf);
  stream.getTracks().forEach((t) => t.stop());

  return URL.createObjectURL(new Blob(pedacos, { type: mimeType || "video/webm" }));
}

function Palco() {
  const [url, setUrl] = useState(null);
  const [estado, setEstado] = useState("a gravar o video de teste (~5 s)");
  const [erro, setErro] = useState(null);
  // Fontes de exemplo para o painel de definicoes mostrar a seccao Fontes
  // (na app real vem do Player). Clicar troca o indice, sem recarregar o video.
  const [fonte, setFonte] = useState(0);
  const FONTES = ["VidLink", "MegaPlay (nativo)", "VidLove"];

  useEffect(() => {
    let criado = null;
    let vivo = true;
    gravarVideoDeTeste()
      .then((u) => {
        criado = u;
        if (!vivo) return;
        setUrl(u);
        setEstado("video pronto — [ / ] ajustam o atraso, \\ repoe");
      })
      .catch((e) => setErro(String(e && e.message ? e.message : e)));

    return () => {
      vivo = false;
      if (criado) URL.revokeObjectURL(criado);
    };
  }, []);

  return (
    <div style={{ maxWidth: 1040, margin: "0 auto", padding: "10px 20px 30px" }}>
      <h1 style={{ fontSize: 14, margin: "0 0 8px", color: "#a9a9b2", fontWeight: 600 }}>
        {estado}
        {erro ? ` — erro: ${erro}` : ""}
      </h1>

      {/* O player REAL: menu, barra, atraso por titulo e as teclas. O video e'
          progressivo (webm), por isso `isM3U8: false` — o hls.js nao entra. */}
      {url ? (
        <HlsPlayer
          sources={[{ url, isM3U8: false }]}
          subtitles={LEGENDA}
          fonte="laboratorio"
          tipo="movie"
          id="laboratorio"
          fontes={FONTES}
          fonteIndice={fonte}
          onEscolherFonte={setFonte}
        />
      ) : null}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <I18nProvider>
      <SettingsProvider>
        <Palco />
      </SettingsProvider>
    </I18nProvider>
  </React.StrictMode>
);
