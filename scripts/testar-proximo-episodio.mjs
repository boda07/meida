// A decisao do proximo episodio (`web/src/details/proximoEpisodio.js`).
//
// Existe por causa de um bug de 2026-12: o botao "Terminei o episodio" ficava
// clicavel antes de a lista de episodios chegar. Com a lista vazia nao havia
// proximo, o servidor marcava a serie como "finished" e o titulo desaparecia do
// "Continua a ver". A funcao devolve tres coisas diferentes:
//   { season, episode }  ha' um proximo episodio;
//   { fim: true }        e' mesmo o ultimo episodio;
//   null                 ainda nao se sabe (lista por carregar).
//
// O teste fixa as tres respostas e o que as separa. As mutacoes no fim provam
// que cada ramo e' mesmo necessario: sem o `null` o bug volta, e sem a troca de
// temporada a serie nunca passa da temporada 1.
import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODULO = path.join(RAIZ, "web/src/details/proximoEpisodio.js");
const PROGRESSO = path.join(RAIZ, "web/src/details/useProgresso.js");
const DIARIO = path.join(RAIZ, "web/src/details/useDiario.js");
const MANIFESTO = path.join(RAIZ, "scripts", "testar.mjs");
const ESTE = fileURLToPath(import.meta.url);

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra) {
  if (cond) {
    console.log("  OK    " + nome);
    ok++;
  } else {
    console.log("  FALHA " + nome + (extra ? " -> " + extra : ""));
    falhou++;
  }
}

// Uma temporada de TV como vem do TMDB: objecto com `seasonNumber` e a lista.
const temporada = (seasonNumber, numeros) => ({
  seasonNumber,
  episodes: numeros.map((episodeNumber) => ({ episodeNumber })),
});

const TV = {
  type: "tv",
  season: 1,
  episode: 1,
  episodes: temporada(1, [1, 2, 3]).episodes,
  seasons: [temporada(1, [1, 2, 3]), temporada(2, [1, 2])],
};

const ANIME = {
  type: "anime",
  season: null,
  episode: 1,
  episodes: [],
  animeSeasons: [
    { seasonNumber: 1, episodes: [{ episodeNumber: 1 }, { episodeNumber: 2 }] },
    { seasonNumber: 2, episodes: [{ episodeNumber: 3 }, { episodeNumber: 4 }] },
  ],
};

function casos(mod) {
  const casos = [];
  const add = (nome, cond, extra) => casos.push({ nome, cond, extra });
  const caso = (nome, fn) => {
    try {
      fn(add);
    } catch (e) {
      // Um rebentar conta como falha, com resumo (nunca matar o teste).
      add(nome, false, "ATIROU: " + e.message);
    }
  };

  /* ---------- 1. Os tres resultados ---------- */

  caso("lista vazia devolve null (o bug do 'Continua a ver')", (add) => {
    const r = mod.proximoEpisodio({ ...TV, episodes: [] });
    // Passar `episodes: []` e deixar `seasons` preenchido nao pode fazer a
    // serie acabar: e' exactamente o estado antes de a lista chegar.
    add("episodios vazios -> null", r === null, JSON.stringify(r));
  });

  caso("o ultimo episodio da ultima temporada devolve {fim:true}", (add) => {
    const r = mod.proximoEpisodio({
      ...TV,
      season: 2,
      episode: 2,
      episodes: temporada(2, [1, 2]).episodes,
    });
    add("season 2, ep 2 -> fim", r && r.fim === true, JSON.stringify(r));
    add("nao devolve episodio", r && r.episode === undefined, JSON.stringify(r));
  });

  caso("o fim da temporada 1 devolve o episodio 1 da temporada 2", (add) => {
    const r = mod.proximoEpisodio({ ...TV, season: 1, episode: 3 });
    add(
      "season 1, ep 3 -> season 2, ep 1",
      r && r.season === 2 && r.episode === 1,
      JSON.stringify(r)
    );
    add("nao e' fim", r && r.fim !== true, JSON.stringify(r));
  });

  caso("a temporada seguinte e' a da lista, e nao season + 1", (add) => {
    // Listas reais saltam numeros (especiais, temporadas em falta). O proximo
    // tem de ser o proximo DA LISTA: season 3, e nao 2.
    const seasons = [temporada(1, [1]), temporada(3, [1, 2])];
    const r = mod.proximoEpisodio({
      type: "tv",
      season: 1,
      episode: 1,
      episodes: seasons[0].episodes,
      seasons,
    });
    add("season 1 -> season 3", r && r.season === 3 && r.episode === 1, JSON.stringify(r));
  });

  /* ---------- 2. A troca de temporada e o meio ---------- */

  caso("a meio da temporada devolve o episodio seguinte", (add) => {
    const r = mod.proximoEpisodio({ ...TV, season: 1, episode: 2 });
    add(
      "season 1, ep 2 -> season 1, ep 3",
      r && r.season === 1 && r.episode === 3,
      JSON.stringify(r)
    );
  });

  caso("o numero do episodio vem do ultimo da lista, nao do length", (add) => {
    // Uma temporada pode ter um episodio 0 ou um especial: `length` mentiria.
    const episodes = temporada(1, [0, 1, 2]).episodes;
    const r = mod.proximoEpisodio({
      type: "tv",
      season: 1,
      episode: 2,
      episodes,
      seasons: [temporada(1, [0, 1, 2])],
    });
    add(
      "lista [0,1,2] no ep 2 -> fim",
      r && r.fim === true,
      JSON.stringify({ r, tamanho: episodes.length })
    );
  });

  caso("temporada fora da lista devolve null (dados de outra fonte)", (add) => {
    const r = mod.proximoEpisodio({ ...TV, season: 9, episode: 3 });
    add("temporada desconhecida -> null", r === null, JSON.stringify(r));
  });

  caso("sem numero de episodio nao ha' resposta", (add) => {
    add("episode undefined -> null", mod.proximoEpisodio({ ...TV, episode: undefined }) === null);
    add("episode 'x' -> null", mod.proximoEpisodio({ ...TV, episode: "x" }) === null);
  });

  /* ---------- 3. Anime e filme ---------- */

  caso("anime: o episodio e' global e atravessa temporadas", (add) => {
    const r = mod.proximoEpisodio({ ...ANIME, episode: 2 });
    add(
      "ep 2 -> ep 3 (com season null)",
      r && r.season === null && r.episode === 3,
      JSON.stringify(r)
    );
    const fim = mod.proximoEpisodio({ ...ANIME, episode: 4 });
    add("ep 4 -> fim", fim && fim.fim === true, JSON.stringify(fim));
  });

  caso("anime sem listas devolve null", (add) => {
    const r = mod.proximoEpisodio({ type: "anime", season: null, episode: 3, episodes: [], animeSeasons: [] });
    add("sem listas -> null", r === null, JSON.stringify(r));
  });

  caso("filme nao tem proximo episodio: fim", (add) => {
    const r = mod.proximoEpisodio({ type: "movie", season: null, episode: null });
    add("filme -> fim", r && r.fim === true, JSON.stringify(r));
  });

  return casos;
}

const mod = await import(pathToFileURL(MODULO).href + "?t=" + Date.now());

console.log("  1) proximoEpisodio: tres respostas distintas");
for (const c of casos(mod)) ok_(c.nome, c.cond, c.extra);

/* ---------- 4. Os chamadores respeitam o null ---------- */

console.log("  2) quem chama trata o null como 'nao sei'");
{
  const progresso = fs.readFileSync(PROGRESSO, "utf8");
  ok_(
    "useProgresso delega no modulo",
    /import \{ proximoEpisodio \} from "\.\/proximoEpisodio\.js";/.test(progresso)
  );
  ok_("ja' nao decide o proximo a mao", !/episode \+ 1|season \+ 1/.test(progresso));

  const diario = fs.readFileSync(DIARIO, "utf8");
  ok_("useDiario reconhece o null", /const incerto = next === null;/.test(diario));
  ok_(
    "no caso null fica no mesmo episodio",
    /nextEpisode: avancar \? next\.episode : incerto \? episode : null/.test(diario)
  );

  const manifesto = fs.readFileSync(MANIFESTO, "utf8");
  ok_(
    "o teste entra no test:completo (manifesto do runner)",
    manifesto.includes('"testar-proximo-episodio.mjs"')
  );
}

/* ---------- 5. Mutacoes ---------- */

console.log("  3) mutacoes");
{
  const fonte = fs.readFileSync(MODULO, "utf8").replace(/\r\n/g, "\n");
  const mutacoes = [
    ["a lista vazia volta a ser 'acabou'", "if (!episodes.length) return null;", "if (false) return null;"],
    [
      "o fim da temporada volta a ser o fim da serie",
      "return seguinte ? { season: seguinte.seasonNumber, episode: 1 } : { fim: true };",
      "return { fim: true };",
    ],
    [
      "o ultimo episodio passa a ter um seguinte",
      "if (n < fimDaTemporada) return { season, episode: n + 1 };",
      "if (n <= fimDaTemporada) return { season, episode: n + 1 };",
    ],
    ["a temporada desconhecida volta a acabar a serie", "if (i < 0) return null;", "if (i < 0) return { fim: true };"],
    [
      "o anime sem listas volta a acabar",
      "if (!(ultimoEp >= 1)) return null;",
      "if (false) return null;",
    ],
  ];

  for (const [nome, de, para] of mutacoes) {
    if (!fonte.includes(de)) {
      console.log("  FALHA MUTACAO IMPOSSIVEL (o codigo mudou): " + nome);
      falhou++;
      continue;
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "meida-proximo-mut-"));
    const ficheiro = path.join(dir, "proximoEpisodio.js");
    fs.writeFileSync(ficheiro, fonte.replace(de, para));

    let apanhada;
    try {
      const mut = await import(pathToFileURL(ficheiro).href + "?m=" + Date.now());
      apanhada = casos(mut).some((c) => !c.cond);
    } catch {
      apanhada = true;
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }

    if (apanhada) {
      console.log("  OK    MUTACAO apanhada: " + nome);
      ok++;
    } else {
      console.log("  FALHA MUTACAO NAO DETECTADA: " + nome);
      falhou++;
    }
  }
}

/* ---------- 6. Higiene ---------- */

console.log("  4) higiene");
{
  const ficheiros = [
    ["proximoEpisodio.js", fs.readFileSync(MODULO, "utf8")],
    ["testar-proximo-episodio.mjs", fs.readFileSync(ESTE, "utf8")],
  ];
  for (const [nome, texto] of ficheiros) {
    ok_(nome + " sem CJK", !/[\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF]/.test(texto));
    ok_(nome + " sem caractere de substituicao", !texto.includes("\uFFFD"));
  }
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
