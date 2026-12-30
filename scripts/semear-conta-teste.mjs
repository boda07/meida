// Semeia uma conta de teste numa base temporaria (ou no servidor de desenvolvimento).
//
// Cria um utilizador com:
//   - 4 titulos com nota >= 80 (filme, serie e anime) para a linha "Podias gostar";
//   - 3 titulos na watchlist (fora das notas);
//   - progresso "a ver" num filme e numa serie para o "Continua a ver";
//   - um avatar (emoji) para o cabecalho nao pedir /api/users/:id/avatar e levar 404.
//
// Uso:
//   node scripts/semear-conta-teste.mjs
//   node scripts/semear-conta-teste.mjs --base=http://127.0.0.1:5190
//   node scripts/semear-conta-teste.mjs --username=fumo --password=senha-fumo-123 --json
//
// Tambem e' importado por `scripts/testar-fumo-browser.mjs`:
//   const conta = await semearContaTeste({ base });
//
// O servidor tem de estar a correr (por omissao em http://127.0.0.1:5175).
import { randomBytes } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Titulos com nota alta (>= 80). Os generos sao os nomes pt-PT tal como a
// biblioteca os guarda; o servico de sugestoes traduz nomes -> ids.
export const TITULOS_COM_NOTA = [
  {
    tmdbId: 550,
    type: "movie",
    title: "Fight Club",
    year: 1999,
    score: 90,
    genres: ["Ação", "Ficção científica"],
  },
  {
    tmdbId: 27205,
    type: "movie",
    title: "Inception",
    year: 2010,
    score: 95,
    genres: ["Ação", "Ficção científica"],
  },
  {
    tmdbId: 1396,
    type: "tv",
    title: "Breaking Bad",
    year: 2008,
    score: 95,
    genres: ["Crime", "Drama"],
  },
  {
    tmdbId: 5114,
    type: "anime",
    title: "Fullmetal Alchemist: Brotherhood",
    year: 2009,
    score: 95,
    genres: ["Ação", "Aventura"],
  },
];

// Titulos so' na watchlist (nao contam para as notas altas).
export const WATCHLIST = [
  { tmdbId: 157336, type: "movie", title: "Interstellar", year: 2014 },
  { tmdbId: 1399, type: "tv", title: "Game of Thrones", year: 2011 },
  { tmdbId: 16498, type: "anime", title: "Attack on Titan", year: 2013 },
];

// Progresso "a ver": um filme e um episodio de serie, para o "Continua a ver".
export const PROGRESSO = [
  {
    type: "movie",
    tmdbId: 603,
    title: "Matrix",
    season: null,
    episode: null,
    position: 1200,
    duration: 8160,
  },
  {
    type: "tv",
    tmdbId: 1399,
    title: "Game of Thrones",
    season: 1,
    episode: 2,
    position: 600,
    duration: 3360,
  },
];

const PASSWORD_PADRAO = "senha-fumo-123";
const AVATAR_PADRAO = "emoji:🎬";
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

function normalizarBase(base) {
  return String(base || "http://127.0.0.1:5175").replace(/\/+$/, "");
}

async function pedir(base, caminho, { method = "GET", token, body, timeout = 20000 } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  const r = await fetch(base + caminho, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeout),
  });
  const texto = await r.text();
  let dados;
  try {
    dados = texto ? JSON.parse(texto) : null;
  } catch {
    dados = null;
  }
  return { ok: r.ok, status: r.status, dados, texto };
}

function falha(rotulo, r) {
  const detalhe = r.dados?.error || r.texto?.slice(0, 200) || "(sem corpo)";
  return new Error(`${rotulo} falhou (${r.status}): ${detalhe}`);
}

export async function semearContaTeste({
  base = "http://127.0.0.1:5175",
  username,
  password = PASSWORD_PADRAO,
  avatar = AVATAR_PADRAO,
} = {}) {
  base = normalizarBase(base);
  // `randomBytes` (e nao `Math.random`) para o nome de conta (CodeQL
  // js/insecure-randomness): 3 bytes = 6 caracteres hexadecimais.
  const utilizador = username || `fumo_${randomBytes(3).toString("hex")}`;
  if (!USERNAME_RE.test(utilizador)) {
    throw new Error(`username invalido: ${utilizador} (3-20 letras, numeros ou _)`);
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 72) {
    throw new Error("password tem de ter 8-72 caracteres");
  }

  // O servidor tem de estar a responder; sem isto o erro do fetch seria so' "fetch failed".
  let saude;
  try {
    saude = await pedir(base, "/api/health", { timeout: 5000 });
  } catch {
    throw new Error(`o servidor nao responde em ${base} (arranca \`npm run dev:server\`)`);
  }
  if (!saude.ok) throw falha("health", saude);

  // Registar; se a conta ja existir (409), entrar na mesma.
  const registo = await pedir(base, "/api/auth/register", {
    method: "POST",
    body: { username: utilizador, password },
  });
  if (!registo.ok && registo.status !== 409) throw falha("registo", registo);

  const entrada = await pedir(base, "/api/auth/login", {
    method: "POST",
    body: { username: utilizador, password },
  });
  if (!entrada.ok) throw falha("login", entrada);
  const token = entrada.dados?.token;
  if (!token) throw new Error("o login nao devolveu token");
  let user = entrada.dados?.user || null;

  // Avatar: evita o 404 de /api/users/:id/avatar quando a conta nao tem nenhum.
  if (avatar) {
    const perfil = await pedir(base, "/api/auth/profile", {
      method: "PATCH",
      token,
      body: { avatar },
    });
    if (!perfil.ok) throw falha("avatar", perfil);
    if (perfil.dados?.user) user = perfil.dados.user;
  }

  // Biblioteca: notas >= 80 (o servidor marca visto e tira da watchlist).
  for (const item of TITULOS_COM_NOTA) {
    const r = await pedir(base, "/api/library", {
      method: "POST",
      token,
      body: {
        tmdbId: item.tmdbId,
        type: item.type,
        title: item.title,
        year: item.year,
        score: item.score,
        genres: item.genres,
      },
    });
    if (!r.ok) throw falha(`guardar nota ${item.type}:${item.tmdbId}`, r);
  }

  // Watchlist (sem nota).
  for (const item of WATCHLIST) {
    const r = await pedir(base, "/api/library", {
      method: "POST",
      token,
      body: {
        tmdbId: item.tmdbId,
        type: item.type,
        title: item.title,
        year: item.year,
        watchlist: true,
      },
    });
    if (!r.ok) throw falha(`guardar watchlist ${item.type}:${item.tmdbId}`, r);
  }

  // Progresso "a ver": start + posicao (o start garante status "watching").
  const progresso = [];
  for (const item of PROGRESSO) {
    const inicio = await pedir(base, "/api/progress/start", {
      method: "POST",
      token,
      body: {
        type: item.type,
        tmdbId: item.tmdbId,
        title: item.title,
        season: item.season,
        episode: item.episode,
        provider: "Teste",
      },
    });
    if (!inicio.ok) throw falha(`progresso start ${item.type}:${item.tmdbId}`, inicio);

    const pos = await pedir(base, "/api/progress/position", {
      method: "POST",
      token,
      body: {
        type: item.type,
        tmdbId: item.tmdbId,
        position: item.position,
        duration: item.duration,
        season: item.season,
        episode: item.episode,
        provider: "Teste",
      },
    });
    if (!pos.ok) throw falha(`progresso posicao ${item.type}:${item.tmdbId}`, pos);
    progresso.push({
      type: item.type,
      tmdbId: item.tmdbId,
      title: item.title,
      season: item.season,
      episode: item.episode,
      position: item.position,
      duration: item.duration,
    });
  }

  return {
    base,
    username: utilizador,
    password,
    token,
    user,
    biblioteca: TITULOS_COM_NOTA.map((x) => ({ ...x })),
    watchlist: WATCHLIST.map((x) => ({ ...x })),
    progresso,
  };
}

function lerArg(nome, omissao) {
  const prefixo = `--${nome}=`;
  const achado = process.argv.slice(2).find((a) => a.startsWith(prefixo));
  return achado ? achado.slice(prefixo.length) : omissao;
}

const ePrincipal =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (ePrincipal) {
  (async () => {
    try {
      const base = normalizarBase(lerArg("base", process.env.MEIDA_TESTE_BASE || "http://127.0.0.1:5175"));
      const username = lerArg("username", undefined);
      const password = lerArg("password", PASSWORD_PADRAO);
      const conta = await semearContaTeste({ base, username, password });

      if (process.argv.includes("--json")) {
        // Sem a password no JSON impresso (CodeQL js/clear-text-logging).
        const { base, username, token, user, biblioteca, watchlist, progresso } = conta;
        console.log(
          JSON.stringify({ base, username, token, user, biblioteca, watchlist, progresso }, null, 2)
        );
      } else {
        console.log(`Conta de teste pronta em ${conta.base}`);
        console.log(`  utilizador: ${conta.username}`);
        // A password padrao de teste e' publica (senha-fumo-123); a escolhida
        // em --password nao se imprime. Ler `conta.password` para o log era o
        // alerta js/clear-text-logging.
        console.log(
          `  password:   ${password === PASSWORD_PADRAO ? "senha-fumo-123" : "(a indicada em --password)"}`
        );
        console.log(
          `  biblioteca: ${conta.biblioteca.length} titulos com nota >= 80, ${conta.watchlist.length} na watchlist`
        );
        console.log(
          `  progresso:  ${conta.progresso
            .map((p) => (p.episode != null ? `${p.title} S${p.season}E${p.episode}` : p.title))
            .join(", ")}`
        );
      }
      process.exitCode = 0;
    } catch (e) {
      console.error(`[semear-conta-teste] ${e?.message || e}`);
      process.exitCode = 1;
    }
  })();
}
