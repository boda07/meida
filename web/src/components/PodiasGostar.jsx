// Row "Podias gostar" da Home: sugestoes a partir dos generos dos titulos com
// notas altas. Carregada em chunk proprio e so' para quem tem sessao (Home).
import MediaRow from "./MediaRow.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useLibrary } from "../library/LibraryContext.jsx";
import { usePodiasGostar } from "../home/usePodiasGostar.js";

export default function PodiasGostar() {
  const t = useT();
  const lib = useLibrary();
  const items = usePodiasGostar();
  // Um titulo que a pessoa acaba de meter na watchlist (no + do cartao) sai
  // logo da linha, sem esperar por um novo pedido. O servidor ja' exclui a
  // biblioteca inteira; isto cobre o que muda enquanto a Home esta' aberta.
  const visiveis = items.filter((it) => !lib?.getEntry?.(it.type, it.id));
  if (!visiveis.length) return null;
  return <MediaRow title={t("Podias gostar")} items={visiveis} />;
}
