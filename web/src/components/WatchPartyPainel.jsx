// Painel do Watch Party: criar sala, entrar com codigo e ver membros.
// Carregado em chunk proprio quando o botao abre; o botao fica no WatchParty.jsx.
import { useState } from "react";
import { useWatchParty } from "../watchparty/WatchPartyContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { wpNickStore } from "../storage/wpNick.js";

export default function WatchPartyPainel() {
  const t = useT();
  const party = useWatchParty();
  // Lembra o nome entre sessoes (para nao o teres de escrever sempre).
  const [nick, setNick] = useState(() => wpNickStore.get() || "");
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);

  // Guarda o nome e devolve-o ja limpo (com fallback) para criar/entrar.
  const getNick = (fallback) => {
    const n = nick.trim();
    if (n) wpNickStore.set(n);
    return n || fallback;
  };

  const copy = () => {
    navigator.clipboard?.writeText(party.room).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div className="wp-panel">
      <h4>{t("Watch Party")}</h4>
      {party.active ? (
        <>
          <p className="muted">
            {t("Veem o mesmo ao mesmo tempo. O host manda na reprodução: quando ele pausa ou continua, o vídeo para e continua para todos. Sincroniza nos separadores {a}, {b} e nas fontes VidRift.", {
              a: <b>{t("Sem anúncios")}</b>,
              b: <b>{t("Torrents")}</b>,
            })}
          </p>
          <div className="wp-code">
            <span>{party.room}</span>
            <button className="set-choice" onClick={copy}>
              {copied ? t("Copiado!") : t("Copiar codigo")}
            </button>
          </div>
          <div className="wp-members">
            {party.members.map((m, i) => (
              <span className={`wp-member${m.host ? " wp-member-host" : ""}`} key={`${m.nick}-${i}`}>
                {m.nick}
                {m.host && <span className="wp-host-tag">{t("host")}</span>}
              </span>
            ))}
          </div>
          <button className="set-clear" onClick={party.leave}>
            {t("Sair da sala")}
          </button>
        </>
      ) : (
        <>
          <p className="muted">
            {t("Escreve o teu nome, depois cria uma sala e envia o codigo ao teu amigo — ou entra com o codigo dele.")}
          </p>
          <label className="wp-label">{t("O teu nome")}</label>
          <input
            className="wp-input"
            placeholder={t("Como queres aparecer")}
            value={nick}
            onChange={(e) => setNick(e.target.value)}
          />
          <button
            className="set-choice active wp-block"
            onClick={() => {
              party.createRoom(getNick("Host"));
            }}
          >
            {t("Criar sala")}
          </button>
          <div className="wp-or">{t("ou entrar numa sala")}</div>
          <div className="wp-join">
            <input
              className="wp-input"
              placeholder={t("Codigo da sala")}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={12}
            />
            <button
              className="set-choice"
              onClick={() => party.joinRoom(code, getNick("Convidado"))}
              disabled={!code.trim()}
            >
              {t("Entrar")}
            </button>
          </div>
          {party.error && <p className="auth-error">{party.error}</p>}
        </>
      )}
    </div>
  );
}
