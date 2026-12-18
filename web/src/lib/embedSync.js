// Protocolo postMessage dos players em iframe (VidRift e VixSrc).
//
// Tudo aqui e' puro (sem DOM, sem React) para poder testar em Node:
//   - `protocoloDoEmbed` / `origemDoEmbed` reconhecem o dominio EXATO;
//   - `lerMensagemEmbed` traduz o evento do player para uma acao comum;
//   - `comandosWatchParty` diz que mensagens enviar ao iframe;
//   - `criarRegistadorProgresso` decide quando reportar a posicao (~5 s, ao
//     pausar, ao saltar e no fim, sem repetir o mesmo par).
//
// O VidRift aceita comandos (`vidrift:play`, `vidrift:pause`, `vidrift:resume`).
// O VixSrc so' emite eventos (`PLAYER_EVENT`); o invulcro dele nao ouve
// mensagens, por isso `comandosWatchParty` devolve [] para ele.

const PROTOCOLOS = {
  "embed.vidrift.net": "vidrift",
  "vixsrc.to": "vixsrc",
};

function numero(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}

export function protocoloDoEmbed(url) {
  try {
    const u = new URL(String(url || ""));
    if (u.protocol !== "https:") return null;
    return PROTOCOLOS[u.hostname.toLowerCase()] || null;
  } catch {
    return null;
  }
}

export function origemDoEmbed(url) {
  try {
    const u = new URL(String(url || ""));
    return u.protocol === "https:" ? u.origin : "";
  } catch {
    return "";
  }
}

// Traduz uma mensagem recebida do iframe para:
//   { acao: "play" | "pause" | "seek" | "progresso" | "fim" | "estado",
//     tempo, duracao, pausado? }
// Devolve null para mensagens desconhecidas ou malformadas.
export function lerMensagemEmbed(protocolo, data) {
  if (!data || typeof data !== "object") return null;

  if (protocolo === "vidrift") {
    const tempo = numero(data.currentTime);
    const duracao = numero(data.duration);
    switch (data.type) {
      case "vidrift:progress":
        return tempo == null ? null : { acao: "progresso", tempo, duracao };
      case "vidrift:paused":
        return { acao: "pause", tempo, duracao };
      case "vidrift:unpaused":
        return { acao: "play", tempo, duracao };
      case "vidrift:ended":
        return { acao: "fim", tempo, duracao };
      case "vidrift:state":
        return { acao: "estado", tempo, duracao, pausado: Boolean(data.paused) };
      default:
        return null;
    }
  }

  if (protocolo === "vixsrc") {
    if (data.type !== "PLAYER_EVENT") return null;
    // O embed do VixSrc tem um invulcro que reencaminha o evento do player
    // interno como { type: "PLAYER_EVENT", event: { event, data, ... } }.
    // Aceita-se tambem a forma direta { type: "PLAYER_EVENT", data: {...} }.
    const corpo = data.event && typeof data.event === "object" ? data.event : data.data;
    if (!corpo || typeof corpo !== "object") return null;
    const nome = corpo.event;
    if (typeof nome !== "string") return null;
    const detalhe = corpo.data && typeof corpo.data === "object" ? corpo.data : {};
    const tempo = numero(corpo.currentTime ?? detalhe.currentTime ?? detalhe.position);
    const duracao = numero(corpo.duration ?? detalhe.duration);
    switch (nome) {
      case "timeupdate":
        return tempo == null ? null : { acao: "progresso", tempo, duracao };
      case "play":
        return { acao: "play", tempo, duracao };
      case "pause":
        return { acao: "pause", tempo, duracao };
      case "seeked":
        return { acao: "seek", tempo, duracao };
      case "ended":
        return { acao: "fim", tempo, duracao };
      default:
        return null;
    }
  }

  return null;
}

// Mensagens a enviar ao iframe para aplicar um evento de Watch Party.
// So' o VidRift aceita comandos; o VixSrc devolve [] (nao tem ouvinte).
export function comandosWatchParty(protocolo, acao, tempo, tempoAtual = null) {
  if (protocolo !== "vidrift") return [];
  const t = numero(tempo);
  const atual = numero(tempoAtual);
  if (acao === "seek") {
    return t == null ? [] : [{ type: "vidrift:resume", currentTime: t }];
  }
  if (acao !== "play" && acao !== "pause") return [];
  const cmds = [];
  // So' salta se o tempo for diferente; num play/pausa normal (o mesmo
  // segundo) fica so' o play/pause, sem um seek desnecessario.
  if (t != null && (atual == null || Math.abs(atual - t) > 1)) {
    cmds.push({ type: "vidrift:resume", currentTime: t });
  }
  cmds.push({ type: acao === "play" ? "vidrift:play" : "vidrift:pause" });
  return cmds;
}

// O VixSrc aceita `startAt` no URL; o VidRift recebe `vidrift:resume`.
export function adicionarInicioNoEmbed(url, inicio) {
  const t = numero(inicio);
  if (protocoloDoEmbed(url) !== "vixsrc" || t == null || t <= 1) return url;
  try {
    const u = new URL(url);
    u.searchParams.set("startAt", String(Math.floor(t)));
    return u.toString();
  } catch {
    return url;
  }
}

// Regista a posicao para o "Continua a ver": no maximo a cada `intervalo`
// segundos ou quando `forcar` (pausa, salto, fim, desmontar). Nunca repete o
// mesmo par (posicao, duracao), como `progressoVideo.js` no player nativo.
export function criarRegistadorProgresso(onProgress, intervalo = 5) {
  let ultimo = null;
  let ultimoTempo = null;
  let ultimaDuracao = null;

  function ver(tempo, duracao, forcar = false) {
    if (typeof onProgress !== "function") return false;
    const t = numero(tempo);
    if (t == null) return false;
    const d = numero(duracao);
    if (d != null) ultimaDuracao = Math.max(0, d);
    ultimoTempo = Math.max(0, t);
    if (ultimaDuracao == null) return false;
    const pos = Math.floor(ultimoTempo);
    const dur = Math.floor(ultimaDuracao);
    if (ultimo && ultimo.pos === pos && ultimo.dur === dur) return false;
    if (!forcar) {
      if (!ultimo && pos < intervalo) return false;
      if (ultimo && Math.abs(pos - ultimo.pos) < intervalo) return false;
    }
    ultimo = { pos, dur };
    onProgress(pos, dur);
    return true;
  }

  function finalizar() {
    if (ultimoTempo == null) return false;
    return ver(ultimoTempo, ultimaDuracao, true);
  }

  return { ver, finalizar };
}
