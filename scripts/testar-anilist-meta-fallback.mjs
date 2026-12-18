// getAnilistMeta: quando a AniList falha, o resultado de recurso (cache em
// disco) nao pode ficar em memoria. O pedido seguinte tem de tentar outra vez.
//
// O `fetch` global e' substituido por um dupe que devolve HTTP 503 (nao atira,
// para nao marcar a rede offline do `netFetch`). O sucesso tambem e' testado:
// esse sim fica em memoria e evita pedidos repetidos.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const mod = (p) => pathToFileURL(join(RAIZ, p)).href;

const dir = mkdtempSync(join(tmpdir(), "meida-anilist-meta-"));
process.env.DB_DIR = dir;

const cache = await import(mod("server/src/services/cache.js"));
const { getAnilistMeta } = await import(mod("server/src/services/jikan/anilist.js"));

let n = 0;
let mau = 0;
function ok(rotulo, cond, extra = "") {
  if (cond) {
    n++;
    console.log("  OK    " + rotulo);
  } else {
    mau++;
    console.log("  FALHA " + rotulo + (extra ? "  ->  " + extra : ""));
  }
}

const fetchOriginal = globalThis.fetch;
let chamadas = 0;
let resposta = { ok: false, status: 503, json: async () => ({}) };
globalThis.fetch = async () => {
  chamadas++;
  return resposta;
};

try {
  const MAL = 987650001;
  const fallback = {
    id: 555,
    banner: "https://banner-antigo",
    cast: [
      {
        character: "Eren",
        characterImage: null,
        voiceActor: "Voz",
        voiceActorImage: null,
        language: "Japanese",
      },
    ],
    crew: [
      { name: "Staff", role: "Director", profile: null },
      { name: "Arte", role: "Art Director", profile: null },
    ],
    directors: [
      { name: "Staff", role: "Director", profile: null },
      { name: "Arte", role: "Art Director", profile: null },
    ],
    studios: ["WIT STUDIO"],
  };
  cache.cacheSet("anilistmeta:v5:" + MAL, fallback);

  console.log("  --- falha da AniList ---");
  const r1 = await getAnilistMeta(MAL);
  ok(
    "a falha devolve o recurso do disco",
    r1.id === 555 && r1.banner === "https://banner-antigo" && r1.studios[0] === "WIT STUDIO",
    JSON.stringify(r1)
  );
  ok(
    "e filtra os realizadores antigos da cache (Art Director fica de fora)",
    r1.directors.length === 1 && r1.directors[0].name === "Staff",
    JSON.stringify(r1.directors)
  );
  ok("o primeiro pedido tentou a AniList", chamadas === 1, "chamadas=" + chamadas);

  const r2 = await getAnilistMeta(MAL);
  ok("o pedido seguinte volta a tentar a AniList", chamadas === 2, "chamadas=" + chamadas);
  ok("e continua a devolver o recurso do disco", r2.id === 555, JSON.stringify(r2));

  const noDisco = cache.cacheGet("anilistmeta:v5:" + MAL);
  ok(
    "o recurso nao foi reescrito no disco",
    noDisco?.id === 555 && noDisco?.banner === "https://banner-antigo",
    JSON.stringify(noDisco)
  );

  console.log("  --- sem recurso no disco ---");
  const MAL2 = 987650002;
  const r3 = await getAnilistMeta(MAL2);
  const r4 = await getAnilistMeta(MAL2);
  ok("sem cache, a falha tambem nao fica em memoria", chamadas === 4, "chamadas=" + chamadas);
  ok(
    "e devolve listas vazias",
    r3.id === null && r4.id === null && r4.cast.length === 0,
    JSON.stringify(r4)
  );

  console.log("  --- a AniList volta ---");
  resposta = {
    ok: true,
    status: 200,
    json: async () => ({
      data: {
        Media: {
          id: 777,
          bannerImage: "https://banner-novo",
          staff: {
            edges: [
              { role: "Director", node: { id: 1, name: { full: "Realizador" }, image: null } },
            ],
          },
          characters: {
            edges: [
              {
                role: "MAIN",
                node: { id: 2, name: { full: "Personagem" }, image: null },
                voiceActors: [
                  { id: 3, name: { full: "Voz" }, languageV2: "Japanese", image: null },
                ],
              },
            ],
          },
          studios: { edges: [{ isMain: true, node: { id: 4, name: "Estudio" } }] },
        },
      },
    }),
  };
  const r5 = await getAnilistMeta(MAL);
  ok(
    "quando a AniList responde, o resultado novo e' usado",
    r5.id === 777 && r5.banner === "https://banner-novo" && r5.cast[0]?.voiceActor === "Voz",
    JSON.stringify(r5)
  );
  ok("e o pedido foi feito outra vez", chamadas === 5, "chamadas=" + chamadas);

  const r6 = await getAnilistMeta(MAL);
  ok("o sucesso fica em memoria", chamadas === 5 && r6.id === 777, "chamadas=" + chamadas);
  ok("o sucesso fica no disco", cache.cacheGet("anilistmeta:v5:" + MAL)?.id === 777);
} catch (e) {
  mau++;
  console.log("  FALHA " + (e?.message || e));
} finally {
  globalThis.fetch = fetchOriginal;
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

console.log(mau ? `\n  ${mau} FALHA(S)` : `\n  ${n} verificacoes passam`);
process.exitCode = mau ? 1 : 0;
