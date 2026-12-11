// Legendas trazidas pelo utilizador (SRT, VTT ou ASS).
//
// PORQUE EXISTE: o PT-PT do OpenSubtitles falha em muitos episodios. A pessoa
// pode ter o ficheiro certo no computador; sem isto, nao havia forma de o usar.
//
// O ficheiro fica NO DISPOSITIVO (IndexedDB), nao no servidor. Sao 2 MB por
// episodio e ninguem precisa de os guardar numa base partilhada; alem disso, a
// legenda e' do utilizador, nao da conta.
//
// A conversao para VTT e' pura e vive aqui: o `<track>` do browser so' aceita
// VTT, e um SRT/ASS desses sites vinha sem legendas nenhumas.
export const MAX_BYTES = 2 * 1024 * 1024;
export const MAX_POR_EPISODIO = 4;

const DB_NOME = "meida-legendas";
const LOJA = "ficheiros";
let dbPromessa = null;

/** Chave de um episodio. `season` nulo (anime/filme) conta como 0. */
export function chaveEpisodio(tipo, id, season, episode) {
  return `${tipo}:${id}:${season == null ? 0 : Number(season)}:${episode == null ? 0 : Number(episode)}`;
}

function abrir() {
  if (dbPromessa) return dbPromessa;
  dbPromessa = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      // i18n: erro interno, nunca aparece no ecra
      reject(new Error("sem IndexedDB"));
      return;
    }
    const pedido = indexedDB.open(DB_NOME, 1);
    pedido.onupgradeneeded = () => {
      const db = pedido.result;
      if (!db.objectStoreNames.contains(LOJA)) {
        const loja = db.createObjectStore(LOJA, { keyPath: "id" });
        loja.createIndex("chave", "chave", { unique: false });
      }
    };
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error || new Error("IndexedDB"));
    pedido.onblocked = () => reject(new Error("IndexedDB bloqueado"));
  });
  return dbPromessa;
}

/** As legendas guardadas de um episodio, por ordem de entrada. */
export async function listarLegendasProprias(chave) {
  try {
    const db = await abrir();
    const itens = await new Promise((resolve, reject) => {
      const pedido = db.transaction(LOJA, "readonly").objectStore(LOJA).index("chave").getAll(chave);
      pedido.onsuccess = () => resolve(pedido.result || []);
      pedido.onerror = () => reject(pedido.error);
    });
    return itens.sort((a, b) => (a.criada < b.criada ? -1 : 1));
  } catch {
    return [];
  }
}

/**
 * Guarda uma legenda. Devolve `{ id, nome }` ou null quando o episodio ja' tem
 * o maximo (4) ou o dispositivo recusa a escrita (modo privado).
 *
 * O `count` e o `add` correm na MESMA transacao. Esperar entre os dois fechava
 * a transacao e o add falhava com `TransactionInactiveError`.
 */
export function guardarLegendaPropria(chave, item) {
  return abrir()
    .then(
      (db) =>
        new Promise((resolve) => {
          const tx = db.transaction(LOJA, "readwrite");
          const loja = tx.objectStore(LOJA);
          const contagem = loja.index("chave").count(chave);
          contagem.onsuccess = () => {
            if (contagem.result >= MAX_POR_EPISODIO) {
              resolve(null);
              return;
            }
            const reg = {
              ...item,
              chave,
              id: `${chave}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
            };
            const add = loja.add(reg);
            add.onsuccess = () => resolve({ id: reg.id, nome: reg.nome });
            add.onerror = () => resolve(null);
          };
          contagem.onerror = () => resolve(null);
        })
    )
    .catch(() => null);
}

export function removerLegendaPropria(id) {
  return abrir()
    .then(
      (db) =>
        new Promise((resolve) => {
          const tx = db.transaction(LOJA, "readwrite");
          const del = tx.objectStore(LOJA).delete(id);
          del.onsuccess = () => resolve(true);
          del.onerror = () => resolve(false);
        })
    )
    .catch(() => false);
}

/* ===== Conversao para VTT ================================================ */

function doisDigitos(n) {
  return String(n).padStart(2, "0");
}

function tempoVtt(totalMs) {
  const ms = Math.max(0, Math.round(totalMs));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const resto = ms % 1000;
  return `${doisDigitos(h)}:${doisDigitos(m)}:${doisDigitos(s)}.${String(resto).padStart(3, "0")}`;
}

// `frac` pode ter 1 a 3 digitos: "5" = 500 ms, "05" = 50 ms, "005" = 5 ms.
function partesParaMs(h, m, s, frac) {
  const f = String(frac ?? "0");
  const ms = Number(f) * Math.pow(10, 3 - Math.min(3, f.length));
  return (Number(h) * 3600 + Number(m) * 60 + Number(s)) * 1000 + (Number.isFinite(ms) ? ms : 0);
}

// O texto do VTT nao pode levar HTML do ficheiro. Escapa-se tudo e devolvem-se
// so' as tags que um leitor de legendas entende (`<i>`, `<b>`, `<u>`).
function limparTexto(texto, { ass = false } = {}) {
  let s = String(texto || "");
  if (ass) s = s.replace(/\{[^}]*\}/g, "");
  s = s.replace(/\\N/g, "\n").replace(/\\n/g, "\n");
  s = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  s = s.replace(/&lt;(\/?)(i|b|u)&gt;/gi, "<$1$2>");
  return s.trim();
}

function cuesSrt(txt) {
  const out = [];
  for (const bloco of txt.split(/\n{2,}/)) {
    const linhas = bloco.split("\n").filter((l) => l.trim() !== "");
    if (!linhas.length) continue;
    const i = /^\d+$/.test(linhas[0].trim()) ? 1 : 0;
    const linhaTempo = linhas[i] || "";
    const m = linhaTempo.match(
      /(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/
    );
    if (!m) continue;
    const texto = limparTexto(linhas.slice(i + 1).join("\n"));
    if (!texto) continue;
    out.push(
      `${tempoVtt(partesParaMs(m[1], m[2], m[3], m[4]))} --> ${tempoVtt(
        partesParaMs(m[5], m[6], m[7], m[8])
      )}\n${texto}`
    );
  }
  return out;
}

function tempoAss(valor) {
  const m = String(valor || "").trim().match(/^(\d+):(\d{2}):(\d{2})[.:](\d{1,3})$/);
  if (!m) return null;
  return partesParaMs(m[1], m[2], m[3], m[4]);
}

function cuesAss(txt) {
  const out = [];
  let campos = null;
  for (const linha of txt.split("\n")) {
    const l = linha.trim();
    if (/^Format:/i.test(l)) {
      campos = l
        .slice(l.indexOf(":") + 1)
        .split(",")
        .map((c) => c.trim().toLowerCase());
      continue;
    }
    if (!/^Dialogue:/i.test(l) || !campos) continue;
    const iStart = campos.indexOf("start");
    const iEnd = campos.indexOf("end");
    if (iStart < 0 || iEnd < 0) continue;
    const partes = l.slice(l.indexOf(":") + 1).split(",");
    if (partes.length < campos.length) continue;
    // O texto e' o ULTIMO campo do formato e pode ter virgulas dentro.
    const texto = limparTexto(partes.slice(campos.length - 1).join(","), { ass: true });
    const ini = tempoAss(partes[iStart]);
    const fim = tempoAss(partes[iEnd]);
    if (!texto || ini == null || fim == null || fim <= ini) continue;
    out.push(`${tempoVtt(ini)} --> ${tempoVtt(fim)}\n${texto}`);
  }
  return out;
}

/**
 * Converte o conteudo de um ficheiro (.srt, .vtt ou .ass) para VTT.
 * Devolve null quando nao ha' nenhuma fala que se possa ler.
 */
export function converterParaVtt(texto) {
  if (typeof texto !== "string") return null;
  const txt = texto.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (!txt.trim()) return null;
  if (/^\s*WEBVTT/.test(txt)) {
    return txt.includes("-->") ? (txt.endsWith("\n") ? txt : txt + "\n") : null;
  }
  const cues = /\[Script Info\]|\[Events\]/i.test(txt) ? cuesAss(txt) : cuesSrt(txt);
  if (!cues.length) return null;
  // i18n: formato VTT, nao e' texto de interface
  return `WEBVTT\n\n${cues.join("\n\n")}\n`;
}
