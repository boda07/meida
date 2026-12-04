# Política de segurança

O MEIDA é um projeto pessoal, mantido por uma pessoa, distribuído sob licença
MIT. Não há programa de recompensas, equipa de segurança nem SLA. Ainda assim,
relatórios de vulnerabilidades são bem-vindos e são levados a sério: o que se
segue é o combinado possível, não uma promessa de empresa.

## Como reportar

**Não abras uma issue pública.** Usa o relatório privado do GitHub:

<https://github.com/boda07/meida/security/advisories/new>

Esse formulário fica visível só para o mantenedor e a conversa mantém-se privada
até haver correção e divulgação combinada. O GitHub pode pedir-te para criar um
aviso de segurança em rascunho — é o caminho normal.

Se não conseguires usar o formulário (precisa de conta GitHub), abre uma issue
**sem detalhes técnicos**, só a pedir um canal de contacto. Nada de passos de
reprodução, payloads ou capturas da falha nessa issue.

## O que incluir

- Versão afetada (a de `package.json`, a que aparece em Definições, ou a do
  `latest.yml` que instalaste).
- Onde corre: app desktop (Windows x64/ARM) ou backend self-hosted no browser.
- Que componente: `server/` (API), `web/` (UI), `electron/` (desktop) ou os
  scripts de build.
- Passos de reprodução mínimos, o que esperavas e o que aconteceu.
- Impacto: o que é que um atacante ganha com isso (ler dados de outra conta,
  executar código, sair do sandbox da app, etc.).
- Prova de conceito ou o pedido HTTP, se tiveres. Sem isso também serve, mas a
  triagem demora mais.

## O que esperar

- Confirmação de receção: melhor esforço, tipicamente em poucos dias.
- Uma resposta honesta. Se não for vulnerabilidade, digo porquê com o código à
  frente, em vez de fechar em silêncio.
- Correção na release seguinte quando for viável. O projeto usa uma versão por
  release e o auto-update chega a todos os utilizadores, por isso uma correção
  publicada não deixa ninguém preso numa versão antiga.
- Crédito no aviso publicado e no `CHANGELOG.md`, se quiseres — diz como queres
  ser mencionado. Sem resposta, fica anónimo.

Pede-se um prazo razoável antes de divulgares em público (90 dias é o costume).
Se a correção demorar mais do que isso, combinamos caso a caso em vez de te
deixar à espera em silêncio.

## Versões suportadas

Só a última release publicada. Não há ramos de manutenção nem backports: a
correção sai na versão seguinte e o auto-update faz o resto.

## Âmbito

Exemplos do que interessa:

- **Autenticação e sessões** (`server/src/routes/auth.js`): JWT, bcrypt, limites
  de tentativas, enumeração de utilizadores por tempo de resposta.
- **Autorização**: ler ou escrever dados de outra conta em `/api/library`,
  `/api/lists`, `/api/progress` e `/api/users/*`.
- **SSRF e o proxy de streams** (`server/src/services/proxy/`, `net.js`,
  `debrid.js`, `megaplayNativo.js`): fugir ao bloqueio de IPs privados, seguir
  um redirect para fora do que é permitido, ou reutilizar/forjar a assinatura
  HMAC de 12 h do proxy.
- **Injeção e XSS**: SQL/JSON/HTML no backend, XSS na UI.
- **Watch Party** (`server/src/routes/watchparty.js`): entrar numa sala sem ser
  membro, forjar `userId`, contornar o limite de 60 pedidos/10 s, ou um `path`
  que escape à regex antes do `navigate`.
- **App desktop**: IPC do Electron, `setPermissionRequestHandler`, execução de
  binários, e o que o renderer consegue alcançar a partir de conteúdo de
  terceiros.
- **Auto-update**: `latest.yml`, `sha512` e assinatura do instalador.
- **Fuga de segredos**: `JWT_SECRET`, `ADMIN_TOKEN`, chaves TMDB/MAL em logs,
  respostas ou dentro do pacote.

## Fora de âmbito

- **Providers e conteúdo de terceiros** (MegaPlay, AniKoto, VidAPI, embed.su,
  …). São sites externos que a app consome. Um provider em baixo, cheio de
  anúncios ou morto não é vulnerabilidade nossa.
- **Contornar o adblock** (`electron/adblock.cjs`) ou os anúncios dentro dos
  iframes. A app nunca prometeu "sem anúncios".
- **Alertas de dependências** (`npm audit`, Electron, etc.) que o Dependabot já
  acompanha em <https://github.com/boda07/meida/security/dependabot>. Um alerta
  aberto, por si só, não é um relatório novo — mas se souberes de uma
  vulnerabilidade que o Dependabot não vê, diz.
- **DoS trivial contra a tua própria instância.** Um pedido que bloqueia o teu
  próprio processo não conta. Conta se for um bypass das defesas existentes
  (rate limit, `TRUST_PROXY`, SSRF) que permita a alguém sem conta derrubar ou
  esgotar o servidor.
- **Engenharia social, phishing e acesso físico**, e falhas em serviços
  externos (GitHub, FadeHost, Render).
- **A legalidade das fontes.** Encontrar streams em providers públicos é o
  desenho da app, não uma falha.

## Se estás a correr o MEIDA

- `JWT_SECRET` e `ADMIN_TOKEN` aleatórios e fora do repositório. `server/.env`
  nunca vai para o git.
- O servidor escuta em `0.0.0.0` por omissão (`HOST`), o que o torna alcançável
  na rede local. Para o limitar à máquina, define `HOST=127.0.0.1`.
- Não exponhas o backend diretamente à internet sem proxy e TLS. Atrás de um
  proxy ou CDN, `TRUST_PROXY` é o **número de saltos** (não `true`), senão todos
  os clientes passam a partilhar o mesmo IP e os limites por IP deixam de valer.
- Mantém a app na última release. O auto-update trata disso, mas só se a
  deixares correr.
