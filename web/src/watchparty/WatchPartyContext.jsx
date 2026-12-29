import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useT } from "../i18n/I18nContext.jsx";
import { api, tokenStore } from "../api/client.js";

const WatchPartyContext = createContext(null);

// Codigo de sala curto e legivel (sem caracteres ambiguos): 8 caracteres
// alfanumericos maiusculos, gerado com crypto (nao Math.random, que e adivinhavel).
function makeCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const buf = new Uint8Array(8);
  crypto.getRandomValues(buf);
  let s = "";
  for (let i = 0; i < 8; i++) s += abc[buf[i] % abc.length];
  return s;
}

// Codigo de sala valido: 6-12 A-Z0-9.
const ROOM_CODE_RE = /^[A-Z0-9]{6,12}$/;

// Mesma base de URL da API (runtime-config.json / same-origin).
const API_ORIGIN = (typeof window !== "undefined" && window.MEIDA_API_BASE) || "";
function fullUrl(path) {
  return API_ORIGIN ? `${API_ORIGIN}${path}` : `${window.location.origin}${path}`;
}

// Token de login (mesmo usado nas demais rotas da API).
const authToken = () => tokenStore.get();

// Caminho de navegacao remota: so interno e relativo a raiz.
//
// **O `\\` e' o que interessa** (CVE-2025-68470 / GHSA-wrjc-x8rr-h8h6): um
// caminho com barra invertida e' tratado pelo browser como barra normal, e
// `navigate()` leva-o ao sitio externo. O mesmo com `//host`, que o browser le
// como protocolo-relativo. Um membro da sala nao devia poder redireccionar o
// browser de toda a gente.
//
// O servidor aplica a mesma regra (e e' ele que recusa o evento), mas nao
// dependemos disso: o react-router instalado e' a versao vulneravel e nao ha
// versao corrigida dentro da major 6.
const NAV_PATH_RE = /^\/(?![/\\])[^\s\\]{0,300}$/;
export function navPathValido(path) {
  return typeof path === "string" && NAV_PATH_RE.test(path);
}

export function WatchPartyProvider({ children }) {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();

  const [room, setRoom] = useState(null); // codigo da sala (null = sem sala)
  const [nick, setNick] = useState("");
  const [members, setMembers] = useState([]); // [{nick, host}]
  const [isHost, setIsHost] = useState(false);
  const [error, setError] = useState(null);

  const ctrlRef = useRef(null); // controlador do stream da sala (abortar/reconectar)
  const openedRef = useRef(false); // a ligacao chegou a abrir?
  const idRef = useRef(Math.random().toString(36).slice(2)); // id deste cliente
  const roomRef = useRef(null); // codigo da sala sempre atualizado (para closures)
  const handlersRef = useRef(new Set()); // subscritores de eventos
  const suppressNavRef = useRef(false); // evita reenviar nav aplicada do remoto
  const pathRef = useRef(location.pathname + location.search);
  const hostRef = useRef(false); // se este cliente e o host (o servidor confirma em cada members)

  // Envia um evento para a sala (POST ao servidor, que difunde aos outros).
  const send = useCallback((kind, data) => {
    const code = roomRef.current;
    if (!code) return;
    // Passa pelo client (levar o token e a base certa) e engole o erro: a sala
    // pode fechar-se entre o envio e a resposta, e isso nao e' um erro do
    // utilizador.
    api.wpSend({ room: code, from: idRef.current, kind, data }).catch(() => {});
  }, []);

  // Subscreve eventos recebidos. Devolve funcao para cancelar.
  const subscribe = useCallback((handler) => {
    handlersRef.current.add(handler);
    return () => handlersRef.current.delete(handler);
  }, []);

  // Evento "real" vindo de outro cliente (via SSE).
  const handleRemote = useCallback(
    (payload) => {
      if (!payload || payload.from === idRef.current) return;
      // Navegacao: o contexto trata da rota; o resto vai aos subscritores.
      if (payload.kind === "nav") {
        const path = payload.data?.path;
        // **Validado antes do `navigate`.** O `path` vem de outro membro da
        // sala; sem este teste, `\\evil.com` e `//evil.com` tiravam o browser
        // de dentro da app (CVE-2025-68470, react-router 6.30.4).
        if (!navPathValido(path)) {
          // i18n — mensagem para quem develope, nao e' interface.
          console.warn("[watchparty] caminho de navegacao recusado:", path);
          return;
        }
        if (path !== pathRef.current) {
          suppressNavRef.current = true;
          navigate(path);
        }
        return;
      }
      if (payload.kind === "hello") {
        // Um membro novo entrou: o host reenvia a rota ONDE ESTA AGORA. O evento
        // segue tambem para os subscritores (sem `return`): o
        // `useWatchPartySync` responde com a sessao (temporada/episodio/fonte),
        // tambem so' o host. Antes ficava aqui e o convidado nao a recebia.
        if (hostRef.current) send("nav", { path: pathRef.current });
      }
      for (const h of handlersRef.current) h(payload);
    },
    [navigate, send]
  );

  // Cada mensagem do SSE.
  const handleStream = useCallback(
    (msg) => {
      if (msg.type === "members") {
        setMembers(msg.members || []);
        // O papel de host vem do servidor: e' o cliente que criou a sala ou o
        // membro mais antigo que fica quando o host sai (ou perde a ligacao).
        // Antes ficava so' em quem clicou "Criar sala": se esse fechasse a
        // aba, ninguem respondia a `sync-request` nem mandava a sessao.
        const souHost = Boolean(msg.youAreHost);
        const eraHost = hostRef.current;
        hostRef.current = souHost;
        setIsHost(souHost);
        if (eraHost && !souHost) {
          // A ligacao caiu e o servidor ja' promoveu outro: volta a pedir a
          // sessao e o estado ao novo host. O hello/sync-request do `abrir`
          // nao sairam, porque nessa altura ainda se julgava host.
          send("hello", {});
          send("sync-request", {});
        }
        return;
      }
      handleRemote(msg);
    },
    [handleRemote, send]
  );

  // Liga-se a uma sala (cria ou junta) via stream SSE com `fetch`. A presenca e
  // o proprio stream: fechar = sair. A reconexao (3 s) e' feita aqui, como o
  // EventSource fazia.
  //
  // **Nao se usa `EventSource`:** ele nao aceita cabecalhos e obrigava a passar
  // o token da sessao na query (`?token=`), onde fica nos logs do servidor, do
  // proxy e no historico. `fetch` com streaming leva `Authorization: Bearer`
  // como as outras rotas; o token nunca aparece num URL.
  const connect = useCallback(
    (code, nickname, host) => {
      setError(null);
      hostRef.current = host;
      roomRef.current = code;
      openedRef.current = false;

      ctrlRef.current?.parar?.();
      setRoom(code);
      setNick(nickname);
      setIsHost(host);
      setMembers([]);

      const token = authToken();
      const ctrl = new AbortController();
      const controlo = {
        timer: null,
        aviso: null,
        parar() {
          clearTimeout(this.timer);
          clearTimeout(this.aviso);
          ctrl.abort();
        },
      };
      ctrlRef.current = controlo;

      const url = fullUrl(
        `/api/wp/stream?room=${encodeURIComponent(code)}&client=${encodeURIComponent(idRef.current)}&nick=${encodeURIComponent(nickname)}`
      );

      // Le o SSE linha a linha: cada bloco termina em linha vazia (\n\n) e os
      // eventos vem em linhas `data: <json>`.
      const abrir = async () => {
        if (ctrl.signal.aborted) return;
        try {
          const r = await fetch(url, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            signal: ctrl.signal,
            cache: "no-store",
          });
          if (!r.ok || !r.body) throw new Error("stream");
          openedRef.current = true;
          // So' agora e' que o servidor registou esta ligacao como membro da
          // sala. O `hello` e o `sync-request` enviados antes de o stream abrir
          // levavam 403 (o erro era engolido) e o host nunca respondia com a
          // rota, a sessao nem o estado da reproducao. Repete-se em cada
          // (re)ligacao para recuperar o estado depois de uma queda.
          if (!hostRef.current) {
            send("hello", {});
            send("sync-request", {});
          }
          const leitor = r.body.getReader();
          const dec = new TextDecoder();
          let buffer = "";
          for (;;) {
            const { value, done } = await leitor.read();
            if (done) break;
            buffer += dec.decode(value, { stream: true });
            let pos;
            while ((pos = buffer.indexOf("\n\n")) >= 0) {
              const bloco = buffer.slice(0, pos);
              buffer = buffer.slice(pos + 2);
              for (const linha of bloco.split("\n")) {
                if (!linha.startsWith("data:")) continue;
                try {
                  handleStream(JSON.parse(linha.slice(5).trim()));
                } catch {
                  // mensagem malformada: ignora
                }
              }
            }
          }
        } catch {
          // caiu ou o servidor nao responde: tenta de novo abaixo
        }
        if (ctrl.signal.aborted) return;
        // Se nunca chegou a ligar (server em baixo), avisa uma vez.
        if (!openedRef.current && !controlo.aviso) {
          controlo.aviso = setTimeout(() => {
            if (!openedRef.current && !ctrl.signal.aborted) {
              setError(t("Sem ligação ao Watch Party."));
            }
          }, 4000);
        }
        controlo.timer = setTimeout(abrir, 3000);
      };
      abrir();
    },
    [handleStream, send, t]
  );

  const createRoom = useCallback(
    (nickname) => {
      const code = makeCode();
      connect(code, nickname || "Host", true);
      return code;
    },
    [connect]
  );

  const joinRoom = useCallback(
    (code, nickname) => {
      const normalized = String(code).toUpperCase().trim();
      if (!ROOM_CODE_RE.test(normalized)) {
        setError(t("Codigo de sala invalido (6-12 A-Z0-9)."));
        return null;
      }
      return connect(normalized, nickname || "Convidado", false);
    },
    [connect, t]
  );

  const leave = useCallback(() => {
    ctrlRef.current?.parar?.();
    ctrlRef.current = null;
    hostRef.current = false;
    roomRef.current = null;
    setRoom(null);
    setMembers([]);
    setIsHost(false);
    setNick("");
  }, []);

  // Propaga a navegacao local para a sala (a menos que tenha vindo do remoto).
  useEffect(() => {
    pathRef.current = location.pathname + location.search;
    if (!room) return;
    if (suppressNavRef.current) {
      suppressNavRef.current = false;
      return;
    }
    send("nav", { path: pathRef.current });
  }, [location.pathname, location.search, room, send]);

  // Limpeza ao desmontar.
  useEffect(() => () => leave(), [leave]);

  const value = {
    enabled: true, // agora usa o proprio servidor, sem Supabase
    active: Boolean(room),
    room,
    nick,
    members,
    isHost,
    error,
    createRoom,
    joinRoom,
    leave,
    send,
    subscribe,
  };

  return (
    <WatchPartyContext.Provider value={value}>
      {children}
    </WatchPartyContext.Provider>
  );
}

export function useWatchParty() {
  return useContext(WatchPartyContext);
}