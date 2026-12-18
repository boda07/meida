// Estado da biblioteca para UM titulo, partilhado entre a ficha e o menu do
// player nativo. Le do mapa do LibraryContext e grava pelo `saveEntry`, que
// atualiza esse mesmo mapa: os dois sitios mostram sempre o mesmo visto,
// watchlist e nota, sem recarregar a pagina.
import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLibrary } from "./LibraryContext.jsx";

export function useLibraryEntry(details) {
  const { user } = useAuth();
  const lib = useLibrary();
  const [erroPedido, setErroPedido] = useState(null);
  const type = details?.type;
  const id = details?.id;
  const loadEntry = lib?.loadEntry;

  useEffect(() => {
    setErroPedido(null);
    if (!user || !loadEntry || !type || id == null) return;
    let ativo = true;
    // Um pedido por titulo, para nao mostrar estado antigo quando a lista
    // completa ainda nao chegou (ou falhou). O resultado entra no mapa
    // partilhado, por isso a ficha e o player veem-no ao mesmo tempo.
    loadEntry(type, id).catch((e) => {
      if (ativo) setErroPedido(e?.message || String(e));
    });
    return () => {
      ativo = false;
    };
  }, [user, loadEntry, type, id]);

  const entry = user && lib ? lib.getEntry(type, id) : null;

  async function save(patch) {
    if (!lib) return null;
    setErroPedido(null);
    try {
      return await lib.saveEntry(details, patch);
    } catch (e) {
      setErroPedido(e?.message || String(e));
      return null;
    }
  }

  return { entry, save, erroPedido };
}
