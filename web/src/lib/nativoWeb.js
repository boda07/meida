// Onde vive o nativo quando a interface esta' no browser.
//
// No desktop e no dev local o pedido sai do servidor local, que alcanca o CDN.
// Na versao web nao ha' servidor local: o Render nao alcanca o CDN da Cinejoy,
// por isso o pedido vai para o servidor de dados (FadeHost), que ja' tem a rota
// `/api/nativo` e o proxy assinado. `MEIDA_NATIVE_BASE` permite apontar para
// outro relay sem mexer no resto.
//
// A regra so' vale no browser: no Electron `noBrowser()` e' false e o nativo
// continua a sair do servidor local, como sempre.
import { noBrowser } from "./web.js";

const CAMINHOS_NATIVOS = ["/api/nativo", "/api/anime/megaplay"];

// `/api/nativo` e `/api/anime/megaplay` sao locais no desktop, mas na web vao
// para o relay. A comparacao leva o `?` para `/api/nativoxxx` nao passar.
export function ehApiNativo(path) {
  return CAMINHOS_NATIVOS.some((p) => path === p || path.startsWith(p + "?"));
}

// Base do relay, so' na web. Sem base, o Player nao tenta o nativo e fica no
// iframe (o comportamento antigo).
export function baseNativo() {
  if (typeof window === "undefined" || !noBrowser()) return "";
  const base = window.MEIDA_NATIVE_BASE || window.MEIDA_REMOTE_DATA_BASE || "";
  return String(base).trim().replace(/\/+$/, "");
}

// O servidor responde com caminhos relativos (`/api/proxy?...`) porque no
// desktop a origem e' a do proprio servidor. Na web a origem e' o Render, por
// isso os caminhos passam a absolutos para o relay antes de chegarem ao hls.js.
export function absolutizarNativo(dados, base) {
  if (!dados || !base) return dados;
  const fix = (url) =>
    typeof url === "string" && url.startsWith("/") ? base + url : url;
  return {
    ...dados,
    sources: Array.isArray(dados.sources)
      ? dados.sources.map((s) => ({ ...s, url: fix(s.url) }))
      : dados.sources,
    subtitles: Array.isArray(dados.subtitles)
      ? dados.subtitles.map((s) => ({ ...s, url: fix(s.url) }))
      : dados.subtitles,
  };
}
