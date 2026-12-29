import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { cssCritico } from "./cssCritico.js";
import { idiomasEmBuild } from "./i18nBuild.js";

const appVersion = JSON.parse(
  readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8")
).version;

export default defineConfig({
  plugins: [
    idiomasEmBuild(),
    cssCritico(),
    react(),
    VitePWA({
      registerType: "autoUpdate",
      // O registo e' feito pelo `useRegistarServiceWorker` (no App), depois
      // do conteudo util: o `registerSW.js` automatico registava no `load` e
      // o precache competia com a API do catalogo na primeira visita.
      injectRegister: false,
      workbox: {
        // Com `injectRegister: false` o VitePWA nao aplica os defaults do
        // autoUpdate (`skipWaiting`/`clientsClaim`). O `useRegistarServiceWorker`
        // pede SKIP_WAITING quando ha um SW em espera; sem `clientsClaim` o SW
        // novo ativava mas nao apanhava a pagina aberta, por isso o evento
        // `controlling` nao disparava e o build novo so' aparecia com um reload
        // a mao. O teste `scripts/testar-pwa-atualizacao.mjs` cobre isto.
        clientsClaim: true,
        // Os chunks do player (hls.js ~525 KB, HlsPlayer ~21 KB, Player ~15 KB,
        // Extract/AnimeExtract) e a changelog (~113 KB) sao lazy: nao entram no
        // precache do service worker (senao eram descarregados logo na primeira
        // instalacao, anulando o ganho). Ficam em cache de runtime assim que
        // forem pedidos — o player so' e' usado com rede de qualquer forma,
        // porque o video tambem vem da rede.
        globIgnores: [
          "**/hls-*.js",
          "**/HlsPlayer-*.js",
          "**/Player-*.js",
          "**/Extract-*.js",
          "**/AnimeExtract-*.js",
          "**/Changelog-*.js",
          "**/_virtual_estilos-restantes-*.css",
          "**/_virtual_dicionario-ingles-*.js",
          "**/dicionario-en.json",
          "**/Onboarding-*.js",
          "**/FeedSection-*.js",
          "**/ContinueWatching-*.js",
          "**/NotificationBellPainel-*.js",
          "**/WatchPartyPainel-*.js",
          "**/ProfileMenuPainel-*.js",
          "**/MiniPlayer-*.js",
        ],
        runtimeCaching: [
          {
            // Fontes locais (woff2): cache apos o primeiro pedido.
            urlPattern: ({ request }) => request.destination === "font",
            handler: "CacheFirst",
            options: {
              cacheName: "fonts-cache",
              expiration: { maxEntries: 8, maxAgeSeconds: 365 * 24 * 3600 },
            },
          },
          {
            // Chunks lazy (hls.js, player, changelog, CSS restante e dicionario EN): cache apos o primeiro uso.
            urlPattern: ({ url }) =>
              /\/(hls|HlsPlayer|Player|MiniPlayer|Extract|AnimeExtract|Changelog|_virtual_estilos-restantes|_virtual_dicionario-ingles|Onboarding|FeedSection|ContinueWatching|NotificationBellPainel|WatchPartyPainel|ProfileMenuPainel|Feed|Calendar|Search|Category|Library|History|Diary|Achievements|Stats|Styleguide|Login|Settings|PickForMe|Compare|AllRow|Users|UserProfile|Person|Collection)-[^/]+\.(js|css)$/.test(
                url.pathname
              ),
            handler: "CacheFirst",
            options: {
              cacheName: "chunks-cache",
              expiration: { maxEntries: 8, maxAgeSeconds: 30 * 24 * 3600 },
            },
          },
          {
            // API responses (TMDB/AniList/Jikan/proxy): rede primeiro, cache de
            // backup para funcionar offline parcial (perfil, listas, etc.).
            urlPattern: ({ url }) => url.pathname.startsWith("/api/"),
            handler: "NetworkFirst",
            options: {
              cacheName: "api-cache",
              expiration: { maxEntries: 128, maxAgeSeconds: 7 * 24 * 3600 },
            },
          },
          {
            // Assets estaticos (catalogo, cartazes, icones).
            urlPattern: ({ request }) => request.destination === "image",
            handler: "CacheFirst",
            options: {
              cacheName: "image-cache",
              expiration: { maxEntries: 256, maxAgeSeconds: 30 * 24 * 3600 },
            },
          },
        ],
      },
      manifest: {
        name: "MEIDA",
        short_name: "MEIDA",
        start_url: "/",
        display: "standalone",
        background_color: "#0f0f12",
        theme_color: "#0f0f12",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5175",
    },
  },
});
