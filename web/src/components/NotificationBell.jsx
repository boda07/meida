// O sino de notificacoes: contagem no header e painel com a lista.
//
// O painel vive em `NotificationBellPainel.jsx` e so' e' descarregado quando o
// sino abre; aqui fica o botao, a contagem e a atualizacao periodica.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { haQuanto } from "../lib/tempo.js";
import LimiteAdiado from "./LimiteAdiado.jsx";
import { useClickOutside } from "./useClickOutside.js";
import { useAoVoltarAba } from "./useAoVoltarAba.js";

const NotificationBellPainel = lazy(() => import("./NotificationBellPainel.jsx"));
const INTERVALO_MS = 60 * 1000; // um minuto chega: notifica-se para outra coisa

export default function NotificationBell() {
  const t = useT();
  const { user } = useAuth();
  const [aberto, setAberto] = useState(false);
  const [items, setItems] = useState([]);
  const [naoLidas, setNaoLidas] = useState(0);
  // A caixa fecha ao clicar fora e ao carregar em Escape. Um <details>/<summary>
  // dava isto de graca, mas nao deixa fechar ao clicar outra vez e complica
  // marcar tudo como lido ao abrir.
  const caixaRef = useRef(null);

  const carregar = useCallback(async () => {
    if (!user) return;
    try {
      const d = await api.notifications();
      setItems(d.items || []);
      setNaoLidas(d.unread ?? 0);
    } catch {
      /* sem notificacoes nao e' motivo para mostrar nada */
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setNaoLidas(0);
      return;
    }
    carregar();
    const t = setInterval(carregar, INTERVALO_MS);
    return () => clearInterval(t);
  }, [user, carregar]);

  // Recarrega ao voltar para o separador: se a pessoa deixou a app aberta
  // noutra janela, o sino antigo é pior do que uma espera.
  useAoVoltarAba(carregar, { active: !!user });

  // Clicar fora (ou Escape) fecha o painel.
  useClickOutside(caixaRef, () => setAberto(false), { active: aberto });

  // Abrir o painel marca tudo como lido. É o que toda a gente espera — e o
  // número do sino é o único sítio onde se vê que há algo novo.
  async function abrir() {
    const proximo = !aberto;
    setAberto(proximo);
    if (proximo && naoLidas > 0) {
      setNaoLidas(0);
      try {
        await api.markAllNotificationsRead();
      } catch {
        /* se falhar, da proxima vez volta a tentar */
      }
    }
  }

  if (!user) return null;

  // O texto relativo e' calculado no render (e nao no `carregar`): assim
  // acompanha a troca de idioma e cada atualizacao da lista. `lib/tempo.js`
  // continua no bundle principal porque este componente o importa; o painel
  // adiado so' mostra o texto que ja' recebeu.
  const itensComQuando = items.map((n) => ({ ...n, quando: haQuanto(n.createdAt) }));

  return (
    <div className="notif" ref={caixaRef}>
      <button
        type="button"
        className={`notif-sino ${naoLidas > 0 ? "com" : ""}`}
        onClick={abrir}
        aria-expanded={aberto}
        aria-label={
          naoLidas > 0 ? t("Notificações, {n} por ler", { n: naoLidas }) : t("Notificações")
        }
        title={t("Notificações")}
      >
        <svg
          aria-hidden="true"
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {naoLidas > 0 && (
          <span className="notif-conta">
            {naoLidas > 9 ? "9+" : naoLidas}
          </span>
        )}
      </button>

      {aberto && (
        <LimiteAdiado>
          <Suspense fallback={null}>
            <NotificationBellPainel items={itensComQuando} onFechar={() => setAberto(false)} />
          </Suspense>
        </LimiteAdiado>
      )}
    </div>
  );
}
