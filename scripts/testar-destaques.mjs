// O slideshow do topo (`web/src/home/destaques.js`).
//
// A Home abria com o slideshow, perdeu-o em 1.7.6 quando o feed passou para o
// topo, e voltou a tê-lo a 2026-12-13. Este teste guarda as duas metades:
//   - a escolha dos destaques (funcao pura, com `backdrop`, sem repetidos);
//   - a Home a desenhar o `Hero` e a Categoria a usar a MESMA funcao.
//
// Sem ele, "o slideshow desapareceu da Home" volta a passar sem ninguem ver.
import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODULO = path.join(RAIZ, "web/src/home/destaques.js");
const HOME = path.join(RAIZ, "web/src/pages/Home.jsx");
const CATEGORIA = path.join(RAIZ, "web/src/pages/Category.jsx");
const MANIFESTO = path.join(RAIZ, "scripts", "testar.mjs");
const ESTE = fileURLToPath(import.meta.url);

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra) {
  if (cond) {
    console.log("  OK    " + nome);
    ok++;
  } else {
    console.log("  FALHA " + nome + (extra ? " -> " + extra : ""));
    falhou++;
  }
}

const item = (id, backdrop = "/b.jpg", rating = 8) => ({ id, title: "T" + id, backdrop, rating });
const rows = (listas) => listas.map((items, i) => ({ id: "row" + i, items }));

function casos(mod) {
  const casos = [];
  const add = (nome, cond, extra) => casos.push({ nome, cond, extra });

  {
    const r = mod.pickHeroes(rows([[item(1), item(2), { id: 3, title: "sem arte", rating: 8 }]]));
    add("so' entra quem tem backdrop", r.length === 2 && r.every((i) => i.backdrop), JSON.stringify(r.map((i) => i.id)));
  }

  {
    const r = mod.pickHeroes(rows([[item(1, "/b.jpg", 4), item(2, "/b.jpg", 7), item(3, "/b.jpg", 6.9)]]));
    add("nota baixa fica de fora", r.length === 1 && r[0].id === 2, JSON.stringify(r.map((i) => i.id)));
    add("a nota minima e' 7", mod.NOTA_MINIMA_DESTAQUE === 7, String(mod.NOTA_MINIMA_DESTAQUE));
    const semNota = mod.pickHeroes(rows([[{ id: 8, title: "sem nota", backdrop: "/b.jpg" }]]));
    add("sem nota fica de fora", semNota.length === 0, JSON.stringify(semNota.map((i) => i.id)));
  }

  {
    const r = mod.pickHeroes(rows([[item(1), item(1)], [item(1), item(2)]]));
    add("nao repete o mesmo titulo", r.length === 2 && new Set(r.map((i) => i.id)).size === 2, JSON.stringify(r.map((i) => i.id)));
  }

  {
    const r = mod.pickHeroes(rows([[item(1), item(2), item(3)], [item(4)]]), 2);
    add("respeita o limite", r.length === 2, String(r.length));
    add("o limite por omissao e' 6", mod.pickHeroes(rows([Array.from({ length: 9 }, (_, i) => item(i + 1))])).length === 6);
  }

  {
    add("sem rows devolve lista vazia", mod.pickHeroes([]).length === 0);
    add("sem nada nao rebenta", mod.pickHeroes(undefined).length === 0 && mod.pickHeroes(null).length === 0);
    add("uma row sem itens nao rebenta", mod.pickHeroes([{}, { items: null }]).length === 0);
    add("um item nulo na lista nao rebenta", mod.pickHeroes(rows([[null, item(7)]])).length === 1);
  }

  {
    const todos = [item(1), item(2), item(3), item(4), item(5), item(6), item(7), item(8)];
    const r = mod.pickHeroes(rows([todos]), 6);
    add("nao inventa titulos", r.every((i) => todos.some((x) => x.id === i.id)), JSON.stringify(r.map((i) => i.id)));
    add("devolve objectos iguais aos da lista", r.every((i) => todos.includes(i)));
  }

  return casos;
}

const mod = await import(pathToFileURL(MODULO).href + "?t=" + Date.now());

console.log("  1) a escolha dos destaques");
for (const c of casos(mod)) ok_(c.nome, c.cond, c.extra);

console.log("  2) a Home volta a abrir com o slideshow");
{
  const home = fs.readFileSync(HOME, "utf8");
  ok_("importa o Hero", /import Hero from "\.\.\/components\/Hero\.jsx";/.test(home));
  ok_("importa a escolha dos destaques", /import \{ pickHeroes \} from "\.\.\/home\/destaques\.js";/.test(home));
  ok_(
    "escolhe uma vez por catalogo",
    /const heroes = useMemo\(\(\) => pickHeroes\(rows\), \[rows\]\);/.test(home)
  );
  ok_("desenha o slideshow", /<Hero items=\{heroes\} fundoAmbiente=\{fundoAmbiente\} \/>/.test(home));
  ok_(
    "o fundo ambiente e' so' para quem nao tem fundo escolhido",
    /const fundoAmbiente = \(settings\.bgStyle \|\| "none"\) === "none";/.test(home)
  );
  const hero = fs.readFileSync(path.join(RAIZ, "web/src/components/Hero.jsx"), "utf8");
  const logos = fs.readFileSync(path.join(RAIZ, "web/src/components/useLogosTitulos.js"), "utf8");
  const css = fs.readFileSync(path.join(RAIZ, "web/src/styles.css"), "utf8");
  ok_("o Hero ja' nao desenha a camada desfocada", !/hero-ambiente/.test(hero));
  ok_(
    "o hero usa estrela SVG em vez do emoji",
    !/⭐/.test(hero) && /className="hero-rating"/.test(hero) && /function StarIcon/.test(hero)
  );
  ok_(
    "o hero pede o logotipo ao TMDB e cai no titulo",
    /useLogosTitulos\(list\.map/.test(hero) && /api\.logo\(/.test(logos) &&
      /await img\.decode\(\)/.test(logos) && /className="hero-logo"/.test(hero) && /logoAtual \?/.test(hero)
  );
  ok_(
    "o hero ocupa 80dvh e junta o texto em baixo",
    /height:\s*80dvh;/.test(css) &&
      !/height:\s*100dvh;/.test(css) &&
      /\.hero-content\s*\{[^}]*justify-content:\s*flex-end;/s.test(css)
  );
  ok_(
    "as capas escondem titulo e veu ate hover/foco",
    /\.card-portrait:not\(:has\(\.card-role\)\)\s+:is\(\.card-footer,\s*\.card-scrim\)\s*\{[^}]*opacity:\s*0;/s.test(css) &&
      /\.card-portrait:not\(:has\(\.card-role\)\):is\(:hover, :focus-visible, :focus-within\)[\s\S]{0,80}opacity:\s*1;/s.test(css)
  );
  ok_(
    "e marca o hero para a transicao sem preto",
    /className=\{`hero\$\{fundoAmbiente \? " com-ambiente" : ""\}`\}/.test(hero)
  );
  ok_(
    "a CSS tira o gradiente preto de baixo",
    /\.hero\.com-ambiente::before \{[\s\S]*?linear-gradient\(180deg, rgba\(0, 0, 0, 0\.85\)[\s\S]*?\}\n/.test(
      fs.readFileSync(path.join(RAIZ, "web/src/styles.css"), "utf8")
    )
  );
  ok_(
    "a CSS ja' nao tem a camada desfocada",
    !/\.hero-ambiente/.test(fs.readFileSync(path.join(RAIZ, "web/src/styles.css"), "utf8"))
  );
  ok_(
    "o fim do slide desvanece para a cor do fundo, sem mascara nem animacao",
    (() => {
      const css = fs.readFileSync(path.join(RAIZ, "web/src/styles.css"), "utf8");
      const bloco = css.match(/\.hero\.com-ambiente::after \{[\s\S]*?\n\}/);
      return (
        Boolean(bloco) &&
        /linear-gradient\(180deg, transparent 0%, var\(--bg-dark\) 100%\)/.test(bloco[0]) &&
        /z-index: 2/.test(bloco[0]) &&
        !/mask-image/.test(bloco[0]) &&
        !/animation/.test(bloco[0])
      );
    })()
  );
  ok_(
    "a Home desenha a rede de seguranca do fundo",
    /\{fundoAmbiente \? <div className="home-fundo"/.test(home)
  );
  {
    const css = fs.readFileSync(path.join(RAIZ, "web/src/styles.css"), "utf8");
    const bloco = css.match(/\.home-fundo \{[\s\S]*?\n\}/);
    ok_(
      "a rede de seguranca e' um gradiente fixo, sem animacao",
      Boolean(bloco) &&
        /position: fixed/.test(bloco[0]) &&
        /z-index: -1/.test(bloco[0]) &&
        /background:/.test(bloco[0]) &&
        !/animation/.test(bloco[0]),
      bloco ? "bloco encontrado" : "nao encontrei o bloco .home-fundo"
    );
  }
  ok_("o esqueleto enquanto carrega", /<HeroSkeleton \/>/.test(home));
  ok_(
    "a pagina sabe quando tem hero",
    /const temHero = !error && \(loading \|\| heroes\.length > 0\);/.test(home)
  );
  ok_(
    "o hero tira o espaco extra da nav",
    /home-page\$\{temHero \? " com-hero" : ""\}/.test(home)
  );
  // O feed continua a existir: o slideshow volta POR CIMA dele, nao o substitui.
  ok_("a Home nao monta a secao de atividade", !/FeedSection/.test(home));

  const categoria = fs.readFileSync(CATEGORIA, "utf8");
  ok_(
    "a Categoria usa a mesma funcao",
    /import \{ pickHeroes \} from "\.\.\/home\/destaques\.js";/.test(categoria)
  );
  ok_("e ja' nao tem a copia", !/function pickHeroes/.test(categoria));

  const manifesto = fs.readFileSync(MANIFESTO, "utf8");
  ok_(
    "o teste entra no test:completo (manifesto do runner)",
    manifesto.includes('"testar-destaques.mjs"')
  );
}

console.log("  3) mutacoes");
{
  const fonte = fs.readFileSync(MODULO, "utf8").replace(/\r\n/g, "\n");
  const mutacoes = [
    ["o slide sem imagem volta a entrar", "if (!i || !i.backdrop) return false;", "if (!i) return false;"],
    ["a nota baixa volta a entrar", "if (!Number.isFinite(nota) || nota < NOTA_MINIMA_DESTAQUE) return false;", "if (!Number.isFinite(nota)) return false;"],
    ["os repetidos voltam a entrar", "return seen.has(i.id) ? false : seen.add(i.id);", "return true;"],
    ["o limite deixa de cortar", "return pool.slice(0, n);", "return pool;"],
  ];

  for (const [nome, de, para] of mutacoes) {
    if (!fonte.includes(de)) {
      console.log("  FALHA MUTACAO IMPOSSIVEL (o codigo mudou): " + nome);
      falhou++;
      continue;
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "meida-destaques-mut-"));
    const ficheiro = path.join(dir, "destaques.js");
    fs.writeFileSync(ficheiro, fonte.replace(de, para));

    let apanhada;
    try {
      const mut = await import(pathToFileURL(ficheiro).href + "?m=" + Date.now());
      apanhada = casos(mut).some((c) => !c.cond);
    } catch {
      apanhada = true;
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }

    if (apanhada) {
      console.log("  OK    MUTACAO apanhada: " + nome);
      ok++;
    } else {
      console.log("  FALHA MUTACAO NAO DETECTADA: " + nome);
      falhou++;
    }
  }
}

console.log("  4) higiene");
{
  for (const [nome, texto] of [
    ["destaques.js", fs.readFileSync(MODULO, "utf8")],
    ["testar-destaques.mjs", fs.readFileSync(ESTE, "utf8")],
  ]) {
    ok_(nome + " sem CJK", !/[\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF]/.test(texto));
    ok_(nome + " sem caractere de substituicao", !texto.includes("\uFFFD"));
  }
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
