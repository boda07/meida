// Painel (lista) do sino de notificacoes. Carregado em chunk proprio quando o
// sino abre: quem nunca abre o sino nao descarrega este codigo na Home/ficha.
import { Link, useNavigate } from "react-router-dom";
import Avatar from "./Avatar.jsx";
import { useT } from "../i18n/I18nContext.jsx";

/** Texto de cada tipo de notificacao.
 *
 *  `t` entra como PARAMETRO, nao se busca com `useT()` aqui dentro: esta
 *  funcao e' chamada dentro de `items.map()`, e um hook dentro de um `.map`
 *  executa uma vez por notificacao — assim que chegasse uma notificacao nova
 *  (ou saisse uma), o React contava mais hooks do que no render anterior e
 *  rebentava com "Rendered more hooks than during the previous render".
 *  Quem tem o hook e' o componente, e passa-o. */
function frase(n, t) {
  const quem = n.actor ? n.actor.username : t("alguém");
  if (n.kind === "reply") return { texto: t("{quem} respondeu ao teu comentário", { quem }), forte: quem };
  if (n.kind === "like") return { texto: t("{quem} gostou do teu comentário", { quem }), forte: quem };
  if (n.kind === "follow") return { texto: t("{quem} começou a seguir-te", { quem }), forte: quem };
  // "@fulano" num comentario. Wording diferente do "respondeu" de proposito:
  // a mencao pode ser num comentario que nao responde a nada da pessoa.
  if (n.kind === "mention") return { texto: t("{quem} chamou-te num comentário", { quem }), forte: quem };
  const novo = t("Novidade");
  return { texto: novo, forte: novo };
}

/** Para onde leva cada notificacao. */
function destinoDe(n) {
  if (n.kind === "follow" && n.actor) return `/u/${encodeURIComponent(n.actor.username)}`;
  if (n.type && n.tmdbId != null) {
    const q = new URLSearchParams();
    if (n.season != null) q.set("s", String(n.season));
    if (n.episode != null) q.set("e", String(n.episode));
    const qs = q.toString();
    return `/details/${n.type}/${n.tmdbId}${qs ? `?${qs}` : ""}`;
  }
  return null;
}

export default function NotificationBellPainel({ items, onFechar }) {
  const t = useT();
  const navegar = useNavigate();

  function irPara(n) {
    const destino = destinoDe(n);
    onFechar();
    if (destino) navegar(destino);
  }

  return (
    <div className="notif-painel" role="dialog" aria-label={t("Notificações")}>
      <div className="notif-topo">
        <strong>{t("Notificações")}</strong>
      </div>
      {items.length === 0 ? (
        <p className="notif-vazio">{t("Nada por aqui. Quando alguém responder a um comentário teu ou gostar dele, aparece aqui.")}</p>
      ) : (
        <ul className="notif-lista">
          {items.map((n) => {
            const { texto, forte } = frase(n, t);
            const d = destinoDe(n);
            const conteudo = (
              <>
                {n.actor ? (
                  <Avatar avatar={n.actor.avatar} name={n.actor.username} size={30} userId={n.actor.id} />
                ) : (
                  <span className="notif-avatar-vazio" aria-hidden="true" />
                )}
                <span className="notif-texto">
                  {/* A parte que nomeia a pessoa vai forte; o resto e' quieto. */}
                  <span>
                    <strong>{forte}</strong>
                    {texto.slice(forte.length)}
                  </span>
                  {n.preview && <span className="notif-preview">“{n.preview}”</span>}
                  <span className="notif-quando">{n.quando}</span>
                </span>
              </>
            );
            return (
              <li key={n.id}>
                {d ? (
                  <Link to={d} className="notif-item" onClick={onFechar}>
                    {conteudo}
                  </Link>
                ) : (
                  <button type="button" className="notif-item" onClick={() => irPara(n)}>
                    {conteudo}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
