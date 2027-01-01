import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useSettings } from "../settings/SettingsContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";

export function useDiario(utilizadorId) {
  const { settings } = useSettings();
  const { idioma } = useT();
  const [resultado, setResultado] = useState(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!utilizadorId) return;
    let ativo = true;
    setResultado(null);
    api.progress()
      .then((dados) => { if (ativo) setResultado({ utilizadorId, items: dados.items || [], erro: false }); })
      .catch(() => { if (ativo) setResultado({ utilizadorId, items: [], erro: true }); });
    return () => { ativo = false; };
  }, [utilizadorId, idioma, settings.titleLang, tentativa]);

  const atual = resultado?.utilizadorId === utilizadorId ? resultado : null;
  return {
    items: atual?.items || [],
    erro: atual?.erro || false,
    loading: !atual,
    setItems: (atualizar) => setResultado((prev) =>
      prev && prev.utilizadorId === utilizadorId ? { ...prev, items: atualizar(prev.items) } : prev
    ),
    tentar: () => setTentativa((n) => n + 1),
  };
}
