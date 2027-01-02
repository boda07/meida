import { useEffect, useRef, useState } from "react";
import { usePainelVisivel } from "./painelLeitor.js";
import { useT } from "../i18n/I18nContext.jsx";
import { obterTextoLegenda } from "../api/client.js";
import {
  cssLegendas,
  faixaAtiva,
  formatarAtraso,
  formatarPosicao,
  urlComAtraso,
  ROTULO_TAMANHO,
  ROTULO_FONTE,
  ROTULO_COR_TEXTO,
  ROTULO_COR_FUNDO,
  ROTULO_CONTORNO,
  TAMANHOS,
  FONTES,
  CORES_TEXTO,
  CORES_FUNDO,
  CONTORNOS,
  OPACIDADE_MIN,
  OPACIDADE_MAX,
  OPACIDADE_DEF,
  DELAY_MIN,
  DELAY_MAX,
  POSICAO_MIN,
  POSICAO_MAX,
  POSICAO_DEF,
} from "./legendas.js";
import { useSubtitlePreferences } from "./useSubtitlePreferences.js";
import { PRESETS_SUB } from "./subPresets.js";
import { useClickOutside } from "./useClickOutside.js";
import { useTeclaEsc } from "./useTeclaEsc.js";

// `preferredIndex` passou para o modulo puro `legendas.js` (para o teste o
// poder importar sem JSX); continua a sair daqui para quem ja' o importava.
export { preferredIndex } from "./legendas.js";

// Quanto se espera por um `.vtt` antes de desistir. As legendas boas respondem
// em ~100 ms; uma que nao responde (Cinejoy: `pt`, `es`...) ficava 20 s a segurar
// o `<track>` e, com ele, o arranque do video. Desistir cedo e' o que mantem o
// player a dar.
const ESPERA_LEGENDA_MS = 4000;

// Faixa <track> para colocar dentro de um <video>: SO' a escolhida, e so'
// depois de o `.vtt` chegar.
//
// Antes montavam-se TODAS as faixas de uma vez. Numa fonte com 20 idiomas em
// que so' alguns respondem (Cinejoy: os `.vtt` de `pt`, `es`, etc. ficam
// pendurados), o browser pedia todos em paralelo, esgotava as ligacoes e o
// video HLS nao conseguia carregar os segmentos. Mas so' mostrar uma faixa nao
// chegava: um unico `<track>` pendurado ainda prendia o arranque do video
// (medido: 20 s parado a espera do 522 do `pt`). Por isso o `.vtt` e' buscado
// aqui, com prazo, e o `<track>` so' nasce com um `blob:` quando o texto chega.
// A lista do menu (`SubtitleMenu`) continua a mostrar todas.
//
// O `delay` (atraso) entra no URL: quem desloca os tempos e' o servidor
// (`server/src/services/legendas.js`), porque o `<track>` do browser nao deixa
// mexer neles. Mudar o atraso muda o URL e volta a buscar o `.vtt`.
//
// Quem chama ja' traz o atraso ADIADO (`useValorAdiado`): o menu mostra o valor
// de agora, mas o URL espera pelo fim do gesto. Quem liga a faixa escolhida
// depois desta troca e' o `useSubtitleSelection`.
export function SubtitleTracks({ subtitles = [], delay = 0, selecionada = -1, onFalha = null }) {
  const t = useT();
  const ativa = faixaAtiva(subtitles, selecionada);
  const propria = Boolean(ativa?.propria);
  const url = ativa ? (propria ? ativa.url : urlComAtraso(ativa.url, delay)) : "";
  // `carregada` guarda o URL pedido e o `blob:` resultante: quando a escolha
  // muda, `carregada.url !== url` esconde logo a legenda antiga.
  const [carregada, setCarregada] = useState({ url: "", src: "" });
  const src = carregada.url === url ? carregada.src : "";
  const trackRef = useRef(null);
  const onFalhaRef = useRef(onFalha);
  onFalhaRef.current = onFalha;

  useEffect(() => {
    if (!url) return undefined;
    // Legenda propria e' um `blob:` local: nao ha' rede nem atraso para
    // aplicar, por isso entra direta.
    if (propria) {
      setCarregada({ url, src: url });
      return undefined;
    }
    let cancelado = false;
    let blobUrl = "";
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ESPERA_LEGENDA_MS);
    obterTextoLegenda(url, { signal: ctrl.signal })
      .then((texto) => {
        if (cancelado) return;
        blobUrl = URL.createObjectURL(new Blob([texto], { type: "text/vtt" }));
        setCarregada({ url, src: blobUrl });
      })
      .catch(() => {
        // Sem legenda (timeout, 522, rede): avisa a escolha para tentar o
        // ingles ou limpar o estado, e o video continua a dar.
        if (!cancelado) onFalhaRef.current?.(selecionada);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      cancelado = true;
      clearTimeout(timer);
      ctrl.abort();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [url, propria, selecionada]);

  // A `<track>` criada com o `blob:` nasce desligada; liga-se quando o elemento
  // existe. Sem isto a legenda carregava mas nao aparecia sem voltar ao menu.
  useEffect(() => {
    const el = trackRef.current;
    if (!el || !src) return undefined;
    const mostrar = () => {
      if (el.track) el.track.mode = "showing";
    };
    mostrar();
    const id = requestAnimationFrame(mostrar);
    return () => cancelAnimationFrame(id);
  }, [src]);

  if (!ativa || !src) return null;
  return (
    <track
      ref={trackRef}
      key={src}
      kind="subtitles"
      src={src}
      srcLang={ativa.lang}
      label={t(ativa.label)}
    />
  );
}

/**
 * O atraso no ecra, para as teclas `[` / `]` / `\`.
 *
 * O menu mostra o mesmo numero, mas esta' fechado quando se ajusta com o video
 * a dar — sem isto o gesto era a' cegas, que era o problema do slider.
 */
export function AtrasoLegendaAviso({ segundos }) {
  const t = useT();
  return (
    <div className="aviso-atraso" role="status">
      {t("Atraso das legendas: {valor}", { valor: formatarAtraso(segundos) })}
    </div>
  );
}

/**
 * Botao de legendas DENTRO do player, com a lista e as opcoes de displaying.
 *
 * Antes era um `<select>` por baixo do video. Isso obligeia a
 * olhar para baixo do ecra para mudar a legenda e — pior — no `HlsPlayer` o
 * menu ficava CORTADO pelo `overflow: hidden` da caixa do player (2026-10-12),
 * ou seja, no MegaPlay nativo nao se via nada. Agora e' um botao dentro do
 * player, como no YouTube/Netflix, e a decisao de mostrar ou nao legendas e'
 * tomada ali mesmo.
 *
 * O popup tem duas partes: a LISTA (que legenda, ou "desligadas") e as OPCOES
 * (tamanho, fonte, contorno, cor do texto, cor e opacidade do fundo, atraso).
 * Sao as coisas que se muda sem sair do video — o resto seria um formulario nas
 * Definicoes, e o atraso so' faz sentido a mexer aqui, com o video a dar.
 *
 * A opacidade mudou de dono: agora e' a da CAIXA (`--sub-fundo`), nao a do
 * texto. A meia opacidade alivia o fundo em vez de apagar a legenda.
 *
 * Monta-se dentro da barra de controlos (`PlayerControls.jsx`), por isso e'
 * posicionado em absoluto.
 */
export function SubtitleMenu({
  videoRef,
  subtitles = [],
  delay = 0,
  onDelay = () => {},
  selecionada = -1,
  onSelecionar = () => {},
  // Legendas trazidas pelo utilizador. `onCarregar` e' o que mantem o menu
  // visivel mesmo quando o servidor nao devolveu nenhuma faixa.
  onCarregar = null,
  onRemover = null,
  carregando = false,
  erroFicheiro = null,
}) {
  const t = useT();
  const [aberto, setAberto] = useState(false);
  const caixaRef = useRef(null);
  const botaoRef = useRef(null);
  usePainelVisivel(aberto, caixaRef);

  // Preferencias de exibicao (tamanho, opacidade, fonte, cores).
  //
  // O ATRASO nao vem daqui: e' por (fonte, titulo) e chega pronto do player
  // (`useAtrasoLegenda`), porque as <track> tambem o precisam.
  const {
    subTamanho,
    subOpacidade,
    subFonte,
    subContorno,
    subCorTexto,
    subCorFundo,
    subPosicao,
    updateSubtitles,
    aplicarPreset,
    presetGuardado,
    guardarPresetAtual,
  } = useSubtitlePreferences();

  // A escolha da faixa vive no player (`useSubtitleSelection`): quando o
  // atraso muda, as <track> sao RECRIADAS, e e' ele que volta a ligar a legenda.
  // Aqui so' se mostra o que esta' ligado e se pede a troca.

  // O `<video>` recebe as variaveis de CSS que o `::cue` consome. E' aqui que a
  // opacidade, a fonte e o tamanho mudam — nao ha' componente no meio.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const vars = cssLegendas({
      tamanho: subTamanho,
      opacidade: subOpacidade,
      fonte: subFonte,
      contorno: subContorno,
      corTexto: subCorTexto,
      corFundo: subCorFundo,
      posicao: subPosicao,
    });
    for (const [k, v] of Object.entries(vars)) video.style.setProperty(k, v);
    // A fonte precisa de uma classe porque nao da para meter uma pilha com
    // virgulas numa variavel e usa-la em `font-family` sem a classe.
    video.classList.toggle("legenda-fonte", Boolean(vars["--sub-fonte"]));
  }, [videoRef, subTamanho, subOpacidade, subFonte, subContorno, subCorTexto, subCorFundo, subPosicao]);

  // Clicar fora fecha o popup. Sem isto ficava aberto por cima do video.
  // O Escape nao e' tratado aqui: tem de devolver o foco ao botao, e' o que
  // `fecharComFoco` faz (um `useClickOutside` so' fechava).
  useClickOutside(caixaRef, () => setAberto(false), { active: aberto, escape: false });

  // Fechar com Esc devolve o foco ao botao que abriu o popup. Sem isto, quem
  // navega por teclado ficava com o foco no <body> depois de o popup sumir.
  const fecharComFoco = () => {
    setAberto(false);
    botaoRef.current?.focus();
  };
  useTeclaEsc(fecharComFoco, { active: aberto });

  const ligada = selecionada >= 0;

  if (!subtitles.length && !onCarregar) return null;

  const classeBotao = `sub-cc-btn ${ligada ? "on" : ""}`;

  const podeRepor =
    (subTamanho && subTamanho !== "normal") ||
    subOpacidade !== OPACIDADE_DEF ||
    subFonte ||
    subContorno !== "sombra" ||
    subCorTexto !== "branco" ||
    subCorFundo !== "preto" ||
    subPosicao !== POSICAO_DEF ||
    delay !== 0;

  return (
    <div className="sub-cc" ref={caixaRef}>
      <button
        type="button"
        ref={botaoRef}
        className={classeBotao}
        onClick={() => setAberto((a) => !a)}
        title={t("Legendas")}
        aria-label={t("Legendas")}
        aria-expanded={aberto}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
          <path d="M10 10.2a2.6 2.6 0 1 0 0 3.6M18 10.2a2.6 2.6 0 1 0 0 3.6" />
        </svg>
      </button>

      {aberto && (
        <div className="pc-pop" role="dialog" aria-label={t("Legendas")}>
          <div className="pc-config-cabecalho">
            <p className="pc-pop-titulo">{t("Legendas")}</p>
            <button type="button" className="pc-config-fechar" aria-label={t("Fechar")} onClick={fecharComFoco}>×</button>
          </div>
          {/* A previa: uma linha de legenda com as MESMAS variaveis do `::cue`
              (ver `cssLegendas`). O popup tapa boa parte do video — sem isto,
              mudar tamanho, cor e opacidade era as cegas. E' decorativa, por
              isso `aria-hidden` (um leitor de ecra nao tem o que ler aqui). */}
          <p
            className="sub-previa"
            aria-hidden="true"
            style={cssLegendas({
              tamanho: subTamanho,
              opacidade: subOpacidade,
              fonte: subFonte,
              contorno: subContorno,
              corTexto: subCorTexto,
              corFundo: subCorFundo,
              posicao: subPosicao,
            })}
          >
            <span>{t("Exemplo de legenda")}</span>
          </p>

          <div className="pc-pop-sec">
            <p className="pc-pop-titulo">{t("Legenda")}</p>
            {/* A primeira opcao e' SEM legendas. E' a resposta a "eu deveria
                decidir a aparecia das legendas dentro do player". */}
            <button
              type="button"
              aria-pressed={!ligada}
              className={!ligada ? "on" : ""}
              onClick={() => onSelecionar(-1)}
            >
              {t("Desligadas")}
            </button>
            {subtitles.map((s, i) => (
              <div key={`${s.url}-${i}`} className="sub-cc-linha">
                <button
                  type="button"
                  aria-pressed={selecionada === i}
                  className={selecionada === i ? "on" : ""}
                  onClick={() => onSelecionar(i)}
                >
                  {t(s.label)}
                </button>
                {s.propria && onRemover ? (
                  <button
                    type="button"
                    className="sub-cc-apagar"
                    title={t("Remover legenda")}
                    aria-label={t("Remover legenda")}
                    onClick={() => onRemover(s.id)}
                  >
                    ✕
                  </button>
                ) : null}
              </div>
            ))}
          </div>

          {/* Legenda do utilizador. Fica ao lado da lista porque e' uma
              legenda como as outras; o que muda e' de onde vem. */}
          {onCarregar && (
            <div className="pc-pop-sec">
              <p className="pc-pop-titulo">{t("As minhas legendas")}</p>
              <label className={`sub-cc-ficheiro${carregando ? " on" : ""}`}>
                <input
                  type="file"
                  accept=".srt,.vtt,.ass,.ssa"
                  disabled={carregando}
                  onChange={(e) => {
                    const f = e.target.files && e.target.files[0];
                    e.target.value = "";
                    if (f) onCarregar(f);
                  }}
                />
                {carregando ? t("A ler...") : t("Carregar ficheiro")}
              </label>
              <p className="sub-cc-dica">
                {t("SRT, VTT ou ASS, até 2 MB. Fica guardado neste dispositivo.")}
              </p>
              {erroFicheiro ? <p className="sub-cc-erro">{t(erroFicheiro)}</p> : null}
            </div>
          )}

          <div className="pc-pop-sec">
            <p className="pc-pop-titulo">{t("Predefinições")}</p>
            <div className="sub-presets">
              {PRESETS_SUB.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="sub-preset"
                  onClick={() => aplicarPreset(p.valores)}
                >
                  {t(p.label)}
                </button>
              ))}
              {presetGuardado ? (
                <button
                  type="button"
                  className="sub-preset"
                  onClick={() => aplicarPreset(presetGuardado)}
                >
                  {t("O meu")}
                </button>
              ) : null}
              <button
                type="button"
                className="sub-preset sub-preset-guardar"
                onClick={guardarPresetAtual}
              >
                {t("Guardar atual")}
              </button>
            </div>
          </div>

          <div className="pc-pop-sec">
            <p className="pc-pop-titulo">{t("Como mostrar")}</p>

            <label className="pc-pop-linha">
              <span>{t("Tamanho")}</span>
              <select
                value={subTamanho}
                onChange={(e) => updateSubtitles("subTamanho", e.target.value)}
              >
                {TAMANHOS.map((x) => (
                  <option key={x.id} value={x.id}>
                    {t(ROTULO_TAMANHO[x.id])}
                  </option>
                ))}
              </select>
            </label>

            <label className="pc-pop-linha">
              <span>{t("Fonte")}</span>
              <select value={subFonte} onChange={(e) => updateSubtitles("subFonte", e.target.value)}>
                {FONTES.map((f) => (
                  <option key={f.id || "sistema-padrao"} value={f.id}>
                    {t(ROTULO_FONTE[f.id])}
                  </option>
                ))}
              </select>
            </label>

            {/* Character Edge dos players de TV: um contorno e' o que salva o
                texto branco em cima de uma parede branca. */}
            <label className="pc-pop-linha">
              <span>{t("Contorno do texto")}</span>
              <select value={subContorno} onChange={(e) => updateSubtitles("subContorno", e.target.value)}>
                {CONTORNOS.map((c) => (
                  <option key={c.id || "sem-contorno"} value={c.id}>
                    {t(ROTULO_CONTORNO[c.id])}
                  </option>
                ))}
              </select>
            </label>

            <label className="pc-pop-linha">
              <span>{t("Cor do texto")}</span>
              <select value={subCorTexto} onChange={(e) => updateSubtitles("subCorTexto", e.target.value)}>
                {CORES_TEXTO.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(ROTULO_COR_TEXTO[c.id])}
                  </option>
                ))}
              </select>
            </label>

            <label className="pc-pop-linha">
              <span>{t("Cor do fundo")}</span>
              <select value={subCorFundo} onChange={(e) => updateSubtitles("subCorFundo", e.target.value)}>
                {CORES_FUNDO.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(ROTULO_COR_FUNDO[c.id])}
                  </option>
                ))}
              </select>
            </label>

            {/* A opacidade e' do FUNDO: o texto fica sempre opaco. */}
            <label className="pc-pop-linha pc-pop-linha-slider">
              <span>{t("Opacidade do fundo")}</span>
              <input
                type="range"
                min={OPACIDADE_MIN}
                max={OPACIDADE_MAX}
                step="0.05"
                value={subOpacidade}
                onChange={(e) => updateSubtitles("subOpacidade", Number(e.target.value))}
              />
              <em>{Math.round(subOpacidade * 100)}%</em>
            </label>

            <label className="pc-pop-linha pc-pop-linha-slider">
              <span>{t("Posição")}</span>
              <input
                type="range"
                min={POSICAO_MIN}
                max={POSICAO_MAX}
                step="1"
                value={subPosicao}
                onChange={(e) => updateSubtitles("subPosicao", Number(e.target.value))}
              />
              <em>{formatarPosicao(subPosicao)}</em>
            </label>

            <label className="pc-pop-linha pc-pop-linha-slider">
              <span>{t("Atraso")}</span>
              <input
                type="range"
                min={DELAY_MIN}
                max={DELAY_MAX}
                step="0.5"
                value={delay}
                onChange={(e) => onDelay(Number(e.target.value))}
              />
              <em>{formatarAtraso(delay)}</em>
            </label>

            {podeRepor ? (
              <button
                type="button"
                className="sub-cc-repor"
                onClick={() => {
                  // Um `update` por campo: `update` junta um patch parcial as
                  // definicoes, e mandar tudo num so' obrigaria a repetir aqui
                  // valores que nao sao destes controlos.
                  updateSubtitles("subTamanho", "normal");
                  updateSubtitles("subOpacidade", OPACIDADE_DEF);
                  updateSubtitles("subFonte", "");
                  updateSubtitles("subContorno", "sombra");
                  updateSubtitles("subCorTexto", "branco");
                  updateSubtitles("subCorFundo", "preto");
                  updateSubtitles("subPosicao", POSICAO_DEF);
                  // O atraso e' POR TITULO: o "Repor" APAGA o desta fonte e
                  // titulo (volta ao global). Gravar 0 fixava-o em 0.
                  onDelay(null);
                }}
              >
                {t("Repor")}
              </button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
