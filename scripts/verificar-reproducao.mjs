// Verifica a reproducao REAL dos players no Electron escondido com o adblock
// da app (o mesmo caminho que a sonda agendada usa): iframes nao nativos de
// filmes/series e os leitores nativos (Cinejoy e MegaPlay).
//
// Uso:
//   node scripts/verificar-reproducao.mjs              todos os alvos
//   node scripts/verificar-reproducao.mjs --id=vidnest
//   node scripts/verificar-reproducao.mjs --id=filme-nativo,megaplay-anime-nativo
//   node scripts/verificar-reproducao.mjs --ajuda
//
// Filmes/series usam TMDB 550 + serie 1399 S1E1; o nativo de anime usa o
// One Piece (AniList 21, episodio 1). O criterio e' o de providerRegras.js:
// duracao >= 60 s, readyState 4, avanco >= 1 s e o video sem pausa. Sai 1 se
// algum alvo falhar e 2 se o Electron nao estiver instalado.
import { alvosReproducao, executarReproducao } from "./reproducaoPlayers.mjs";

let ids = null;
let ajuda = false;
for (const a of process.argv.slice(2)) {
  if (a === "--ajuda" || a === "-h") ajuda = true;
  else if (a.startsWith("--id=")) {
    const partes = a
      .slice("--id=".length)
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    ids = new Set([...(ids || []), ...partes]);
  }
}

if (ajuda) {
  console.log(
    "Uso: node scripts/verificar-reproducao.mjs [--id=provider1,provider2]\n" +
      "Sem --id testa os iframes nao nativos de filmes/series (filme 550 + serie 1399 S1E1) " +
      "e os leitores nativos: filme-nativo (Cinejoy) e megaplay-anime-nativo."
  );
  process.exit(0);
}

const alvos = alvosReproducao({ ids });
if (!alvos.length) {
  console.error("Nenhum provider corresponde a --id=" + (ids ? [...ids].join(",") : "?"));
  process.exitCode = 1;
} else {
  console.log(
    `A verificar reproducao real de ${alvos.length} alvo(s) no Electron escondido (com adblock)...`
  );
  try {
    const r = await executarReproducao(alvos);
    for (const x of r.resultados) {
      if (x.ok) {
        console.log(
          `  OK      ${x.id} (${x.tipo})${x.provedor ? ` [${x.provedor}]` : ""} -> ` +
            `${Math.round(Number(x.duracaoS) || 0)}s, ` +
            `avancou ${Number(x.avancouS || 0).toFixed(1)}s, readyState 4`
        );
      } else if (x.desafioAntiBot) {
        console.log(`  SALTADO ${x.id} (${x.tipo}) -> ${x.motivo}`);
      } else {
        console.log(`  FALHA   ${x.id} (${x.tipo}) -> ${x.motivo}`);
      }
    }
    const saltados = r.resultados.filter((x) => !x.ok && x.desafioAntiBot).length;
    const falhas = r.resultados.filter((x) => !x.ok && !x.desafioAntiBot).length;
    console.log(
      `Resumo: ${r.resultados.length - falhas - saltados} OK, ${falhas} falha(s), ` +
        `${saltados} saltado(s) em ${(r.ms / 1000).toFixed(1)}s.`
    );
    process.exitCode = falhas ? 1 : 0;
  } catch (e) {
    if (e.codigo === "SEM_ELECTRON") console.error(e.message);
    else console.error("Erro na reproducao: " + (e.message || e));
    process.exitCode = 2;
  }
}
