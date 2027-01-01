// Melhorias do player para ficar ao nivel do cinejoy.pk: saltar 10 s,
// painel de definicoes (fontes, velocidade 0.25x–2x, encaixe, brilho,
// temporizador de sono) e o chip do temporizador na barra.
//
// Le os componentes, os ganchos, o CSS e o dicionario e falha se qualquer
// destas pecas desaparecer. A funcao pura do salto de 10 s e' testada a
// serio, com casos-limite.
import { lerEstilos } from "../web/lerEstilos.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LER = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
const PC = "web/src/components/PlayerControls.jsx";
const PS = "web/src/components/PlayerSettings.jsx";
const SM = "web/src/components/SourceMenu.jsx";
const HLS = "web/src/components/HlsPlayer.jsx";
const ENG = "web/src/components/useHlsEngine.js";
const VSTATE = "web/src/components/useVideoState.js";
const PLAYER = "web/src/components/Player.jsx";
const FB = "web/src/components/usePlayerFallback.js";
const DETAILS = "web/src/pages/Details.jsx";
const CSS = "web/src/styles.css";
const I18N = "web/src/i18n/traducoes.js";
const VEL = "web/src/components/useVelocidade.js";
const ASP = "web/src/components/useAspeto.js";
const SONO = "web/src/components/useTemporizadorSono.js";
const TEMPO = "web/src/components/tempoPlayer.js";

const pc = LER(PC);
const ps = LER(PS);
const sm = LER(SM);
const hls = LER(HLS);
const eng = LER(ENG);
const vstate = LER(VSTATE);
const player = LER(PLAYER);
const fb = LER(FB);
const details = LER(DETAILS);
const css = lerEstilos(path.join(RAIZ, CSS));
const i18n = LER(I18N);
const vel = LER(VEL);
const asp = LER(ASP);
const sono = LER(SONO);

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra) {
  if (cond) {
    console.log("  OK    " + nome);
    ok++;
  } else {
    console.log("  FALHA " + nome + (extra ? " -> " + extra : ""));
    falhou++;
  }
}

const { destinoDoSalto } = await import(
  "file:///" + path.join(RAIZ, "web/src/components/tempoPlayer.js").replace(/\\/g, "/")
);

console.log("  1) saltar 10 s: a conta e os limites");
ok_("100 - 10 = 90", destinoDoSalto(100, 600, -10) === 90);
ok_("5 - 10 fica em 0 (nao passa do inicio)", destinoDoSalto(5, 600, -10) === 0);
ok_("0 - 10 fica em 0", destinoDoSalto(0, 600, -10) === 0);
ok_("595 + 10 fica na duracao (nao passa do fim)", destinoDoSalto(595, 600, 10) === 600);
ok_("duracao desconhecida (NaN) + 10 = tempo + 10", destinoDoSalto(30, NaN, 10) === 40);
ok_("duracao 0 + 10 = tempo + 10", destinoDoSalto(30, 0, 10) === 40);
ok_("tempo NaN conta como 0", destinoDoSalto(NaN, 600, 10) === 10);
ok_("delta 0 nao mexe", destinoDoSalto(42, 600, 0) === 42);

console.log("  2) a barra usa a duração de salto escolhida");
ok_("PlayerControls usa o salto puro", pc.includes('import { destinoDoSalto, intervaloSalto } from "./tempoPlayer.js"'));
ok_("define saltar(delta)", /const saltar = \(delta\) => \{/.test(pc));
ok_("o botao de tras usa o intervalo escolhido", pc.includes("onClick={() => saltar(-salto)}"));
ok_("o botao da frente usa o intervalo escolhido", pc.includes("onClick={() => saltar(salto)}"));
ok_("o rotulo de retrocesso acompanha o intervalo", pc.includes('t("Retroceder {n} segundos", { n: salto })'));
ok_("o rotulo de avanço acompanha o intervalo", pc.includes('t("Avançar {n} segundos", { n: salto })'));
ok_("o numero escolhido fica dentro do icone", /<span className="pc-skip-n">\{segundos\}<\/span>/.test(pc));
ok_("ha dois botoes com a classe pc-btn-skip", (pc.match(/pc-btn pc-btn-skip/g) || []).length === 2);

console.log("  3) o painel de definicoes (engrenagem)");
ok_("PlayerControls importa PlayerSettings", pc.includes('import PlayerSettings from "./PlayerSettings.jsx"'));
ok_("PlayerControls desenha <PlayerSettings com as props do leitor", /<PlayerSettings[\s\S]*?sono=\{sonoMinutos\}[\s\S]*?onSono=\{definirSono\}/.test(pc));
ok_("PlayerSettings tem o botao com aria-expanded", ps.includes("aria-expanded={aberto}"));
ok_("PlayerSettings usa role dialog", ps.includes('role="dialog"'));
ok_("PlayerSettings usa useClickOutside", ps.includes("useClickOutside(caixaRef"));
ok_("nao guarda nada diretamente (sem localStorage no .jsx)", !ps.includes("localStorage"));
ok_("PlayerSettings nao tem fontes (essas vivem no SourceMenu)", !ps.includes("fontes.length") && !ps.includes('t("Fontes")') && !ps.includes("onFonte"));
ok_("tem a seccao Velocidade", ps.includes('t("Velocidade")'));
ok_("tem a seccao Encaixe", ps.includes('t("Encaixe")'));
ok_("tem a seccao Brilho", ps.includes('t("Brilho")'));
ok_("tem a seccao Temporizador de sono", ps.includes('t("Temporizador de sono")'));
ok_("o brilho e' um slider 50–150", ps.includes("min={BRILHO_MIN}") && ps.includes("max={BRILHO_MAX}") && ps.includes('type="range"'));
ok_("mostra o valor do brilho em percentagem", /<em>\{brilho\}%<\/em>/.test(ps));
ok_("mostra quanto falta com Falta {t}", ps.includes('t("Falta {t}", { t: formatarTempo(sonoRestante) })'));
ok_("60 min aparece como 1 h", /m === 60 \? t\("1 h"\) : t\("\{n\} min", \{ n: m \}\)/.test(ps));

console.log("  4) os ganchos fazem o trabalho e lembram as escolhas");
ok_("useVelocidade guarda em meida:velocidade", vel.includes('const CHAVE = "meida:velocidade"'));
ok_("useVelocidade aplica playbackRate", vel.includes("video.playbackRate = velocidade"));
ok_("as velocidades vao de 0.25 a 2 (8 passos)", /VELOCIDADES_PLAYER = \[0\.25, 0\.5, 0\.75, 1, 1\.25, 1\.5, 1\.75, 2\]/.test(vel));
ok_("useAspeto guarda meida:aspeto e meida:brilho", asp.includes('"meida:aspeto"') && asp.includes('"meida:brilho"'));
ok_("useAspeto aplica objectFit e brightness", asp.includes("video.style.objectFit") && asp.includes("brightness("));
ok_("useAspeto tem os tres encaixes", /ASPETOS_PLAYER = \["original", "preencher", "esticar"\]/.test(asp));
ok_("o brilho vai de 50 a 150", asp.includes("BRILHO_MIN = 50") && asp.includes("BRILHO_MAX = 150"));
ok_("useTemporizadorSono tem 15/30/45/60 min", /MINUTOS_SONO = \[15, 30, 45, 60\]/.test(sono));
ok_("o temporizador pausa o video no fim", sono.includes("video.pause()"));
ok_("o temporizador usa setInterval", sono.includes("setInterval("));

console.log("  4b) qualidade inicial e indicador de buffering");
ok_("o hls.js nao faz o teste de largura de banda em 360p", /^\s*testBandwidth:\s*false,/m.test(eng));
ok_("estimativa inicial de 10 Mbps (arranca em 1080p)", /^\s*abrEwmaDefaultEstimate:\s*10_000_000,/m.test(eng));
ok_("o buffering sai tambem no evento playing", /addEventListener\("playing", onPlaying\)/.test(vstate));
ok_("e onPlaying chama setBuffering(false)", /const onPlaying = useCallback\(\(\) => setBuffering\(false\), \[\]\)/.test(vstate));
ok_("o indicador e' um anel CSS, nao o glifo", !pc.includes("⟳") && /<span className="pc-buffering" aria-hidden="true" \/>/.test(pc));

console.log("  5) o botao de velocidade continua a ciclar as quatro");
ok_("VELOCIDADES = [0.5, 1, 1.5, 2] mantem-se", /VELOCIDADES = \[0\.5, 1, 1\.5, 2\]/.test(pc));
ok_("alternarVelocidade usa definirVelocidade", /alternarVelocidade = \(\) => \{[\s\S]*?definirVelocidade\(prox\)/.test(pc));
ok_("o botao da velocidade chama alternarVelocidade", pc.includes("onClick={alternarVelocidade}"));
ok_("o botao da velocidade tem a classe pc-btn-vel", /className="pc-btn pc-btn-vel"\s+onClick=\{alternarVelocidade\}/.test(pc));

console.log("  6) o chip do temporizador de sono fica na barra");
ok_("ha um chip .pc-sono", pc.includes('className="pc-sono"'));
ok_("o chip so aparece com o temporizador ligado", /sonoMinutos > 0 && \(/.test(pc));
ok_("o chip mostra o tempo que falta", pc.includes("formatarTempo(sonoRestante)"));

console.log("  7) as fontes podem trocar-se dentro do player (SourceMenu)");
ok_("existe o SourceMenu", sm.includes("export default function SourceMenu"));
ok_("SourceMenu so' aparece com 2 ou mais fontes", /if \(fontes\.length < 2\) return null;/.test(sm));
ok_("SourceMenu tem botao Fontes com aria-expanded", sm.includes('title={t("Fontes")}') && sm.includes("aria-expanded={aberto}"));
ok_("SourceMenu tem lista role=menu e opcoes menuitemradio", sm.includes('role="menu"') && sm.includes('role="menuitemradio"') && sm.includes("aria-checked={i === fonteIndice}"));
ok_("SourceMenu fecha ao escolher", /onEscolher\?\.\(i\);\s*setAberto\(false\);/.test(sm));
ok_("SourceMenu usa useClickOutside (Escape/fechar fora)", sm.includes("useClickOutside(caixaRef"));
ok_("HlsPlayer importa SourceMenu", hls.includes('import SourceMenu from "./SourceMenu.jsx"'));
ok_("HlsPlayer aceita fontes/fonteIndice/onEscolherFonte", /fontes = \[\][\s\S]*?fonteIndice = -1[\s\S]*?onEscolherFonte/.test(hls));
ok_("HlsPlayer passa as fontes ao SourceMenu", /<SourceMenu[\s\S]*?fontes=\{fontes\}[\s\S]*?fonteIndice=\{fonteIndice\}[\s\S]*?onEscolher=\{/.test(hls));
ok_("HlsPlayer manda o tempo atual ao trocar de fonte", hls.includes("onEscolherFonte?.(i, videoRef.current?.currentTime ?? null)"));
ok_("PlayerControls ja' nao precisa de fontes", !pc.includes("onEscolherFonte") && !pc.includes("fonteIndice"));
ok_("Player aceita onEscolherFonte com o tempo atual", /onEscolherFonte, \/\/ \(embed, tempoAtual\)/.test(player));
ok_("Player passa onEscolherFonte e o tempo ao HlsPlayer", /onEscolherFonte=\{\s*onEscolherFonte/.test(player) && player.includes("onEscolherFonte(escolhida, tempoAtual)"));
ok_("Details liga escolherFonte ao Player unificado e ao extrator de anime", (details.match(/onEscolherFonte=\{escolherFonte\}/g) || []).length === 2);

console.log("  7b) a escolha manual trava o auto-fallback nos outros caminhos");
ok_("o health-check nao tira a fonte escolhida a mao", /if \(!arrancado \|\| manual \|\| !active[\s\S]*?deadIds\?\.has\(active\.provider\)/.test(fb));
ok_("o timeout nao apaga um load que ja chegou para a mesma fonte", /if \(carregouChaveRef\.current !== chaveFonte\)/.test(fb));
ok_("manual esta nas dependencias do health-check", /\[active, arrancado, chaveFonte, deadIds, index, lista, manual, mudarAposFalha\]/.test(fb));
ok_("o erro fatal nativo passa pelo fallback que respeita a escolha manual", /const onErroNativo = useCallback\(\(\) => \{[\s\S]*?mudarAposFalha\(\)/.test(player) &&
  /const proximo = manual \? -1 : indiceSeguinte/.test(fb));
ok_("o fallback usa o modo manual atual", /\[active, chaveFonte, index, lista, manual\]/.test(fb));
ok_("HlsPlayer aceita o aviso de erro e o Tentar de novo", /erro: erroFonte = null,[\s\S]*?onTentar,/.test(hls));
ok_("HlsPlayer desenha a barra de erro com Tentar de novo", /erroFonte && \([\s\S]*?player-erro[\s\S]*?t\("Tentar de novo"\)/.test(hls));
ok_("o Player passa erro/onTentar ao HlsPlayer", /erro=\{erroFonte\}[\s\S]*?onTentar=\{/.test(player));
ok_("Tentar de novo remonta o player nativo (reloadKey na key)", /key=\{`\$\{nativoUrl\}-\$\{audio \|\| "sub"\}-\$\{reloadKey\}`\}/.test(player));
ok_("o erro e' local a tentativa da fonte", /erro: Boolean\(chaveFonte && falhada === chaveFonte\)/.test(fb));

console.log("  8) o CSS");
ok_("existe .pc-config-pop", /\.pc-config-pop\s*\{/.test(css));
ok_("o painel tem tecto de altura para caber no player", /\.pc-pop\.pc-config-pop\s*\{[^}]*max-height:\s*min\(62vh, 480px, calc\(47\.5vw - 100px\)\)/.test(css));
ok_("as pilulas tem hover, escolhida e sem visto", /\.pc-config-pop \.pc-chips button:hover\s*\{/.test(css) && /\.pc-config-pop \.pc-chips button\.on\s*\{/.test(css) && /\.pc-config-pop \.pc-chips button\.on::after\s*\{[^}]*content:\s*none/.test(css));
ok_("existe o slider do brilho", /\.pc-config-brilho input\[type="range"\]\s*\{/.test(css));
ok_("existe .pc-skip e .pc-skip-n", /\.pc-skip\s*\{/.test(css) && /\.pc-skip-n\s*\{[^}]*font-size:\s*7px/.test(css));
ok_("existe .pc-sono", /\.pc-sono\s*\{/.test(css));
ok_("existe .pc-fonte-pop e o nome com reticencias", /\.pc-fonte-pop\s*\{/.test(css) && /\.pc-fonte-nome\s*\{[^}]*text-overflow:\s*ellipsis/.test(css));
ok_("ate' 900 px esconde pip e velocidade (barra compacta)", /@media \(max-width: 900px\)\s*\{[\s\S]*?\.pc-btn-pip,\s*\.pc-btn-vel\s*\{\s*display:\s*none;/.test(css) && /\.pc-linha \.pc-config-btn\s*\{\s*width:\s*32px/.test(css));
ok_("ate' 560 px esconde o mudo, o tempo total, as fontes e fecha o espacamento", /@media \(max-width: 560px\)\s*\{[\s\S]*?\.pc-linha\s*\{\s*gap:\s*0;[\s\S]*?\.pc-volume\s*\{\s*display:\s*none;[\s\S]*?\.pc-tempo-de\s*\{\s*display:\s*none;[\s\S]*?\.pc-btn-fonte\s*\{\s*display:\s*none;/.test(css));
ok_("ate' 700 px o painel de definicoes abre fixo", /@media \(max-width: 700px\)\s*\{\s*\.pc-pop\.pc-config-pop\s*\{[\s\S]*?position:\s*fixed;/.test(css));
ok_("abaixo de 420 os botoes ficam com 30 px", /@media \(max-width: 420px\)\s*\{\s*\.pc-btn,[\s\S]*?width:\s*30px;\s*height:\s*30px;/.test(css));
ok_("abaixo de 340 esconde os ±10 s", /@media \(max-width: 340px\)\s*\{\s*\.pc-btn-skip\s*\{\s*display:\s*none;/.test(css));
const idxPainelFixo = css.indexOf("@media (max-width: 700px) {\n  .pc-pop.pc-config-pop");
const idxPainelBase = css.indexOf(".pc-pop.pc-config-pop {\n  width: 312px;");
ok_("o painel fixo vem depois das regras base do painel", idxPainelBase > -1 && idxPainelFixo > idxPainelBase, "base=" + idxPainelBase + " fixo=" + idxPainelFixo);
ok_("o botao base continua com 34x34", /\.pc-btn\s*\{[^}]*width:\s*34px[^}]*height:\s*34px/.test(css));
ok_("o buffering e' um anel CSS", /\.pc-buffering\s*\{[^}]*border-radius:\s*50%/.test(css) && /\.pc-buffering\s*\{[^}]*border-top-color:/.test(css));

console.log("  9) os textos existem em pt e en");
const corte = i18n.indexOf("\n  en: {");
const ptBloco = i18n.slice(0, corte);
const enBloco = i18n.slice(corte);
const CHAVES = [
  "Definições do leitor",
  "Retroceder 10 segundos",
  "Avançar 10 segundos",
  "Encaixe",
  "Original",
  "Preencher",
  "Esticar",
  "Brilho",
  "Temporizador de sono",
  "Desligado",
  "Falta {t}",
  "{n} min",
  "1 h",
];
for (const chave of CHAVES) {
  const esc = chave.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  ok_(`pt tem "${chave}"`, new RegExp(`"${esc}":`).test(ptBloco));
  ok_(`en tem "${chave}"`, new RegExp(`"${esc}":`).test(enBloco));
}
ok_("en: Sleep timer", enBloco.includes('"Temporizador de sono": "Sleep timer"'));
ok_("en: Brightness", enBloco.includes('"Brilho": "Brightness"'));
ok_("en: Rewind 10 seconds", enBloco.includes('"Retroceder 10 segundos": "Rewind 10 seconds"'));
ok_("en: {t} left", enBloco.includes('"Falta {t}": "{t} left"'));

console.log("  9b) posicao ao trocar de fonte, mini-player, proximo episodio, biblioteca e gestos");
const GEST = LER("web/src/components/usePlayerGestos.js");
const LIBCTX = LER("web/src/library/LibraryContext.jsx");
const LIBHOOK = LER("web/src/library/useLibraryEntry.js");
const LIBCTRL = LER("web/src/components/LibraryControls.jsx");
const MINI = LER("web/src/miniplayer/MiniPlayer.jsx");
const MINICTX = LER("web/src/miniplayer/MiniPlayerContext.jsx");
const APP = LER("web/src/App.jsx");
const MAIN = LER("web/src/main.jsx");
const MINIBARRA = LER("web/src/components/MiniBarra.jsx");
ok_("Details guarda a posicao da troca e usa startAtEfetivo", details.includes("posicaoTroca") && details.includes("startAt={startAtEfetivo}") && details.includes("function escolherFonte(e, tempoAtual)") && details.includes("setPosicaoTroca(pos)"));
ok_("Details entrega o mini-player so ao sair da ficha", details.includes("abrirMiniRef.current?.({ ...info, tempo })") && details.includes('startsWith("/details/")'));
ok_("Player passa onMiniInfo e nao monta o botao de biblioteca", player.includes("onMiniInfo={onMiniInfo}") && !player.includes("PlayerLibraryMenu") && !player.includes("ferramentas="));
ok_("HlsPlayer tem modo mini com MiniBarra", hls.includes("if (mini)") && hls.includes("<MiniBarra videoRef={videoRef} />") && MINIBARRA.includes("useVideoState(videoRef)"));
ok_("HlsPlayer faz a contagem e cancela o proximo episodio", hls.includes('t("Próximo episódio em {n} s"') && hls.includes('t("Cancelar")') && hls.includes("onProximoRef.current?.()"));
ok_("maratona: Details conta os avancos automaticos e pede confirmacao", details.includes("LIMITE_AUTOPLAY = 3") && details.includes("setAutoplaySeguidos((n) => n + 1)") && details.includes("const pedirConfirmacao = autoplaySeguidos >= LIMITE_AUTOPLAY") && /<Player[\s\S]*?pedirConfirmacao=\{pedirConfirmacao\}/.test(details));
ok_("Player passa pedirConfirmacao ao HlsPlayer", /pedirConfirmacao = false,[\s\S]*?onProximo,/.test(player) && player.includes("pedirConfirmacao={pedirConfirmacao}"));
ok_("HlsPlayer pergunta Ainda estas a ver em vez de contar", hls.includes("pedirConfirmacao = false") && hls.includes('setFim(pedirConfirmacao ? "pergunta" : 5)') && hls.includes('t("Ainda estás a ver?")') && hls.includes('t("Continuar a ver")') && hls.includes('t("Parar")') && hls.includes("onProximoRef.current?.(true)"));
ok_("HlsPlayer usa um so' estado para a contagem/pergunta", hls.includes("const [fim, setFim] = useState(null);") && !hls.includes("restaProximo") && !hls.includes("avisoMaratona"));
ok_("traducoes do aviso de maratona existem nos dois idiomas", ["Ainda estás a ver?", "Continuar a ver", "Parar"].every((k) => i18n.includes('"' + k + '":')));
ok_("HlsPlayer usa o intervalo escolhido nos gestos e mantém o brilho", hls.includes("usePlayerGestos({ videoRef, containerRef, ativo: !mini, saltoSegundos: settings.saltoSegundos })") && hls.includes('className="player-brilho"'));
ok_("gancho dos gestos: duplo toque usa o intervalo escolhido, volume e brilho", GEST.includes("touchstart") && GEST.includes("touchmove") && GEST.includes("{ passive: false }") && GEST.includes('t.lado === "esq" ? -salto : salto') && GEST.includes("video.volume = novo") && GEST.includes("setBrilho(novo)"));
ok_("botoes da ficha usam o estado partilhado", LIBCTRL.includes("useLibraryEntry(details)") && LIBHOOK.includes("lib.getEntry") && LIBHOOK.includes("lib.saveEntry") && LIBHOOK.includes("loadEntry(type, id)"));
ok_("o estado partilhado vive no LibraryContext (load + save no mesmo mapa)", LIBCTX.includes("const loadEntry = useCallback(") && LIBCTX.includes("const saveEntry = useCallback(") && /loadEntry,\s*saveEntry/.test(LIBCTX) && LIBCTX.includes("mergeEntry(d.item)"));
ok_("a ficha nao guarda copia local do item", !LIBCTRL.includes("api.libraryItem(") && !LIBCTRL.includes("const [entry, setEntry]"));
ok_("o diario usa o estado partilhado ao marcar filme visto", LER("web/src/details/useDiario.js").includes("lib.saveEntry(details, { watched: true })"));
ok_("PlayerLibraryMenu removido sem restos no CSS nem nos gestos", !fs.existsSync(path.join(RAIZ, "web/src/components/PlayerLibraryMenu.jsx")) && !css.includes(".player-bib") && !css.includes(".player-ferramentas") && !GEST.includes("player-bib") && !GEST.includes("player-ferramentas"));
ok_("mini-player global montado no App e com provider no main", APP.includes("<MiniPlayer />") && MAIN.includes("<MiniPlayerProvider>") && MINICTX.includes("export function MiniPlayerProvider"));
ok_("mini-player retoma na ficha com s/e/t", MINI.includes('q.set("s"') && MINI.includes('q.set("e"') && MINI.includes('q.set("t"') && MINI.includes(".progressPosition(") && MINI.includes("<HlsPlayer"));
ok_("CSS cobre mini-player, proximo e gestos", css.includes(".mini-player {") && css.includes(".player-proximo {") && css.includes(".player-gesto {") && css.includes(".player-brilho {"));
ok_("traducoes novas existem nos dois idiomas", ["Mini-player", "Abrir na ficha", "Próximo episódio em {n} s", "Ver agora", "Tentar de novo"].every((k) => i18n.includes('"' + k + '":')));

console.log("  10) higiene: sem CJK nem caracteres estragados");
const CJK = /[\u2e80-\u2eff\u2f00-\u2fdf\u3000-\u303f\u3040-\u30ff\u3100-\u312f\u31a0-\u31bf\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff]/;
for (const rel of [PC, PS, SM, HLS, ENG, VSTATE, PLAYER, FB, DETAILS, VEL, ASP, SONO, TEMPO, "web/src/components/usePlayerGestos.js", "web/src/components/MiniBarra.jsx", "web/src/components/LibraryControls.jsx", "web/src/library/LibraryContext.jsx", "web/src/library/useLibraryEntry.js", "web/src/details/useDiario.js", "web/src/components/useCompareRating.js", "web/src/miniplayer/MiniPlayer.jsx", "web/src/miniplayer/MiniPlayerContext.jsx", "web/src/App.jsx", "web/src/main.jsx", "scripts/testar-player-melhorias.mjs"]) {
  const txt = LER(rel);
  ok_(`${rel}: sem CJK`, !CJK.test(txt));
  ok_(`${rel}: sem U+FFFD`, !txt.includes("\uFFFD"));
}

console.log("  11) mutacoes: o teste apanha regressoes");
const mutacoes = [
  ["tirar o botao de retroceder", pc.replace("onClick={() => saltar(-salto)}", ""), (s) => s.includes("onClick={() => saltar(-salto)}")],
  ["tirar fontes do HlsPlayer", hls.replace("fontes={fontes}", ""), (s) => /<SourceMenu[\s\S]*?fontes=\{fontes\}/.test(s)],
  ["tirar o chip do sono", pc.replace('className="pc-sono"', 'className="pc-outro"'), (s) => s.includes('className="pc-sono"')],
  ["tirar o 1 h do temporizador", ps.replace(/m === 60 \? t\("1 h"\) : /, ""), (s) => s.includes('m === 60 ? t("1 h")')],
  ["tirar a regra das pilulas", css.replace(".pc-config-pop .pc-chips button.on::after", ".pc-outra"), (s) => /\.pc-config-pop \.pc-chips button\.on::after\s*\{[^}]*content:\s*none/.test(s)],
  ["voltar a comecar em 360p (testBandwidth true)", eng.replace(/^(\s*)testBandwidth:\s*false,/m, "$1testBandwidth: true,"), (s) => /^\s*testBandwidth:\s*false,/m.test(s)],
  ["tirar o SourceMenu do HlsPlayer", hls.replace("<SourceMenu", "<SemMenu"), (s) => /<SourceMenu[\s\S]*?fontes=\{fontes\}/.test(s)],
  ["health-check ignora a tranca manual", fb.replace("!arrancado || manual || !active", "!arrancado || !active"), (s) => s.includes("!arrancado || manual || !active")],
  ["erro fatal nativo ignora a tranca manual", fb.replace("manual ? -1 : indiceSeguinte", "indiceSeguinte"), (s) => s.includes("manual ? -1 : indiceSeguinte")],
  ["HlsPlayer sem botao Tentar de novo", hls.replace(/t\("Tentar de novo"\)/g, '""'), (s) => /erroFonte && \([\s\S]*?player-erro[\s\S]*?t\("Tentar de novo"\)/.test(s)],
  ["trocar de fonte perde o tempo atual", hls.replace("onEscolherFonte?.(i, videoRef.current?.currentTime ?? null)", "onEscolherFonte?.(i, null)"), (s) => s.includes("onEscolherFonte?.(i, videoRef.current?.currentTime ?? null)")],
  ["proximo episodio sem contagem de 5 s", hls.replace('setFim(pedirConfirmacao ? "pergunta" : 5)', 'setFim(pedirConfirmacao ? "pergunta" : 0)'), (s) => s.includes('setFim(pedirConfirmacao ? "pergunta" : 5)')],
  ["mini-player fora do App", LER("web/src/App.jsx").replace("<MiniPlayer />", ""), (s) => s.includes("<MiniPlayer />")],
  ["botoes da ficha deixam de usar o estado partilhado", LIBCTRL.replace("useLibraryEntry(details)", "useEstadoLocal(details)"), (s) => s.includes("useLibraryEntry(details)")],
  ["save deixa de atualizar o mapa", LIBCTX.replace(/mergeEntry\(d\.item\);\s*return d\.item;/, "return d.item;"), (s) => /mergeEntry\(d\.item\);\s*return d\.item;/.test(s)],
  ["maratona nunca pergunta ao fim", hls.replace('setFim(pedirConfirmacao ? "pergunta" : 5)', "setFim(5)"), (s) => s.includes('setFim(pedirConfirmacao ? "pergunta" : 5)')],
  ["maratona nao conta os avancos automaticos", details.replace("setAutoplaySeguidos((n) => n + 1)", "setAutoplaySeguidos(0)"), (s) => s.includes("setAutoplaySeguidos((n) => n + 1)")],
  ["Details nao pede confirmacao ao Player", details.replace(/pedirConfirmacao=\{pedirConfirmacao\}/g, ""), (s) => s.includes("pedirConfirmacao={pedirConfirmacao}")],
  ["contagem automatica deixa de ser marcada como automatica", hls.replace("onProximoRef.current?.(true)", "onProximoRef.current?.()"), (s) => s.includes("onProximoRef.current?.(true)")],
];
for (const [nome, fonte, verifica] of mutacoes) {
  ok_(`mutacao apanhada: ${nome}`, verifica(fonte) === false);
}

console.log(`\n${ok} OK, ${falhou} falhas`);
if (falhou > 0) process.exit(1);
