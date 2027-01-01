import { useEffect, useState } from "react";
import { useT } from "../i18n/I18nContext.jsx";
import { useAtualizacaoPendente } from "../settings/useAtualizacao.js";

export default function AvisoAtualizacao() {
  const t = useT();
  const pendente = useAtualizacaoPendente();
  const [visivel, setVisivel] = useState(null);

  useEffect(() => {
    if (!pendente) return;
    setVisivel(pendente);
    const timer = setTimeout(() => setVisivel(null), 8000);
    return () => clearTimeout(timer);
  }, [pendente]);

  if (!window.electronAPI?.onUpdateReady) return null;
  return (
    <div className="aviso-atualizacao" role="status">
      {visivel && <span>{t("A versão {v} será instalada quando fechares o MEIDA.", { v: visivel })}</span>}
    </div>
  );
}
