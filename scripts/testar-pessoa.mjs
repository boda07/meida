// Pagina de pessoa (TMDB para filmes/series, AniList para anime) e creditos
// clicaveis. Cobre a normalizacao pura das duas fontes, os IDs nos creditos e
// as ligacoes da interface (ficha -> pessoa).
import { lerEstilos } from "../web/lerEstilos.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizarPessoaTmdb } from "../server/src/services/tmdb/pessoas.js";
import {
  normalizarPessoaAnilist,
  getPersonAnilist,
  getPersonAnilistPagina,
  PAGINAS_POR_LOTE_ANILIST,
} from "../server/src/services/jikan/pessoas.js";
import { normalizarCreditosAnilist } from "../server/src/services/jikan/anilist.js";
import { normalizarEquipaTmdb } from "../server/src/services/tmdb/creditos.js";
import { isLocalApiPath } from "../web/src/api/client.js";
import { origemDaFicha, lerOrigemPessoa } from "../web/src/lib/origemPessoa.js";
import {
  lerFiltrosFilmografia,
  escreverFiltrosFilmografia,
} from "../web/src/lib/urlFilmografia.js";
import { juntarFilmografia } from "../web/src/lib/filmografia.js";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra = "") {
  if (cond) {
    ok++;
    console.log("  OK    " + nome);
  } else {
    falhou++;
    console.log("  FALHA " + nome + (extra ? "  ->  " + extra : ""));
  }
}
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log("");
console.log("  1) TMDB: ficha e filmografia");
{
  const dados = {
    id: 6193,
    name: "Leonardo DiCaprio",
    profile_path: "/leo.jpg",
    biography: "Ator norte-americano.",
    birthday: "1974-11-11",
    place_of_birth: "Los Angeles, California, USA",
    known_for_department: "Acting",
    combined_credits: {
      cast: [
        {
          id: 597,
          media_type: "movie",
          title: "Titanic",
          poster_path: "/titanic.jpg",
          release_date: "1997-11-18",
          vote_average: 7.9,
          popularity: 90,
          character: "Jack Dawson",
        },
        {
          id: 597,
          media_type: "movie",
          title: "Titanic",
          poster_path: "/titanic.jpg",
          release_date: "1997-11-18",
          vote_average: 7.9,
          popularity: 90,
          character: "Jack",
        },
        {
          id: 1399,
          media_type: "tv",
          name: "Game of Thrones",
          first_air_date: "2011-04-17",
          vote_average: 8.4,
          popularity: 80,
          character: "Convidado",
        },
        { id: 999, media_type: "person", name: "Ignorar" },
        { id: 1000, media_type: "movie", title: "" },
      ],
      crew: [
        {
          id: 597,
          media_type: "movie",
          title: "Titanic",
          job: "Producer",
          popularity: 90,
        },
        {
          id: 2000,
          media_type: "movie",
          title: "Filme X",
          release_date: "2020-01-01",
          vote_average: 0,
          popularity: 10,
          job: "Director",
        },
      ],
    },
  };
  const p = normalizarPessoaTmdb(dados);
  ok_("nome, foto, biografia e nascimento", p.name === "Leonardo DiCaprio" && p.image === "/leo.jpg" && p.biography === "Ator norte-americano." && p.birthday === "1974-11-11");
  ok_("local e funcao", p.placeOfBirth === "Los Angeles, California, USA" && igual(p.roles, ["Acting"]));
  ok_("so' entram filmes e series", p.filmography.length === 3, "n=" + p.filmography.length);
  ok_(
    "o mesmo titulo junta os papeis de ator e equipa",
    p.filmography[0].id === 597 && p.filmography[0].role === "Jack Dawson · Jack · Producer",
    JSON.stringify(p.filmography[0])
  );
  ok_(
    "cada titulo guarda se e' elenco, equipa ou ambos",
    igual(p.filmography[0].creditTypes, ["cast", "crew"]) &&
      igual(p.filmography[1].creditTypes, ["cast"]) &&
      igual(p.filmography[2].creditTypes, ["crew"]),
    JSON.stringify(p.filmography.map((x) => x.creditTypes))
  );
  ok_(
    "a serie fica com type tv e o ano",
    p.filmography[1].type === "tv" && p.filmography[1].year === "2011" && p.filmography[1].title === "Game of Thrones",
    JSON.stringify(p.filmography[1])
  );
  ok_(
    "nota 0 fica null e a ordem e' por popularidade",
    p.filmography[2].id === 2000 && p.filmography[2].rating === null && p.filmography[2].role === "Director",
    JSON.stringify(p.filmography[2])
  );
  ok_(
    "a filmografia traz todas as entradas, sem parar nas 40",
    normalizarPessoaTmdb({
      combined_credits: {
        cast: Array.from({ length: 45 }, (_, i) => ({
          id: i + 1,
          media_type: "movie",
          title: "Filme " + (i + 1),
          popularity: i,
        })),
      },
    }).filmography.length === 45
  );
  const vazio = normalizarPessoaTmdb(null);
  ok_("sem dados devolve listas vazias", vazio.name === "" && vazio.filmography.length === 0 && vazio.roles.length === 0);
}

console.log("");
console.log("  2) AniList: ficha e filmografia");
{
  const aot = {
    id: 1,
    idMal: 16498,
    type: "ANIME",
    format: "TV",
    title: { romaji: "Shingeki no Kyojin", english: "Attack on Titan" },
    startDate: { year: 2013 },
    coverImage: { large: "https://img/aot.jpg" },
    averageScore: 80,
  };
  const staff = {
    id: 95672,
    name: { full: "Yuuki Kaji" },
    image: { large: "https://img/yuuki.png" },
    description:
      "[Site](https://x) | **Prémios**\n\n__Non-Anime Roles:__\n- [Link](https://y) - Zelda<br>Fim",
    primaryOccupations: ["Voice Actor"],
    dateOfBirth: { year: 1985, month: 9, day: 3 },
    homeTown: "Sakado, Saitama Prefecture, Japan",
    characterMedia: {
      edges: [
        {
          characterRole: "MAIN",
          node: aot,
          characters: [{ id: 1, name: { full: "Eren Yeager" } }],
        },
        {
          characterRole: "SUPPORTING",
          node: aot,
          characters: [{ id: 2, name: { full: "Outro" } }],
        },
        {
          characterRole: "MAIN",
          node: { ...aot, id: 3, idMal: null },
          characters: [{ id: 3, name: { full: "Sem MAL" } }],
        },
      ],
    },
    staffMedia: {
      edges: [
        {
          staffRole: "Theme Song Performance",
          node: {
            id: 4,
            idMal: 42668,
            type: "ANIME",
            format: "TV",
            title: { romaji: "Taisou Zamurai", english: "The Gymnastics Samurai" },
            startDate: { year: 2020 },
            coverImage: { large: "https://img/gym.jpg" },
            averageScore: 70,
          },
        },
        {
          staffRole: "Original Story",
          node: {
            id: 5,
            idMal: 116434,
            type: "MANGA",
            format: "MANGA",
            title: { romaji: "Manga" },
            startDate: { year: 2018 },
          },
        },
        { staffRole: "Director", node: aot },
      ],
    },
  };
  const p = normalizarPessoaAnilist(staff, { animeTitleLang: "romaji" });
  ok_("nome, foto, nascimento e local", p.name === "Yuuki Kaji" && p.image === "https://img/yuuki.png" && p.birthday === "1985-09-03" && p.placeOfBirth === "Sakado, Saitama Prefecture, Japan");
  ok_("funcoes vem das ocupacoes", igual(p.roles, ["Voice Actor"]));
  ok_(
    "a biografia perde markdown, ligacoes e converte <br> em linha nova",
    p.biography.includes("Site | Prémios") &&
      p.biography.includes("Non-Anime Roles:") &&
      p.biography.includes("Link - Zelda\nFim") &&
      !p.biography.includes("http") &&
      !p.biography.includes("**") &&
      !p.biography.includes("__"),
    JSON.stringify(p.biography)
  );
  const comHtml = normalizarPessoaAnilist({
    id: 9,
    name: { full: "Teste" },
    description: "Antes <b>forte</b> e <scr<script>ipt>alerta</script> fim",
  });
  ok_(
    "a biografia remove tags mal formadas ou aninhadas",
    comHtml.biography === "Antes forte e alerta fim" &&
      !/[<>]/.test(comHtml.biography),
    JSON.stringify(comHtml.biography)
  );
  // Texto legitimo com `<` ou `>` (comparacoes, matematica) NAO e' uma tag e
  // tem de ficar: o varrimento antigo apagava tudo entre os dois sinais.
  const comSinais = normalizarPessoaAnilist({
    id: 10,
    name: { full: "Teste" },
    description: "a < b e c > d; 5<3>2 e x<y",
  });
  ok_(
    "a biografia preserva `<` e `>` que nao sao etiquetas HTML",
    comSinais.biography === "a < b e c > d; 5<3>2 e x<y",
    JSON.stringify(comSinais.biography)
  );
  ok_("so' entram anime com id do MAL", p.filmography.length === 2, "n=" + p.filmography.length);
  ok_(
    "a ordem e' do ano mais recente para o mais antigo",
    p.filmography[0].id === 42668 && p.filmography[1].id === 16498,
    JSON.stringify(p.filmography.map((x) => x.id))
  );
  ok_(
    "o mesmo anime junta personagens e equipa",
    p.filmography[1].role === "Eren Yeager · Outro · Director",
    JSON.stringify(p.filmography[1])
  );
  ok_(
    "o anime guarda se e' voz, equipa ou ambos",
    igual(p.filmography[0].creditTypes, ["crew"]) &&
      igual(p.filmography[1].creditTypes, ["cast", "crew"]),
    JSON.stringify(p.filmography.map((x) => x.creditTypes))
  );
  ok_(
    "o titulo respeita romaji e o formato",
    p.filmography[1].title === "Shingeki no Kyojin" &&
      p.filmography[0].title === "Taisou Zamurai" &&
      p.filmography[1].type === "anime" &&
      p.filmography[1].isMovie === false &&
      p.filmography[1].rating === 8,
    JSON.stringify(p.filmography[1])
  );
  const en = normalizarPessoaAnilist(staff);
  ok_(
    "sem romaji usa o titulo ingles",
    en.filmography[1].title === "Attack on Titan" &&
      en.filmography[0].title === "The Gymnastics Samurai",
    JSON.stringify(en.filmography.map((x) => x.title))
  );
  ok_(
    "a filmografia AniList traz todas as entradas, sem parar nas 40",
    normalizarPessoaAnilist({
      staffMedia: {
        edges: Array.from({ length: 45 }, (_, i) => ({
          staffRole: "Director",
          node: {
            id: 9000 + i,
            idMal: 9000 + i,
            type: "ANIME",
            format: "TV",
            title: { romaji: "Anime " + (i + 1) },
            startDate: { year: 2020 },
          },
        })),
      },
    }, { animeTitleLang: "romaji" }).filmography.length === 45
  );
  ok_("nascimento so' com ano", normalizarPessoaAnilist({ ...staff, dateOfBirth: { year: 1985 } }).birthday === "1985");
  ok_("nascimento com ano e mes", normalizarPessoaAnilist({ ...staff, dateOfBirth: { year: 1985, month: 9 } }).birthday === "1985-09");
  ok_("nascimento em falta fica null", normalizarPessoaAnilist({ ...staff, dateOfBirth: null }).birthday === null);
  const vazio = normalizarPessoaAnilist(null);
  ok_("sem dados devolve listas vazias", vazio.name === "" && vazio.filmography.length === 0 && vazio.roles.length === 0 && vazio.biography === null);
}

console.log("");
console.log("  3) creditos guardam os ids para ligar a pessoa");
{
  const c = normalizarCreditosAnilist({
    staff: {
      edges: [
        { role: "Director", node: { id: 42, name: { full: "Realizador" }, image: null } },
      ],
    },
    characters: {
      edges: [
        {
          role: "MAIN",
          node: { id: 1, name: { full: "Eren" }, image: null },
          voiceActors: [{ id: 95672, name: { full: "Yuuki Kaji" }, languageV2: "Japanese", image: null }],
        },
      ],
    },
  });
  ok_("a equipa guarda o id do staff", c.crew[0]?.id === 42, JSON.stringify(c.crew));
  ok_("o realizador guarda o id do staff", c.directors[0]?.id === 42, JSON.stringify(c.directors));
  ok_("a voz guarda o id do voice actor", c.cast[0]?.voiceActorId === 95672, JSON.stringify(c.cast));

  const equipa = normalizarEquipaTmdb({
    credits: {
      crew: [
        { id: 1, name: "James Cameron", job: "Director", profile_path: "/jc.jpg" },
        { id: 2, name: "Russell Carpenter", job: "Director of Photography", profile_path: "/rc.jpg" },
        { id: 3, name: "Peter Lamont", job: "Production Design" },
        { id: 1, name: "James Cameron", job: "Producer" },
        { id: 4, name: "Art Director", job: "Art Director" },
        { id: 5, name: "", job: "Editor" },
        { id: 6, name: "Co Realizador", job: "Co-Director" },
        { id: 8, name: "Argumentista", job: "Screenplay", department: "Writing" },
        { id: 9, name: "Script Supervisor", job: "Script Supervisor", department: "Directing" },
        { id: 10, name: "Romancista", job: "Novel", department: "Writing" },
      ],
    },
    created_by: [
      { id: 7, name: "Vince Gilligan", profile_path: "/vg.jpg" },
      { id: 7, name: "Vince Gilligan" },
    ],
    production_companies: [
      { id: 10, name: "Paramount Pictures" },
      { id: 11, name: "20th Century Fox" },
      { id: 10, name: "Paramount Pictures" },
      { id: 12, name: "" },
    ],
  });
  ok_("a equipa TMDB tem pessoas unicas e ignora nomes vazios", equipa.crew.length === 8, JSON.stringify(equipa.crew));
  ok_(
    "os realizadores TMDB sao Director e Co-Director, sem repetir",
    igual(equipa.directors.map((p) => p.name), ["James Cameron", "Co Realizador"]) &&
      equipa.directors[0].role === "Director" &&
      equipa.directors[0].id === 1,
    JSON.stringify(equipa.directors)
  );
  ok_(
    "Director of Photography e Art Director ficam fora dos realizadores",
    !equipa.directors.some((p) => p.name === "Russell Carpenter" || p.name === "Art Director")
  );
  ok_(
    "os argumentistas TMDB vem do departamento Writing e sem repetir",
    igual(equipa.writers.map((p) => p.name), ["Argumentista", "Romancista"]),
    JSON.stringify(equipa.writers)
  );
  ok_(
    "Script Supervisor nao entra como argumentista",
    !equipa.writers.some((p) => p.name === "Script Supervisor")
  );
  ok_(
    "os criadores da serie ficam sem repetir",
    equipa.creators.length === 1 &&
      equipa.creators[0].name === "Vince Gilligan" &&
      equipa.creators[0].profile === "/vg.jpg",
    JSON.stringify(equipa.creators)
  );
  ok_(
    "as produtoras/estudios TMDB ficam sem repetir",
    igual(equipa.studios, ["Paramount Pictures", "20th Century Fox"]),
    JSON.stringify(equipa.studios)
  );
  const muitosEquipa = normalizarEquipaTmdb({
    credits: {
      crew: Array.from({ length: 15 }, (_, i) => ({
        id: i + 1,
        name: "Pessoa " + (i + 1),
        job: "Director",
      })),
    },
    created_by: Array.from({ length: 6 }, (_, i) => ({ id: i + 100, name: "Criador " + (i + 1) })),
    production_companies: Array.from({ length: 6 }, (_, i) => ({ id: i + 200, name: "Estudio " + (i + 1) })),
  });
  ok_(
    "a equipa TMDB traz todos os nomes, 4 realizadores, 4 criadores e 4 estudios",
    muitosEquipa.crew.length === 15 &&
      muitosEquipa.directors.length === 4 &&
      muitosEquipa.creators.length === 4 &&
      muitosEquipa.studios.length === 4,
    JSON.stringify([
      muitosEquipa.crew.length,
      muitosEquipa.directors.length,
      muitosEquipa.creators.length,
      muitosEquipa.studios.length,
    ])
  );
  const muitosArgumentistas = normalizarEquipaTmdb({
    credits: {
      crew: Array.from({ length: 8 }, (_, i) => ({
        id: i + 300,
        name: "Escritor " + (i + 1),
        job: "Writer",
        department: "Writing",
      })),
    },
  });
  ok_(
    "os argumentistas TMDB ficam limitados a 6",
    muitosArgumentistas.writers.length === 6,
    "n=" + muitosArgumentistas.writers.length
  );
  const semEquipa = normalizarEquipaTmdb(null);
  ok_(
    "sem creditos TMDB devolve listas vazias",
    semEquipa.crew.length === 0 &&
      semEquipa.directors.length === 0 &&
      semEquipa.creators.length === 0 &&
      semEquipa.writers.length === 0 &&
      semEquipa.studios.length === 0
  );
}

console.log("");
console.log("  4) rotas, ligacoes e interface");
{
  const rota = ler("server/src/routes/catalog.js");
  ok_("a rota /person existe", /catalogRouter\.get\("\/person"/.test(rota));
  const handler = ler("server/src/handlers/catalog.js");
  ok_(
    "o handler escolhe TMDB ou AniList, valida a fonte e aceita a pagina seguinte",
    /getPersonTmdb/.test(handler) &&
      /getPersonAnilist/.test(handler) &&
      /getPersonAnilistPagina/.test(handler) &&
      /query\.page/.test(handler) &&
      /source !== "tmdb" && source !== "anilist"/.test(handler)
  );
  ok_("o elenco TMDB leva o id", /id: c\.id/.test(ler("server/src/services/tmdb/detalhes.js")));
  ok_("/api/person e' local", isLocalApiPath("/api/person") === true);
  ok_("/api/personxxx nao e' local", isLocalApiPath("/api/personxxx") === false);
  const app = ler("web/src/App.jsx");
  ok_("a rota /person/:source/:id existe", /path="\/person\/:source\/:id"/.test(app) && /pages\/Person\.jsx/.test(app));
  const details = ler("web/src/pages/Details.jsx");
  ok_(
    "a ficha mostra os creditos de filmes/series fora do anime",
    /import CreditosFilme/.test(details) &&
      /\{!details\.isAnime && <CreditosFilme details=\{details\} \/>\}/.test(details)
  );
  const detalhesTmdb = ler("server/src/services/tmdb/detalhes.js");
  ok_(
    "o detalhe TMDB devolve equipa tecnica, realizadores e criadores",
    /normalizarEquipaTmdb\(data\)/.test(detalhesTmdb) &&
      /crew: equipa\.crew/.test(detalhesTmdb) &&
      /directors: equipa\.directors/.test(detalhesTmdb) &&
      /creators: equipa\.creators/.test(detalhesTmdb) &&
      /writers: equipa\.writers/.test(detalhesTmdb) &&
      /studios: equipa\.studios/.test(detalhesTmdb)
  );
  const creditosAnime = ler("web/src/components/CreditosAnime.jsx");
  ok_(
    "os creditos de anime ligam a /person/anilist",
    /\/person\/anilist\/\$\{v\.voiceActorId\}/.test(creditosAnime) &&
      /\/person\/anilist\/\$\{p\.id\}/.test(creditosAnime)
  );
  const creditosFilme = ler("web/src/components/CreditosFilme.jsx");
  ok_(
    "os creditos de filmes/series ligam a /person/tmdb",
    /\/person\/tmdb\/\$\{p\.id\}/.test(creditosFilme)
  );
  ok_(
    "a ficha de filmes/series mostra equipa tecnica, realizadores, criadores, argumentistas, estudios, outros creditos e o botao ver toda a equipa",
    /t\("Equipa técnica"\)/.test(creditosFilme) &&
      /t\("Realizadores"\)/.test(creditosFilme) &&
      /t\("Criadores"\)/.test(creditosFilme) &&
      /t\("Argumentistas"\)/.test(creditosFilme) &&
      /t\("Estúdios"\)/.test(creditosFilme) &&
      /t\("Outros créditos"\)/.test(creditosFilme) &&
      /t\("Ver toda a equipa"\)/.test(creditosFilme) &&
      /t\("Ver menos"\)/.test(creditosFilme)
  );
  const person = ler("web/src/pages/Person.jsx");
  ok_("a pagina de pessoa pede api.person", /api\.person\(source, id\)/.test(person));
  ok_(
    "a pagina mostra biografia, nascimento e filmografia",
    /t\("Biografia"\)/.test(person) && /t\("Nascimento"\)/.test(person) && /t\("Filmografia"\)/.test(person)
  );
  const filmografia = ler("web/src/components/FilmografiaPessoa.jsx");
  ok_(
    "a pagina de pessoa usa a filmografia com filtros e limpa os filtros ao mudar de pessoa",
    /FilmografiaPessoa/.test(person) &&
      /key=\{`\$\{person\.source\}-\$\{person\.id\}`\}/.test(person) &&
      /source=\{person\.source\}/.test(person) &&
      /id=\{person\.id\}/.test(person) &&
      /nextPage=\{person\.filmographyNextPage \?\? null\}/.test(person)
  );
  const hookFilmografia = ler("web/src/components/useFilmografiaPessoa.js");
  ok_(
    "a filmografia pede o lote seguinte com page e junta sem duplicar",
    /api\.person\(source, id, \{ page: proximaPagina \}\)/.test(hookFilmografia) &&
      /juntarFilmografia/.test(hookFilmografia) &&
      /filmographyNextPage/.test(hookFilmografia) &&
      /carregarMais/.test(filmografia) &&
      /temMaisPaginas/.test(filmografia) &&
      /t\("A carregar\.\.\."\)/.test(filmografia) &&
      /t\("Tentar de novo"\)/.test(filmografia)
  );
  const cliente = ler("web/src/api/client.js");
  ok_(
    "o cliente da API passa opcoes (page) a /api/person",
    /person: \(source, id, opts = \{\}\) =>/.test(cliente) &&
      /get\("\/api\/person", \{ source, id, \.\.\.opts, \.\.\.langParams\(\) \}\)/.test(cliente)
  );
  ok_(
    "a filmografia tem filtros por tipo e por papel",
    /t\("Tipo"\)/.test(filmografia) &&
      /t\("Papel"\)/.test(filmografia) &&
      /t\("Filmes"\)/.test(filmografia) &&
      /t\("Séries"\)/.test(filmografia) &&
      /t\("Elenco"\)/.test(filmografia) &&
      /t\("Equipa técnica"\)/.test(filmografia) &&
      /creditTypes/.test(filmografia) &&
      /aria-pressed/.test(filmografia)
  );
  ok_(
    "a filmografia usa isMovie no anime para separar filmes de series",
    /item\.isMovie \? "movie" : "tv"/.test(filmografia)
  );
  ok_(
    "a filmografia pagina com Ver mais e repoe o limite ao filtrar",
    /t\("Ver mais"\)/.test(filmografia) &&
      /const POR_PAGINA = 24/.test(filmografia) &&
      /filtrados\.slice\(0, limite\)/.test(filmografia) &&
      /setLimite\(POR_PAGINA\)/.test(filmografia) &&
      /\.length > limite/.test(filmografia)
  );
  const card = ler("web/src/components/MediaCard.jsx");
  ok_("o cartao mostra o papel", /item\.role/.test(card) && /card-role/.test(card));
  const css = lerEstilos();
  ok_(
    "a pagina de pessoa tem estilos",
    /\.person-page \{/.test(css) && /\.person-header \{/.test(css) && /\.person-foto \{/.test(css) && /\.person-bio \{/.test(css)
  );
  ok_(
    "os filtros e o Ver mais da filmografia tem estilos",
    /\.person-filtros \{/.test(css) && /\.person-filtro \{/.test(css) && /\.person-filtro-rotulo \{/.test(css) && /\.person-ver-mais \{/.test(css)
  );
  ok_(
    "os creditos clicaveis tem estilos",
    /\.credito-link \{/.test(css) && /\.credito-pessoa-link \{/.test(css) && /\.card-role \{/.test(css)
  );
}

console.log("");
console.log("  5) voltar a ficha de origem");
{
  const filme = origemDaFicha(
    { type: "movie", id: 597, title: "Titanic" },
    "/details/movie/597"
  );
  ok_(
    "guarda o caminho e o titulo da ficha",
    filme?.path === "/details/movie/597" && filme?.titulo === "Titanic",
    JSON.stringify(filme)
  );
  const serie = origemDaFicha(
    { type: "tv", id: 1396, title: "Breaking Bad" },
    "/details/tv/1396?season=2"
  );
  ok_(
    "mantem a query da ficha (temporada/episodio)",
    serie?.path === "/details/tv/1396?season=2" && serie?.titulo === "Breaking Bad",
    JSON.stringify(serie)
  );
  const anime = origemDaFicha(
    { type: "anime", id: 16498, title: "Attack on Titan", isAnime: true },
    "/details/anime/16498"
  );
  ok_(
    "anime usa /details/anime",
    anime?.path === "/details/anime/16498" && anime?.titulo === "Attack on Titan",
    JSON.stringify(anime)
  );
  ok_(
    "sem titulo ou com id invalido nao ha origem",
    origemDaFicha({ type: "movie", id: 597, title: "  " }) === null &&
      origemDaFicha({ type: "movie", id: 0, title: "X" }) === null &&
      origemDaFicha(null) === null
  );
  const fora = origemDaFicha(
    { type: "movie", id: 597, title: "Titanic" },
    "/person/tmdb/6193"
  );
  ok_(
    "caminho de outra pagina nao entra na origem",
    fora?.path === "/details/movie/597",
    JSON.stringify(fora)
  );
  ok_(
    "le a origem valida do state",
    igual(lerOrigemPessoa({ origem: { path: "/details/tv/1396?season=2", titulo: " Breaking Bad " } }), {
      path: "/details/tv/1396?season=2",
      titulo: "Breaking Bad",
    })
  );
  ok_(
    "rejeita origem externa ou sem forma de ficha",
    lerOrigemPessoa({ origem: { path: "https://exemplo.pt/details/movie/1", titulo: "X" } }) === null &&
      lerOrigemPessoa({ origem: { path: "//exemplo.pt", titulo: "X" } }) === null &&
      lerOrigemPessoa({ origem: { path: "/person/tmdb/1", titulo: "X" } }) === null &&
      lerOrigemPessoa({ origem: { path: "/details/movie/1", titulo: "" } }) === null &&
      lerOrigemPessoa(null) === null
  );
  const linkPessoa = ler("web/src/components/LinkPessoa.jsx");
  ok_(
    "os links de pessoa levam a origem no state",
    /state=\{origem \? \{ origem \} : undefined\}/.test(linkPessoa)
  );
  const creditosFilme = ler("web/src/components/CreditosFilme.jsx");
  const creditosAnime = ler("web/src/components/CreditosAnime.jsx");
  ok_(
    "creditos de filmes/series e de anime usam a origem da ficha",
    /useOrigemFicha\(details\)/.test(creditosFilme) &&
      /useOrigemFicha\(details\)/.test(creditosAnime) &&
      /LinkPessoa/.test(creditosFilme) &&
      /LinkPessoa/.test(creditosAnime)
  );
  const pagina = ler("web/src/pages/Person.jsx");
  ok_(
    "a pagina de pessoa mostra Voltar a [titulo] quando ha origem",
    /useLocation\(\)/.test(pagina) &&
      /lerOrigemPessoa\(location\.state\)/.test(pagina) &&
      /t\("Voltar a \{titulo\}", \{ titulo: origem\.titulo \}\)/.test(pagina) &&
      /className="btn ghost person-voltar"/.test(pagina) &&
      /to=\{origem\.path\}/.test(pagina)
  );
  const css = lerEstilos();
  ok_(
    "o botao de voltar tem estilos",
    /\.person-voltar \{/.test(css) && /\.person-voltar-texto \{/.test(css)
  );
}

console.log("");
console.log("  6) AniList pagina characterMedia e staffMedia");
{
  const fonteAnilist = ler("server/src/services/jikan/pessoas.js");
  ok_(
    "a consulta pede pageInfo e a pagina nas duas ligacoes",
    (fonteAnilist.match(/pageInfo\{hasNextPage\}/g) || []).length === 2 &&
      (fonteAnilist.match(/page:\$\{pagina\}/g) || []).length === 2
  );
  const fetchOriginal = globalThis.fetch;
  const chamadas = [];
  const no = (idMal) => ({
    id: idMal + 100000,
    idMal,
    type: "ANIME",
    format: "TV",
    title: { romaji: `Anime ${idMal}`, english: `Anime ${idMal}` },
    startDate: { year: 2020 },
    coverImage: { large: null },
    averageScore: null,
    meanScore: null,
  });
  const edges = (inicio, quantos, tipo) =>
    Array.from({ length: quantos }, (_, i) => {
      const idMal = inicio + i;
      const node = no(idMal);
      return tipo === "voz"
        ? {
            characterRole: "MAIN",
            node,
            characters: [{ name: { full: `Personagem ${idMal}` } }],
          }
        : { staffRole: "Director", node };
    });
  const pagina = (inicioChar, inicioStaff, quantos, temMais) => ({
    characterMedia: {
      pageInfo: { hasNextPage: temMais },
      edges: edges(inicioChar, quantos, "voz"),
    },
    staffMedia: {
      pageInfo: { hasNextPage: temMais },
      edges: edges(inicioStaff, quantos, "staff"),
    },
  });
  globalThis.fetch = async (_url, opts = {}) => {
    const corpo = JSON.parse(String(opts.body || "{}"));
    const { id, page = 1 } = corpo.variables || {};
    chamadas.push({ id, page });
    let staff;
    if (id === 700) {
      staff =
        page === 1
          ? {
              id: 700,
              name: { full: "Pessoa Muitos" },
              image: { large: null },
              description: null,
              primaryOccupations: ["Voice Actor"],
              dateOfBirth: null,
              homeTown: null,
              ...pagina(1000, 2000, 25, true),
            }
          : pagina(1025, 2025, 25, false);
    } else if (id === 701) {
      const n = (page - 1) * 25;
      staff = pagina(1000 + n, 5000 + n, 25, true);
    } else {
      return { ok: false, status: 404, json: async () => ({}) };
    }
    return { ok: true, status: 200, json: async () => ({ data: { Staff: staff } }) };
  };
  try {
    const p = await getPersonAnilist(700, { animeTitleLang: "romaji" });
    ok_(
      "a filmografia passa dos 50 titulos com as duas paginas",
      p.filmography.length === 100 && p.name === "Pessoa Muitos",
      "n=" + p.filmography.length
    );
    ok_(
      "pede a pagina 2 e para quando nao ha mais",
      chamadas.filter((c) => c.id === 700).map((c) => c.page).join(",") === "1,2",
      JSON.stringify(chamadas.filter((c) => c.id === 700))
    );
    ok_(
      "entram titulos das duas paginas e dos dois lados",
      p.filmography.some((x) => x.id === 1025 && x.creditTypes.includes("cast")) &&
        p.filmography.some((x) => x.id === 2025 && x.creditTypes.includes("crew")),
      JSON.stringify({ total: p.filmography.length })
    );
    ok_(
      "quando nao ha mais paginas devolve filmographyNextPage null",
      p.filmographyNextPage === null,
      JSON.stringify({ next: p.filmographyNextPage })
    );
    chamadas.length = 0;
    const limitada = await getPersonAnilist(701, { animeTitleLang: "romaji" });
    const paginas701 = chamadas.filter((c) => c.id === 701).map((c) => c.page);
    const proxima = PAGINAS_POR_LOTE_ANILIST + 1;
    ok_(
      "o lote inicial traz as primeiras 4 paginas e guarda a seguinte",
      paginas701.length === PAGINAS_POR_LOTE_ANILIST &&
        paginas701.join(",") === "1,2,3,4" &&
        limitada.filmography.length === PAGINAS_POR_LOTE_ANILIST * 50 &&
        limitada.filmographyNextPage === proxima,
      JSON.stringify({ paginas: paginas701, n: limitada.filmography.length, next: limitada.filmographyNextPage })
    );
    chamadas.length = 0;
    const segundoLote = await getPersonAnilistPagina(701, proxima, { animeTitleLang: "romaji" });
    const paginasDepois = chamadas.filter((c) => c.id === 701).map((c) => c.page);
    ok_(
      "o lote seguinte continua para alem das 4 paginas",
      paginasDepois.join(",") === "5,6,7,8" &&
        segundoLote.filmography.length === PAGINAS_POR_LOTE_ANILIST * 50 &&
        segundoLote.filmographyNextPage === proxima + PAGINAS_POR_LOTE_ANILIST,
      JSON.stringify({ paginas: paginasDepois, n: segundoLote.filmography.length, next: segundoLote.filmographyNextPage })
    );
    ok_(
      "o lote seguinte traz titulos novos das duas ligacoes",
      segundoLote.filmography.some((x) => x.id === 1100 && x.creditTypes.includes("cast")) &&
        segundoLote.filmography.some((x) => x.id === 5100 && x.creditTypes.includes("crew")),
      JSON.stringify({ total: segundoLote.filmography.length })
    );
    ok_(
      "juntar os lotes da mais de 200 titulos sem duplicar",
      juntarFilmografia(limitada.filmography, segundoLote.filmography).length === 400
    );
    let erro404 = null;
    try {
      await getPersonAnilist(999, { animeTitleLang: "romaji" });
    } catch (e) {
      erro404 = e;
    }
    ok_("pessoa inexistente continua a dar 404", erro404?.status === 404);
  } finally {
    globalThis.fetch = fetchOriginal;
  }
}

console.log("");
console.log("  7) filtros da filmografia no URL");
{
  ok_(
    "le tipo e papel em portugues da URL",
    igual(lerFiltrosFilmografia("tipo=filme&papel=equipa"), { tipo: "movie", papel: "crew" }) &&
      igual(lerFiltrosFilmografia("?tipo=serie&papel=elenco"), { tipo: "tv", papel: "cast" })
  );
  ok_(
    "sem filtros ou com valores desconhecidos fica tudo",
    igual(lerFiltrosFilmografia(""), { tipo: "todos", papel: "todos" }) &&
      igual(lerFiltrosFilmografia("tipo=anime&papel=outro"), { tipo: "todos", papel: "todos" })
  );
  const escrito = escreverFiltrosFilmografia("foo=1&tipo=serie&papel=elenco", {
    tipo: "movie",
    papel: "crew",
  });
  ok_(
    "escreve os filtros e preserva os outros parametros",
    escrito.get("foo") === "1" && escrito.get("tipo") === "filme" && escrito.get("papel") === "equipa",
    escrito.toString()
  );
  const limpo = escreverFiltrosFilmografia("foo=1&tipo=filme&papel=equipa", {
    tipo: "todos",
    papel: "todos",
  });
  ok_(
    "os valores por omissao saem da URL",
    limpo.get("foo") === "1" && !limpo.has("tipo") && !limpo.has("papel"),
    limpo.toString()
  );
  const idaEVolta = lerFiltrosFilmografia(
    escreverFiltrosFilmografia("", { tipo: "tv", papel: "cast" })
  );
  ok_("ida e volta mantem o filtro", igual(idaEVolta, { tipo: "tv", papel: "cast" }), JSON.stringify(idaEVolta));
  const hook = ler("web/src/components/useFiltrosFilmografia.js");
  ok_(
    "o gancho usa useSearchParams com replace e le/escreve a URL",
    /useSearchParams\(\)/.test(hook) &&
      /replace: true/.test(hook) &&
      /lerFiltrosFilmografia/.test(hook) &&
      /escreverFiltrosFilmografia/.test(hook)
  );
  const filmografia = ler("web/src/components/FilmografiaPessoa.jsx");
  ok_(
    "a filmografia usa os filtros do URL e repoe o limite ao mudar de filtro",
    /useFiltrosFilmografia\(\)/.test(filmografia) &&
      /setTipo\(/.test(filmografia) &&
      /setPapel\(/.test(filmografia) &&
      /useEffect\(\(\) => \{\s*setLimite\(POR_PAGINA\);\s*\}, \[tipoAtivo, papelAtivo\]\)/.test(filmografia)
  );
}

console.log("");
console.log("  8) juntar lotes da filmografia");
{
  const base = [
    { id: 1, type: "anime", title: "A", role: "Eren", creditTypes: ["cast"] },
    { id: 2, type: "anime", title: "B", role: null, creditTypes: [] },
  ];
  const novos = [
    { id: 1, type: "anime", title: "A", role: "Director", creditTypes: ["crew"] },
    { id: 3, type: "anime", title: "C", role: "Voz", creditTypes: ["cast"] },
  ];
  const j = juntarFilmografia(base, novos);
  ok_(
    "junta lotes sem duplicar e mantem a ordem",
    j.length === 3 &&
      j[0].id === 1 &&
      j[0].role === "Eren · Director" &&
      igual(j[0].creditTypes, ["cast", "crew"]) &&
      j[1].id === 2 &&
      j[2].id === 3,
    JSON.stringify(j)
  );
  ok_(
    "titulos novos entram e listas vazias nao rebentam",
    j[2].title === "C" && juntarFilmografia(null, undefined).length === 0
  );
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
