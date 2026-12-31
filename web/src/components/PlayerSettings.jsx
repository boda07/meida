import { useRef, useState } from "react";
import { useT } from "../i18n/I18nContext.jsx";
import { useClickOutside } from "./useClickOutside.js";
import { useTeclaEsc } from "./useTeclaEsc.js";
import { VELOCIDADES_PLAYER } from "./useVelocidade.js";
import { ASPETOS_PLAYER, BRILHO_MIN, BRILHO_MAX } from "./useAspeto.js";
import { MINUTOS_SONO } from "./useTemporizadorSono.js";
import { formatarTempo } from "./pularIntro.js";

// Botao de definicoes do leitor (engrenagem) com um painel unico: velocidade,
// encaixe da imagem, brilho e temporizador de sono. O estado e os efeitos vivem
// nos ganchos (`useVelocidade`, `useAspeto`, `useTemporizadorSono`), chamados
// pelo `PlayerControls`; aqui so' se desenha.
export default function PlayerSettings({
  opcoes,
  ciclo,
  janela,
  velocidade = 1,
  onVelocidade,
  aspeto = "original",
  onAspeto,
  brilho = 100,
  onBrilho,
  sono = 0,
  sonoRestante = 0,
  onSono,
}) {
  const t = useT();
  const [aberto, setAberto] = useState(false);
  const caixaRef = useRef(null);
  const botaoRef = useRef(null);
  useClickOutside(caixaRef, () => setAberto(false), { active: aberto, escape: false });
  useTeclaEsc(() => {
    if (caixaRef.current?.contains(document.activeElement)) botaoRef.current?.focus();
    setAberto(false);
  }, { active: aberto });

  const rotuloAspeto = (id) =>
    id === "original" ? t("Original") : id === "preencher" ? t("Preencher") : t("Esticar");

  return (
    <div className="pc-config" ref={caixaRef}>
      <button
        ref={botaoRef}
        type="button"
        className="pc-btn pc-config-btn"
        onClick={() => setAberto((a) => !a)}
        title={t("Definições do leitor")}
        aria-label={t("Definições do leitor")}
        aria-expanded={aberto}
      >
        <IconEngrenagem />
      </button>

      {aberto && (
        <div
          className="pc-pop pc-config-pop"
          role="dialog"
          aria-label={t("Definições do leitor")}
        >
          <div className="pc-opcoes">{opcoes}{janela}</div>
          <div className="pc-pop-sec">
            <div className="pc-ritmo">
              <p className="pc-pop-titulo">{t("Velocidade")}</p>
              {ciclo}
            </div>
            <div className="pc-chips" role="group" aria-label={t("Velocidade")}>
              {VELOCIDADES_PLAYER.map((v) => (
                <button
                  key={v}
                  type="button"
                  className={velocidade === v ? "on" : ""}
                  aria-pressed={velocidade === v}
                  onClick={() => onVelocidade?.(v)}
                >
                  {v}x
                </button>
              ))}
            </div>
          </div>

          <div className="pc-pop-sec">
            <p className="pc-pop-titulo">{t("Encaixe")}</p>
            <div className="pc-chips" role="group" aria-label={t("Encaixe")}>
              {ASPETOS_PLAYER.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={aspeto === id ? "on" : ""}
                  aria-pressed={aspeto === id}
                  onClick={() => onAspeto?.(id)}
                >
                  {rotuloAspeto(id)}
                </button>
              ))}
            </div>
          </div>

          <div className="pc-pop-sec">
            <p className="pc-pop-titulo">{t("Brilho")}</p>
            <div className="pc-config-brilho">
              <input
                type="range"
                min={BRILHO_MIN}
                max={BRILHO_MAX}
                step="5"
                value={brilho}
                onChange={(e) => onBrilho?.(Number(e.target.value))}
                aria-label={t("Brilho")}
              />
              <em>{brilho}%</em>
            </div>
          </div>

          <div className="pc-pop-sec">
            <p className="pc-pop-titulo">{t("Temporizador de sono")}</p>
            <div className="pc-chips" role="group" aria-label={t("Temporizador de sono")}>
              <button
                type="button"
                className={sono === 0 ? "on" : ""}
                aria-pressed={sono === 0}
                onClick={() => onSono?.(0)}
              >
                {t("Desligado")}
              </button>
              {MINUTOS_SONO.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={sono === m ? "on" : ""}
                  aria-pressed={sono === m}
                  onClick={() => onSono?.(m)}
                >
                  {m === 60 ? t("1 h") : t("{n} min", { n: m })}
                </button>
              ))}
            </div>
            {sono > 0 && (
              <p className="pc-config-nota">{t("Falta {t}", { t: formatarTempo(sonoRestante) })}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function IconEngrenagem() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.09a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z" />
    </svg>
  );
}
