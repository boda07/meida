import { db } from "./db/index.js";
import { dayOf } from "./services/dias.js";
import { compararGostos } from "./services/compatibilidade.js";
import { getMeta } from "./services/tmdb/meta.js";
import { canViewProfile, getUserById, isBlocked, listFollowers, listFollowing, listLibrary } from "./store.js";
import { ANIME_GENRES_PT } from "./services/tmdb/generos.js";

// Os ficheiros importados podem conter nomes em vez de identificadores.
// A chave estável evita depender do idioma ativo e de pedidos à TMDB.
const nomesPt = {
  ...ANIME_GENRES_PT, Animation: "Animação", Family: "Família", Documentary: "Documentário",
  History: "História", War: "Guerra", Western: "Faroeste", Thriller: "Thriller",
  Crime: "Crime", "Action & Adventure": "Ação e aventura", "Sci-Fi & Fantasy": "Ficção científica e fantasia",
  "War & Politics": "Guerra e política", News: "Notícias", "TV Movie": "Cinema TV",
};
const chaveGenero = (valor) => valor.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const equivalentes = new Map();
for (const [en, pt] of Object.entries(nomesPt)) {
  equivalentes.set(chaveGenero(en), en);
  equivalentes.set(chaveGenero(pt), en);
}
equivalentes.set("science fiction", "Sci-Fi");
equivalentes.set("accao", "Action");
equivalentes.set("faroeste", "Western");

const chave = ({ type, tmdbId }) => `${type}:${tmdbId}`;
const titulo = ({ type, tmdbId, title, poster, score }) => ({ type, tmdbId, title, poster, score });


export function resumirAno({ ano, tz, biblioteca, episodios, filmes }) {
  const metadados = new Map(biblioteca.map((item) => [chave(item), item]));
  const vistos = new Map();
  const sessoes = new Map();
  const anos = new Set();

  function incluir(item, id) {
    const dia = dayOf(item.watchedAt, tz);
    if (dia) anos.add(Number(dia.slice(0, 4)));
    if (!dia?.startsWith(`${ano}-`) || sessoes.has(id)) return;
    const meta = metadados.get(chave(item));
    const dados = { ...meta, ...item, title: meta?.title ?? item.title, poster: meta?.poster ?? item.poster, score: meta?.score ?? null };
    vistos.set(chave(item), dados);
    sessoes.set(id, { ...dados, dia, duration: item.duration > 0 ? item.duration : 0 });
  }

  for (const item of episodios) incluir(item, `${chave(item)}:${item.season}:${item.episode}`);
  for (const item of filmes) incluir({ ...item, filme: true }, chave(item));
  for (const item of biblioteca) {
    if (item.watched && item.type === "movie") incluir({ ...item, filme: true }, chave(item));
  }

  const contagem = { filmes: 0, episodios: 0, series: 0, segundos: 0, comDuracao: 0 };
  const dias = new Map();
  const meses = new Map();
  for (const item of sessoes.values()) {
    contagem[item.filme ? "filmes" : "episodios"]++;
    contagem.segundos += item.duration;
    if (item.duration) contagem.comDuracao++;
    const dia = dias.get(item.dia) ?? { dia: item.dia, segundos: 0, concluidos: 0, vistos: new Map() };
    dia.segundos += item.duration;
    dia.concluidos++;
    dia.vistos.set(chave(item), titulo(item));
    dias.set(item.dia, dia);
    const mes = item.dia.slice(0, 7);
    meses.set(mes, (meses.get(mes) ?? 0) + 1);
  }
  const lista = [...vistos.values()];
  contagem.series = lista.filter((item) => !item.filme).length;
  const generos = new Map();
  for (const item of lista) {
    const nomes = (Array.isArray(item.genres) ? item.genres : [])
      .map((genero) => typeof genero === "string" ? genero : genero?.name)
      .filter((nome) => typeof nome === "string" && nome.trim())
      .map((nome) => equivalentes.get(chaveGenero(nome)) ?? nome.trim());
    for (const nome of new Set(nomes)) generos.set(nome, (generos.get(nome) ?? 0) + 1);
  }
  const notas = lista.filter((item) => Number.isFinite(item.score));
  notas.sort((a, b) => b.score - a.score || (a.title || "").localeCompare(b.title || "") || chave(a).localeCompare(chave(b)));
  const dia = [...dias.values()].sort((a, b) => b.segundos - a.segundos || b.concluidos - a.concluidos || a.dia.localeCompare(b.dia))[0];
  return {
    ano, contagem, notas, vistos, dias,
    anos: [...anos].sort((a, b) => b - a),
    media: notas.length ? notas.reduce((total, item) => total + item.score, 0) / notas.length : null,
    topFilmes: notas.filter((item) => item.filme).slice(0, 5).map(titulo),
    topSeries: notas.filter((item) => !item.filme).slice(0, 5).map(titulo),
    generos: [...generos].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)).slice(0, 5),
    mes: [...meses].sort(([a, x], [b, y]) => y - x || a.localeCompare(b))[0]?.[0] ?? null,
    maratona: dia ? { dia: dia.dia, segundos: dia.segundos, concluidos: dia.concluidos, titulos: [...dia.vistos.values()] } : null,
  };
}

function lerAno(userId, ano, tz) {
  const episodios = db.prepare(`
    SELECT media_type AS type, external_id AS tmdbId, title, poster, season, episode,
           watched_at AS watchedAt, duration
      FROM episode_history WHERE user_id = ? AND media_type IN ('tv', 'anime')
  `).all(userId);
  const filmes = db.prepare(`
    SELECT a.media_type AS type, a.external_id AS tmdbId, a.title, a.poster,
           a.watched_at AS watchedAt, p.duration
      FROM activity a
      LEFT JOIN progress p ON p.user_id = a.user_id AND p.media_type = a.media_type
        AND p.external_id = a.external_id AND p.status = 'finished'
        AND abs(julianday(p.finished_at) - julianday(a.watched_at)) < 1.0 / 86400
      WHERE a.user_id = ? AND a.media_type IN ('movie', 'anime') AND a.kind = 'movie'
  `).all(userId);
  return resumirAno({ ano, tz, biblioteca: listLibrary(userId), episodios, filmes });
}

function afinidade(userId, ano, tz, notas) {
  if (notas.length < 5) return null;
  const seguidores = new Set(listFollowers(userId).map((u) => u.id));
  const avaliados = (itens) => itens.map((item) => ({ ...item, watched: true }));
  const minhas = avaliados(notas);
  let melhor = null;
  for (const amigo of listFollowing(userId)) {
    if (!seguidores.has(amigo.id) || isBlocked(userId, amigo.id) || isBlocked(amigo.id, userId)) continue;
    const perfil = getUserById(amigo.id);
    if (!perfil || !canViewProfile(userId, perfil)) continue;
    const resultado = compararGostos(minhas, avaliados(lerAno(amigo.id, ano, tz).notas));
    const { percent, compared } = resultado;
    if (compared < 5) continue;
    if (!melhor || percent > melhor.percent || (percent === melhor.percent && compared > melhor.compared)) {
      melhor = { username: amigo.username, percent, compared };
    }
  }
  return melhor;
}

export function wrappedFor(userId, ano, tz) {
  const { notas, vistos, dias, ...resumo } = lerAno(userId, ano, tz);
  const cartazes = [...new Map([...resumo.topFilmes, ...resumo.topSeries, ...vistos.values()]
    .filter((item) => item.poster).map((item) => [chave(item), titulo(item)])).values()].slice(0, 3);
  const generosPt = resumo.generos.map(([nome, n]) => [Object.hasOwn(nomesPt, nome) ? nomesPt[nome] : nome, n]);
  return { ...resumo, generos: generosPt, generosEn: resumo.generos,
    totalNotas: notas.length, diasAtivos: dias.size, cartazes, afinidade: afinidade(userId, ano, tz, notas) };
}

export async function compararAnoTmdb(userId, ano, tz) {
  const { notas } = lerAno(userId, ano, tz);
  const elegiveis = notas.filter((item) => item.type === "movie" || item.type === "tv")
    .sort((a, b) => (b.ratedAt || "").localeCompare(a.ratedAt || ""));
  const candidatos = elegiveis.slice(0, 60);
  const pares = [];
  for (let i = 0; i < candidatos.length; i += 5) {
    await Promise.all(candidatos.slice(i, i + 5).map(async (item) => {
      const { rating, votos } = await getMeta(item.type, item.tmdbId, { comVotos: true });
      if (rating == null || !(votos >= 50)) return;
      pares.push({ ...titulo(item), rating, diferenca: Math.round(item.score - rating * 10) });
    }));
  }
  pares.sort((a, b) => b.diferenca - a.diferenca || chave(a).localeCompare(chave(b)));
  return {
    avaliados: pares.length,
    candidatos: candidatos.length,
    total: elegiveis.length,
    acima: pares[0]?.diferenca > 0 ? pares[0] : null,
    abaixo: pares.at(-1)?.diferenca < 0 ? pares.at(-1) : null,
  };
}
