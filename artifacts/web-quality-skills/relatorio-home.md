# Medição web-quality-skills — Home (2026-12-27)

Skill `web-quality-skills` (commit `afa8da942115f2961fdbfa80807ea0b232ff6c00`),
instalada em `~/.agents/skills` depois da triagem do SkillSpector registada em
`DECISIONS.md` (D-29). Este relatório separa evidência de **campo** (indisponível),
**laboratório** (Lighthouse/Playwright) e **hipótese de código**. Inclui a linha
de base e a re-medição depois das correções (última secção).

## Condições da medição

- Instância temporária isolada em `http://127.0.0.1:5176/`, com `DB_DIR`
  temporária, catálogo em cache aquecido e TMDB real. Sessão **não autenticada**
  (Home de catálogo; sem feed, «Continuar a ver» nem modal de novidades).
- Lighthouse `13.9.1` fixado via `npx`, Chromium/Edge headless, perfil novo por
  execução, sem cache de browser.
- **Mobile:** preset por defeito do Lighthouse (412×823, DPR 1,75, CPU 4×,
  Slow 4G). **Desktop:** `--preset=desktop`.
- 3 execuções por modo (mediana e intervalo [mín–máx]). O hero é aleatório a
  cada carga, por isso o peso total varia. TTFB local 0–2 ms; não representa o
  Render nem a hibernação.
- Verificação manual com Playwright (Chromium headless 1248): 320×568, 375×812,
  640×400 (≈200% de zoom), 1280×800; teclado com 30 Tabs; árvore de
  acessibilidade via CDP; `prefers-reduced-motion: reduce` com espera de 7,8 s.
- **Campo (CrUX/RUM):** indisponível em `127.0.0.1` e o MEIDA não tem RUM.
  Tudo abaixo é laboratório local, não dados de utilizadores reais.

## Quadro de evidência

| Sinal | Condição | Resultado (mediana [mín–máx]) | Fonte |
| --- | --- | --- | --- |
| Performance mobile | Lighthouse mobile, 3× | **83** [62–90] | `lighthouse-summary.json` |
| Acessibilidade mobile | idem | **95** [95–95] | idem |
| Boas práticas mobile | idem | **100** [100–100] | idem |
| FCP mobile | idem | 801 ms [777–807] | idem |
| LCP mobile | idem | **4,49 s** [3,60–4,89] | idem |
| TBT mobile | idem | 116 ms [16–504] | idem |
| CLS mobile | idem | 0,017 [0,000–0,165] | idem |
| Peso mobile | idem | 2,27 MB [2,03–2,28]; 50 pedidos | idem |
| Performance desktop | `--preset=desktop`, 3× | **86** [83–98] | idem |
| Acessibilidade desktop | idem | **100** [100–100] | idem |
| Boas práticas desktop | idem | **100** [100–100] | idem |
| FCP desktop | idem | 213 ms [207–216] | idem |
| LCP desktop | idem | 1,19 s [0,98–1,36] | idem |
| TBT desktop | idem | 0 ms [0–0] | idem |
| CLS desktop | idem | **0,259** [0,000–0,259] | idem |
| Peso desktop | idem | 2,49 MB [2,34–2,75]; 64 pedidos | idem |

Limiares Core Web Vitals: LCP bom ≤ 2,5 s, mau > 4 s; CLS bom ≤ 0,1, mau
> 0,25. No mobile, o LCP foi mau em 2/3 execuções e «a melhorar» em 1/3. No
desktop, o CLS foi mau em 2/3 (0,259 em duas execuções e 0,000 numa).

### Decomposição do LCP mobile (execução 1, pior caso)

| Subparte | Duração |
| --- | --- |
| TTFB | 7,6 ms |
| Atraso do pedido (resource load delay) | 290 ms |
| Carga do recurso | 357 ms |
| Render delay do elemento | 502 ms |

O elemento LCP é `div.hero-bg` (imagem de fundo CSS). O
`lcp-discovery-insight` indica `requestDiscoverable=false`,
`priorityHinted=false` e `eagerlyLoaded=true`.

## Achados

### 1. LCP mobile mau: hero em background-image, seis imagens `w1280` e render tardio

- **Medido:** LCP mobile 4,49 s de mediana; `.hero-bg` não é descobrível no HTML
  inicial, não tem prioridade e é pintado por React depois do catálogo. A
  análise de descoberta dá `requestDiscoverable=false` e `priorityHinted=false`.
  As 6 imagens `w1280` do hero são pedidas sempre: 587 KB a 375 px e 490 KB a
  1280 px na carga inicial sem scroll (716 KB no total do Lighthouse mobile);
  cinco camadas estão a `opacity: 0`. O render delay foi 34–502 ms no mobile.
- **Código (hipótese):** `web/src/components/Hero.jsx:45` usa sempre `w1280`;
  `web/src/components/Hero.jsx:135-137` cria um `div.hero-bg` por entrada, todos
  com `backgroundImage` inline; `web/src/components/Hero.jsx:68` só filtra
  entradas com `heroBg`.
- **Recomendação:** servir o slide ativo como `<img>` com
  `fetchpriority="high"` (descobrível) e carregar apenas o ativo e o seguinte;
  usar `srcset`/`sizes` com variante mobile (por exemplo `w780`) e dimensões
  explícitas. Não fazer preload das 6 imagens. Confirmar com trace antes/depois.

### 2. Peso inicial excessivo: 1,65–2,0 MB de imagens antes de qualquer scroll

- **Medido:** em Playwright, sem scroll e após 4 s, a 375×812 carregaram 6 capas
  `w1280` (587 KB) e 33 posters `w342` (1,06 MB) = 1,65 MB de imagens; a
  1280×800, 6 capas (490 KB) e 47 posters (1,53 MB) = 2,0 MB. Há 80 cartões no
  DOM, todos com `loading="lazy"` (`web/src/components/MediaCard.jsx:64`), mas o
  browser vai buscando os que estão perto do viewport (33/47 de 80).
- **Outros pesos:** `logo.png` tem 500×500 px e 210 085 bytes e é usado como
  favicon em `web/index.html:6`; `icon-192.png` tem 35 KB; as fontes somam
  cerca de 59 KB; o JavaScript cerca de 124 KB (81 KB de transferência no
  índice). Total Lighthouse: 2,27–2,33 MB mobile, 2,39–2,75 MB desktop.
- **Recomendação:** trocar o favicon por tamanhos próprios (32/48/180 px ou
  WebP/ICO) em vez do PNG 500×500; usar `srcset`/`sizes` nos posters e nas capas;
  adiar a renderização das linhas abaixo da dobra (ou limitar os primeiros
  cartões) e confirmar a redução contando pedidos. Não alterar a identidade
  visual.

### 3. CLS desktop mau: troca da fonte Manrope

- **Medido:** 0,259 em 2 de 3 execuções desktop; os culpados são dois
  deslocamentos do `body` (0,196 + 0,063), o primeiro atribuído à webfont
  `manrope-latin.v23.25.woff2`. No mobile, a execução 1 teve 0,165 (Manrope) e
  as restantes ~0. As fontes usam `font-display: swap` em
  `web/src/styles.css:7-36`; não há `<link rel="preload">` de fontes em
  `web/dist/index.html` nem fallback com `size-adjust`.
- **Nota:** as fontes carregam depressa no servidor local; a variação entre
  execuções (0,000 a 0,259) mostra que o resultado depende do momento da troca.
  Numa rede lenta o risco não é menor.
- **Recomendação:** pré-carregar as fontes críticas ou definir uma fonte de
  fallback com `size-adjust`/`ascent-override`; para texto não crítico,
  `font-display: optional`. Voltar a medir CLS desktop nas mesmas 3 execuções.

### 4. TBT e trabalho na main thread no mobile

- **Medido:** TBT mobile 116 ms de mediana, intervalo 16–504 ms; a performance
  mobile variou 62–90. Na execução 1, o trabalho da main thread foi 2,2 s
  (`Other` 1,12 s, `Style & Layout` 532 ms, avaliação de scripts 479 ms), com
  ~52 ms de forced reflow atribuído ao chunk `index-B4oefu1t.js` e ~26 KiB de
  JavaScript não usado (estimativa sobre 81 KB de transferência do índice). No
  desktop o TBT foi 0 ms em todas as execuções.
- **Hipótese:** 80 cartões e 6 camadas de hero no DOM, mais o custo de
  renderização/hidratação do React. O relatório não isola uma função concreta;
  «Other» é trabalho genérico do browser.
- **Recomendação:** perfilhar com trace na execução pior antes de otimizar;
  reduzir trabalho de estilo/layout e adiar linhas abaixo da dobra. Só dividir
  JavaScript se o trace mostrar ganho real. Re-medir com a mesma carga.

### 5. Acessibilidade mobile: Lighthouse 95 por `color-contrast` nas linhas com animação de revelação

- **Medido:** 3/3 execuções mobile falham apenas `color-contrast`, em 2 nós:
  `h2.row-title` «Filmes populares» e `a.row-more` «Ver todos». No desktop a
  acessibilidade foi 100 em 3/3.
- **Verificação manual (375×812):** antes do scroll, a secção «Filmes populares»
  estava a `opacity: 0,042` e «Séries populares» a `opacity: 0`; depois de
  `scrollIntoView` e 900 ms, «Filmes populares» ficou a `opacity: 1` e «Séries
  populares» a 0,29 a entrar. Em repouso, o título é `rgb(255,255,255)` sobre
  `#070708` = **20,14:1**; «Ver todos» é branco a 60% (composto RGB 156,156,156)
  = **7,32:1**. Ambos passam WCAG AA.
- **Causa (código):** `.catalog-page.home .rows > *` em
  `web/src/styles.css:1991-2008` aplica `animation: row-reveal` com
  `animation-timeline: view()`, que começa em `opacity: 0`; as linhas fora do
  ecrã ficam transparentes no DOM e o axe mede-as nesse estado (e quem faz
  scroll vê texto com contraste baixo durante a entrada).
- **Recomendação:** animar apenas `transform` (ou começar em `opacity: 1` e
  revelar com deslocação/`clip-path`), deixando o título e «Ver todos» sem fade
  de opacidade. Manter a regra de `prefers-reduced-motion` que já desliga a
  animação. Repetir o Lighthouse mobile para confirmar.

## Verificação manual (Playwright, 2026-12-27)

| Verificação | Resultado |
| --- | --- |
| Alvos de toque (375×812) | 106 controlos visíveis; 0 abaixo de 24×24 px |
| Teclado | 30 paragens de Tab; 0 controlos visíveis sem anel de foco (amostra com `outline: solid 2px`); 1 paragem oculta (campo de pesquisa fechado); sem armadilha em 30 Tabs |
| Árvore de acessibilidade | 0 controlos interativos sem nome; marcos `banner`, `navigation`, `main`, `form`; 1 `h1` (hero), 4 `h2` (linhas), 80 `h3` (cartões); 90 links, 17 botões |
| Movimento reduzido | slide ativo ficou no 0 durante 7,8 s; `animationName` das linhas = `none` |
| Reflow / zoom | sem scroll horizontal a 320×568, 375×812, 640×400 e 1280×800; título do hero visível em todos |
| Títulos longos | a 320 e 375 px o título do hero fica limitado a 2 linhas (65 px visíveis de 97 px); a 640×400 cabe em 37/37 px |
| Consola | 0 erros de página ou de consola na sessão mobile |

Observação: a sessão não autenticada não mostrou o modal «Novidades»; o estado
com login, feed e «Continuar a ver» não foi medido. O contraste de texto sobre
a imagem do hero não foi medido numericamente (só visível no screenshot).

## Limites

- Sem dados de campo (CrUX/RUM) e sem medir a produção em `meida.onrender.com`;
  o servidor local tem TTFB de 0–2 ms e não representa o Render.
- Só Home não autenticada, em Chromium (Edge x64 emulado); sem Firefox, Safari,
  dispositivo móvel real ou leitor de ecrã real (a árvore de acessibilidade e o
  teclado foram verificados por automação).
- Métricas de laboratório com 3 execuções; a variabilidade do hero aleatório e
  da troca de fontes explica parte do intervalo (por exemplo, performance mobile
  62–90 e CLS desktop 0–0,259).
- O Lighthouse cobre um subconjunto de WCAG; um score 100 não prova conformidade.
- Nenhuma correção de código foi feita nesta tarefa; as recomendações acima
  precisam de autorização própria.

## Correções aplicadas e re-medição (2026-12-27)

Aplicadas depois da linha de base, com o mesmo servidor temporário, Lighthouse
13.9.1 e 3 execuções por modo:

- **Hero** (`web/src/components/Hero.jsx`): `.hero-bg` passou de `div` com
  `backgroundImage` para `<img>`. Só recebem `src` o slide ativo, o anterior e o
  seguinte; `srcSet` w780/w1280 nos backdrops e w342/w500/w780 nos posters. O
  ativo leva `fetchpriority="high"` e os outros `low`. As imagens são
  decorativas (`alt=""`, `aria-hidden="true"`).
- **Imagens e favicon** (`web/src/components/MediaCard.jsx`, `web/index.html`,
  `web/public/favicon-32.png`): cartões com `srcSet` w185/w342/w500 (e
  w300/w500/w780 em landscape) e `sizes` igual à largura do cartão; favicon
  32×32 de 1,9 KB substitui o `logo.png` 500×500 de 210 KB no
  `<link rel="icon">`. O `logo.png` fica no repositório para compatibilidade.
- **Fontes** (`web/src/styles.css`, `web/index.html`): `font-display: optional`
  nas quatro faces e preload das duas fontes latin (Manrope 24 KB, Archivo
  35 KB).
- **Linhas** (`web/src/styles.css`): `row-reveal` anima só `transform`; a
  opacidade fica sempre a 1.
- **Layout** (`web/src/settings/SettingsContext.jsx`): `data-bg`,
  `--card-w` e `--poster-ratio` passaram para `useLayoutEffect`. O
  `data-bg="none"` aplicado depois da primeira pintura mudava o hero do
  esqueleto (margem e altura diferentes) para o hero real e causava CLS de
  0,196 no desktop.

### Antes → depois (mediana [mín–máx])

| Sinal | Antes mobile | Depois mobile | Antes desktop | Depois desktop |
| --- | --- | --- | --- | --- |
| Performance | 83 [62–90] | **95** [94–95] | 86 [83–98] | **99** [99–99] |
| Acessibilidade | 95 [95–95] | **100** [100–100] | 100 [100–100] | 100 [100–100] |
| Boas práticas | 100 | 100 | 100 | 100 |
| FCP | 801 ms [777–807] | 779 ms [769–1230] | 213 ms [207–216] | 336 ms [333–338] |
| LCP | 4,49 s [3,60–4,89] | 2,93 s [2,86–3,04] | 1,19 s [0,98–1,36] | 0,90 s [0,84–0,93] |
| TBT | 116 ms [16–504] | 32,5 ms [13–48,5] | 0 ms [0–0] | 0 ms [0–0] |
| CLS | 0,017 [0,000–0,165] | **0** [0,000–0,010] | 0,259 [0,000–0,259] | **0** [0,000–0,000] |
| Peso | 2 266 KB [2 028–2 276] | 1 407 KB [1 383–1 461] | 2 490 KB [2 336–2 752] | 976 KB [943–996] |
| Pedidos | 50 | 45 | 64 | 59 |

**Leitura:**

- **Desktop (foco):** 99/100/100; CLS 0 em 3/3; LCP 0,90 s (bom); TBT 0; peso
  cai 61% (2 490 → 976 KB). O FCP subiu 123 ms por `font-display: optional`
  (o texto espera até ~100 ms pela fonte); continua bom (≤1,8 s) e é o preço
  para um CLS 0 estável.
- **Mobile:** 95/100/100; LCP baixou de 4,49 s para 2,93 s, mas ainda é «a
  melhorar» (>2,5 s); TBT 32,5 ms; CLS 0; peso 1 407 KB. O `color-contrast`
  desapareceu (100 em 3/3).
- **Rede:** o desktop passou a pedir 2 imagens de hero `w1280` (em vez de 6) e
  46 posters `w185` (em vez de 47 `w342`); o mobile pede 2 hero `w780` (em vez
  de 6 `w1280`) e 32 posters `w342`. O favicon passou a 1,9 KB em vez de
  `logo.png` 210 KB; o `logo.png` já não entra na rede.
- **LCP mobile:** `priorityHinted=true` (o `fetchpriority="high"` conta), mas
  `requestDiscoverable=false`: o URL do backdrop só existe depois de
  `/api/catalog` e do React. Para LCP bom seria preciso pré-carregar o hero a
  partir da resposta do catálogo (ou SSR dessa imagem) e/ou adiar mais o slide
  seguinte e os pósteres; não foi feito nesta tarefa.
- **Acessibilidade:** Lighthouse 100 em mobile e desktop (3/3); o único
  falhanço anterior (`color-contrast` nas linhas) desapareceu. O screenshot
  final confirma o hero e os cartões visíveis; as imagens decorativas do hero
  ficam fora da árvore de acessibilidade.

**Limites desta re-medição:** mesmas condições da linha de base (servidor local,
 sem sessão, 3 execuções); sem CrUX/RUM; só Chromium/Edge. O outlier de FCP
mobile (1,23 s na execução 1) não alterou a mediana. A verificação manual
completa de teclado, alvos e árvore AX continua a ser a da linha de base
(`manual-checks.json`); as mudanças de DOM foram o `<img>` decorativo do hero e
os `srcSet` dos cartões, além da animação e das fontes.

## Ficheiros

- `artifacts/web-quality-skills/lighthouse/mobile-{1,2,3}.json` e
  `desktop-{1,2,3}.json` — relatórios Lighthouse da linha de base.
- `artifacts/web-quality-skills/lighthouse-after/mobile-{1,2,3}.json` e
  `desktop-{1,2,3}.json` — relatórios depois das correções; `*.jpg` são os
  screenshots finais da execução 1.
- `artifacts/web-quality-skills/lighthouse-summary.json` e
  `lighthouse-after-summary.json` — resumos por execução e medianas.
- `artifacts/web-quality-skills/manual-checks.json` — verificações manuais.
- `artifacts/web-quality-skills/skillspector-repo.json` e
  `skillspector-skills.json` — scans do SkillSpector.
- `artifacts/web-quality-skills/mobile-1.png` e `home-mobile.png` — capturas
  da linha de base.
