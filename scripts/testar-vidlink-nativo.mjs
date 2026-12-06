// Testes do extrator nativo do VidLink (filmes/series).
//
// Porque existe: esta fonte e' a UNICA que da' um filme/serie no nosso player.
// Se `escolherFonte` escolher mal, o filme nao toca; se `mapearLegendas` perder
// as legendas, perde-se a razao de ser do nativo. Nada aqui vai a' rede: testa
// as funcoes puras com respostas reais (medidas a 2026-12-06 no Fight Club).
import {
  escolherFonte,
  mapearLegendas,
  codigoIdioma,
} from "../server/src/services/vidlinkNativo.js";

let falhas = 0;
function ok(cond, nome, extra) {
  if (cond) return;
  console.log(`  FALHA  ${nome}${extra ? ` -> ${extra}` : ""}`);
  falhas++;
}

// 1) Qualidades: a maior ganha, independentemente da ordem do JSON.
{
  const q = {
    360: { type: "mp4", url: "https://cdn/360.mp4" },
    720: { type: "mp4", url: "https://cdn/720.mp4" },
    480: { type: "mp4", url: "https://cdn/480.mp4" },
  };
  const f = escolherFonte(q);
  ok(f && f.quality === "720p", "escolhe a 720p", f && f.quality);
  ok(f && f.isM3U8 === false, "mp4 nao e' m3u8");
}

// 2) HLS com playlist: o tipo `hls` marca isM3U8 mesmo sem extensao no URL.
{
  const f = escolherFonte({ "1080p": { type: "hls", url: "https://cdn/play?token=1" } });
  ok(f && f.isM3U8 === true, "hls sem .m3u8 continua a ser playlist");
  ok(f && f.quality === "1080p", "rotulo com letras fica como veio");
}

// 3) Sem url nao ha' fonte (e nao rebenta).
{
  ok(escolherFonte({}) === null, "qualidades vazias dao null");
  ok(escolherFonte({ 360: { type: "mp4" } }) === null, "entrada sem url e' ignorada");
  ok(escolherFonte(null) === null, "null nao rebenta");
}

// 4) Legendas: mantem a ordem, descarta as que nao tem url, traduz o idioma.
{
  const caps = [
    { language: "Portuguese", url: "https://c/pt.srt", type: "srt" },
    { language: "English", url: "https://c/en.srt", type: "srt" },
    { language: "Klingon", url: "https://c/kl.srt", type: "srt" },
    { language: "Sem URL", type: "srt" },
  ];
  const s = mapearLegendas(caps);
  ok(s.length === 3, "descarta a legenda sem url", String(s.length));
  ok(s[0].lang === "pt" && s[1].lang === "en", "traduz pt/en", `${s[0].lang},${s[1].lang}`);
  ok(s[2].lang === "und", "idioma desconhecido fica und", s[2].lang);
  ok(s[2].label === "Klingon", "etiqueta guarda o nome original", s[2].label);
  ok(mapearLegendas(null).length === 0, "captions null dao lista vazia");
}

// 5) Codigos de idioma que o VidLink manda tal e qual.
{
  ok(codigoIdioma("brazilian portuguese") === "pt-BR", "pt-BR");
  ok(codigoIdioma(" Portuguese ") === "pt", "espacos e maiusculas");
  ok(codigoIdioma("") === "und", "vazio e' und");
}

if (falhas) {
  console.error(`\nvidlink nativo: ${falhas} problema(s).`);
  process.exitCode = 1;
} else {
  console.log("  vidlink nativo ok: 5 grupos (qualidade, hls, vazio, legendas, idiomas).");
}
