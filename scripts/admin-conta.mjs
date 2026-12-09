// Repor a password ou apagar uma conta no servidor partilhado.
//
// A MEIDA nao tem email. Sem esta ferramenta, uma password perdida era um
// bloqueio permanente e uma conta que sai nao tinha por onde sair.
//
//   ADMIN_TOKEN=... node scripts/admin-conta.mjs --server URL --user NOME --password NOVA
//   ADMIN_TOKEN=... node scripts/admin-conta.mjs --server URL --user NOME --delete
//
// O ADMIN_TOKEN tambem pode vir de --token; a password nova, de NOVA_PASSWORD.
// O servidor responde 404 quando o token esta errado (nao revela a rota).
import { argv, env, exit } from "node:process";

function uso() {
  console.log(`Uso:
  ADMIN_TOKEN=... node scripts/admin-conta.mjs --server URL --user NOME --password NOVA
  ADMIN_TOKEN=... node scripts/admin-conta.mjs --server URL --user NOME --delete

Opcoes:
  --server URL       endereco do MEIDA (ou MEIDA_SERVER)
  --user NOME        utilizador a repor ou apagar
  --password NOVA    password nova (ou NOVA_PASSWORD)
  --delete           apaga a conta (sem password)
  --token TOKEN      ADMIN_TOKEN (ou a variavel ADMIN_TOKEN)`);
}

function arg(nome) {
  const i = argv.indexOf(`--${nome}`);
  return i > 0 ? argv[i + 1] : null;
}

if (argv.includes("--help") || argv.includes("-h")) {
  uso();
  exit(0);
}

const servidor = String(arg("server") || env.MEIDA_SERVER || "").replace(/\/+$/, "");
const token = String(arg("token") || env.ADMIN_TOKEN || "");
const utilizador = String(arg("user") || "").trim();
const apagar = argv.includes("--delete");
const password = String(arg("password") || env.NOVA_PASSWORD || "");

if (!servidor || !token || !utilizador || (!apagar && !password)) {
  uso();
  exit(1);
}

const url = `${servidor}/api/admin/users/${encodeURIComponent(utilizador)}${
  apagar ? "" : "/password"
}`;

try {
  const res = await fetch(url, {
    method: apagar ? "DELETE" : "POST",
    headers: {
      "x-admin-token": token,
      ...(apagar ? {} : { "Content-Type": "application/json" }),
    },
    body: apagar ? undefined : JSON.stringify({ password }),
    signal: AbortSignal.timeout(20000),
  });
  const texto = await res.text();
  let corpo;
  try {
    corpo = JSON.parse(texto);
  } catch {
    corpo = texto;
  }
  console.log(res.status, typeof corpo === "string" ? corpo : JSON.stringify(corpo));
  if (!res.ok) exit(1);
} catch (err) {
  console.error("Falhou:", err && err.message ? err.message : err);
  exit(1);
}
