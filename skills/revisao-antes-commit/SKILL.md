---
name: revisao-antes-commit
description: Revisao rapida antes de um commit no MEIDA — estado do git, diff, encoding/CJK, lint e testes focados so nos ficheiros alterados, sem tocar em alteracoes alheias e sem push sem autorizacao.
---

# Revisao antes de commit

## Quando usar

- O utilizador pediu para rever alteracoes ou preparar um commit.
- Antes de dizer que uma tarefa esta pronta para commit.

Nunca fazer `git push`, `git reset` nem `git checkout --` em ficheiros por
commitar. O commit e o push so acontecem com autorizacao do utilizador.

## 1. Ver o que mudou

```bash
git status --short
git diff --stat
git diff --check
git diff
```

Ler o diff inteiro. Confirmar que so entram ficheiros desta tarefa e que as
alteracoes pre-existentes de outras rondas ficam intactas.

## 2. Verificacoes so nos ficheiros alterados

Com o hook opcional instalado (`npm run hooks:instalar`), o pre-commit corre
isto pelos ficheiros em stage. A mao:

```bash
# ficheiros alterados (substituir pelos reais)
node scripts/verificar-cjk.mjs caminho1 caminho2
node node_modules/eslint/bin/eslint.js caminho1 caminho2
git diff --check
```

- CJK proibido (`U+2E80–U+9FFF`, `U+3000–U+303F`, `U+FF00–U+FFEF`) e `U+FFFD`.
- Lint so nos ficheiros alterados; o hook ignora ficheiros binarios e nao
  alarga o lint ao repo inteiro.
- Ficheiros de texto em LF; nao reescrever ficheiros com PowerShell.

## 3. Testes focados na area

Correr o minimo que cobre a mudanca (ver `SKILLS.md` para a camada certa):

```bash
node scripts/testar-<area>.mjs
node --test server/test/<area>.test.js
npm --prefix server test          # quando a mudanca toca o servidor todo
npm run build                     # quando ha alteracao em web/
node scripts/testar-solid.mjs     # paginas/componentes
node scripts/testar-i18n.mjs .    # textos visiveis
```

- Uma falha nao se esconde nem se afrouxa: corrige-se a causa e corre-se outra
  vez o mesmo teste.
- Testes novos entram no manifesto de `scripts/testar.mjs`.
- Se um teste nao foi corrido, dizer no resumo.

## 4. Documentacao e release

- Decisao duradoura nova ou revista: entra em `DECISIONS.md` (ID novo, motivo,
  quando revisitar).
- Ideia feita: marcar `[x]` em `IDEIAS.md` e registar o como/porque em
  «Feitas»; ideia fechada vai para «Decidido nao fazer» com o motivo.
- Mudanca visivel para quem usa a app, mas sem release autorizada: nao fazer
  bump de versao nem mexer em `web/src/changelog.js` / `CHANGELOG.md`.
- Se o utilizador autorizar commit/push, seguir o processo de release do
  `AGENTS.md` (bump + changelog + assets) antes do push.

## Condicao de paragem

- `git diff --check`, CJK, lint dos ficheiros alterados e os testes focados
  passaram (ou a falha esta explicada e o trabalho bloqueado).
- O diff contem so o que foi pedido; nada de segredos, tokens, `.env` ou dados
  de `server/data/`.
- O resumo final diz o que mudou, o que foi verificado e o que ficou por
  verificar.
