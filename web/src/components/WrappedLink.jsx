import { Link } from "react-router-dom";
import { useT } from "../i18n/I18nContext.jsx";

export function WrappedLink({ destaque = false }) {
  const t = useT();
  return (
    <Link to="/wrapped" className={destaque ? "wrapped-link wrapped-link-home" : "wrapped-link"}>
      <strong>{t("MEIDA Wrapped")}</strong>
      <span>{t("Ver o teu ano")} <span aria-hidden="true">→</span></span>
    </Link>
  );
}
