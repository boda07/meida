import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api/client.js";

const EMPTY = new Map();

export function useProgressoEpisodios({ user, details, season, saved }) {
  const { id, type, isMovie } = details || {};
  const seasonKey = type === "tv" ? season : null;
  const key = user && id && !isMovie && (type === "tv" || type === "anime")
    ? `${user.id}:${type}:${id}:${seasonKey}`
    : null;
  const [snapshot, setSnapshot] = useState(null);
  const [updates, setUpdates] = useState(null);

  useEffect(() => {
    if (!key) return;
    let active = true;
    api.seasonProgress(type, id, seasonKey).then(({ items }) => {
      if (active) setSnapshot({ key, items });
    }).catch(() => {});
    return () => { active = false; };
  }, [key, type, id, seasonKey]);

  const progress = useMemo(() => {
    if (!key) return EMPTY;
    const result = new Map();
    // O progresso do título cobre dados antigos e servidores sem a rota nova.
    if (saved?.episode != null && saved.season === seasonKey) {
      result.set(saved.episode, saved);
    }
    if (snapshot?.key === key) {
      for (const item of snapshot.items) result.set(item.episode, item);
    }
    if (updates?.key === key) {
      for (const [episode, item] of updates.items) result.set(episode, item);
    }
    return result;
  }, [key, saved, seasonKey, snapshot, updates]);

  const updateEpisode = useCallback((episode, item) => {
    if (!key) return;
    setUpdates((before) => {
      const items = new Map(before?.key === key ? before.items : undefined);
      items.set(episode, item);
      return { key, items };
    });
  }, [key]);

  return { progress, updateEpisode };
}
