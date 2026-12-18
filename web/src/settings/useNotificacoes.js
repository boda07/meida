// Preferências de notificação por tipo (Definições → Perfil).
//
// O servidor é a autoridade: a preferência é lida ao abrir e cada clique grava
// logo. O estado local só antecipa o resultado; se o pedido falhar, volta atrás.
import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";

const OMISSAO = { reply: true, like: true, follow: true, mention: true };

export function useNotificacoes() {
  const { user } = useAuth();
  const t = useT();
  const [prefs, setPrefs] = useState(OMISSAO);
  const [carregando, setCarregando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    if (!user) {
      setPrefs(OMISSAO);
      setErro(null);
      setCarregando(false);
      return undefined;
    }
    let vivo = true;
    setCarregando(true);
    setErro(null);
    api
      .notificationPreferences()
      .then((d) => {
        if (vivo) setPrefs({ ...OMISSAO, ...(d.preferences || {}) });
      })
      .catch(() => {
        if (vivo) setErro(t("Não foi possível carregar as preferências."));
      })
      .finally(() => {
        if (vivo) setCarregando(false);
      });
    return () => {
      vivo = false;
    };
  }, [user, t]);

  async function alternar(tipo) {
    if (!user || guardando) return;
    const anterior = prefs[tipo];
    const proximo = !anterior;
    setPrefs((p) => ({ ...p, [tipo]: proximo }));
    setGuardando(true);
    setErro(null);
    try {
      const d = await api.updateNotificationPreferences({ [tipo]: proximo });
      setPrefs({ ...OMISSAO, ...(d.preferences || {}) });
    } catch (e) {
      setPrefs((p) => ({ ...p, [tipo]: anterior }));
      setErro(e.message || t("Não foi possível guardar a preferência."));
    } finally {
      setGuardando(false);
    }
  }

  return { prefs, carregando, guardando, erro, alternar };
}
