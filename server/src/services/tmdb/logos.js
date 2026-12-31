// Logotipos dos titulos no TMDB (hero): o endpoint `images` traz os logos
// com o idioma e a votacao da comunidade. O texto do titulo fica como
// alternativa quando nao ha logo ou quando o pedido falha.
import { langsFrom, tmdbFetch } from "./base.js";

/**
 * Escolhe um logo da lista do TMDB para o idioma pedido.
 *
 * A ordem e' idioma pedido -> sem idioma -> ingles -> qualquer um, dentro de
 * cada grupo pelo `vote_average` e largura. Funcao pura para poder ser testada
 * sem rede.
 *
 * @param {Array} logos  `data.logos` do TMDB
 * @param {string} [short]  codigo curto do idioma ("pt", "en")
 * @returns {string|null}  caminho do logo (ex.: "/abc.png")
 */
export function pickLogo(logos, short = "pt") {
  if (!Array.isArray(logos)) return null;
  const validos = logos.filter((l) => l && typeof l.file_path === "string" && l.file_path);
  if (!validos.length) return null;
  const idioma = String(short || "pt").slice(0, 2).toLowerCase();
  const ordem = [...new Set([idioma, null, "en", "pt"])];
  const pontuar = (l) => [Number(l.vote_average) || 0, Number(l.width) || 0];
  for (const codigo of ordem) {
    const grupo = validos.filter((l) => (l.iso_639_1 || null) === codigo);
    if (!grupo.length) continue;
    grupo.sort((a, b) => {
      const [va, wa] = pontuar(a);
      const [vb, wb] = pontuar(b);
      return vb - va || wb - wa;
    });
    return grupo[0].file_path;
  }
  return validos[0].file_path || null;
}

/**
 * Vai buscar o logo de um filme/serie ao TMDB. Best-effort: falha em silencio
 * e devolve `null` (o hero mostra o titulo em texto).
 */
export async function getLogo(type, id, opts = {}) {
  if (type !== "movie" && type !== "tv") return null;
  const texto = String(id ?? "");
  if (!/^\d+$/.test(texto)) return null;
  const num = Number(texto);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  const { title } = langsFrom(opts);
  const short = (title || "en").slice(0, 2).toLowerCase();
  try {
    const data = await tmdbFetch(
      `/${type}/${num}/images`,
      { include_image_language: `${short},en,null` },
      title
    );
    return pickLogo(data?.logos, short);
  } catch {
    return null;
  }
}
