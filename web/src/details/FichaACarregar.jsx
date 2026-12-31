import { useLocation } from "react-router-dom";
import LoadingStatus from "../components/LoadingStatus.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import CapaFicha from "./CapaFicha.jsx";

export default function FichaACarregar() {
  const t = useT();
  const capa = useLocation().state?.capa;
  const loading = <LoadingStatus>{t("A carregar")}</LoadingStatus>;
  if (!capa?.src) return loading;
  return (
    <div className="details">
      <header className="details-head">
        <CapaFicha capa={capa} />
        <div className="details-meta">
          <h1 tabIndex={-1}>{capa.title}</h1>
          {loading}
        </div>
      </header>
    </div>
  );
}
