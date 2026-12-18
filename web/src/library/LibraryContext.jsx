import { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { api } from "../api/client.js";

const LibraryContext = createContext(null);

function key(type, tmdbId) {
  return `${type}:${tmdbId}`;
}

// Cache leve da biblioteca do utilizador (um por app, carregado uma vez).
// Serve para o "quick add" dos cartões do catalogo (home/search/category) e para
// mostrar as badges de visto/watchlist em cima de cada cartão.
export function LibraryProvider({ children }) {
  const { user } = useAuth();
  const [loadedUid, setLoadedUid] = useState(null); // userId já carregado
  const [loading, setLoading] = useState(false);
  const [map, setMap] = useState(() => new Map());
  // Revisao por titulo: um GET atrasado nao pode apagar o que um save
  // acabou de escrever.
  const revisoesRef = useRef(new Map());
  // Quantos titulos tem a lista. **`null` = ainda nao sabemos** — e nao 0, porque
  // "vazia" e "ainda a carregar" dao onboarding a quem ja tem a lista cheia.
  const [count, setCount] = useState(null);

  const carregar = useCallback(
    (uid) => {
      setLoading(true);
      api
        .library()
        .then((d) => {
          const m = new Map();
          for (const it of d.items || []) m.set(key(it.type, it.tmdbId), it);
          setMap(m);
          setCount(m.size);
          setLoadedUid(uid);
        })
        .catch(() => {
          // **Falhou** o carregamento, nao veio vazio. Deixar `count` como esta
          // impede o onboarding de aparecer a quem tem a lista cheia mas o
          // servidor nao respondeu a tempo — que e' como se apresenta um wizard
          // de importacao a quem nao precisa dele.
          setMap(new Map());
        })
        .finally(() => setLoading(false));
    },
    []
  );

  // Carrega a library uma vez por utilizador (não repete se já carregado).
  useEffect(() => {
    if (!user) {
      setMap(new Map());
      setCount(null);
      setLoadedUid(null);
      return;
    }
    const uid = String(user.id);
    if (loadedUid === uid) return;
    carregar(uid);
  }, [user, loadedUid, carregar]);

  // **Depois de um import tem de voltar a carregar.** O `mergeEntry` punha cada
  // titulo no cache um a um, mas o onboarding importa centenas: um pedido por
  // titulo seria hundreds de pedidos, e o `quickAdd` ja faz o trabalho sujo
  // sozinho. Recarrega a lista uma vez, depois.
  const refresh = useCallback(() => {
    const uid = user ? String(user.id) : null;
    if (!uid) return Promise.resolve();
    setLoadedUid(null);
    return new Promise((resolve) => {
      api
        .library()
        .then((d) => {
          const m = new Map();
          for (const it of d.items || []) m.set(key(it.type, it.tmdbId), it);
          setMap(m);
          setCount(m.size);
        })
        .catch(() => { /* o `catch` de `carregar` explica; aqui e' melhor nao piorar */ })
        .finally(resolve);
    });
  }, [user]);

  // Helpers que usam setMap como updater (sem depender do map actual em escopo).
  const mergeEntry = useCallback((it) => {
    if (!it) return;
    const k = key(it.type, it.tmdbId);
    revisoesRef.current.set(k, (revisoesRef.current.get(k) || 0) + 1);
    setMap((prev) => {
      const m = new Map(prev);
      m.set(k, it);
      return m;
    });
  }, []);
  const removeEntry = useCallback((type, tmdbId) => {
    setMap((prev) => {
      if (!prev.has(key(type, tmdbId))) return prev;
      const m = new Map(prev);
      m.delete(key(type, tmdbId));
      return m;
    });
  }, []);

  const getEntry = useCallback((type, tmdbId) => map.get(key(type, tmdbId)) || null, [map]);

  // Le um titulo da biblioteca e junta-o ao mapa partilhado. A ficha e o menu
  // do player usam isto: um so' estado para os dois, em vez de cada um guardar
  // a sua copia local.
  const loadEntry = useCallback(
    async (type, tmdbId) => {
      const k = key(type, tmdbId);
      const rev = revisoesRef.current.get(k) || 0;
      const d = await api.libraryItem(type, tmdbId);
      // Se houve um save enquanto o GET andava, este GET e' antigo: nao
      // apaga nem substitui o que o save escreveu.
      if ((revisoesRef.current.get(k) || 0) === rev) {
        if (d.item) mergeEntry(d.item);
        else removeEntry(type, tmdbId);
      }
      return d.item || null;
    },
    [mergeEntry, removeEntry]
  );

  // Grava uma alteracao (visto, watchlist, nota, estado) com os mesmos campos
  // que a ficha sempre mandou e atualiza o mapa partilhado: quem le o estado
  // (ficha, menu do player, cartoes) ve a mudanca sem recarregar.
  const saveEntry = useCallback(
    async (details, patch) => {
      const d = await api.saveLibrary({
        tmdbId: details.id,
        type: details.type,
        title: details.title,
        poster: details.poster,
        genres: details.genres || [],
        rating: details.rating ?? null,
        isMovie: details.isMovie,
        ...patch,
      });
      mergeEntry(d.item);
      return d.item;
    },
    [mergeEntry]
  );

  // Adiciona rapidamente à library (watchlist) optimicamente. Reverte em caso de falha.
  const quickAdd = useCallback(
    async (type, tmdbId, title, poster) => {
      mergeEntry({
        type,
        tmdbId,
        title: title ?? null,
        poster: poster ?? null,
        watched: false,
        watchlist: true,
        score: null,
        rating: null,
        updatedAt: null,
      });
      try {
        await api.saveLibrary({ tmdbId, type, title, poster, watchlist: true });
      } catch (e) {
        api
          .libraryItem(type, tmdbId)
          .then((d) => (d.item ? mergeEntry(d.item) : removeEntry(type, tmdbId)))
          .catch(() => removeEntry(type, tmdbId));
        throw e;
      }
    },
    [mergeEntry, removeEntry]
  );

  // Marca como visto (também tira da watchlist) optimicamente.
  const markWatched = useCallback(
    async (type, tmdbId, title, poster, existingScore, isMovie = false) => {
      mergeEntry({
        type,
        tmdbId,
        title: title ?? null,
        poster: poster ?? null,
        watched: true,
        watchlist: false,
        score: existingScore ?? null,
        rating: null,
        updatedAt: null,
      });
      // `isMovie` so' importa para o anime: na biblioteca o `type` e' "anime"
      // para filmes e series, e o feed precisa de distinguir os dois.
      await api.saveLibrary({
        tmdbId,
        type,
        title,
        poster,
        watched: true,
        watchlist: false,
        isMovie,
      });
    },
    [mergeEntry]
  );

  return (
    <LibraryContext.Provider value={{ getEntry, quickAdd, markWatched, loading, count, refresh, loadEntry, saveEntry }}>
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  return useContext(LibraryContext);
}
