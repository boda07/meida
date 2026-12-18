// Elenco de vozes e equipa técnica de anime na ficha.
//
// O `cast` do anime era staff; agora `cast` e' o elenco de vozes real
// (characters + voiceActors) e `crew` e' a equipa tecnica (staff). A AniList
// ja' e' consultada para o id e o banner; a mesma consulta pede staff,
// studios, characters e voiceActors. Este teste cobre a normalizacao pura e
// confirma que as duas consultas e a ficha usam os dados.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizarCreditosAnilist } from "../server/src/services/jikan/anilist.js";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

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

const pessoa = (id, nome, imagem = null) => ({
  id,
  name: { full: nome },
  image: imagem ? { large: imagem } : null,
});

const personagem = (id, nome, imagem = null) => ({
  id,
  name: { full: nome },
  image: imagem ? { large: imagem } : null,
});

const voz = (id, nome, idioma = "Japanese", imagem = null) => ({
  id,
  name: { full: nome },
  languageV2: idioma,
  image: imagem ? { large: imagem } : null,
});

console.log("");
console.log("  1) staff -> equipa tecnica e realizadores");
{
  const media = {
    staff: {
      edges: [
        { role: "Original Creator", node: pessoa(1, "Hajime Isayama", "https://img/1.jpg") },
        { role: "Director", node: pessoa(2, "Tetsurou Araki", "https://img/2.jpg") },
        { role: "Assistant Director", node: pessoa(3, "Masashi Koizuka") },
        { role: "Director", node: pessoa(2, "Tetsurou Araki", "https://img/2.jpg") },
        { role: "Sub Character Design", node: pessoa(3, "Masashi Koizuka") },
        { role: "Character Design", node: pessoa(4, "Kyouji Asano") },
      ],
    },
    studios: {
      edges: [
        { isMain: false, node: { id: 10, name: "Pony Canyon" } },
        { isMain: true, node: { id: 11, name: "WIT STUDIO" } },
        { isMain: true, node: { id: 12, name: "WIT STUDIO" } },
      ],
    },
    characters: {
      edges: [
        {
          role: "MAIN",
          node: personagem(100, "Eren Yeager", "https://img/eren.jpg"),
          voiceActors: [
            voz(200, "Bryce Papenbrook", "English", "https://img/bryce.jpg"),
            voz(201, "Yuuki Kaji", "Japanese", "https://img/yuuki.jpg"),
          ],
        },
        {
          role: "MAIN",
          node: personagem(101, "Mikasa Ackerman", "https://img/mikasa.jpg"),
          voiceActors: [voz(202, "Yui Ishikawa", "Japanese", "https://img/yui.jpg")],
        },
      ],
    },
  };
  const c = normalizarCreditosAnilist(media);
  ok_("equipa tecnica tem as pessoas unicas", c.crew.length === 4, "n=" + c.crew.length);
  ok_(
    "a primeira ocupacao fica como papel",
    c.crew[0].name === "Hajime Isayama" && c.crew[0].role === "Original Creator"
  );
  ok_("a imagem vem no perfil", c.crew[0].profile === "https://img/1.jpg");
  ok_(
    "pessoa repetida nao duplica na equipa",
    c.crew.filter((p) => p.name === "Tetsurou Araki").length === 1
  );
  ok_(
    "realizadores incluem Director e Assistant Director",
    igual(c.directors.map((p) => p.name), ["Tetsurou Araki", "Masashi Koizuka"]),
    JSON.stringify(c.directors)
  );
  ok_(
    "o papel de realizador fica guardado",
    c.directors[0].role === "Director" && c.directors[1].role === "Assistant Director"
  );
  ok_(
    "realizador repetido nao duplica",
    c.directors.filter((p) => p.name === "Tetsurou Araki").length === 1
  );
  const cargosDirecao = normalizarCreditosAnilist({
    staff: {
      edges: [
        { role: "Director", node: pessoa(30, "Realizador") },
        { role: "Assistant Director", node: pessoa(31, "Assistente") },
        { role: "Art Director", node: pessoa(32, "Arte") },
        { role: "Director of Photography", node: pessoa(33, "Fotografia") },
        { role: "Animation Director", node: pessoa(34, "Animacao") },
        { role: "Chief Animation Director", node: pessoa(35, "Animacao Chefe") },
      ],
    },
  });
  ok_(
    "realizadores excluem Art Director, Director of Photography e Animation Director",
    igual(cargosDirecao.directors.map((p) => p.name), ["Realizador", "Assistente"]),
    JSON.stringify(cargosDirecao.directors)
  );
  ok_(
    "Assistant Director fica nos realizadores",
    cargosDirecao.directors.some((p) => p.name === "Assistente" && p.role === "Assistant Director"),
    JSON.stringify(cargosDirecao.directors)
  );
  ok_(
    "os cargos excluidos continuam na equipa tecnica",
    cargosDirecao.crew.some((p) => p.name === "Arte") &&
      cargosDirecao.crew.some((p) => p.name === "Fotografia") &&
      cargosDirecao.crew.some((p) => p.name === "Animacao"),
    JSON.stringify(cargosDirecao.crew)
  );
  ok_("estudios principais primeiro e sem repetir", igual(c.studios, ["WIT STUDIO"]), JSON.stringify(c.studios));
  ok_(
    "argumentistas incluem Original Creator",
    c.writers.length === 1 && c.writers[0].name === "Hajime Isayama" && c.writers[0].role === "Original Creator",
    JSON.stringify(c.writers)
  );

  ok_("elenco de vozes tem personagem e voice actor", c.cast.length === 2, "n=" + c.cast.length);
  ok_(
    "o personagem guarda nome e imagem",
    c.cast[0].character === "Eren Yeager" && c.cast[0].characterImage === "https://img/eren.jpg"
  );
  ok_(
    "o voice actor guarda nome e imagem",
    c.cast[0].voiceActor === "Yuuki Kaji" && c.cast[0].voiceActorImage === "https://img/yuuki.jpg"
  );
  ok_(
    "prefere o voice actor japones quando ha varios",
    c.cast[0].language === "Japanese" && c.cast[1].voiceActor === "Yui Ishikawa"
  );
}

console.log("");
console.log("  2) limites, nomes e casos vazios");
{
  const muitos = Array.from({ length: 15 }, (_, i) => ({
    role: i === 0 ? "Director" : "Animator",
    node: pessoa(i + 1, `Pessoa ${i + 1}`),
  }));
  const c = normalizarCreditosAnilist({ staff: { edges: muitos } });
  ok_("equipa tecnica traz todos os nomes", c.crew.length === 15, "n=" + c.crew.length);
  ok_(
    "realizadores ficam limitados a 4",
    normalizarCreditosAnilist({
      staff: {
        edges: Array.from({ length: 6 }, (_, i) => ({
          role: "Director",
          node: pessoa(i + 1, `D ${i + 1}`),
        })),
      },
    }).directors.length === 4
  );

  const semFull = normalizarCreditosAnilist({
    staff: { edges: [{ role: "Director", node: { id: 9, name: { first: "Ana", last: "Silva" } } }] },
  });
  ok_("nome sem full usa first + last", semFull.crew[0]?.name === "Ana Silva", JSON.stringify(semFull.crew));

  const escritores = normalizarCreditosAnilist({
    staff: {
      edges: [
        { role: "Series Composition", node: pessoa(20, "Compositor") },
        { role: "Script", node: pessoa(21, "Roteirista 1") },
        { role: "Script Supervisor", node: pessoa(22, "Supervisor") },
        { role: "Original Creator", node: pessoa(23, "Criador") },
        { role: "Music", node: pessoa(24, "Musico") },
        { role: "Script", node: pessoa(21, "Roteirista 1") },
      ],
    },
  });
  ok_(
    "argumentistas incluem Series Composition, Script e Original Creator",
    igual(escritores.writers.map((p) => p.name), ["Compositor", "Roteirista 1", "Criador"]),
    JSON.stringify(escritores.writers)
  );
  ok_(
    "Script Supervisor nao entra como argumentista",
    !escritores.writers.some((p) => p.name === "Supervisor")
  );
  const muitosArgumentistas = normalizarCreditosAnilist({
    staff: {
      edges: Array.from({ length: 8 }, (_, i) => ({
        role: "Script",
        node: pessoa(i + 30, "Escritor " + (i + 1)),
      })),
    },
  });
  ok_(
    "argumentistas ficam limitados a 6",
    muitosArgumentistas.writers.length === 6,
    "n=" + muitosArgumentistas.writers.length
  );

  const semPrincipal = normalizarCreditosAnilist({
    studios: {
      edges: [
        { isMain: false, node: { name: "Estudio A" } },
        { isMain: false, node: { name: "Estudio B" } },
      ],
    },
  });
  ok_(
    "sem isMain mostra os estudios que houver",
    igual(semPrincipal.studios, ["Estudio A", "Estudio B"]),
    JSON.stringify(semPrincipal.studios)
  );

  const vazio = normalizarCreditosAnilist(null);
  ok_(
    "media nula devolve listas vazias",
    igual(vazio, { cast: [], crew: [], directors: [], writers: [], studios: [] })
  );
  ok_(
    "staff sem nome e' ignorado",
    normalizarCreditosAnilist({ staff: { edges: [{ role: "Director", node: {} }] } }).crew.length === 0
  );

  const vozes = normalizarCreditosAnilist({
    characters: {
      edges: [
        {
          role: "MAIN",
          node: personagem(1, "Eren", "https://img/e.jpg"),
          voiceActors: [voz(10, "Voz EN", "English"), voz(11, "Voz JP", "Japanese")],
        },
        {
          role: "MAIN",
          node: personagem(2, "Mikasa"),
          voiceActors: [voz(12, "Voz EN", "English")],
        },
        { role: "SUPPORTING", node: personagem(3, "Sem Voz"), voiceActors: [] },
        {
          role: "SUPPORTING",
          node: personagem(1, "Eren repetido"),
          voiceActors: [voz(13, "Outra Voz", "Japanese")],
        },
        {
          role: "SUPPORTING",
          node: { id: 4, name: { first: "Armin", last: "Arlert" } },
          voiceActors: [voz(14, "Marina Inoue", "Japanese")],
        },
      ],
    },
  });
  ok_(
    "sem japones usa o primeiro voice actor",
    vozes.cast[1]?.voiceActor === "Voz EN" && vozes.cast[1]?.language === "English"
  );
  ok_("personagem sem voice actor fica de fora", vozes.cast.length === 3, "n=" + vozes.cast.length);
  ok_(
    "personagem repetido nao duplica",
    vozes.cast.filter((v) => v.character === "Eren").length === 1
  );
  ok_("nome do personagem sem full usa first + last", vozes.cast[2]?.character === "Armin Arlert");

  const muitasVozes = normalizarCreditosAnilist({
    characters: {
      edges: Array.from({ length: 15 }, (_, i) => ({
        role: "MAIN",
        node: personagem(i + 1, `Personagem ${i + 1}`),
        voiceActors: [voz(i + 1, `Voz ${i + 1}`)],
      })),
    },
  });
  ok_("elenco de vozes fica limitado a 10", muitasVozes.cast.length === 10, "n=" + muitasVozes.cast.length);
}

console.log("");
console.log("  3) as consultas AniList pedem staff, studios, characters e voiceActors");
{
  const fonte = fs.readFileSync(path.join(RAIZ, "server", "src", "services", "jikan", "anilist.js"), "utf8");
  const staff = (
    fonte.match(/staff\(perPage:25,sort:\[RELEVANCE,ID\]\)\{edges\{role node\{id name\{full\} image\{large medium\}\}\}\}/g) || []
  ).length;
  const studios = (fonte.match(/studios\{edges\{isMain node\{id name\}\}\}/g) || []).length;
  const characters = (
    fonte.match(
      /characters\(perPage:10,sort:\[ROLE,RELEVANCE,ID\]\)\{edges\{role node\{id name\{full\} image\{large medium\}\} voiceActors\(sort:\[RELEVANCE,ID\]\)\{id name\{full\} image\{large medium\} languageV2\}\}\}/g
    ) || []
  ).length;
  ok_("as duas consultas pedem staff", staff === 2, "encontrados " + staff);
  ok_("as duas consultas pedem studios", studios === 2, "encontrados " + studios);
  ok_("as duas consultas pedem characters e voiceActors", characters === 2, "encontrados " + characters);
  ok_("getAnilistMeta usa cache v5", /anilistmeta:v5:/.test(fonte) && /ANILIST_META_CACHE/.test(fonte));
  ok_(
    "a cache v4 ainda serve de recurso para a equipa",
    /ANILIST_META_V4/.test(fonte) && /v4\.value\?\.id/.test(fonte)
  );
  ok_(
    "a cache v3 ainda serve de recurso",
    /ANILIST_META_V3/.test(fonte) && /v3\.value\?\.id/.test(fonte)
  );
  ok_(
    "a cache v2 ainda serve de recurso para a equipa",
    /ANILIST_META_V2/.test(fonte) && /v2\.value\?\.id/.test(fonte) && /v2\.value\.cast/.test(fonte)
  );
  ok_(
    "a cache antiga ainda serve de recurso para o id",
    /ANILIST_META_ANTIGA/.test(fonte) && /antiga\.value\?\.id/.test(fonte)
  );
  ok_("o fallback dos detalhes usa normalizarCreditosAnilist", /const creditos = normalizarCreditosAnilist\(full\)/.test(fonte));
  ok_("o fallback devolve crew", /crew: creditos\.crew/.test(fonte));
}

console.log("");
console.log("  4) a ficha recebe e mostra os creditos");
{
  const detalhes = fs.readFileSync(path.join(RAIZ, "server", "src", "services", "jikan", "detalhes.js"), "utf8");
  ok_(
    "getAnimeDetails le cast/crew/directors/writers/studios do AniList",
    /cast = \[\],\s*crew = \[\],\s*directors = \[\],\s*writers = \[\],\s*studios = \[\]/.test(detalhes)
  );
  ok_("e devolve os cinco campos", /cast,\s*crew,\s*directors,\s*writers,\s*studios,/.test(detalhes));

  const details = fs.readFileSync(path.join(RAIZ, "web", "src", "pages", "Details.jsx"), "utf8");
  ok_("a ficha importa CreditosAnime", /import CreditosAnime from "\.\.\/components\/CreditosAnime\.jsx"/.test(details));
  ok_("e so' mostra em anime", /\{details\.isAnime && <CreditosAnime details=\{details\} \/>\}/.test(details));

  const comp = fs.readFileSync(path.join(RAIZ, "web", "src", "components", "CreditosAnime.jsx"), "utf8");
  ok_(
    "mostra Elenco de vozes e Equipa técnica",
    /t\("Elenco de vozes"\)/.test(comp) && /t\("Equipa técnica"\)/.test(comp)
  );
  ok_(
    "mostra Realizadores, Argumentistas, Estúdios, Outros créditos e o botao ver toda a equipa",
    /t\("Realizadores"\)/.test(comp) &&
      /t\("Argumentistas"\)/.test(comp) &&
      /t\("Estúdios"\)/.test(comp) &&
      /t\("Outros créditos"\)/.test(comp) &&
      /t\("Ver toda a equipa"\)/.test(comp) &&
      /t\("Ver menos"\)/.test(comp)
  );
  ok_(
    "mostra o voice actor com o nome do personagem",
    /v\.character/.test(comp) &&
      /v\.voiceActor/.test(comp) &&
      /t\("Voz: \{nome\}", \{ nome: v\.voiceActor \}\)/.test(comp)
  );
  ok_(
    "usa a imagem do personagem e do voice actor",
    /imageUrl\(v\.characterImage\)/.test(comp) && /imageUrl\(v\.voiceActorImage\)/.test(comp)
  );
  ok_("usa a imagem do staff", /imageUrl\(p\.profile\)/.test(comp));
  ok_(
    "tem fallback de iniciais",
    /credito-iniciais/.test(comp) && /iniciais\(v\.character\)/.test(comp) && /iniciais\(p\.name\)/.test(comp)
  );

  const css = fs.readFileSync(path.join(RAIZ, "web", "src", "styles.css"), "utf8");
  ok_(
    "o bloco de creditos tem estilos",
    /\.details-creditos \{/.test(css) && /\.creditos-lista \{/.test(css) && /\.credito-foto \{/.test(css)
  );
  ok_(
    "o elenco de vozes tem estilos proprios",
    /\.credito-voz \{/.test(css) && /\.credito-voz-foto \{/.test(css) && /\.creditos-subtitulo \{/.test(css)
  );
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
