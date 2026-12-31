# SKILLS — runbooks do MEIDA

Competências operacionais para o agente (e para o mantenedor) correr **quando o
pedido bate com o gatilho**. Não são passos obrigatórios em todas as tarefas: vê
a tabela, escolhe a skill certa e segue a condição de paragem.

| Skill | Gatilho | Comando/ferramenta principal |
| --- | --- | --- |
| 1. Perfil e decisão de performance | «está lento», suspeita de CPU, ou avaliar Rust/otimização | `rust-anything analyze/profile/worth-it` |
| 2. Benchmark antes/depois | mudança de desempenho ou cache | carga de teste própria + medição repetida |
| 3. Testes do servidor | mudança em `server/` | `npm --prefix server test` + testes focados |
| 4. Texto e encoding | qualquer ficheiro alterado | `verificar-cjk.mjs` + `git diff --check` |
| 5. Frontend, i18n e SOLID | mudança em `web/` | `npm run build`, `npm run lint`, scripts i18n/SOLID |
| 6. Base de dados e migrações | tabela, coluna, export/import | migração nova + testes de store/importação |
| 7. Release e changelogs | publicar versão (só com autorização) | bump + changelogs + `npm run app:publish` |
| 8. Binários e x86 | dependência nativa, instalador, build | `verificar-x86.ps1`, `verificar-release.mjs`, teste de atualização |
| 9. Segurança e proxy | auth, proxy, SSRF, rate limit, Watch Party | testes de segurança + checklist |
| 10. Registar decisão ou ideia | escolha duradoura ou ideia nova | `DECISIONS.md` / `IDEIAS.md` |
| 11. Auditar skills/MCP de terceiros | instalar skill, plugin ou servidor MCP de terceiros | `skillspector scan ... --no-llm` + revisão manual |
| 12. Avaliar API pública externa | procurar API gratuita para uma funcionalidade | catálogo `public-apis` + checklist de integração |
| 13. Qualidade web, performance e acessibilidade | revisão de UI/WCAG, Core Web Vitals ou carregamento lento no frontend | `web-quality-skills` + Lighthouse/Chrome DevTools |
| 14. Abrir a app local para teste manual | ver um ecrã/fluxo no browser com conta, sem tocar na base real nem no FadeHost | `npm run abrir:local` (`scripts/abrir-app-local.mjs`) |
| 15. Skills locais do repo | escolher/editar uma skill em `skills/` | `skills/*/SKILL.md` + SkillSpector (runbook 11) |

---

## 1. Perfil e decisão de performance (`rust-anything`)

**Quando usar:** antes de otimizar, portar para Rust, trocar biblioteca ou
quando alguém disser que uma rota «está lenta», sem saber onde passa o tempo.

**Instalar/correr no Windows ARM64:** o `npx rust-anything` não tem binário
pré-compilado para `win32-arm64` (o CLI responde que não há prebuilt). Usa uma
release oficial x64 (corre emulada) ou `cargo install rust-anything`. Confirma
sempre a versão e o `SHA256SUMS` da release descarregada do GitHub
(`erkamyaman/rust-anything`).

**Fluxo recomendado** (exemplo com o backend em `server/`):

```bash
# 1) Mapa estático do backend (não altera nada)
rust-anything analyze server --include '**' --exclude 'test/**' --exclude 'data/**' --json > /tmp/meida-analyze.json

# 2) Perfil com uma carga real (script temporário fora do projeto, com DB_DIR temporário)
rust-anything profile server --lang ts -- node C:/caminho/temporario/workload.mjs

# 3) Veredicto e teto teórico; guardar o JSON se quiseres comparar depois
rust-anything worth-it server --lang ts --json -- node C:/caminho/temporario/workload.mjs
```

**Como ler:**

- **Self** é o tempo dentro da função; **Total (inclusive)** inclui tudo o que
  ela chama. Middleware como `handle`, `seguir` e `requireAuth` aparece com
  totais enormes só porque inclui o handler seguinte e `next()`.
- **Ceiling** é o máximo teórico se a função demorasse zero (lei de Amdahl). Um
  teto abaixo de 1,3x não paga o trabalho; um teto alto com self pequeno costuma
  significar tempo nativo/I/O escondido dentro da função (fs, crypto, zlib,
  SQLite, JSON).
- **Escolhe a classe:** `recommended` é o que vale a pena experimentar;
  `experimental` pede revisão; se só aparecer `experimental` ou `unsuitable`,
  não portes ainda.
- **Olha para o que uma porta não resolve:** chamadas `next`/callbacks não
  atravessam o bridge; tempo à espera de rede, disco, SQLite ou compressão
  nativa continua lá depois de portar. Em Rust, uma função chamada por item
  ainda paga o bridge por item (ou precisa de `--batch`).

**Caso real (2026-12-27):** no MEIDA, o perfil de 18 rotas deu 77% do tempo em
runtime/bibliotecas nativas e 0 candidatos `recommended`; `cacheGetTtl` aparecia
com 61% inclusive mas só ~21–32 ms próprios — quase tudo `existsSync`/`readFileSync`/
`JSON.parse`. A correção certa foi cache em memória em JS, não Rust (ver
`DECISIONS.md` D-20/D-21). O ganho medido foi de ~45 para ~142 pedidos/s.

**Condição de paragem:** não portar quando o teto do código do projeto não
chega ao alvo, quando o tempo está em runtime/I/O, ou quando há uma correção
mais barata em JS (cache, menos chamadas, menos dados, batch). Se o perfil
mostrar CPU pura em JS acima do alvo e sem correção simples, então avalia a
porta com o `SKILLS` próprio do CLI (`bridge`/`record`/`gate`).

---

## 2. Benchmark antes/depois

**Quando usar:** qualquer mudança que diga «mais rápido» ou «menos memória».

1. **Define a carga antes de mexer.** Um script temporário (fora do projeto ou
   removido no fim) que arranca o backend real com `DB_DIR` temporário, porta
   efémera (`0` ou livre), dados sintéticos representativos e uma lista fixa de
   rotas. Bloqueia `fetch` externo (Anikoto/TMDB) para o resultado ser local.
2. **Aquece e mede a linha de base.** Faz uma ronda de aquecimento (para as
   caches de memória carregarem) e pelo menos 3 execuções medidas; guarda a
   mediana e os pedidos por segundo.
3. **Aplica a mudança e mede outra vez a mesma carga**, com a mesma base, a
   mesma cache inicial e pelo menos 3–5 execuções. Não mudes o script, os dados
   nem o estado da cache a meio da comparação.
4. **Reporta números absolutos e limitações:** mediana antes/depois, variação
   (por exemplo 44,5–51,1 → 141,1–145,9 pedidos/s), número de execuções, tempo
   por execução e se a carga é sintética. Não compares com a máquina errada.
5. **Limpa** o script, a base temporária e o binário/ferramenta descarregada.

**Armadilhas:** medir sem aquecimento (atribui o custo de arranque à mudança);
deixar o servidor de outro processo na mesma porta; incluir rede externa; usar
`Date.now()` no fim do loop sem contabilizar a ronda; correr testes e benchmark
ao mesmo tempo (a carga da máquina muda os números).

---

## 3. Testes do servidor

**Quando usar:** qualquer alteração em `server/` (rota, handler, store, serviço,
migração, cache, segurança).

```bash
npm run test:rapido                           # camada local pura/estática (~30 s a 1 min, 83 passos)
npm run test:servidor                         # node --test + integração local (SQLite/HTTP temporários, 23 passos)
npm run test:lento                            # rede externa + fumo/PWA no browser (5 passos)
npm run test:completo                         # suite completa: as três camadas (111 passos, o que a CI corre)
npm test                                      # o mesmo que test:completo

npm --prefix server test                      # só os testes do servidor (node --test)
node --test server/test/store.test.js         # um ficheiro
node scripts/testar-idioma-titulos.mjs        # regressão de localização de títulos
node scripts/testar-reproducao.mjs            # reprodução real: veredito, alvos, motor e sonda
node scripts/verificar-reproducao.mjs --id=vidnest  # confirma filme+série no Electron escondido
node scripts/verificar-reproducao.mjs --id=filme-nativo,megaplay-anime-nativo  # leitores nativos
node scripts/testar-proxy-seguranca.mjs       # regressão de SSRF/proxy
node scripts/testar.mjs rapido --continuar    # não parar na primeira falha
npm run test:mutacoes                        # mutações automáticas (fora do npm test)
npm run test:mutacoes -- --alvos gostos,metas --lista  # só listar as mutações de alguns alvos
```

- O runner `scripts/testar.mjs` mostra o tempo de cada passo, esconde a saída
  dos que passam e lista só as falhas (com a cauda da saída). Por omissão para
  na primeira falha; `--continuar` corre o resto e `--lista` mostra os passos.
  O `completo` corre `rapido` + `servidor` + `lento`; a CI corre
  `npm run test:completo`. Um teste novo entra no manifesto do runner.
- **Mutações automáticas:** `npm run test:mutacoes` (`scripts/mutar-critico.mjs`)
  gera mutações de sinal (`+`/`-`), limite (±1 em constantes/limites) e condição
  (`>=`/`>`, `===`/`!==`, `&&`/`||`, ...) nos ficheiros-chave de gostos/
  recomendações, metas, Watch Party e proxy; corre primeiro os testes de base e
  depois confirma que cada mutação faz algum teste falhar. O ficheiro é
  restaurado em `finally`, nos sinais e no `exit`, e comparado byte a byte no
  fim. Sai com 1 se houver sobreviventes (buracos) e 2 se o restauro falhar;
  não corre no `npm test` (mexe nos ficheiros e leva ~2 min). Opções:
  `--alvos`, `--max-por-alvo`, `--timeout` e `--lista`.
- Usa uma base temporária (`DB_DIR` ou `mkdtempSync`), nunca `server/data/`.
- Testes que importam o servidor devem pôr `MEIDA_NO_LISTEN=1` antes do import
  ou arrancar o servidor real numa porta temporária e esperar pelo fecho.
- **Testa comportamento:** chama a rota/função real e verifica o resultado; um
  teste que só procura texto pode passar com o código partido. Quando o texto
  for inevitável, não afrouxes a asserção.
- **Testes com mutação:** parte o código de propósito e confirma que o teste
  falha; guarda o parse e mostra `ATIROU: ...` em vez de assumir sucesso.
- **Sem `process.exit()` com servidores abertos no Windows.** Usa
  `process.exitCode`, `filho.unref()`/`destroy()` e espera pelo `exit` antes de
  `rmSync` (senão fica `EPERM`).
- **Rede:** todo `fetch` leva `AbortSignal.timeout(...)`; APIs de terceiros
  devem usar dados falsos ou saltar com aviso quando a rede falha.
- Se um teste novo falhar por causa da mudança, corrige a causa; nunca
  desligues/afrouxes o teste para ficar verde.

---

## 4. Texto e encoding (antes de mostrar ou commitar)

**Quando usar:** sempre que criares ou editares ficheiros de texto.

```bash
node scripts/verificar-cjk.mjs ficheiro1 ficheiro2 ...
git diff --check

# Opcional: hook de pre-commit so' nos ficheiros em stage (diff --check, CJK, ESLint)
npm run hooks:instalar
node scripts/instalar-ganchos.mjs --remover
```

- Não pode haver caracteres CJK (`U+2E80–U+9FFF`, `U+3000–U+303F`,
  `U+FF00–U+FFEF`), `\uFFFD`, nem UTF-8 partido.
- Ficheiros de texto em **LF** (`.gitattributes`). Não uses `Set-Content
  -replace` no PowerShell; usa as ferramentas de edição.
- Se reescreveres um ficheiro de propósito, faz backup primeiro. Nunca uses
  `git checkout --` em ficheiros por commitar.

---

## 5. Frontend, i18n e SOLID

**Quando usar:** alterações em `web/` (componentes, ganchos, CSS, textos,
fluxos de UI).

```bash
npm run build
npm run lint
node scripts/testar-solid.mjs
node scripts/testar-ganchos-deps.mjs
node scripts/testar-i18n.mjs .
node scripts/auditar-pt-por-traduzir.cjs
```

- **Uma responsabilidade por gancho:** dados/persistência num gancho, UI no
  componente. Depende de `web/src/api/client.js`, não de `fetch`/`localStorage`
  espalhados.
- **Texto visível passa por `t()`/i18n**; o auditor de pt-PT procura texto
  solto em JSX, atributos e templates. Não escrevas inglês fixo nos
  componentes.
- **Títulos localizados:** as cinco rotas que devolvem itens guardados usam
  `titleLang`; se mexeres num `useEffect` de catálogo, inclui `t.idioma` nas
  dependências.
- **Verificação visual:** para mudanças de UI, abre a página no browser (dev
  server em `127.0.0.1`) e confirma o fluxo; se não olhaste, diz no resumo que
  não verificaste visualmente.
- O `npm run lint` e o build completo precisam das dependências da raiz/web
  (`npm run install:all`); em CI só `server` e `web` são instalados e o
  `npm run test:completo` é que corre.

---

## 6. Base de dados e migrações

**Quando usar:** nova tabela, coluna, índice, ou alteração ao formato
exportado/importado.

1. **Nunca edites uma migração antiga** em `server/src/db/schema.js`. Acrescenta
   uma migração nova com o próximo número e um `name` claro; o histórico de
   `schema_migrations` é o que permite atualizar instalações existentes.
2. Escreve `up(db)` com SQL compatível com SQLite (`ALTER TABLE` só acrescenta
   colunas simples; para mudanças complexas cria tabela nova, copia e troca).
3. Atualiza o store, o `export:json`/`import:json` e os tipos/contratos das
   rotas afetadas; datas em ISO UTC, como no resto da base.
4. Testes: `npm --prefix server test` e um teste que abra uma base temporária
   nova (migrações todas) e, se possível, uma base antiga para provar a
   migração. Não uses a base real para testar.
5. Se a migração mudar a forma de dados em cache, muda a chave/versão da cache
   para não ler respostas antigas com o formato errado.

---

## 7. Release e changelogs (só com autorização)

**Quando usar:** o utilizador autorizou publicar uma versão. Nunca por
iniciativa própria; `git push` sem pedido é proibido.

1. Confirmar a última versão publicada:
   `gh release list --limit 1` ou `node -p "require('./package.json').version"`.
2. **Bump +1** em `package.json` pela regra 1–10 (1.9.3 → 1.9.4; depois de
   .9 → .0 do minor seguinte). Nunca saltar números.
3. Atualizar **`web/src/changelog.js`** (obrigatório; linguagem simples, mais
   recente em cima) e **`CHANGELOG.md`** (técnico).
4. Commit e push (só com autorização explícita). Todo push obriga a release com
   binários.
5. `npm run app:publish` — build x64, instalador, `latest.yml`, `.blockmap`,
   prune das releases antigas (mantém 3) e verificação.
6. Se o electron-builder der `422 Validation Failed` e a release ficar a meio:
   `node scripts/fix-latest.cjs <versao>` (idempotente) e depois
   `node scripts/verificar-release.mjs`.
7. Confirmar sempre os **3 assets** e o `latest.yml` público com o `sha512`
   certo. Um exit code 0 não prova que a release está completa.
8. Uma release só de notas, se for mesmo precisa, faz-se **depois** do
   `app:publish` com `--notes-file`. **Nunca** `gh release create` sem binários.

---

## 8. Binários, instalador e verificação x86

**Quando usar:** dependência nativa nova, alteração ao `electron-builder`,
empacotamento, suspeita de instalador partido ou atualização.

- **Builds são x64:** `app:pack`, `app:pack:zip` e `app:publish` usam `--x64`.
  Sem isso, uma build em ARM sai arm64 e não instala em x64. Confirma
  `release/builder-debug.yml`: a chave de topo não pode ser só `arm64`.
- **Não uses `PROCESSOR_ARCHITECTURE`** para saber a CPU (PowerShell emulado
  responde AMD64 em ARM). Usa `PROCESSOR_IDENTIFIER` ou o
  `scripts/verificar-x86.ps1`.
- **Binários nativos:** o `electron-builder` copia `server/node_modules` sem
  recompilar. `node-datachannel` é trocado por prebuilds em `scripts/native/`
  pelo hook `afterPack`; `fs-native-extensions` escolhe a pasta em runtime.
  Para um `.node` novo, segue a secção própria do `AGENTS.md` e não mexas no
  hook sem ler a história.
- **Verificação x86 real:** `scripts/verificar-x86.ps1` (100% ASCII, sem BOM)
  lê a release pública, confere arquiteturas, arranca o servidor e testa
  `/api/health` e WebTorrent. Corre no desktop x64; em ARM é só emulação.
- **Atualização ponta a ponta:** `scripts/testar-atualizacao.ps1` (x86 real)
  descarrega a versão anterior, confere `sha512`, instala/abre, espera que o
  auto-update descarregue a nova e só dá veredito quando o `MEIDA.exe` instalado
  reporta a versão nova e `/api/health` responde 200.
- **Instalador NSIS:** o aviso «There are data after the end of archive» do
  `7z t` é normal; o que interessa é `Everything is Ok`, `Errors: 0` e a
  contagem de ficheiros. O instalador não é assinado: SmartScreen/Smart App
  Control podem bloquear; ver `README.md`.

---

## 9. Segurança e proxy

**Quando usar:** mexer em autenticação, sessões, rate limit, proxy de streams,
SSRF, Watch Party, admin ou Electron.

- **Checklist mínima:**
  - `TRUST_PROXY` é número de saltos (0 por omissão); não confies em
    `X-Forwarded-For` sem proxy configurado.
  - Rate limits com prefixo (`adminRouter.use("/admin", ...)`) e chaves por
    IP+utilizador/path; nunca limites no router montado em `/api` inteiro.
  - Login: bcrypt sempre (mesmo utilizador inexistente), erro genérico, contar
    falhas e bloquear por `(ip, utilizador)`.
  - Proxy: HMAC com chave derivada e domínio próprio, validade 6 h, validar a
    forma do `sig` antes de `timingSafeEqual`; resolver todos os IPs (IPv4,
    IPv6, CGNAT), redirects um a um (máx. 5) e allowlist de origem do MegaPlay.
  - Watch Party: membro com `userId`, tamanho em bytes reais
    (`Buffer.byteLength(JSON.stringify(...))`), limite 60/10 s, validar `path`
    no servidor e no cliente antes de `navigate`.
  - Segredos fora do repositório; `ADMIN_TOKEN` protege admin (404 sem ele);
    nunca logar tokens/passwords.
- **Testes de regressão:**
  `node scripts/testar-auth-seguranca.mjs`,
  `node scripts/testar-rate-limit.mjs`,
  `node scripts/testar-trust-proxy.mjs`,
  `node scripts/testar-proxy-seguranca.mjs`,
  `node scripts/testar-filtro-alvos.mjs`,
  `node scripts/testar-watchparty-seguranca.mjs`,
  `node scripts/testar-subtitles-seguranca.mjs`.
- **Ganchos que desligam segurança** (`__ativarModoTeste`,
  `__permitirHostsNoTeste`) exigem `NODE_ENV=test` e atiram fora de testes.
- Caso encontres uma vulnerabilidade real num serviço externo, isso não é uma
  falha do MEIDA; ver o âmbito em `.github/SECURITY.md`.

---

## 10. Registar decisão, ideia ou aprendizagem

**Quando usar:** tomaste uma escolha que vai condicionar trabalho futuro, ou
apareceu uma ideia que não vais implementar agora.

- **Decisão duradoura:** acrescenta uma linha em `DECISIONS.md` com ID novo,
  escolha, motivo e «Revisitar quando». Se substituir outra, marca a antiga como
  substituída (data + motivo); não apagues história.
- **Ideia ou melhoria:** escreve em `IDEIAS.md`; se for fechada por medição,
  passa para «Decidido não fazer» com o motivo, em vez de apagar.
- **Regra que nasceu de um bug:** acrescenta ao `AGENTS.md` na secção certa,
  com o caso concreto e o teste que o apanha (sem duplicar o que já está em
  `CONTRIBUTING.md`/`DECISIONS.md`).
- **Runbook novo:** entra neste `SKILLS.md`, com gatilho, comando, leitura do
  resultado e condição de paragem.
- Depois de editar documentação, corre `node scripts/verificar-cjk.mjs` nos
  ficheiros e `git diff --check`.

---

## 11. Auditar skills ou MCP de terceiros (`SkillSpector`)

**Quando usar:** antes de instalar uma skill de agente (Claude Code, Codex,
Gemini CLI), um plugin com skills ou um servidor MCP escrito por terceiros.
O MEIDA tem três skills locais próprias em `skills/` (ver runbook 15), já
passadas pelo SkillSpector; não tem MCPs próprios (política em D-45). O scanner
continua a ser uma proteção opcional para skills/MCP de terceiros, não uma
dependência do projeto nem parte da CI.

**O que faz:** scanner da NVIDIA (Apache-2.0;
<https://github.com/NVIDIA/SkillSpector>) que analisa `SKILL.md`, pastas,
repositórios, ZIPs e MCP à procura de prompt injection, exfiltração de dados,
escalada de privilégios, riscos de supply-chain e código perigoso. **Não
executa a skill** e não é uma sandbox; faz análise estática e, se não usares
`--no-llm`, envia o conteúdo dos ficheiros ao fornecedor de LLM configurado.

**Instalar só quando fizer falta** (Python 3.12/3.13 têm wheels YARA prontas;
3.14/3.15 podem exigir compilar YARA; há Docker no README):

```bash
uv tool install --python 3.13 skillspector
skillspector --version
```

**Fluxo recomendado (estático, sem enviar conteúdo para fora):**

```bash
# Uma skill ou um SKILL.md; falha com exit 1 se houver findings ou análise incompleta
skillspector scan ./caminho-da-skill --no-llm --fail-on-findings --fail-on-incomplete

# Várias skills dentro de uma pasta (limite por omissão: 32; --max-skills sobe)
skillspector scan ./skills --recursive --max-skills 100 --no-llm --fail-on-findings --fail-on-incomplete

# Guardar o relatório: no Windows --output não funciona; escreve no stdout e redireciona
skillspector scan ./caminho-da-skill --no-llm --format json --fail-on-findings --fail-on-incomplete > /tmp/skillspector.json
```

`--fail-on-findings` e `--fail-on-incomplete` existem em versões recentes
(v2.12+); se o CLI não os aceitar, atualiza com `uv tool upgrade skillspector`.

**Como ler:**

- **Exit 0 sozinho não prova segurança:** `SAFE` e `CAUTION` podem ambos sair
  com 0. Confirma no JSON `analysis_completeness.is_complete`, a
  `recommendation` e os `findings`; revê sempre antes de instalar.
- **Exit 1:** gate disparado (findings ativos, análise incompleta ou score
  acima do limite). **Exit 2:** erro de entrada/execução (por exemplo, faltar
  credencial de LLM sem `--no-llm` ou `--output` no Windows).
- **Bloquear instalação** com findings `CRITICAL`/`HIGH` sem justificação,
  instruções escondidas/tool poisoning, permissões declaradas superiores ao
  necessário ou análise incompleta. Aceitar um finding é decisão consciente e
  documentada, não um clique para calar o scanner.
- **Limites:** pode falhar padrões em conteúdo não inglês, imagens e código
  compilado/encriptado; não vê comportamento em runtime. Serve de filtro, não
  substitui revisão manual nem sandbox. Em dúvida, não instales.

**Condição de paragem:** sem scan completo e sem revisão dos findings, não
instalar a skill/MCP; se o scan não cobrir o que a skill faz, fica a revisão
manual. Não adicionar isto ao `package.json` nem à CI do MEIDA sem necessidade.

---

## 12. Avaliar API pública externa (`public-apis`)

**Quando usar:** quando faltar uma fonte de dados ou funcionalidade que uma API
externa possa resolver, antes de adicionar um fornecedor novo ao servidor.
Se TMDB, AniList, MAL, OpenSubtitles ou os providers atuais já resolvem, não
acrescentes outro só por existir.

**O que é:** o repositório comunitário
<https://github.com/public-apis/public-apis> (MIT) é um catálogo de APIs
públicas gratuitas organizado por categoria, com colunas `Auth`, `HTTPS` e
`CORS`; tem também uma secção de servidores MCP. É uma lista de referência,
não uma garantia: endpoints, quotas, preços e termos de uso mudam sem aviso, e
qualquer pessoa pode acrescentar entradas.

**Checklist antes de integrar:**

1. **Escolhe na categoria certa** e confirma na documentação oficial se aceita
   uso pessoal/self-hosted, qual o limite de pedidos e o que acontece quando a
   quota acaba. Prefere `HTTPS: Yes`.
2. **Testa um pedido real mínimo** fora do projeto (chave de teste, `fetch`
   com `AbortSignal.timeout`, sem dados reais). Confirma o formato, a latência
   e o erro quando a API está em baixo.
3. **Chave e chamadas ficam no servidor:** variável de ambiente em
   `server/.env`/FadeHost, nunca no frontend nem em `VITE_*`. O browser não deve
   chamar a API diretamente se isso expuser a chave; o backend evita CORS e
   esconde o segredo.
4. **Segurança primeiro:** host fixo na allowlist (não um URL arbitrário vindo
   do cliente), timeout, limite de resposta, cache para não bater na API em
   cada render e degradação limpa quando falhar. Não metas a API no proxy de
   streams nem em fetches genéricos: SSRF (incluindo por redirects) continua a
   valer (ver skill 9).
5. **Sem dados privados por omissão:** não envies biblioteca, histórico,
   email, IP ou tokens do utilizador sem necessidade e consentimento; lê a
   política de privacidade e os termos.
6. **Regista a decisão** em `DECISIONS.md` se a API passa a ser dependência do
   produto (para que serve, custo/quota, fallback e quando revisitar).
7. **Se for MCP para um agente**, não o instales diretamente: analisa primeiro
   com a skill 11 (`SkillSpector`). As entradas MCP do catálogo indicam
   transporte e cliente, não `HTTPS`/`CORS`.

**Condição de paragem:** não integres sem termos claros, sem HTTPS, com chave
no cliente ou se o custo/limite for imprevisível; se a mais-valia não for
clara, deixa a ideia em `IDEIAS.md` em vez de criar dependência.

---

## 13. Qualidade web, performance e acessibilidade (`web-quality-skills`)

**Quando usar:** rever a Home ou outra página web (carregamento lento,
LCP/INP/CLS, acessibilidade WCAG 2.2, teclado, zoom, alvos de toque, contraste)
ou confirmar com medição uma suspeita de performance no frontend. Complementa a
skill 2 (benchmark) e a skill 5 (frontend/i18n/SOLID); não substitui o
`unslop-anything` na revisão de UX/estética nem a skill 9 na segurança do
servidor.

**O que é:** coleção não oficial (MIT, © 2026 Addy Osmani) de seis skills
stack-agnostic para projetos web, incluindo React/Vite:
<https://github.com/addyosmani/web-quality-skills>. Commit revisto a
2026-12-27: `afa8da942115f2961fdbfa80807ea0b232ff6c00`. Cobre
`web-quality-audit` (orquestrador), `performance`, `core-web-vitals`
(LCP < 2,5 s, INP < 200 ms, CLS < 0,1), `accessibility` (WCAG 2.2 AA, alvos
24×24 px, zoom 200%, reduced motion), `best-practices` e `seo`. A metodologia é
*measurement-first* e separa evidência de campo (CrUX), laboratório
(Lighthouse/trace) e hipótese de código.

**Porque faz falta ao MEIDA:** o review da Home (2026-12-27) terminou com
«Performance: Not profiled», 160 elementos de contraste por medir e problemas
reais de alvos, zoom e reduced-motion. O backend já tem perfil e benchmark
(skills 1 e 2), mas o frontend não tem um workflow de medição nem de auditoria
WCAG. Esta skill transforma essas suspeitas em números e revê o carrossel,
cartões e estados de loading/erro com evidência; junta-se ao `unslop-anything`
(UI/estética) numa lista priorizada, sem duplicar achados.

**Instalar (só quando fizer falta; não é dependência do repo/CI):**

1. Clonar para pasta temporária e **auditar antes de instalar** com a skill 11
   (`SkillSpector`), porque é uma skill de terceiros:
   `git clone --depth 1 https://github.com/addyosmani/web-quality-skills /tmp/web-quality-skills`
   e `skillspector scan /tmp/web-quality-skills --no-llm --fail-on-findings --fail-on-incomplete`
   (o `skillspector` não está instalado nesta máquina; instalar com o comando
   da skill 11 quando for preciso).
2. Só depois instalar no cliente do agente, nunca no `package.json`:
   `npx skills add addyosmani/web-quality-skills` (ou copiar `skills/*` para a
   pasta de skills do agente). Fixar o commit revisto quando possível.
3. O único script incluído (`skills/web-quality-audit/scripts/analyze.sh`) lê
   HTML estático com `grep`/`jq`, sem rede nem escrita; não analisa JSX/Vite
   nem o servidor. O valor principal está nas instruções e referências.

**Estado (2026-12-27):** instalada globalmente em `~/.agents/skills`
(`accessibility`, `best-practices`, `core-web-vitals`, `performance`, `seo`,
`web-quality-audit`) após scan revisto do SkillSpector (triagem em D-29).
Medição antes/depois da Home (correções de hero, imagens, fontes e linhas) em
`artifacts/web-quality-skills/relatorio-home.md`: desktop 86→99 de performance
e CLS 0,259→0 (2026-12-27).

**Como usar (evidência primeiro):**

- A página precisa de correr: subir uma instância **temporária** (`DB_DIR`
  temporária, porta livre, `SERVE_WEB=1`) ou usar o dev server; nunca medir na
  base real nem confundir o primeiro pedido depois da hibernação do Render
  (~50 s) com performance da app. Em páginas autenticadas, usar o browser
  existente e `snapshot` em vez de recarregar.
- **Sem Chrome DevTools MCP:** funciona com fallback —
  `npx lighthouse <url> --only-categories=accessibility,performance,best-practices`
  (ou categorias separadas), trace no Chromium/Playwright e verificação manual
  (teclado, zoom 200%, `prefers-reduced-motion`, leitor de ecrã). Não bloquear
  a auditoria por falta do MCP.
- **Core Web Vitals:** valores CrUX só existem para origens públicas com
  tráfego elegível (ex.: `meida.onrender.com`); em `127.0.0.1` são sempre
  laboratório. Guardar métricas de uma execução não as apresentar como dados de
  utilizadores reais; comparar execuções com a mesma versão do Lighthouse, rede
  e viewport (375×812 e 1280×800, além de 200% de zoom).
- **Acessibilidade:** usar os nós falhados do Lighthouse para localizar o
  componente e depois testar teclado (Tab/Enter/Espaço, foco visível), árvore
  de acessibilidade, 24×24 px (ideal 44×44), contraste (lembrar os elementos
  sobre imagens que o probe não mediu), `lang`, nomes acessíveis e redução de
  movimento. Um score 100 não prova conformidade WCAG; achados manuais ficam
  separados dos automáticos.
- **Segurança:** `best-practices` é higiene web (HTTPS, CSP, dependências,
  consola); para auth, proxy, SSRF, rate limit e Electron continua a valer a
  skill 9 e o `AGENTS.md`.

**Como ler e decidir:**

- Priorizar por impacto no utilizador: falha crítica de acessibilidade ou CWV
  «poor» primeiro, depois oportunidades médias; não otimizar só para subir um
  score Lighthouse.
- Distinguir **medido** (trace/Lighthouse), **hipótese estática** (código, como
  as 6 imagens `w1280` do hero em `Hero.jsx:134-142`) e **campo** (CrUX, que
  fica pendente até haver dados suficientes).
- Uma mudança de performance segue a skill 2 (medir antes/depois com a mesma
  carga e guardar os números); uma mudança de UI segue a skill 5 (build, lint,
  i18n, SOLID, CJK) e, se for visual, confirmar no browser.

**Limites e armadilhas:**

- Coleção não oficial e genérica: ignorar regras que contrariem decisões do
  projeto (tema escuro único, `#c90303`, i18n próprio) e não aceitar sugestões
  que mudem a identidade visual sem pedir.
- Sem CrUX local nem RUM no MEIDA: não inventar métricas de campo.
- O `skills.sh` teve uma campanha de skills falsas em dezembro de 2026;
  instalar só do repositório oficial revisto, nunca de ranking/telemetria, e
  repetir o `SkillSpector` quando atualizar o commit.
- Se o relatório pedir dependências novas (ex.: `@axe-core/cli`, `lighthouse`),
  correr via `npx` ou em ferramenta temporária; adicionar ao projeto só com
  autorização.

**Condição de paragem:** parar quando os achados medidos que bloqueiam a tarefa
estiverem corrigidos e re-medidos nas mesmas condições; não perseguir um score
100 nem perfilhar sem carga representativa. Se só houver código e nenhuma
página a correr, tratar tudo como hipótese estática e não como regressão
medida.

---

## 14. Abrir a app local para teste manual

**Quando usar:** ver um ecrã ou fluxo no browser com uma conta, testar UI à mão
ou reproduzir um bug, sem tocar na base real (`server/data`) nem no servidor de
dados partilhado (FadeHost). Para a verificação automática no browser, usar
`npm run test:fumo` (`scripts/testar-fumo-browser.mjs`).

**Comando:**

```bash
npm run abrir:local
# ou
node scripts/abrir-app-local.mjs
```

Opções: `--sem-build` (reutiliza `web/dist` em vez de construir), `--sem-abrir`
(não abre o browser), `--username=...` e `--password=...` (credenciais à
escolha). Por omissão constrói a web, abre o browser em `/login` e cria uma
conta `fumo_xxxxxx` com password `senha-fumo-123`.

**O que o script faz:**

1. Constrói a web (`vite build`) e copia `web/dist` para
   `%TEMP%/meida-teste-manual-*/dist`, com um `runtime-config.json` vazio
   (`VITE_API_BASE` e `VITE_REMOTE_DATA_BASE`). O browser fala só com o
   servidor temporário; login, biblioteca e comentários não vão para o
   FadeHost.
2. Arranca `server/src/index.js` com `DB_DIR` na mesma pasta temporária,
   `SERVE_WEB=1`, `HOST=127.0.0.1` e uma porta livre nova. Porta nova é origem
   nova: não apanha um service worker com um bundle antigo em cache.
3. Semeia a conta com `scripts/semear-conta-teste.mjs` (4 títulos com nota
   ≥ 80, 3 na watchlist, 2 no «Continua a ver» e avatar) e imprime URL, login,
   utilizador e password.
4. Fica à espera até Ctrl+C (SIGINT) ou SIGTERM. Ao sair, para o servidor e
   apaga a pasta temporária. Se o servidor morrer sozinho, imprime as últimas
   linhas de erro e limpa na mesma. Sem TMDB configurado avisa, mas arranca.

**Regras:**

- Não usar `npm run dev:server` para testes que criam dados: o dev server usa a
  base real (`server/data`).
- Não servir o `web/dist` do repo sem trocar o `runtime-config.json`: o
  ficheiro do repo aponta para o FadeHost (dados em produção).
- Não reutilizar uma porta antiga de um teste anterior: o service worker do
  browser pode servir um bundle velho. A 2026-12-28 a linha «Podias gostar» só
  apareceu numa origem nova.
- O script fica preso ao terminal enquanto corre. Para um teste automático no
  browser, usar `npm run test:fumo`; para um agente testar manualmente, correr
  este script em background e ler a URL e as credenciais da saída.

**Condição de paragem:** a URL e as credenciais estão impressas e a app
respondeu em `/api/health`. No fim, Ctrl+C e confirmar que a porta fechou e que
não ficou nenhuma pasta `meida-teste-manual-*` em `%TEMP%`.

---

## 15. Skills locais do repo

**Quando usar:** um agente novo precisa de comandos fixos para abrir a app
local, triar um provider/player ou rever antes de commit; ou quando se altera
uma dessas skills.

```
skills/abrir-app-local/SKILL.md         # npm run abrir:local, opções e regras
skills/triagem-provider-player/SKILL.md # fonte -> health -> nativo -> player
skills/revisao-antes-commit/SKILL.md    # diff --check, CJK, ESLint, testes
```

- As skills são curtas e apontam para os runbooks deste ficheiro; não duplicam
  números nem comandos longos sem necessidade.
- **Rever com o SkillSpector sempre que mudarem** (runbook 11, modo estático):
  ```bash
  skillspector scan ./skills --recursive --max-skills 100 --no-llm --fail-on-findings --fail-on-incomplete
  ```
  Confirmar no relatório `analysis_completeness.is_complete`, `risk_recommendation`
  e `findings`; não basta o exit 0. Registo de 2026-12-29: 3 skills, score 0,
  `SAFE`, 100% completo, 0 findings (v2.14.0). A primeira passagem apanhou um
  falso positivo RP1 por `npx eslint` sem versão; usa-se o ESLint local.
- O scanner e as skills não são dependências do projeto: não entram no
  `package.json` nem na CI.

**Condição de paragem:** as três skills existem, o scan é completo e sem
findings por rever, e qualquer alteração de comportamento ficou refletida no
runbook correspondente.
