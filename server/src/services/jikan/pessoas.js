// Pagina de pessoa (anime): ficha e filmografia via AniList.
//
// O AniList tem `Staff(id)` com biografia, nascimento, local, ocupacoes e os
// dois lados da filmografia: `characterMedia` (personagens que a pessoa
// interpretou) e `staffMedia` (trabalhos tecnicos). So' entram anime com id do
// MyAnimeList, porque a ficha de detalhe da app usa esse id.
import { log } from "../log.js";
import { anilistQuery } from "./anilist.js";
import { isRomaji, normalizeAnilistAnime } from "./normalizar.js";

// A AniList devolve no maximo 25 itens por pagina e limita a 30 pedidos por
// minuto. Cada lote traz ate 4 paginas de cada ligacao (~200 titulos unicos);
// quando o "Ver mais" chega ao fim da lista, o cliente pede o lote seguinte
// (`?page=5`, `?page=9`, ...), para nao cortar quem tem centenas de creditos.
export const PAGINAS_POR_LOTE_ANILIST = 4;
const POR_PAGINA = 25;

function camposMedia(pagina) {
  return `staffMedia(perPage:${POR_PAGINA},page:${pagina},sort:[START_DATE_DESC]){pageInfo{hasNextPage} edges{staffRole node{id idMal type format title{romaji english native} startDate{year} coverImage{large} averageScore meanScore}}} characterMedia(perPage:${POR_PAGINA},page:${pagina},sort:[START_DATE_DESC]){pageInfo{hasNextPage} edges{characterRole node{id idMal type format title{romaji english native} startDate{year} coverImage{large} averageScore meanScore} characters{name{full}}}}`;
}

// Remove etiquetas HTML plausiveis (`<b>`, `</b>`, `<br/>`, ...), em ciclo para
// apanhar as mal formadas ou aninhadas (`<scr<script>ipt>`), mas PRESERVA texto
// normal com `<` ou `>` (ex.: "a < b", "5<3>2"). O varrimento anterior apagava
// tudo entre um `<` e o `>` seguinte, mesmo quando nao era uma etiqueta — uma
// biografia com uma comparacao perdia o texto todo a seguir.
function removerTagsHtml(texto) {
  const tag = /<\/?[a-zA-Z][^<>]*>/g;
  let out = String(texto);
  for (let i = 0; i < 10; i++) {
    const antes = out;
    out = out.replace(tag, "");
    if (out === antes) break;
  }
  return out;
}

function limparTexto(s) {
  const out = removerTagsHtml(
    String(s || "")
      .replace(/\r\n/g, "\n")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/<br\s*\/?>/gi, "\n")
  )
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~`]+/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return out || null;
}

function formatarNascimento(d) {
  if (!d || !d.year) return null;
  const mm = d.month ? String(d.month).padStart(2, "0") : null;
  const dd = d.day ? String(d.day).padStart(2, "0") : null;
  if (mm && dd) return `${d.year}-${mm}-${dd}`;
  if (mm) return `${d.year}-${mm}`;
  return String(d.year);
}

function erroNaoEncontrada() {
  const err = new Error("Pessoa nao encontrada.");
  err.status = 404;
  return err;
}

/**
 * Normaliza o `Staff` do AniList para o formato comum da pagina de pessoa.
 * Puro, para poder ser testado sem rede.
 */
export function normalizarPessoaAnilist(staff, opts = {}) {
  const romaji = isRomaji(opts);
  const porChave = new Map();

  function juntar(edges, tipo) {
    const tipoCredito = tipo === "voz" ? "cast" : "crew";
    for (const edge of Array.isArray(edges) ? edges : []) {
      const node = edge?.node;
      if (!node || node.type !== "ANIME") continue;
      const base = normalizeAnilistAnime(node, romaji);
      if (!base) continue;

      let papel;
      if (tipo === "voz") {
        const nomes = (Array.isArray(edge?.characters) ? edge.characters : [])
          .map((c) => String(c?.name?.full || "").trim())
          .filter(Boolean);
        papel = nomes.join(" / ") || String(edge?.characterRole || "").trim();
      } else {
        papel = String(edge?.staffRole || "").trim();
      }

      const existente = porChave.get(base.id);
      if (existente) {
        if (papel && !existente.papeis.includes(papel)) existente.papeis.push(papel);
        if (!existente.creditTypes.includes(tipoCredito)) existente.creditTypes.push(tipoCredito);
        continue;
      }
      porChave.set(base.id, {
        id: base.id,
        type: "anime",
        isMovie: base.isMovie,
        title: base.title,
        poster: base.poster,
        year: base.year,
        rating: base.rating,
        papeis: papel ? [papel] : [],
        creditTypes: [tipoCredito],
      });
    }
  }

  juntar(staff?.characterMedia?.edges, "voz");
  juntar(staff?.staffMedia?.edges, "staff");

  // Sem corte fixo: a pagina de pessoa filtra e mostra com "Ver mais".
  const filmography = [...porChave.values()]
    .sort(
      (a, b) =>
        Number(b.year || 0) - Number(a.year || 0) || a.title.localeCompare(b.title)
    )
    .map(({ papeis, ...item }) => ({
      ...item,
      role: papeis.join(" · ") || null,
    }));

  return {
    source: "anilist",
    id: Number(staff?.id) || null,
    name: String(staff?.name?.full || "").trim(),
    image: staff?.image?.large || null,
    biography: limparTexto(staff?.description),
    birthday: formatarNascimento(staff?.dateOfBirth),
    placeOfBirth: String(staff?.homeTown || "").trim() || null,
    roles: Array.isArray(staff?.primaryOccupations)
      ? staff.primaryOccupations.map((x) => String(x || "").trim()).filter(Boolean)
      : [],
    filmography,
  };
}

const QUERY_PAGINA = `query($id:Int,$page:Int!){Staff(id:$id){${camposMedia("$page")}}}`;

function extrairConexoes(staff) {
  return {
    staffEdges: Array.isArray(staff?.staffMedia?.edges) ? staff.staffMedia.edges : [],
    charEdges: Array.isArray(staff?.characterMedia?.edges) ? staff.characterMedia.edges : [],
    temMaisStaff: Boolean(staff?.staffMedia?.pageInfo?.hasNextPage),
    temMaisChar: Boolean(staff?.characterMedia?.pageInfo?.hasNextPage),
  };
}

/**
 * Pede ate `maxPaginas` paginas AniList a partir de `paginaInicio`, juntando as
 * duas ligacoes. Se uma pagina falhar, guarda o que ja' veio e devolve o numero
 * dessa pagina em `proxima` para o cliente poder tentar outra vez.
 */
async function buscarPaginas(pid, paginaInicio, maxPaginas, inicial = {}) {
  const staffEdges = [...(inicial.staffEdges || [])];
  const charEdges = [...(inicial.charEdges || [])];
  let temMaisStaff = Boolean(inicial.temMaisStaff);
  let temMaisChar = Boolean(inicial.temMaisChar);
  let proxima = null;
  let erro = null;
  let pagina = paginaInicio;
  let feitas = 0;

  while (feitas < maxPaginas && (temMaisStaff || temMaisChar)) {
    let extra;
    try {
      extra = await anilistQuery(QUERY_PAGINA, { id: pid, page: pagina });
    } catch (err) {
      log.warn("pessoa-anilist", `pagina ${pagina} falhou: ${err?.message || err}`);
      erro = err;
      proxima = pagina;
      break;
    }
    const s = extra?.data?.Staff;
    if (!s) break;
    const e = extrairConexoes(s);
    if (
      e.staffEdges.length + e.charEdges.length === 0 &&
      !e.temMaisStaff &&
      !e.temMaisChar
    ) {
      temMaisStaff = false;
      temMaisChar = false;
      break;
    }
    if (temMaisStaff) {
      staffEdges.push(...e.staffEdges);
      temMaisStaff = e.temMaisStaff;
    }
    if (temMaisChar) {
      charEdges.push(...e.charEdges);
      temMaisChar = e.temMaisChar;
    }
    pagina++;
    feitas++;
  }

  if (temMaisStaff || temMaisChar) proxima = pagina;
  return { staffEdges, charEdges, proxima, erro };
}

export async function getPersonAnilist(id, opts = {}) {
  const pid = Number(id);
  if (!Number.isFinite(pid) || pid <= 0) {
    const err = new Error("id invalido");
    err.status = 400;
    throw err;
  }

  const query = `query($id:Int){Staff(id:$id){id name{full} image{large} description(asHtml:false) primaryOccupations dateOfBirth{year month day} homeTown ${camposMedia(1)}}}`;
  let data;
  try {
    data = await anilistQuery(query, { id: pid });
  } catch (err) {
    if (/AniList 404\b/.test(String(err?.message || ""))) throw erroNaoEncontrada();
    throw err;
  }
  const staff = data?.data?.Staff;
  if (!staff) throw erroNaoEncontrada();

  const lote = await buscarPaginas(
    pid,
    2,
    PAGINAS_POR_LOTE_ANILIST - 1,
    extrairConexoes(staff)
  );
  const base = normalizarPessoaAnilist(
    {
      ...staff,
      staffMedia: { ...(staff.staffMedia || {}), edges: lote.staffEdges },
      characterMedia: { ...(staff.characterMedia || {}), edges: lote.charEdges },
    },
    opts
  );
  return { ...base, filmographyNextPage: lote.proxima };
}

/**
 * Lote seguinte da filmografia AniList (pedido pelo "Ver mais" quando chega ao
 * fim da lista carregada). Devolve so' as entradas novas e a proxima pagina.
 */
export async function getPersonAnilistPagina(id, pagina, opts = {}) {
  const pid = Number(id);
  const pag = Number(pagina);
  if (!Number.isFinite(pid) || pid <= 0) {
    const err = new Error("id invalido");
    err.status = 400;
    throw err;
  }
  if (!Number.isInteger(pag) || pag <= 0) {
    const err = new Error("pagina invalida");
    err.status = 400;
    throw err;
  }

  const lote = await buscarPaginas(pid, pag, PAGINAS_POR_LOTE_ANILIST, {
    temMaisStaff: true,
    temMaisChar: true,
  });
  if (lote.erro && lote.staffEdges.length === 0 && lote.charEdges.length === 0) {
    throw lote.erro;
  }
  const base = normalizarPessoaAnilist(
    {
      characterMedia: { edges: lote.charEdges },
      staffMedia: { edges: lote.staffEdges },
    },
    opts
  );
  return { filmography: base.filmography, filmographyNextPage: lote.proxima };
}
