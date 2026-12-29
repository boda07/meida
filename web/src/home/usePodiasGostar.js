import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";

/**
 * "Podias gostar": sugestoes a partir dos generos dos titulos com notas altas.
 *
 * Falha em silêncio — a Home fica como estava. Uma linha de sugestoes que nao
 * carrega nao pode parecer a pagina partida. Sem sessao nao ha' pedido: as
 * sugestoes sao da biblioteca de quem entrou.
 */
export function usePodiasGostar() {
  const { user } = useAuth();
  const { settings } = useSettings();
  const t = useT();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return undefined;
    }
    let vivo = true;
    api
      .librarySuggestions()
      .then((d) => {
        if (vivo) setItems(Array.isArray(d?.items) ? d.items : []);
      })
      .catch(() => {
        if (vivo) setItems([]);
      });
    return () => {
      vivo = false;
    };
  }, [
    user,
    settings.titleLang,
    settings.overviewLang,
    settings.genreLang,
    settings.animeTitleLang,
    settings.showAdult,
    t.idioma,
  ]);

  return items;
}
