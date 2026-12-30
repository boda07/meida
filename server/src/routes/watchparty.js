// Watch Party SEM dependencias externas: salas in-memory no proprio servidor,
// com Server-Sent Events (SSE) para o realtime. O cliente abre um EventSource
// para a sala (a presenca e o heartbeat sao o proprio stream) e publica
// eventos via POST /api/wp/send.
//
// Seguranca (2026-10-16):
//   - Codigo de sala com 6-12 alfanumericos maiusculos (^[A-Z0-9]{6,12}$).
//   - Limite de salas globais e por IP (nao deixa esgotar memoria).
//   - Limite de membros por sala (20).
//   - Payload `data` limitado a 2 KB.
//   - Lista fechada de `kind` validos.
//   - Login obrigatorio: Bearer em /wp/send, ?token= no SSE de /wp/stream.
import { Router } from "express";
import { requireAuth } from "../services/auth.js";
import { rateLimiter } from "../services/rateLimit.js";

const router = Router();

// ---------------------------------------------------------------------------
// Limites (constantes, fáceis de ajustar)
// ---------------------------------------------------------------------------
const MAX_ROOMS_GLOBAL = 500;   // salas activas no servidor
const MAX_ROOMS_PER_IP = 10;    // salas activas por IP (evita um IP esgotar tudo)
// Caminho de navegacao remota: so interno e relativo a raiz.
//
// **O `\\` e' o que interessa** (CVE-2025-68470 / GHSA-wrjc-x8rr-h8h6): um
// caminho com barra invertida e' tratado pelo browser como barra normal, e
// `navigate()` leva-o ao sitio externo. O mesmo acontece com `//host`, que o
// browser le como protocolo-relativo. Por isso: comeca por `/`, o segundo
// caractere nao pode ser `/` nem `\`, e o resto nao tem espacos nem barras
// invertidas. O limite de 300 caracteres e' o das rotas da app.
const NAV_PATH_RE = /^\/(?![/\\])[^\s\\]{0,300}$/;
function navPathValido(path) {
  return typeof path === "string" && NAV_PATH_RE.test(path);
}

const MAX_MEMBERS_PER_ROOM = 20; // membros por sala
const MAX_DATA_BYTES = 2 * 1024; // 2 KB de payload por evento

// Codigo de sala: 6-12 caracteres alfanumericos maiusculos.
const ROOM_CODE_RE = /^[A-Z0-9]{6,12}$/;

// Tipos de evento permitidos (lista fechada: so o que e necessario).
// **Tem de ter TODOS os `kind` que o cliente envia** (`send("…")` em
// WatchPartyContext, useVideoSync, useWatchPartySync e useEmbedSync). Faltavam
// `playback`, `session` e `sync-request`: o servidor respondia 400 "Evento nao
// permitido." (o cliente engolia o erro) e o play/pausa/seek do host e a troca
// de episodio nunca chegavam aos outros membros.
const KIND_ALLOWED = new Set([
  "nav",          // navegar para outro episodio/filme
  "playback",     // play/pause/seek com o tempo (host -> convidados)
  "session",      // temporada/episodio/separador/fonte (host -> convidados)
  "sync-request", // quem entra pede o estado atual ao host
  "hello",        // membro novo entrou (host reenvia rota e sessao)
  "members",      // lista de membros (servidor -> cliente)
  "event",        // evento generico (compatibilidade e testes)
]);

// `playback`: acao fechada e tempo em segundos (numero finito >= 0, ou nulo).
function playbackValido(data) {
  const acao = data?.action;
  const tempo = data?.time;
  if (acao !== "play" && acao !== "pause" && acao !== "seek") return false;
  return tempo == null || (typeof tempo === "number" && Number.isFinite(tempo) && tempo >= 0);
}

// `session`: temporada/episodio inteiros >= 0 (ou nulos); modo/fonte textos
// curtos. Recusa tipos estranhos de um payload de outro membro.
function sessionValido(data) {
  if (!data || typeof data !== "object") return false;
  const inteiroOuNulo = (v) => v == null || (Number.isInteger(v) && v >= 0);
  const textoOuNulo = (v) => v == null || (typeof v === "string" && v.length <= 60);
  return (
    inteiroOuNulo(data.season) &&
    inteiroOuNulo(data.episode) &&
    textoOuNulo(data.mode) &&
    textoOuNulo(data.provider)
  );
}

// Contagem de salas por IP (chave = ip do socket). Limpeza lazzy: quando uma
// sala fica vazia, removemos a contagem correspondente.
const roomsPerIp = new Map(); // ip -> Set<code>
function incRoomIp(ip, code) {
  let s = roomsPerIp.get(ip);
  if (!s) { s = new Set(); roomsPerIp.set(ip, s); }
  s.add(code);
}
function decRoomIp(ip, code) {
  const s = roomsPerIp.get(ip);
  if (!s) return;
  s.delete(code);
  if (s.size === 0) roomsPerIp.delete(ip);
}

// Salas em memoria: code (maiusculas) -> { members: Map<clientId, { nick, res, ip }>, ip, host: clientId }
// O `host` e' o clientId de quem manda na sala (o primeiro a entrar). Quando
// ele sai ou perde a ligacao, o membro mais antigo que fica herda o papel.
const rooms = new Map();

function membersList(room) {
  // `host` vai marcado em cada membro, mas o id do cliente NAO sai daqui: o
  // id e' a chave da ligacao e um membro nao o pode usar para se passar por
  // outro. Cada cliente sabe se e' host pelo `youAreHost` do seu proprio
  // `members` (ver `membersPayload`).
  return [...room.members.entries()].map(([id, m]) => ({
    nick: m.nick,
    host: id === room.host,
  }));
}

function membersPayload(room, forClient) {
  // A lista e' a mesma para todos, mas o `youAreHost` e' o de cada um. E' o
  // que faz o papel mudar de maos sem expor ids de cliente.
  return { type: "members", members: membersList(room), youAreHost: forClient === room.host };
}

function sseEvent(payload) {
  return `data: ${JSON.stringify(payload)}\n\n`;
}

function broadcast(room, payload, exceptId) {
  for (const [id, m] of room.members) {
    if (id === exceptId) continue;
    try {
      m.res.write(sseEvent(payload));
    } catch {
      // cliente desapareceu; o 'close' do stream trata da limpeza
    }
  }
}

function announceMembers(room, exceptId) {
  // Um a um: cada cliente recebe o seu proprio `youAreHost` (o `broadcast`
  // mandava o mesmo payload a todos e nao servia para isto).
  for (const [id, m] of room.members) {
    if (id === exceptId) continue;
    try {
      m.res.write(sseEvent(membersPayload(room, id)));
    } catch {
      // cliente desapareceu; o 'close' do stream trata da limpeza
    }
  }
}

// ---------------------------------------------------------------------------
// Middleware de autenticacao para /wp/send (Bearer). O SSE (/wp/stream) aceita
// Bearer (o cliente usa fetch com streaming) e, por compatibilidade com
// scripts/clientes antigos, ?token= na query.
// ---------------------------------------------------------------------------
function authBearer(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Login necessario." });
  // requireAuth ja faz a validacao completa do token; reusamos a logica.
  return requireAuth(req, res, next);
}

// Publica um evento da sala para todos (menos o autor). Ex.: nav, playback,
// hello, sync-request.
//
// **E' membro da sala?** Antes nao se verificava nada: qualquer pessoa com login
// publicava em qualquer sala que existisse, com o `from` que lhe apetecesse
// (medido: um utilizador que nunca entrou na sala mandou eventos e os outros
// membros receberam). Agora `from` serve so para identificar a ligacao, e essa
// ligacao tem de pertencer a `req.user.id`.
//
// `rateLimiter(60, 10s)`: antes nao havia limite nenhum nesta rota, e cada
// pedido e'ecoado por todos os outros membros.
router.post("/wp/send", authBearer, rateLimiter(60, 10_000), (req, res) => {
  const { room, from, kind, data } = req.body || {};
  const code = String(room || "").toUpperCase();
  if (!code || !ROOM_CODE_RE.test(code)) {
    return res.status(400).json({ error: "Codigo de sala invalido (6-12 A-Z0-9)." });
  }
  if (!kind || !KIND_ALLOWED.has(kind)) {
    return res.status(400).json({ error: "Evento nao permitido." });
  }
  // **Mede-se o object'serializado, nao `String(data)`.** O cliente envia sempre
  // objectos (`{path}`), e `String({...})` da "[object Object]" — 15 bytes, sem
  // dependencia do tamanho real. O limite de 2 KB nunca disparava: medido, um
  // `data: {x: "a".repeat(5000)}` passava com 200.
  let dataStr;
  try {
    dataStr = JSON.stringify(data ?? "");
  } catch {
    return res.status(400).json({ error: "Payload invalido." });
  }
  if (Buffer.byteLength(dataStr) > MAX_DATA_BYTES) {
    return res.status(400).json({ error: "Payload demasiado grande (max 2 KB)." });
  }
  const r = rooms.get(code);
  if (!r) return res.status(404).json({ error: "Sala nao encontrada." });

  // So' uma navegacao interna e' aceite. Aplicado AQUI para ninguem gravar um
  // evento nao aceite; o cliente repete a regra antes do `navigate`, porque o
  // react-router instalado (6.30.4) esta' na versao vulneravel e nao ha
  // versao corrigida dentro da major 6 (ver AGENTS.md).
  if (kind === "nav" && !navPathValido(data?.path)) {
    return res.status(400).json({ error: "Caminho de navegacao invalido." });
  }
  if (kind === "playback" && !playbackValido(data)) {
    return res.status(400).json({ error: "Payload invalido." });
  }
  if (kind === "session" && !sessionValido(data)) {
    return res.status(400).json({ error: "Payload invalido." });
  }

  const cliente = String(from || "");
  const membro = r.members.get(cliente);
  if (!membro || membro.userId !== req.user.id) {
    return res.status(403).json({ error: "Nao es' membro desta sala." });
  }

  broadcast(r, { type: "event", kind, data, from: cliente }, cliente);
  res.json({ ok: true });
});

// Stream SSE: enquanto o cliente estiver ligado, esta na sala. A ligacao em si
// e a presenca (fechar o stream = sair da sala e atualiza a lista dos outros).
// Limite de ligacoes NOVAS ao stream por IP: o SSE em si fica aberto (o limite
// conta so' a abertura, nao fecha a sessao nem impede o reconnect normal).
router.get("/wp/stream", rateLimiter(60, 60_000), (req, res, _next) => {
  // O cliente manda `Authorization: Bearer` (fetch com streaming), por isso o
  // token da sessao nao aparece num URL. `?token=` continua aceite para
  // compatibilidade com clientes antigos e testes.
  const header = req.headers.authorization || "";
  const noHeader = header.startsWith("Bearer ") ? header.slice(7) : null;
  const token = noHeader || req.query.token;
  if (!token) return res.status(401).json({ error: "Login necessario." });
  // Injetamos o token no header Authorization para o requireAuth validar.
  req.headers.authorization = `Bearer ${token}`;
  return requireAuth(req, res, () => {
    const code = String(req.query.room || "").toUpperCase();
    const client = String(req.query.client || "").slice(0, 100);
    const nick = String(req.query.nick || "?").slice(0, 40);
    const ip = req.ip || req.socket?.remoteAddress || "desconhecido";
    if (!code || !client) return res.status(400).json({ error: "room e client sao obrigatorios." });
    if (!ROOM_CODE_RE.test(code)) {
      return res.status(400).json({ error: "Codigo de sala invalido (6-12 A-Z0-9)." }); }

    // Limite de salas globais.
    let room = rooms.get(code);
    if (!room) {
      if (rooms.size >= MAX_ROOMS_GLOBAL) {
        return res.status(429).json({ error: "Limite de salas atingido. Tenta mais tarde." }); }
      // Limite de salas por IP.
      const ipRooms = roomsPerIp.get(ip);
      if (ipRooms && ipRooms.size >= MAX_ROOMS_PER_IP && !ipRooms.has(code)) {
        return res.status(429).json({ error: "Limite de salas por IP atingido." }); }
      // Quem cria a sala (o primeiro a entrar) e' o host.
      room = { members: new Map(), ip, host: client };
      rooms.set(code, room);
      incRoomIp(ip, code);
    } else if (room.ip !== ip) {
      // Uma sala ja existe com outro IP: nao deixamos este IP criar outra sala
      // com o mesmo codigo, mas pode entrar se houver vaga. (o codigo ja existe)
    }

    if (room.members.size >= MAX_MEMBERS_PER_ROOM && !room.members.has(client)) {
      return res.status(429).json({ error: "Sala cheia (maximo 20 membros)." }); }

    res.set({
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders?.();
    res.write(": connected\n\n");

    // **`userId` guardado no membro.** E' o que permite ao `/wp/send` recusar quem
// nao esta na sala: sem isto, `from` era uma ligacao e nada ligava essa
// ligacao a uma conta.
const member = { nick, res, ip, userId: req.user.id };
    room.members.set(client, member); // reconnect do EventSource: substitui a ligacao

    // Snapshot para o proprio + lista atualizada para os outros.
    res.write(sseEvent(membersPayload(room, client)));
    announceMembers(room, client);

    // Heartbeat: proxies podem cortar streams com longas pausas (Render/dev).
    const ping = setInterval(() => {
      try {
        res.write(": ping\n\n");
      } catch {
        clearInterval(ping);
      }
    }, 20000);

    const cleanup = () => {
      clearInterval(ping);
      if (room.members.get(client)?.res === res) {
        room.members.delete(client);
        if (room.members.size === 0) {
          rooms.delete(code);
          // **`room.ip`, nunca o `ip` desta ligacao.** A sala foi registada em
          // `roomsPerIp` com o IP de quem a CRIOU (linha do `incRoomIp`), e nao
          // com o de quem entrou depois. Ao esvaziar usava-se o IP de quem
          // saisse por ultimo: se nao fosse o criador, o registo do criador
          // nunca saia do mapa e, ao fim de 10 salas assim, esse IP levava
          // "Limite de salas por IP" **ate' o servidor reiniciar**. Nao ha
          // varrimento nenhum que reconcilie o `roomsPerIp` com o `rooms`.
          decRoomIp(room.ip, code);
        } else {
          // **O host saiu ou perdeu a ligacao:** o membro mais antigo que fica
          // (a ordem do Map e' a ordem de entrada; um reconnect com o mesmo
          // client nao muda a posicao) herda o papel. O `members` seguinte
          // leva o novo `youAreHost` e os clientes trocam de papel sozinhos.
          if (room.host === client) {
            room.host = room.members.keys().next().value;
          }
          announceMembers(room, client);
        }
      }
    };
    req.on("close", cleanup);
    res.on("close", cleanup);
  });
});

export { router as watchPartyRouter };
