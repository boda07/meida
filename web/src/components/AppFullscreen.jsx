import { useT } from "../i18n/I18nContext.jsx";
import { ecraInteiro } from "./ecraInteiro.js";
import { useEcraInteiro } from "./useEcraInteiro.js";

// Ecrã inteiro da janela. No menu do perfil (`menu`) aparece como uma ação com
// texto; o botao fixo antigo fica disponivel para outros consumidores.
export default function AppFullscreen({ menu = false }) {
  const t = useT();
  const isFs = useEcraInteiro();
  const rotulo = isFs ? t("Sair de ecra inteiro") : t("Ecra inteiro");

  function toggle() {
    // `ecraInteiro` nunca rejeita: devolve o erro, e o aviso vai para a consola.
    // Ver o ficheiro — antes era um `?.` que deitava fora a promessa.
    ecraInteiro(document.documentElement);
  }

  if (menu) {
    return (
      <button type="button" className="profile-menu-acao" onClick={toggle} title={rotulo}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
          {isFs ? (
            <path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3" />
          ) : (
            <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" />
          )}
        </svg>
        <span>{rotulo}</span>
      </button>
    );
  }

  return (
    <button
      className="app-fs-btn"
      onClick={toggle}
      title={isFs ? t("Sair de ecra inteiro") : t("Ecra inteiro")}
      aria-label={t("Ecra inteiro")}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
        {isFs ? (
          <path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3" />
        ) : (
          <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" />
        )}
      </svg>
    </button>
  );
}
