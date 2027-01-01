import { Link } from "react-router-dom";
import NavBiblioteca from "../components/NavBiblioteca.jsx";
import PainelDiario from "../components/PainelDiario.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useDiario } from "../library/useDiario.js";

export default function Diary() {
  const t = useT();
  const { user, ready } = useAuth();
  const diario = useDiario(user?.id);

  if (ready && !user) return (
    <p className="status muted">
      <Link to="/login">{t("Entra")}</Link> {t("para veres o teu diário.")}
    </p>
  );

  return (
    <div className="sub-page">
      <NavBiblioteca />
      <h2 className="row-title">{t("Diário")}</h2>
      <PainelDiario key={user?.id} {...diario} />
    </div>
  );
}
