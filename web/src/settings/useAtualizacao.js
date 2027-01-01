// Atualizações da app (procurar nova versão).
//
// Fica num gancho, e nao so no menu da conta, porque esse menu so aparece com
// sessao iniciada - e quem ainda nao fez login e' precisamente quem mais precisa
// de actualizar a app.
import { useEffect, useState } from "react";
import { useT } from "../i18n/I18nContext.jsx";

export function useAtualizacaoPendente() {
  const [versao, setVersao] = useState(null);
  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.onUpdateReady || !api?.getUpdateReady) return;
    let ativo = true;
    let recebeuAviso = false;
    const cancelar = api.onUpdateReady((valor) => {
      recebeuAviso = true;
      if (ativo) setVersao(valor);
    });
    api.getUpdateReady().then((valor) => {
      if (ativo && !recebeuAviso) setVersao(valor);
    }).catch(() => {});
    return () => {
      ativo = false;
      cancelar();
    };
  }, []);
  return versao;
}

export function useAtualizacao() {
  const t = useT();
  const pendente = useAtualizacaoPendente();
  const [updMsg, setUpdMsg] = useState(null);
  const [updBusy, setUpdBusy] = useState(false);

  async function checkUpdate() {
    if (updBusy) return;
    if (!window.electronAPI?.checkForUpdates) {
      setUpdMsg(t("Atualizações automáticas só na app instalada."));
      return;
    }
    setUpdBusy(true);
    setUpdMsg(t("A procurar..."));
    try {
      const r = await window.electronAPI.checkForUpdates();
      if (r?.status === "ready")
        setUpdMsg(t("A versão {v} será instalada quando fechares o MEIDA.", { v: r.version }));
      else if (r?.status === "available")
        setUpdMsg(t("Nova versão {v} — a descarregar...", { v: r.version }));
      else if (r?.status === "latest") setUpdMsg(t("Já tens a versão mais recente. ✓"));
      else if (r?.status === "dev") setUpdMsg(t("Indisponível em desenvolvimento."));
      else setUpdMsg(t("Não foi possível verificar agora."));
    } catch {
      setUpdMsg(t("Não foi possível verificar agora."));
    } finally {
      setUpdBusy(false);
    }
  }

  return {
    updMsg: pendente ? t("A versão {v} será instalada quando fechares o MEIDA.", { v: pendente }) : updMsg,
    updBusy,
    checkUpdate,
  };
}
