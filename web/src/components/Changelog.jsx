import { useEffect, useState } from "react";
import { CHANGELOG, getAppVersion, cmpVersion } from "../changelog.js";
import ChangelogModal from "./ChangelogModal.jsx";
import { useEventoGlobal } from "./useEventoGlobal.js";
import { useT } from "../i18n/I18nContext.jsx";
import { changelogStore } from "../storage/changelog.js";

// A "Novidades" vive no menu do perfil. Este componente so' abre o modal:
// automaticamente quando a app foi atualizada e por pedido do menu
// (`meida:abrir-changelog`).
export default function Changelog() {
  const t = useT();
  const [version, setVersion] = useState(null);
  const [view, setView] = useState(null); // { initialVersion, subtitle } | null

  useEffect(() => {
    let alive = true;
    (async () => {
      const v = await getAppVersion();
      if (!v || !alive) return;
      setVersion(v);
      const seen = changelogStore.get();
      if (!seen) {
        changelogStore.set(v); // primeira utilizacao -> sem aviso
        return;
      }
      if (cmpVersion(v, seen) <= 0) return; // nao atualizou
      setView({
        initialVersion: v,
        subtitle: t("Atualizaste a MEIDA para a versão {v}. Novidades:", { v }),
      });
    })();
    return () => {
      alive = false;
    };
  }, [t]);

  useEventoGlobal("meida:abrir-changelog", () => {
    setView({ initialVersion: CHANGELOG[0]?.version, subtitle: null });
    if (version) changelogStore.set(version);
  });

  function close() {
    if (version) changelogStore.set(version);
    setView(null);
  }

  if (!view) return null;
  return (
    <ChangelogModal
      initialVersion={view.initialVersion}
      subtitle={view.subtitle}
      onClose={close}
    />
  );
}
