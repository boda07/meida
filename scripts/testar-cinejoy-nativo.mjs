// Testes do extrator nativo da Cinejoy (filmes/series).
//
// Porque existe: e' a fonte que substitui o VidLink nativo, cujo CDN devolve 429
// a esta rede. Se `montarUrlCinejoy` construir mal o URL, o `enc-cinejoy` falha
// e o filme nao toca; se `mapearLegendasCinejoy` perder as legendas, perde-se a
// razao de ser do nativo. Nada aqui vai a' rede: sao as funcoes puras, com
// respostas reais medidas a 2026-12-06.
import {
  montarUrlCinejoy,
  mapearLegendasCinejoy,
  extrairCinejoyNativo,
} from "../server/src/services/cinejoyNativo.js";
import {
  temPortugues,
  entradasOpenSubtitles,
  parametrosBusca,
  pesquisarPortugues,
  subtitlesEnabled,
} from "../server/src/services/subtitles.js";
import {
  escolherTemporada,
  imdbValido,
  legendasPtAnime,
  parseEmbedMegaplay,
  parteDoTitulo,
  temporadaDoTitulo,
} from "../server/src/services/animeLegendas.js";
import { buildEmbedSources } from "../server/src/services/providers.js";

let falhas = 0;
function ok(cond, nome, extra) {
  if (cond) return;
  console.log(`  FALHA  ${nome}${extra ? ` -> ${extra}` : ""}`);
  falhas++;
}

// 1) Filme: tmdb no path da query, sem temporada/episodio.
{
  const u = montarUrlCinejoy({ type: "movie", tmdb: 550, server: "Light" });
  ok(u.startsWith("https://api.wing.st/?"), "host do wing.st");
  ok(u.includes("type=movie"), "type=movie", u);
  ok(u.includes("tmdb=550"), "tmdb no URL", u);
  ok(!u.includes("season="), "filme sem season", u);
  ok(u.includes("server=Light"), "servidor no URL", u);
}

// 2) Serie: season e episode numericos, mesmo com strings do cliente.
{
  const u = montarUrlCinejoy({ type: "tv", tmdb: "1399", season: "1", episode: "1", server: "Nebula" });
  ok(u.includes("type=series"), "type=series", u);
  ok(u.includes("season=1") && u.includes("episode=1"), "temporada/episodio", u);
  ok(u.includes("server=Nebula"), "servidor escolhido", u);
}

// 3) Legendas: mantem a ordem, descarta as que nao tem url, id fica em maiusculas.
{
  const caps = [
    { id: "en", url: "https://cdn/en.vtt", type: "vtt" },
    { id: "pt-BR", url: "https://cdn/pt.vtt", type: "vtt" },
    { id: "sem-url", type: "vtt" },
  ];
  const s = mapearLegendasCinejoy(caps);
  ok(s.length === 2, "descarta a legenda sem url", String(s.length));
  ok(s[0].lang === "en" && s[0].label === "EN", "legenda en", `${s[0].lang}/${s[0].label}`);
  ok(s[1].lang === "pt-BR" && s[1].label === "PT-BR", "legenda pt-BR", s[1].label);
  ok(mapearLegendasCinejoy(null).length === 0, "captions null dao lista vazia");
}

// 4) Detetar portugues: e' o que decide pedir (ou nao) ao OpenSubtitles.
{
  ok(temPortugues([{ lang: "en" }, { lang: "pt-BR" }]) === true, "pt-BR conta como portugues");
  ok(temPortugues([{ lang: "pt" }]) === true, "pt conta como portugues");
  ok(temPortugues([{ lang: "pob" }]) === true, "pob (OpenSubtitles) conta como portugues");
  ok(temPortugues([{ lang: "en" }, { lang: "fr" }]) === false, "sem pt da false");
  ok(temPortugues([]) === false, "lista vazia da false");
  ok(temPortugues(null) === false, "null da false");
  // "pt" nao pode casar com outro idioma que comece por pt (ex.: "ptx").
  ok(temPortugues([{ lang: "ptx" }]) === false, "ptx nao e' portugues");
}

// 5) As legendas do OpenSubtitles entram no player com o URL do conversor.
{
  const e = entradasOpenSubtitles([
    { fileId: "123", lang: "pt", label: "PT · release" },
    { fileId: 456, lang: "pt-BR", label: "PT-BR · outro" },
    { lang: "pt", label: "sem ficheiro" },
  ]);
  ok(e.length === 2, "descarta a entrada sem fileId", String(e.length));
  ok(e[0].url === "/api/subtitles/download/123", "url do download", e[0].url);
  ok(e[0].source === "opensubtitles", "marca a origem", e[0].source);
  ok(e[1].url === "/api/subtitles/download/456", "fileId numerico tambem serve", e[1].url);
  ok(entradasOpenSubtitles(null).length === 0, "null da lista vazia");
}

// 6) O `imdb` viaja nos nativeParams (e' o que o OpenSubtitles precisa).
{
  const fontes = buildEmbedSources({ type: "movie", tmdb: "550", imdb: "tt0137523" });
  const nativa = fontes.find((f) => f.native);
  ok(Boolean(nativa), "ha' uma fonte nativa");
  ok(nativa?.nativeParams?.imdb === "tt0137523", "imdb nos nativeParams", nativa?.nativeParams?.imdb);
  ok(nativa?.nativeParams?.tmdb === "550", "tmdb continua nos nativeParams");
  const semImdb = buildEmbedSources({ type: "movie", tmdb: "550" }).find((f) => f.native);
  ok(semImdb && !("imdb" in semImdb.nativeParams), "sem imdb nao inventa o campo");
}

// 7) O prazo total corta a extracao: quatro servidores em serie com timeouts
// longos nao podem prender o `/api/nativo`.
{
  const original = globalThis.fetch;
  globalThis.fetch = (_url, opts = {}) =>
    new Promise((_, rej) => {
      const sinal = opts.signal;
      const aborta = () => rej(Object.assign(new Error("aborted"), { name: "AbortError" }));
      if (!sinal) return; // sem sinal: fica pendurado (nao deve acontecer)
      if (sinal.aborted) return aborta();
      sinal.addEventListener("abort", aborta, { once: true });
    });
  // O timer do `AbortSignal.timeout` nao segura o event loop (e' unref'd). Sem
  // este `setTimeout` ref'd, o Node saia com "unsettled top-level await" antes
  // do abort disparar — um falso negativo do teste, nao do codigo.
  const segura = setTimeout(() => {}, 5000);
  const t0 = Date.now();
  const r = await extrairCinejoyNativo({ type: "movie", tmdb: "550", prazoMs: 400 });
  const ms = Date.now() - t0;
  clearTimeout(segura);
  globalThis.fetch = original;
  ok(!r.ok && r.codigo === "tempo", "prazo esgotado da' codigo tempo", r.codigo);
  ok(ms < 3000, "nao espera pelos 4 servidores", ms + "ms");
}

// 8) Um servidor cujo CDN recusa nao pode acabar a tentativa: os outros
// servidores podem estar noutro host. Sem isto, o cliente repetia sempre o
// mesmo primeiro servidor e o nativo nunca voltava.
{
  const original = globalThis.fetch;
  const chamadas = [];
  let servidorAtual = "";
  const ruim = "https://cdn1.lightspeed.st/a/master.m3u8";
  const boa = "https://cdn2.lightspeed.st/b/master.m3u8";
  const resposta = ({ ok = true, status = 200, json, text = "", bytes } = {}) => ({
    ok,
    status,
    json: async () => json,
    text: async () => text,
    arrayBuffer: async () => bytes ?? new ArrayBuffer(0),
  });

  globalThis.fetch = async (url) => {
    const u = String(url);
    chamadas.push(u);
    if (u.startsWith("https://enc-dec.app/api/enc-cinejoy")) {
      const m = /[?&]server=([^&]+)/.exec(decodeURIComponent(u));
      servidorAtual = m ? m[1] : "";
      return resposta({ json: { result: { data: "abc", state: "st" } } });
    }
    if (u === "https://api.wing.st/g") {
      return resposta({ bytes: Buffer.from("cifrado").buffer });
    }
    if (u.startsWith("https://enc-dec.app/api/dec-cinejoy")) {
      const playlist = servidorAtual === "Nebula" ? boa : ruim;
      return resposta({
        json: { result: { data: { stream: [{ type: "hls", playlist, captions: [] }] } } },
      });
    }
    if (u === ruim) return resposta({ ok: false, status: 403, text: "no" });
    if (u === boa) return resposta({ text: "#EXTM3U\nvariante.m3u8" });
    if (u.endsWith("variante.m3u8")) return resposta({ text: "" });
    throw new Error("URL inesperado no teste: " + u);
  };

  const r = await extrairCinejoyNativo({ type: "movie", tmdb: "550", prazoMs: 5000 });
  globalThis.fetch = original;

  ok(r.ok, "sonda falhada nao mata a extracao", r.codigo || "");
  ok(r.servidor === "Nebula", "passa ao servidor seguinte", r.servidor || "");
  const urls = chamadas.map((u) => decodeURIComponent(u));
  ok(
    urls.some((u) => u.includes("server=Light")) && urls.some((u) => u.includes("server=Nebula")),
    "tentou Light e Nebula"
  );
}

// 9) Legendas de anime: o URL do MegaPlay da' o id do AniList e o episodio.
{
  const a = parseEmbedMegaplay("https://megaplay.buzz/stream/ani/21/1/sub");
  ok(a?.tipo === "ani" && a.id === 21 && a.episode === 1, "ani: id/episodio", JSON.stringify(a));
  const m = parseEmbedMegaplay("https://megaplay.buzz/stream/mal/52299/12/dub");
  ok(m?.tipo === "mal" && m.id === 52299 && m.episode === 12, "mal: id/episodio", JSON.stringify(m));
  const s2 = parseEmbedMegaplay("https://megaplay.buzz/stream/s-2/123/1/sub");
  ok(s2?.tipo === "s-2" && s2.id === 123, "s-2 tambem e' reconhecido", JSON.stringify(s2));
  ok(parseEmbedMegaplay("https://exemplo.com/stream/ani/21/1/sub") === null, "dominio errado da null");
  ok(parseEmbedMegaplay("https://megaplay.buzz/stream/ani/21/sub") === null, "sem episodio da null");
  ok(imdbValido("tt0388629") === true, "imdb valido");
  ok(imdbValido("TT0388629") === true, "imdb valido em maiusculas");
  ok(imdbValido("0388629") === false, "sem tt nao e' imdb");
  ok(imdbValido("tt12") === false, "imdb curto nao passa");
  ok(imdbValido(null) === false, "null nao e' imdb");
  ok(temporadaDoTitulo("Attack on Titan Season 2") === 2, "Season 2 no titulo");
  ok(temporadaDoTitulo("Jujutsu Kaisen 2nd Season") === 2, "2nd Season no titulo");
  ok(temporadaDoTitulo("Haikyu!! Second Season") === 2, "Second Season no titulo");
  ok(temporadaDoTitulo("Frieren: Beyond Journey's End") === null, "sem temporada no titulo");
  ok(parteDoTitulo("Attack on Titan Season 3 Part 2") === 2, "Part 2 reconhecida");
  ok(parteDoTitulo("Final Season") === null, "Final Season nao e' parte");
  const aotSeasons = [
    { season_number: 1, name: "Season 1" },
    { season_number: 2, name: "Season 2" },
    { season_number: 3, name: "Season 3" },
    { season_number: 4, name: "The Final Season" },
  ];
  ok(escolherTemporada(aotSeasons, "Attack on Titan Season 2") === 2, "TMDB escolhe a S2");
  ok(
    escolherTemporada(
      [
        { season_number: 1, name: "Unwavering Resolve Arc" },
        { season_number: 2, name: "Mugen Train Arc" },
        { season_number: 3, name: "Entertainment District Arc" },
      ],
      "Demon Slayer: Kimetsu no Yaiba Entertainment District Arc"
    ) === 3,
    "TMDB escolhe o arco certo"
  );
  ok(escolherTemporada(aotSeasons, "One Piece") === null, "sem match cai na S1");
  ok(
    escolherTemporada([{ season_number: 1, name: "Season 1" }], "Anime Season 10") === null,
    "Season 1 nao casa com Season 10"
  );
}

// 10) Parametros do OpenSubtitles: IMDb ou titulo+ano, com temporada/episodio.
{
  const padrao = parametrosBusca({ imdb: "tt2560140" });
  ok(
    padrao.get("languages") === "pt-pt,pt-br,en",
    "omissao pede PT-PT antes do PT-BR",
    padrao.toString()
  );

  const p1 = parametrosBusca({ imdb: "tt0137523", languages: "pt-pt,pt-br" });
  ok(p1.get("imdb_id") === "0137523", "filme usa imdb_id", p1.toString());
  ok(!p1.has("season_number"), "filme sem season");

  const p2 = parametrosBusca({ imdb: "tt2560140", season: 1, episode: 3, languages: "pt" });
  ok(p2.get("parent_imdb_id") === "2560140", "serie usa parent_imdb_id", p2.toString());
  ok(p2.get("season_number") === "1" && p2.get("episode_number") === "3", "serie com season/episode");

  const p3 = parametrosBusca({ query: "One Piece", year: 1999, season: 1, episode: 1, languages: "pt" });
  ok(p3.get("query") === "One Piece", "titulo na pesquisa", p3.toString());
  ok(p3.get("year") === "1999", "ano na pesquisa (evita o live-action)");
  ok(p3.get("season_number") === "1" && p3.get("episode_number") === "1", "titulo com season/episode");
  ok(!p3.has("imdb_id") && !p3.has("parent_imdb_id"), "titulo nao inventa imdb");
}

// 11) Portugues: o codigo `pt` nao existe no OpenSubtitles (devolve zero).
// `pt-pt` e' o primeiro pedido; o PT-BR so' entra quando o europeu falta.
{
  const vistos = [];
  const europeu = await pesquisarPortugues({ imdb: "tt2560140" }, async (o) => {
    vistos.push(o.languages);
    return [{ lang: "pt-PT" }];
  });
  ok(vistos.join(",") === "pt-pt", "pede pt-pt primeiro", vistos.join(","));
  ok(europeu.length === 1 && europeu[0].lang === "pt-PT", "fica com o europeu");

  const tentativas = [];
  const brasileiro = await pesquisarPortugues({ imdb: "tt0388629" }, async (o) => {
    tentativas.push(o.languages);
    return o.languages === "pt-br" ? [{ lang: "pt-BR" }] : [];
  });
  ok(tentativas.join(",") === "pt-pt,pt-br", "sem PT-PT cai para PT-BR", tentativas.join(","));
  ok(brasileiro.length === 1 && brasileiro[0].lang === "pt-BR", "o recurso brasileiro serve");

  const depoisDeErro = [];
  const recuperado = await pesquisarPortugues({ imdb: "tt1" }, async (o) => {
    depoisDeErro.push(o.languages);
    if (o.languages === "pt-pt") throw new Error("429");
    return [{ lang: "pt-BR" }];
  });
  ok(depoisDeErro.join(",") === "pt-pt,pt-br", "erro no PT-PT ainda tenta PT-BR", depoisDeErro.join(","));
  ok(recuperado.length === 1, "a falha do europeu nao deixa a lista vazia");
}

// 12) Ao vivo (best-effort): One Piece ep 1 tem de trazer pt do OpenSubtitles.
// Se a rede ou a cota falharem, avisa mas nao falha o teste — a regra pura ja'
// foi provada acima; este grupo e' a prova de que a cadeia real funciona.
{
  if (!subtitlesEnabled()) {
    console.log("  AVISO  OpenSubtitles nao configurado; salto a prova ao vivo.");
  } else {
    let veio = false;
    try {
      const extras = await legendasPtAnime({
        embedUrl: "https://megaplay.buzz/stream/ani/21/1/sub",
      });
      if (extras.length) {
        veio = true;
        ok(
          extras.some((e) => /^(pt|pob|pb)/i.test(String(e.lang || ""))),
          "One Piece ep 1 traz legenda pt",
          extras.map((e) => e.lang).join(",")
        );
        ok(
          extras.every((e) => e.source === "opensubtitles" && e.url.startsWith("/api/subtitles/download/")),
          "entradas trazem origem e URL de download"
        );
      }
    } catch (e) {
      console.log("  AVISO  prova ao vivo falhou: " + e.message);
    }
    if (!veio) console.log("  AVISO  sem legendas ao vivo (rede/cota); a regra pura esta' testada.");

    // A 2.a temporada e' o caso que a S1 estragava: o URL tem episodio 1, mas o
    // OpenSubtitles tem de receber season=2. A release prova-o no label.
    try {
      const aot = await legendasPtAnime({
        embedUrl: "https://megaplay.buzz/stream/ani/20958/1/sub",
      });
      if (aot.length) {
        ok(
          aot.some((e) => /S02E01|S2E01/i.test(String(e.label || ""))),
          "AoT S2 traz a legenda da temporada 2",
          aot.map((e) => e.label).join(" | ")
        );
        ok(
          aot.some((e) => /^pt-pt$/i.test(String(e.lang || ""))),
          "AoT S2 traz PT-PT, nao so' PT-BR",
          aot.map((e) => e.lang).join(",")
        );
      } else {
        console.log("  AVISO  AoT S2 sem legendas ao vivo (rede/cota).");
      }
    } catch (e) {
      console.log("  AVISO  prova de AoT S2 falhou: " + e.message);
    }
  }
}

if (falhas) {
  console.error(`\ncinejoy nativo: ${falhas} problema(s).`);
  process.exitCode = 1;
} else {
  console.log(
    "  cinejoy nativo ok: 12 grupos (filme, serie, legendas, pt, open-subtitles, imdb, prazo, proximo servidor, anime, parametros, portugues, ao vivo)."
  );
}
