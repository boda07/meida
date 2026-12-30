# Contribuir para o MEIDA

O MEIDA é um projeto pessoal, aberto sob licença MIT (ver [`LICENSE`](LICENSE)).
Contribuições são bem-vindas, mas é um projeto pequeno e mantido por uma pessoa:
a decisão final sobre o que entra é do mantenedor. Este guia explica o ambiente,
as regras de código, os testes e o processo de release.

Para instruções específicas de agentes de IA, ver [`AGENTS.md`](AGENTS.md).
Para escolhas já tomadas e o seu porquê, ver [`DECISIONS.md`](DECISIONS.md).
Para runbooks prontos a usar, ver [`SKILLS.md`](SKILLS.md).

## Antes de começar

- **Segurança:** não abras uma issue pública com detalhes de uma vulnerabilidade.
  Segue a política em [`.github/SECURITY.md`](.github/SECURITY.md).
- **Mudanças grandes:** abre primeiro uma issue ou discussão para alinhar o
  âmbito. Correções pequenas e bem delimitadas podem ir diretamente para PR.
- **Nunca envies** `.env`, tokens, chaves, dumps de bases de dados, dados de
  contas reais ou ficheiros de `server/data/` num commit, issue ou PR.
- **Idioma:** a interface, os comentários e a documentação são em português de
  Portugal (pt-PT). A interface também suporta inglês através do sistema de
  tradução; não escrevas texto fixo em inglês nos componentes.

## Documentos do projeto

| Documento | Para que serve |
| --- | --- |
| [`README.md`](README.md) | Visão geral, instalação, configuração, self-hosting e app desktop. |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Este guia: ambiente, estilo, testes, PRs e release. |
| [`AGENTS.md`](AGENTS.md) | Memória e regras para agentes de IA; histório de bugs e armadilhas. |
| [`DECISIONS.md`](DECISIONS.md) | Escolhas duradouras, o motivo e quando faz sentido revisitar. |
| [`SKILLS.md`](SKILLS.md) | Runbooks operacionais (benchmark, testes, release, x86, segurança). |
| [`IDEIAS.md`](IDEIAS.md) | Ideias por fazer, dívida técnica e o que ficou decidido não fazer. |
| [`CHANGELOG.md`](CHANGELOG.md) / [`web/src/changelog.js`](web/src/changelog.js) | Histórico técnico e o «o que mudou» mostrado dentro da app. |
| [`deploy/SERVIDOR-PARTILHADO.md`](deploy/SERVIDOR-PARTILHADO.md) | Guia do servidor de dados partilhado (FadeHost). |
| [`.github/SECURITY.md`](.github/SECURITY.md) | Como reportar vulnerabilidades e o âmbito de segurança. |

## Ambiente de desenvolvimento

Requisitos:

- **Node.js 24+** e npm (o backend usa `node:sqlite`; `engines` exige `>=24`).
- **Windows x64** para gerar o instalador Electron. Em Windows ARM (o PC de
  desenvolvimento habitual) consegues editar, correr o servidor, os testes e o
  frontend; as builds x64 são validadas no desktop x64.
- Chave do TMDB para o catálogo: copia `server/.env.example` para
  `server/.env` e preenche `TMDB_API_KEY` (ou `TMDB_ACCESS_TOKEN`). Define
  também um `JWT_SECRET` aleatório.

Instalação e arranque:

```bash
npm run install:all                 # raiz + binário Electron + server + web
cp server/.env.example server/.env  # preencher TMDB_API_KEY e JWT_SECRET
npm run dev                         # backend :5175 + Vite :5173
npm run app:dev                     # o mesmo + janela Electron
```

- Em desenvolvimento, o frontend está em `http://localhost:5173` e o backend em
  `http://localhost:5175`; o Vite faz proxy de `/api` para o backend.
- Para instalar só as dependências do backend e do frontend (como a CI faz):
  `npm ci --prefix server && npm ci --prefix web`.
- O backend carrega `server/.env` independentemente da pasta de onde é
  arrancado. Sem chave TMDB o servidor arranca, mas o catálogo não funciona.
- Não uses a app instalada nem a base de dados real do utilizador nos testes.
  Usa `DB_DIR` temporário e o servidor de desenvolvimento nas portas normais.

## Estrutura do repositório

| Pasta | Responsabilidade |
| --- | --- |
| `server/` | API Express (Node ESM): catálogo, contas, biblioteca, social, comentários, progresso, estatísticas, proxy de streams, torrents, legendas e Watch Party. SQLite em `server/src/db/`. |
| `web/` | Frontend React 18 + Vite 6 + React Router; PWA; traduções pt-PT/en; estilos e componentes. |
| `electron/` | App desktop: janela, servidor local com Node embutido, auto-update, adblock e Discord Rich Presence. |
| `scripts/` | Testes de regressão, verificação de releases e binários x86, reparação de instalações e publicação. |
| `deploy/` | Guia de operação do servidor de dados partilhado. |
| `build/` e `release/` | Recursos de build e saída local (não versionar `release/`). |

## Estilo de código e regras de edição

- **Uma responsabilidade por ficheiro ou gancho.** No frontend, a lógica vive
  em ganchos (`use*.js`); o componente compõe e renderiza. O comportamento novo
  entra num gancho novo em vez de engrossar um existente. No backend, separa
  rotas (validação e resposta HTTP), handlers (regras) e store (SQLite).
- **Funções puras para regras.** Cálculos de datas, filtros, normalização e
  decisões de estado devem ser funções puras e testáveis sem rede nem base.
- **Não adiciones dependências sem motivo.** O projeto evita bibliotecas novas
  quando `node:sqlite`, `node:zlib`, CSS/SVG ou código pequeno resolvem. Qualquer
  dependência nova precisa de justificação e de ter em conta o instalador x64 e
  os binários nativos.
- **Comentários e UI em pt-PT.** Os textos visíveis passam pelo sistema de
  i18n (`web/src/i18n/`); não deixes texto solto em português ou inglês nos
  componentes. Comentários técnicos explicam o *porquê*, não o *quê*.
- **Fronteiras de segurança:** valida sempre parâmetros de query/body, usa o
  `requireAuth`/`optionalAuth` existente, respeita `TRUST_PROXY` e os limites por
  prefixo (`adminRouter.use("/admin", ...)`, nunca no router inteiro montado em
  `/api`). Não introduzas `fetch` externo sem timeout e sem validar o destino.
- **Cache e desempenho:** não faças `cacheGet`/`cacheSet` por item dentro de um
  pedido à biblioteca ou ao catálogo. A memória serve primeiro; o disco é o
  recurso (`lerIndiceTitulo`, `garantirIndiceTitulo`, caches de localização e
  Letterboxd). Ver `SKILLS.md` para medir antes e depois.
- **Ficheiros de texto em LF.** O repositório usa `.gitattributes` com
  `eol=lf`. Não alteres o fim de linha.
- **Edição segura:** usa as ferramentas de edição; não uses
  `Set-Content -replace` (corrompe UTF-8). Se reescreveres um ficheiro de
  propósito, faz backup primeiro. Nunca uses `git checkout --` em trabalho por
  commitar.
- **Caracteres proibidos:** antes de entregar ou commitar, corre
  `node scripts/verificar-cjk.mjs <ficheiros>` e `git diff --check`. Não pode
  haver caracteres CJK nem `\uFFFD` (UTF-8 partido).
- **Segredos e dados:** `.env`, `server/.env`, `server/data/`, `/data.json*` e
  tokens nunca vão para o repositório. Em testes, usa uma pasta temporária e
  uma base nova.

## Testes e verificações

Corre sempre o teste mais pequeno que cobre a alteração e, antes de um PR ou
release, a suite relevante completa:

```bash
# Camadas do runner (scripts/testar.mjs) — para iterar sem correr tudo
npm run test:rapido            # verificações locais puras/estáticas (~30 s a 1 min, 75 passos)
npm run test:servidor          # node --test + integração local (SQLite/HTTP temporários, 23 passos)
npm run test:lento             # rede externa + fumo/PWA no browser (5 passos)

# Suite completa: rapido + servidor + lento (103 passos; é o que a CI corre)
npm test                       # = npm run test:completo
node scripts/testar.mjs rapido --continuar   # não parar na primeira falha
node scripts/testar.mjs --lista              # ver os passos de cada camada

# Backend (node:test) — rápido, não precisa de chaves externas
npm --prefix server test

# Um ficheiro de teste específico do backend
node --test server/test/store.test.js

# Scripts de regressão individuais (exemplos)
node scripts/testar-idioma-titulos.mjs
node scripts/testar-reproducao.mjs
node scripts/testar-proxy-seguranca.mjs
node scripts/testar-rate-limit.mjs

# Mutações automáticas no código crítico (fora do npm test; sai 1 se houver buracos)
npm run test:mutacoes
npm run test:mutacoes -- --alvos gostos,metas
npm run test:mutacoes -- --lista

# Frontend / qualidade
npm run lint
npm run build
node scripts/auditar-pt-por-traduzir.cjs

# Opcional: hook de pre-commit (diff --cached --check, CJK e ESLint só em stage)
npm run hooks:instalar
node scripts/instalar-ganchos.mjs --remover

# Resumo dos erros de cliente no log do servidor
npm run logs:cliente
node scripts/resumir-erros-cliente.mjs --todos --json

# Skills locais do projeto (ver SKILLS.md, runbook 15)
ls skills/*/SKILL.md
```

Regras para testes novos ou alterados:

- **Testa comportamento, não texto.** Um teste que só procura uma string passa
  mesmo quando o comportamento está partido. Quando o texto for inevitável, não
  afrouxes a asserção para o código passar.
- **Testes com mutação:** parte o código de propósito e confirma que o teste
  apanha a falha. Uma mutação que não aplica não testa nada. O runner
  automático é `npm run test:mutacoes` (`scripts/mutar-critico.mjs`): corre os
  testes de base, muda um sinal/limite/condição em cada ficheiro-chave,
  restaura sempre o original e lista os buracos que os testes não apanharam.
- **Rede externa:** usa `AbortSignal.timeout(...)`, servidores falsos com tecto
  de pedidos e dados sintéticos. Testes que dependem de APIs de terceiros devem
  saltar com aviso quando a rede falha, não falhar por causa do site externo.
- **Servidores e processos:** não termines com `process.exit()` quando houver
  um servidor aberto no Windows; usa `process.exitCode`, `unref()` e espera
  pelo fecho antes de apagar pastas temporárias.
- **Datas e limites:** usa valores produzidos pelo próprio código (por exemplo
  `Number(ts)`) com margens de minutos, nunca um `Date.now()` separado.
- **Runner e camadas:** `scripts/testar.mjs` corre as camadas por ordem, mostra
  o tempo de cada passo e lista só as falhas (com a cauda da saída). Por omissão
  para na primeira falha; `--continuar` corre o resto. Um teste novo entra no
  manifesto do runner na camada certa (`rapido`, `servidor` ou `lento`), nunca
  só num alias.
- **APIs externas:** os testes offline usam as fixtures reais de
  `fixtures/externos/` (ver o README dessa pasta) e não chamam a rede. Para
  regravar: `node scripts/sondar-externos.mjs --gravar`. A sonda diária
  `.github/workflows/sonda-externos.yml` compara-as com as APIs reais e corre a
  reprodução real dos players vivos no Electron escondido com adblock (D-47),
  incluindo os leitores nativos (Cinejoy e MegaPlay);
  `--sem-reproducao` salta-a e, para um provider só,
  `node scripts/verificar-reproducao.mjs --id=<provider>`.
- **CI:** `.github/workflows/testes.yml` corre `npm run test:completo` em
  `windows-latest` com Node 24 — as três camadas, os 103 passos. Um PR só está
  pronto quando a CI passa.

## Performance

Antes de otimizar, mede. O runbook completo está em [`SKILLS.md`](SKILLS.md):

- Usa uma carga representativa e temporária (fora do projeto), com base
  sintética, porta efémera e rede externa bloqueada.
- Mede uma linha de base antes da alteração e repete **a mesma carga** depois,
  com a mesma base e o mesmo estado de cache. Reporta mediana, não uma única
  execução.
- Só adiciona Rust ou outra linguagem/ferramenta se o perfil mostrar CPU pura
  acima do alvo e não houver uma correção mais simples em JS. A decisão de
  2026-12-27 (sem porta para Rust; cache em memória na biblioteca) está em
  [`DECISIONS.md`](DECISIONS.md).

## Decisões, ideias e documentação

- **Decisão duradoura** (arquitetura, segurança, dados, UX, processo):
  regista-a em [`DECISIONS.md`](DECISIONS.md) com a escolha, o motivo e a
  condição para revisitar. As decisões são revisáveis: quando mudarem, acrescenta
  uma nova entrada ou atualiza a existente com data e motivo.
- **Ideia ou melhoria futura:** vive em [`IDEIAS.md`](IDEIAS.md). Consulta
  primeiro; se não avançar, fecha em «Decidido não fazer» com o motivo.
- **Runbook repetível:** vive em [`SKILLS.md`](SKILLS.md), com gatilho, comando,
  como ler o resultado e condição de paragem.
- Não dupliques informação entre documentos: liga para o sítio certo e mantém os
  números medidos atualizados.

## Pull requests

Usa os modelos de issue ([erro](.github/ISSUE_TEMPLATE/bug_report.yml) ou
[pedido](.github/ISSUE_TEMPLATE/feature_request.yml)) e o
[template de PR](.github/pull_request_template.md). Falhas de segurança seguem o
relatório privado de [`.github/SECURITY.md`](.github/SECURITY.md), nunca uma
issue pública.

- Faz alterações pequenas e focadas; evita misturar refatorações grandes com
  correções de comportamento.
- Descreve **o quê**, **o porquê** e **como testaste**. Em mudanças de
  performance, inclui os números antes/depois e a carga usada.
- Atualiza os testes e a documentação afetados. Não faças bump de versão nem
  alteres changelogs num PR normal; isso faz parte da release do mantenedor.
- Garante que a CI passa e que não entram segredos, dados reais, ficheiros
  temporários ou caracteres CJK.
- Commits com mensagens claras em pt-PT, preferencialmente com uma frase que
  explique a intenção.

## Release (mantenedor)

O processo detalhado está em [`AGENTS.md`](AGENTS.md). Resumo:

1. Bump de versão em `package.json` pela regra 1–10 (**nunca saltar** números;
   cada release incrementa exatamente 1, e depois de `.9` passa a `.0` do minor
   seguinte).
2. Atualizar `web/src/changelog.js` (obrigatório; é o «o que mudou» dentro da
   app) e `CHANGELOG.md`.
3. Commit e push **só com autorização**.
4. `npm run app:publish` — gera instalador x64, `latest.yml` e `.blockmap`,
   publica, faz prune das releases antigas e verifica a release.
5. Confirmar os 3 assets e o `latest.yml` público com
   `node scripts/verificar-release.mjs`. Um `exit code` 0 não chega: a release
   pode ter ficado a meio (422 do electron-builder); nesse caso usa
   `node scripts/fix-latest.cjs <versao>`.
6. **Nunca criar uma release só com `gh release create` sem binários**: o
   auto-update lê `latest.yml` e parte.
7. As builds são **x64**. Validação em x86 real e atualização de ponta a ponta:
   ver `SKILLS.md` e `AGENTS.md`. O instalador não é assinado, por isso o
   Windows pode mostrar o aviso do SmartScreen.

## Licença

Ao contribuir, aceitas que a tua contribuição seja distribuída sob a licença
MIT deste repositório. Ver [`LICENSE`](LICENSE).
