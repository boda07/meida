// Regras de «Escolher para os dois»: compatibilidade, watchlist em comum e a
// lista partilhada entre duas pessoas.
//
// A rota (`routes/social.js`) valida a sessao e responde. Aqui fica a regra:
// privacidade e bloqueios (iguais ao perfil), calculo puro da compatibilidade,
// localizacao dos titulos e o guardar numa lista dos dois.
import {
  getProfileByUsername,
  getUserById,
  isBlocked,
  canViewProfile,
  listLibrary,
  listWatchedLibrary,
  listSharedBetween,
  ensureSharedList,
  addListTitle,
} from "../store.js";
import {
  compararGostos,
  watchlistEmComum,
} from "../services/compatibilidade.js";
import {
  localizarTitulos,
  preencherTitulosLocalizados,
} from "../services/tmdb.js";

// Perfil de destino para uma accao entre duas pessoas. Devolve o perfil ou
// `{ erro, status }` no mesmo formato dos handlers.
function perfilParaDois(viewerId, username) {
  const p = getProfileByUsername(username);
  if (!p || isBlocked(p.id, viewerId)) {
    return { erro: "Utilizador nao encontrado.", status: 404 };
  }
  if (Number(p.id) === Number(viewerId)) {
    return { erro: "Escolhe outro utilizador.", status: 400 };
  }
  if (!canViewProfile(viewerId, p)) {
    return { erro: "Este perfil é privado ou está bloqueado.", status: 403 };
  }
  return { p };
}

// Compatibilidade entre duas pessoas. Nao decide privacidade: quem chama tem de
// confirmar que o perfil e' visivel. Devolve null para o proprio ou sem sessao.
export function compatibilidadeCom(viewerId, alvoId) {
  if (!viewerId || !alvoId || Number(viewerId) === Number(alvoId)) return null;
  return compararGostos(listWatchedLibrary(viewerId), listWatchedLibrary(alvoId));
}

// Resumo leve para a lista de pesquisa (/users), sem os titulos das
// divergencias (a pagina do perfil e a pagina dos dois mostram-nos).
export function resumoCompatibilidade(comp) {
  if (!comp) return null;
  return { percent: comp.percent, common: comp.common, compared: comp.compared };
}

// Tudo o que a pagina `/dois/:username` precisa: perfil, compatibilidade,
// interseccao das watchlists e listas partilhadas entre os dois. Os titulos
// sao localizados no idioma pedido, como na biblioteca e nas listas.
export function dadosDuo({ viewerId, username, titleLang }) {
  const r = perfilParaDois(viewerId, username);
  if (r.erro) return r;
  const { p } = r;

  const compatibility = compararGostos(
    listWatchedLibrary(viewerId),
    listWatchedLibrary(p.id)
  );
  const watchlist = watchlistEmComum(listLibrary(viewerId), listLibrary(p.id));
  const sharedLists = listSharedBetween(viewerId, p.id);

  const emFaltaWatchlist = localizarTitulos(watchlist, titleLang);
  const emFaltaDivergencias = localizarTitulos(compatibility.divergences, titleLang);
  const emFalta = [...emFaltaWatchlist, ...emFaltaDivergencias];
  if (emFalta.length) preencherTitulosLocalizados(emFalta, titleLang);

  return {
    user: {
      id: p.id,
      username: p.username,
      avatar: p.avatar,
    },
    compatibility,
    watchlist,
    sharedLists,
  };
}

// Guarda a escolha na lista dos dois. Reutiliza a lista partilhada que ja'
// exista entre o par (em qualquer sentido); se nao houver, cria uma com o nome
// dos dois e parte-a. O item e' validado como nos outras rotas de listas.
export function guardarEscolhaDuo({ viewerId, username, body, titleLang }) {
  const r = perfilParaDois(viewerId, username);
  if (r.erro) return r;
  const { p } = r;

  const { tmdbId, type, title, poster } = body || {};
  const id = Number(tmdbId);
  if (!Number.isInteger(id) || id <= 0 || !["movie", "tv", "anime"].includes(type)) {
    return { erro: "tmdbId e type (movie|tv|anime) sao obrigatorios", status: 400 };
  }

  const eu = getUserById(viewerId);
  const nome = `Para os dois: ${eu?.username || "eu"} e ${p.username}`.slice(0, 60);
  const lista = ensureSharedList(viewerId, p.id, nome);
  if (!lista) {
    return { erro: "Nao foi possivel criar a lista partilhada.", status: 400 };
  }
  const cheia = addListTitle(viewerId, lista.id, {
    tmdbId: id,
    type,
    title: typeof title === "string" ? title : null,
    poster: typeof poster === "string" ? poster : null,
  });
  if (!cheia) return { erro: "Lista nao encontrada.", status: 404 };
  const emFalta = localizarTitulos(cheia.items, titleLang);
  if (emFalta.length) preencherTitulosLocalizados(emFalta, titleLang);
  return { list: cheia };
}
