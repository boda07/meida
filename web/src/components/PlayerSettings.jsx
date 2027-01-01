import { useRef, useState } from "react";
import { useT } from "../i18n/I18nContext.jsx";
import { useClickOutside } from "./useClickOutside.js";
import { useTeclaEsc } from "./useTeclaEsc.js";
import { VELOCIDADES_PLAYER } from "./useVelocidade.js";
import { ASPETOS_PLAYER, BRILHO_MIN, BRILHO_MAX } from "./useAspeto.js";
import { MINUTOS_SONO } from "./useTemporizadorSono.js";
import { formatarTempo } from "./pularIntro.js";
import { INTERVALOS_SALTO } from "./tempoPlayer.js";

// Botao de definicoes do leitor (engrenagem) com um painel unico: velocidade,
// encaixe da imagem, brilho e temporizador de sono. O estado e os efeitos vivem
// nos ganchos (`useVelocidade`, `useAspeto`, `useTemporizadorSono`), chamados
// pelo `PlayerControls`; aqui so' se desenha.
export default function PlayerSettings({
  opcoes,
  ciclo,
  janela,
  salto,
  onSalto,
  recap,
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
  const velocidadeRef = useRef(null);
  const aspetoRef = useRef(null);
  useClickOutside(caixaRef, () => setAberto(false), { active: aberto, escape: false });
  useTeclaEsc(() => {
    if (caixaRef.current?.contains(document.activeElement)) botaoRef.current?.focus();
    setAberto(false);
  }, { active: aberto });

  const rotuloAspeto = (id) =>
    id === "original" ? t("Original") : id === "preencher" ? t("Preencher") : t("Esticar");

  function abrirGrupo(ref) {
    if (!ref.current) return;
    ref.current.open = true;
    ref.current.querySelector("summary")?.focus();
    ref.current.scrollIntoView({ block: "nearest", behavior: "auto" });
  }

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
          <div className="pc-config-cabecalho">
            <p className="pc-pop-titulo">{t("Definições do leitor")}</p>
            <button type="button" className="pc-config-fechar" aria-label={t("Fechar")} onClick={() => { setAberto(false); botaoRef.current?.focus(); }}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
          <div className="pc-config-resumo">
            <button type="button" onClick={() => abrirGrupo(velocidadeRef)}><span>{t("Velocidade")}</span><strong>{velocidade}x</strong></button>
            <button type="button" onClick={() => abrirGrupo(aspetoRef)}><span>{t("Encaixe")}</span><strong>{rotuloAspeto(aspeto)}</strong></button>
          </div>
          <div className="pc-opcoes">{opcoes}{janela}</div>
          <details className="pc-config-grupo">
            <summary>{t("Intervalo dos saltos")} <span>{salto} s</span></summary>
          <div className="pc-pop-sec">
            <p className="pc-pop-titulo">{t("Intervalo dos saltos")}</p>
            <div className="pc-chips" role="group" aria-label={t("Intervalo dos saltos")}>
              {INTERVALOS_SALTO.map((n) => (
                <button key={n} type="button" className={salto === n ? "on" : ""} aria-pressed={salto === n} onClick={() => onSalto(n)}>
                  {n} s
                </button>
              ))}
            </div>
          </div>
          </details>
          {recap && (
            <details className="pc-config-grupo">
              <summary>{t("Recapitulação")}</summary>
            <div className="pc-pop-sec">
              <p className="pc-pop-titulo">{t("Recapitulação")}</p>
              <p className="muted" role="status">
                {recap.inicio != null
                  ? t("Início marcado em {tempo}. Avança até ao fim e marca-o.", { tempo: formatarTempo(recap.inicio) })
                  : recap.janela
                    ? `${formatarTempo(recap.janela.start)} – ${formatarTempo(recap.janela.end)}`
                    : t("Marca o início e o fim no vídeo.")}
              </p>
              <div className="pc-chips">
                <button type="button" disabled={!recap.podeMarcar} onClick={recap.marcarInicio}>{t("Marcar início aqui")}</button>
                <button type="button" disabled={!recap.podeFechar} onClick={recap.marcarFim}>{t("Marcar fim aqui")}</button>
                {recap.manual && <button type="button" onClick={recap.limpar}>{t("Apagar intervalo")}</button>}
              </div>
            </div>
            </details>
          )}
          <details className="pc-config-grupo" ref={velocidadeRef}>
            <summary>{t("Velocidade")} <span>{velocidade}x</span></summary>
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
          </details>

          <details className="pc-config-grupo" ref={aspetoRef}>
            <summary>{t("Encaixe")} <span>{rotuloAspeto(aspeto)}</span></summary>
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
          </details>

          <details className="pc-config-grupo">
            <summary>{t("Brilho")} <span>{brilho}%</span></summary>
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
          </details>

          <details className="pc-config-grupo">
            <summary>{t("Temporizador de sono")} <span>{sono ? (sono === 60 ? t("1 h") : t("{n} min", { n: sono })) : t("Desligado")}</span></summary>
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
          </details>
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
