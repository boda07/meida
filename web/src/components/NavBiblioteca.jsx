import { NavLink } from "react-router-dom";
import { useT } from "../i18n/I18nContext.jsx";

export default function NavBiblioteca() {
  const t = useT();
  const destinos = [
    ["/library", t("A minha lista")],
    ["/history", t("Histórico")],
    ["/diary", t("Diário")],
    ["/stats", t("Estatísticas")],
    ["/achievements", t("Conquistas")],
    ["/compare", t("Comparar notas")],
  ];

  return (
    <nav className="lib-abas" aria-label={t("A minha lista")}>
      {destinos.map(([rota, rotulo]) => (
        <NavLink key={rota} to={rota} end className={({ isActive }) => isActive ? "lib-aba on" : "lib-aba"}>
          {rotulo}
        </NavLink>
      ))}
    </nav>
  );
}
