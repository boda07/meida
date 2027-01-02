// Watch Party: o limite de tamanho media "[object Object]", qualquer pessoa
// publicava em qualquer sala, e a navegacao remota ia parar a um sitio externo.
//
// Tudo medido contra o servidor real antes da correccao:
//   - `data: {x: "a".repeat(5000)}` -> 200 (o limite de 2 KB media 15 bytes)
//   - um utilizador que nunca entrou na sala -> 200
//   - `from` do cliente, sem verificacao -> aceite
//   - `\\evil.com`, `//evil.com` e `https://evil.com` -> todos 200
import path from "node:path";
import fs from "node:fs";
import { spawn } from "node:child_process";

const RAIZ = process.cwd();
const { portaTemporaria } = await import("./porta-livre.mjs");
const PORTA = await portaTemporaria();
const BASE = `http://127.0.0.1:${PORTA}`;
const SENHA = "senha-correta-123";

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra = "") {
  if (cond) { ok++; console.log("  OK    " + nome); }
  else { falhou++; console.log("  FALHA " + nome + (extra ? "  ->  " + extra : "")); }
}
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
console.log("");
console.log("  1) a regra do caminho, nos dois lados");
// O servidor tem a expressao em `routes/watchparty.js`; o cliente em
// `WatchPartyContext.jsx`. As duas tem de ser a MESMA.
const fonteServidor = fs.readFileSync(path.join(RAIZ, "server", "src", "routes", "watchparty.js"), "utf8");
const fonteCliente = fs.readFileSync(path.join(RAIZ, "web", "src", "watchparty", "WatchPartyContext.jsx"), "utf8");
const RE = /^\/(?![/\\])[^\s\\]{0,300}$/;
{
  const noServidor = /const NAV_PATH_RE = (\/.*\/);/.exec(fonteServidor);
  ok_("o servidor tem a regra", Boolean(noServidor));
  if (noServidor) {
    const r = eval(noServidor[1]);
    for (const [p, deve] of [
      ["/details/123?lang=pt", true], ["/", true], ["/ok", true],
      ["\\evil.com", false], ["//evil.com", false], ["https://evil.com", false],
      ["http://evil.com", false], ["/path com espaco", false], ["/path\\invertida", false],
      ["", false], ["/" + "a".repeat(300), true], ["/" + "a".repeat(301), false],
    ]) {
      ok_("servidor: " + JSON.stringify(p).slice(0, 30).padEnd(32) + (deve ? "aceita" : "recusa"), r.test(p) === deve);
    }
    ok_("e a do servidor e' identica a do teste", r.source === RE.source,
      "servidor " + r.source + " | teste " + RE.source);
  }
  const noCliente = /const NAV_PATH_RE = (\/.*\/);/.exec(fonteCliente);
  ok_("o cliente tem a regra", Boolean(noCliente));
  if (noCliente) ok_("e e' a mesma", noCliente[1] === (noServidor ? noServidor[1] : ""));
  ok_("o cliente valida ANTES do navigate",
    fonteCliente.includes("if (!navPathValido(path))") && /navigate\(path\)/.test(fonteCliente));
  // O token da sessao nao pode ir no URL do stream: o cliente usa fetch com
  // Authorization: Bearer (o EventSource nao aceitava cabecalhos).
  ok_("o cliente ja' nao usa EventSource", !/new EventSource/.test(fonteCliente));
  ok_("o cliente manda Authorization: Bearer no stream",
    /Authorization: `Bearer \$\{token\}`/.test(fonteCliente) && !/\?token=\//.test(fonteCliente));
  // Ordem: a validacao tem de estar ANTES da chamada.
  const iValida = fonteCliente.indexOf("if (!navPathValido(path))");
  const iNavega = fonteCliente.indexOf("navigate(path)", iValida);
  ok_("e a validacao aparece antes", iValida > -1 && iNavega > iValida, `valida@${iValida} navega@${iNavega}`);

  // Os `kind` que o cliente envia tem de estar TODOS na lista fechada do
  // servidor. Faltavam `playback`, `session` e `sync-request`: o play/pausa e a
  // troca de episodio levavam 400 ("Evento nao permitido."), que o cliente
  // engolia no `.catch(() => {})` — nunca chegavam aos outros membros.
  const bloco = /const KIND_ALLOWED = new Set\(\[([\s\S]*?)\]\)/.exec(fonteServidor);
  const permitidosServidor = new Set([...(bloco ? bloco[1] : "").matchAll(/"([a-z-]+)"/g)].map((m) => m[1]));
  const enviadosCliente = new Set();
  for (const f of [
    "web/src/watchparty/WatchPartyContext.jsx",
    "web/src/watchparty/useVideoSync.js",
    "web/src/details/useWatchPartySync.js",
    "web/src/components/useEmbedSync.js",
  ]) {
    const src = fs.readFileSync(path.join(RAIZ, f), "utf8");
    for (const m of src.matchAll(/\bsend\("([a-z-]+)"/g)) enviadosCliente.add(m[1]);
  }
  const kindsEmFalta = [...enviadosCliente].filter((k) => !permitidosServidor.has(k));
  ok_("o KIND_ALLOWED do servidor tem todos os kind que o cliente envia",
    kindsEmFalta.length === 0, "faltam: " + kindsEmFalta.join(", "));
  ok_("e o cliente usa playback, session e sync-request",
    ["playback", "session", "sync-request"].every((k) => enviadosCliente.has(k)), [...enviadosCliente].join(", "));

  // O `hello` e o `sync-request` iniciais saiam ANTES de o stream abrir (o
  // servidor ainda nao tinha o membro: 403 engolido) e o `hello` morria no
  // contexto, sem chegar ao `useWatchPartySync` (a sessao nunca era enviada).
  ok_("o envio só é possível depois da confirmação de presença",
    /if \(!code \|\| !openedRef\.current\) return;/.test(fonteCliente) &&
    /if \(msg\.type === "members"\)[\s\S]{0,800}openedRef\.current = true;[\s\S]{0,150}if \(primeiraLista && souHost\) send\("nav"/.test(fonteCliente) &&
    !/if \(!r\.ok[^\n]*\n\s*openedRef\.current = true/.test(fonteCliente));
  ok_("o hello segue para os subscritores (a sessao e' enviada em resposta)",
    /if \(payload\.kind === "hello"\) \{[\s\S]{0,600}if \(hostRef\.current\) send\("nav", \{ path: pathRef\.current \}\);\s*\}\s*for \(const h of handlersRef\.current\) h\(payload\);/.test(fonteCliente));

  // O host e' a referencia da reproducao e da sessao.
  const fonteVideo = fs.readFileSync(path.join(RAIZ, "web", "src", "watchparty", "useVideoSync.js"), "utf8");
  const fonteSessao = fs.readFileSync(path.join(RAIZ, "web", "src", "details", "useWatchPartySync.js"), "utf8");
  ok_("useVideoSync: so' o host envia playback; o convidado pede sync-request",
    /if \(isHost\) \{\s*\/\/ O host e' a referencia da sala: o que ele faz vai para todos\.\s*send\("playback", \{ action, time: video\.currentTime \}\);\s*\} else \{[\s\S]{0,200}send\("sync-request", \{\}\);/.test(fonteVideo) &&
      /if \(isHost\) return;\s*const \{ action, time \} = payload\.data \|\| \{\};/.test(fonteVideo));
  ok_("useVideoSync: so' o host responde a sync-request",
    /if \(payload\.kind === "sync-request"\) \{\s*\/\/ So' o host responde com o estado atual: e' a referencia da sala\.\s*if \(!isHost\) return;/.test(fonteVideo));
  ok_("useWatchPartySync: so' o host envia session",
    /if \(p\.kind === "hello"\) \{\s*\/\/ Membro novo entrou: o host manda a sessao onde esta agora\.\s*if \(host\) party\.send\("session"/.test(fonteSessao) &&
      /if \(!party\?\.active \|\| !isHost\) return;/.test(fonteSessao) &&
      /if \(p\.kind !== "session"\) return;\s*\/\/ O host nao obedece a sessao de um convidado\.\s*if \(host\) return;/.test(fonteSessao));

  // Quando o host sai ou perde a ligacao, o papel passa ao membro mais antigo
  // que fica. O servidor e' quem sabe quem e' o host: manda `youAreHost` a cada
  // cliente (diferente por destinatario) e marca `host` em cada membro, sem
  // expor ids de cliente (o id e' a chave da ligacao).
  const fonteEmbed = fs.readFileSync(path.join(RAIZ, "web", "src", "components", "useEmbedSync.js"), "utf8");
  const fontePainel = fs.readFileSync(path.join(RAIZ, "web", "src", "components", "WatchPartyPainel.jsx"), "utf8");
  ok_("o servidor guarda o host e promove o membro mais antigo que fica",
    /room = \{ members: new Map\(\), ip, host: client \}/.test(fonteServidor) &&
      /function membersList\(room\) \{[\s\S]{0,500}return \[\.\.\.room\.members\.entries\(\)\]\.map\(\(\[id, m\]\) => \(\{\s*nick: m\.nick,\s*host: id === room\.host,\s*\}\)\);/.test(fonteServidor) &&
      !/nick: m\.nick,\s*client\b/.test(fonteServidor) &&
      /type: "members", members: membersList\(room\), youAreHost: forClient === room\.host/.test(fonteServidor) &&
      /if \(room\.host === client\) \{\s*room\.host = room\.members\.keys\(\)\.next\(\)\.value;\s*\}/.test(fonteServidor));
  ok_("o cliente aceita o papel de host que o servidor manda",
    /if \(msg\.type === "members"\) \{[\s\S]{0,500}const souHost = Boolean\(msg\.youAreHost\);\s*const eraHost = hostRef\.current;\s*hostRef\.current = souHost;\s*setIsHost\(souHost\);/.test(fonteCliente));
  ok_("quem perdeu o papel de host pede a sessao e o estado ao novo host",
    /if \(!souHost && \(primeiraLista \|\| eraHost\)\) \{[\s\S]{0,400}send\("hello", \{\}\);\s*send\("sync-request", \{\}\);/.test(fonteCliente));
  ok_("o novo host publica o estado atual (video e VidRift)",
    /if \(isHost && video\.readyState >= 1\) \{\s*send\("playback"/.test(fonteVideo) &&
      /if \(partyIsHost && tempoRef\.current != null && typeof pausadoRef\.current === "boolean"\) \{\s*send\("playback"/.test(fonteEmbed));
  ok_("o painel marca quem e' o host", /m\.host \?/.test(fontePainel) && /\{t\("host"\)\}/.test(fontePainel));
}

// ---------------------------------------------------------------------------
const dbDir = fs.mkdtempSync(path.join(process.env.TEMP, "meida-test-wp-"));
const filho = spawn(process.execPath, [path.join(RAIZ, "server", "src", "index.js")], {
  cwd: RAIZ,
  env: { ...process.env, PORT: String(PORTA), DB_DIR: dbDir, HOST: "127.0.0.1", JWT_SECRET: "t-wp" },
  stdio: ["ignore", "pipe", "pipe"],
});
let saida = "";
filho.stdout.on("data", (d) => (saida += d));
filho.stderr.on("data", (d) => (saida += d));

const pedir = (caminho, opcoes = {}) => fetch(BASE + caminho, { signal: AbortSignal.timeout(8000), ...opcoes });
async function utilizador(nome) {
  const u = nome + "_" + Math.random().toString(36).slice(2, 6) + "_u";
  await pedir("/api/auth/register", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: u, password: SENHA }),
  });
  const r = await pedir("/api/auth/login", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: u, password: SENHA }),
  });
  const j = await r.json();
  return { nome: u, id: j.user.id, token: j.token };
}

// Le do stream ate' chegar um evento que satisfaca o predicado (ignora
// `members`, pings e eventos antigos que ainda estejam no buffer).
function esperarEvento(leitor, predicado, ms = 3000) {
  const dec = new TextDecoder();
  return new Promise((resolve) => {
    let buf = "";
    let feito = false;
    const fim = setTimeout(() => {
      if (feito) return;
      feito = true;
      resolve(null);
    }, ms);
    (async () => {
      for (;;) {
        const { value, done } = await leitor.read().catch(() => ({ done: true }));
        if (feito || done) break;
        buf += dec.decode(value, { stream: true });
        let pos;
        while ((pos = buf.indexOf("\n\n")) >= 0) {
          const bloco = buf.slice(0, pos);
          buf = buf.slice(pos + 2);
          for (const linha of bloco.split("\n")) {
            if (!linha.startsWith("data:")) continue;
            try {
              const msg = JSON.parse(linha.slice(5).trim());
              if (predicado(msg)) {
                feito = true;
                clearTimeout(fim);
                resolve(msg);
                return;
              }
            } catch {
              // mensagem malformada: ignora
            }
          }
        }
      }
      if (!feito) {
        feito = true;
        clearTimeout(fim);
        resolve(null);
      }
    })();
  });
}

try {
  let pronto = false;
  for (let i = 0; i < 120 && !pronto; i++) {
    try { const r = await fetch(`${BASE}/api/health`, { signal: AbortSignal.timeout(3000) }); if (r.ok) pronto = true; }
    catch { await dormir(150); }
  }
  ok_("o servidor arrancou", pronto, saida.slice(-400));

  if (pronto) {
    const ana = await utilizador("ana");
    const bruno = await utilizador("bruno");
    const sala = "ABCDEF";

    // A Ana entra de facto na sala (o EventSource cria-a).
    const ctrl = new AbortController();
    const stream = await fetch(`${BASE}/api/wp/stream?room=${sala}&client=c1&nick=Ana&token=${ana.token}`, { signal: ctrl.signal });
    const leitor = stream.body.getReader();
    await dormir(400);
    await leitor.read(); // o snapshot conta como a ligacao estar viva

    // O stream tambem aceita `Authorization: Bearer` (o cliente novo manda o
    // token no cabecalho, nunca na query). Numa sala propria para nao mexer na
    // contagem de membros da sala dos outros testes.
    const ctrlBearer = new AbortController();
    const streamBearer = await fetch(`${BASE}/api/wp/stream?room=BEARER&client=cb&nick=Bea`, {
      headers: { authorization: "Bearer " + ana.token },
      signal: ctrlBearer.signal,
    });
    ok_("o stream aceita Authorization: Bearer (sem token no URL)", streamBearer.status === 200, "status " + streamBearer.status);
    if (streamBearer.ok) {
      const lb = streamBearer.body.getReader();
      await lb.read();
    }
    ctrlBearer.abort();
    await dormir(150);

    const enviar = (u, corpo) =>
      pedir("/api/wp/send", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + u.token },
        body: JSON.stringify(corpo),
      });

    console.log("");
    console.log("  2) o limite de tamanho mede o payload a serio");
    const grande = await enviar(ana, { room: sala, from: "c1", kind: "event", data: { x: "a".repeat(5000) } });
    ok_("data: {x: 'a'.repeat(5000)} -> 400", grande.status === 400, "status " + grande.status);
    // O corpo le-se UMA vez: `Response.text()` duas vezes da "Body has already
    // been read" (foi o que rebentou a primeira versao deste teste).
    const corpoGrande = await grande.text();
    ok_("  e a mensagem e' a do limite", /max 2 KB/.test(corpoGrande), corpoGrande.slice(0, 70));
    const dentro = await enviar(ana, { room: sala, from: "c1", kind: "event", data: { texto: "a".repeat(1500) } });
    ok_("um payload de 1,5 KB passa", dentro.status === 200, "status " + dentro.status);
    // E um que passa em JSON mas nao em String().
    const quase = await enviar(ana, { room: sala, from: "c1", kind: "event", data: { y: "b".repeat(2100) } });
    ok_("2,1 KB (que em String() seria quase nada) -> 400", quase.status === 400, "status " + quase.status);

    console.log("");
    console.log("  3) so membros publicam, e o `from` e' do servidor");
    const intruso = await enviar(bruno, { room: sala, from: "c9", kind: "nav", data: { path: "/x" } });
    ok_("Bruno (nunca entrou) -> 403", intruso.status === 403, "status " + intruso.status);
    const corpoIntruso = await intruso.text();
    ok_("  e a mensagem diz o porque", /membro/.test(corpoIntruso), corpoIntruso.slice(0, 70));
    const spoof = await enviar(ana, { room: sala, from: "c9-indoutro", kind: "event", data: { texto: "oi" } });
    ok_("Ana com um `from` que nao existe -> 403", spoof.status === 403, "status " + spoof.status);

    // **O caso que distingue "ligacao desconhecida" de "ligacao de outro
    // membro":** o Bruno entra mesmo na sala (com o client `c2`). Agora o
    // `from: "c2"` EXISTE, so' que pertence a outra conta — e so o userId
    // apanha. Sem esta verificacao a mutacao M3 passava a batota toda.
    const ctrlBruno = new AbortController();
    const streamBruno = await fetch(`${BASE}/api/wp/stream?room=${sala}&client=c2&nick=Bruno&token=${bruno.token}`, { signal: ctrlBruno.signal });
    const leitorBruno = streamBruno.body.getReader();
    await dormir(400);
    await leitorBruno.read();

    const fingindo = await enviar(ana, { room: sala, from: "c2", kind: "event", data: { texto: "fingindo ser o Bruno" } });
    ok_("Ana com o `from` de OUTRO MEMBRO (que existe) -> 403", fingindo.status === 403, "status " + fingindo.status);
    const proprio = await enviar(bruno, { room: sala, from: "c2", kind: "event", data: { texto: "sou eu" } });
    ok_("e o proprio Bruno com esse `from` -> 200", proprio.status === 200, "status " + proprio.status);

    const legitimo = await enviar(ana, { room: sala, from: "c1", kind: "event", data: { texto: "oi" } });
    ok_("Ana com o `from` dela -> 200", legitimo.status === 200, "status " + legitimo.status);

    console.log("");
    console.log("  4) o servidor recusa caminhos perigosos");
    for (const [p, esperado] of [
      ["/details/1", 200], ["/ok", 200],
      ["\\evil.com", 400], ["//evil.com", 400], ["https://evil.com", 400],
      ["/com espaco", 400], ["/com\\barra", 400], ["/" + "a".repeat(400), 400],
    ]) {
      const r = await enviar(ana, { room: sala, from: "c1", kind: "nav", data: { path: p } });
      ok_("nav " + JSON.stringify(p).slice(0, 26).padEnd(28) + "-> " + esperado, r.status === esperado, "status " + r.status);
    }

    console.log("");
    console.log("  5) reproducao e sessao chegam aos outros membros");
    {
      // O cliente envia sempre `playback`, `session` e `sync-request`; o host
      // manda play/pausa/seek e o convidado que entra pede o estado atual.
      let recebidos = 0;
      for (const data of [
        { action: "play", time: 42.5 },
        { action: "pause", time: 55 },
        { action: "seek", time: 80.2 },
      ]) {
        const r = await enviar(ana, { room: sala, from: "c1", kind: "playback", data });
        const eco = r.status === 200
          ? await esperarEvento(leitorBruno, (m) => m.type === "event" && m.kind === "playback" && m.data?.action === data.action)
          : null;
        if (r.status === 200 && eco && eco.from === "c1" && Math.abs(eco.data.time - data.time) < 0.001) recebidos++;
        ok_("playback " + data.action + "(" + data.time + ") -> 200 e chega ao Bruno",
          r.status === 200 && Boolean(eco), "status " + r.status + (eco ? "" : " sem eco"));
      }
      ok_("os 3 comandos de reproducao chegaram inteiros", recebidos === 3, recebidos + "/3");

      const sessao = { season: 2, episode: 5, mode: "torrents", provider: "vidrift" };
      const rSessao = await enviar(ana, { room: sala, from: "c1", kind: "session", data: sessao });
      const ecoSessao = rSessao.status === 200
        ? await esperarEvento(leitorBruno, (m) => m.type === "event" && m.kind === "session")
        : null;
      ok_("session -> 200 e chega ao Bruno",
        rSessao.status === 200 && ecoSessao?.data?.episode === 5 && ecoSessao?.data?.provider === "vidrift",
        "status " + rSessao.status + (ecoSessao ? "" : " sem eco"));

      const rSync = await enviar(ana, { room: sala, from: "c1", kind: "sync-request", data: {} });
      const ecoSync = rSync.status === 200
        ? await esperarEvento(leitorBruno, (m) => m.type === "event" && m.kind === "sync-request")
        : null;
      ok_("sync-request -> 200 e chega ao Bruno", rSync.status === 200 && Boolean(ecoSync), "status " + rSync.status);

      // Payloads estranhos nestes dois kinds ficam a porta (nao ha' eco).
      for (const [kind, data, nome] of [
        ["playback", { action: "executar", time: 1 }, "playback com acao desconhecida"],
        ["playback", { action: "play", time: "1; DROP" }, "playback com tempo em texto"],
        ["playback", { action: "seek", time: -5 }, "playback com tempo negativo"],
        ["session", { season: "1", episode: 1 }, "session com temporada em texto"],
        ["session", { season: 1, episode: 1, mode: "x".repeat(100) }, "session com modo enorme"],
      ]) {
        const r = await enviar(ana, { room: sala, from: "c1", kind, data });
        ok_(nome + " -> 400", r.status === 400, "status " + r.status);
      }
    }

    console.log("");
    console.log("  6) quando o host sai, o membro mais antigo herda o papel");
    {
      const carla = await utilizador("carla");
      const salaH = "HOSTHP";
      const abrirSala = async (u, client, nick) => {
        const c = new AbortController();
        const r = await fetch(`${BASE}/api/wp/stream?room=${salaH}&client=${client}&nick=${nick}&token=${u.token}`, { signal: c.signal });
        const leitorH = r.body.getReader();
        const snap = await esperarEvento(leitorH, (m) => m.type === "members");
        return { c, leitor: leitorH, snap };
      };

      const anaH = await abrirSala(ana, "h1", "Ana");
      ok_("quem cria a sala fica host (youAreHost)",
        anaH.snap?.youAreHost === true && anaH.snap?.members?.[0]?.host === true,
        JSON.stringify(anaH.snap));
      ok_("a lista nao expoe ids de cliente",
        !JSON.stringify(anaH.snap?.members || []).includes("\"client\""));

      const brunoH = await abrirSala(bruno, "h2", "Bruno");
      ok_("o membro que entra nao e' host", brunoH.snap?.youAreHost === false);
      ok_("  e ve a Ana como host", brunoH.snap?.members?.find((m) => m.nick === "Ana")?.host === true);
      const anaVe2 = await esperarEvento(anaH.leitor, (m) => m.type === "members" && m.members.length === 2);
      ok_("a Ana ve o Bruno entrar e continua host", anaVe2?.youAreHost === true);

      const carlaH = await abrirSala(carla, "h3", "Carla");
      ok_("a Carla entra como convidada",
        carlaH.snap?.youAreHost === false && carlaH.snap?.members?.length === 3);
      // Consumir o members da entrada da Carla nos outros dois leitores.
      await esperarEvento(anaH.leitor, (m) => m.type === "members" && m.members.length === 3);
      await esperarEvento(brunoH.leitor, (m) => m.type === "members" && m.members.length === 3);

      // O host fecha a aba / perde a ligacao: o Bruno (entrou antes da Carla) herda.
      anaH.c.abort();
      const promoBruno = await esperarEvento(brunoH.leitor, (m) => m.type === "members" && m.youAreHost === true);
      ok_("o Bruno (mais antigo) passa a host quando a Ana sai",
        promoBruno?.youAreHost === true && promoBruno?.members?.find((m) => m.nick === "Bruno")?.host === true,
        JSON.stringify(promoBruno));
      const promoCarla = await esperarEvento(carlaH.leitor, (m) => m.type === "members" && m.members.length === 2);
      ok_("a Carla continua convidada e ve o Bruno como host",
        promoCarla?.youAreHost === false &&
          promoCarla?.members?.find((m) => m.nick === "Bruno")?.host === true &&
          promoCarla?.members?.find((m) => m.nick === "Carla")?.host === false,
        JSON.stringify(promoCarla));

      // A antiga host volta com o mesmo cliente: ja' nao e' host.
      const anaVolta = await abrirSala(ana, "h1", "Ana");
      ok_("quando a antiga host volta, ja' nao e' host",
        anaVolta.snap?.youAreHost === false &&
          anaVolta.snap?.members?.find((m) => m.nick === "Bruno")?.host === true,
        JSON.stringify(anaVolta.snap));
      await esperarEvento(brunoH.leitor, (m) => m.type === "members" && m.members.length === 3);
      await esperarEvento(carlaH.leitor, (m) => m.type === "members" && m.members.length === 3);

      // O Bruno sai: a Carla (que entrou antes da Ana) herda.
      brunoH.c.abort();
      const carlaHost = await esperarEvento(carlaH.leitor, (m) => m.type === "members" && m.youAreHost === true);
      ok_("quando o Bruno sai, a Carla passa a host", carlaHost?.youAreHost === true);
      const anaVeCarla = await esperarEvento(anaVolta.leitor, (m) => m.type === "members" && m.members.length === 2);
      ok_("e a Ana, que voltou depois, nao passa a host",
        anaVeCarla?.youAreHost === false &&
          anaVeCarla?.members?.find((m) => m.nick === "Carla")?.host === true,
        JSON.stringify(anaVeCarla));

      // Sala vazia: o codigo e' libertado e quem entrar primeiro e' host.
      carlaH.c.abort();
      anaVolta.c.abort();
      await dormir(250);
      const renasce = await abrirSala(bruno, "h4", "Bruno");
      ok_("sala vazia: quem entra primeiro cria-a e e' host", renasce.snap?.youAreHost === true);
      renasce.c.abort();
      await dormir(150);
    }

    console.log("");
    console.log("  7) o /wp/send tem limite de pedidos");
    {
      let barrados = 0;
      for (let i = 0; i < 90; i++) {
        const r = await enviar(ana, { room: sala, from: "c1", kind: "event", data: { n: i } });
        if (r.status === 429) barrados++;
      }
      ok_("90 pedidos seguidos dao 429 (" + barrados + " barrados)", barrados > 0,
        "nenhum barrado — o limite nao esta' a funcionar");
      ok_("e o servidor continua vivo", (await pedir("/api/health")).ok === true);
    }

    ctrl.abort();
    ctrlBruno.abort();
  }
} finally {
  try { filho.kill(); } catch { /* ja parado */ }
  await Promise.race([new Promise((r) => filho.once("exit", r)), dormir(5000)]);
  try { filho.stdout.destroy(); filho.stderr.destroy(); filho.unref(); } catch { /* ja fechado */ }
  try { fs.rmSync(dbDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* ja foi */ }
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
