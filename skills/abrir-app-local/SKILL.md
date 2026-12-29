---
name: abrir-app-local
description: Abre a app MEIDA local para teste manual no browser, com conta semeada, base temporaria e servidor local — sem tocar na base real nem no FadeHost. Usar quando for preciso ver um ecra ou fluxo, reproduzir um bug de UI ou testar um login a mao.
---

# Abrir a app local

## Quando usar

- Ver um ecra ou fluxo no browser com uma conta.
- Reproduzir um bug de UI ou testar uma correcao antes de dizer que esta boa.
- Testar login, biblioteca, onboarding ou player sem usar dados reais.

Para teste automatico no browser, usar `npm run test:fumo` em vez deste fluxo.
O runbook completo esta em `SKILLS.md`, skill 14.

## Comando

```bash
npm run abrir:local
# ou
node scripts/abrir-app-local.mjs
```

Opcoes:

- `--sem-build` — reutiliza `web/dist` (mais rapido quando o build ja esta feito).
- `--sem-abrir` — nao abre o browser; imprime so a URL e as credenciais.
- `--username=...` e `--password=...` — escolhe a conta de teste.

O script imprime `URL`, `Login`, `Utilizador` e `Password`. A conta por omissao
e `fumo_xxxxxx` com password `senha-fumo-123`.

## Regras

- O script cria uma pasta temporaria `meida-teste-manual-*`, copia `web/dist`
  com `runtime-config.json` vazio e arranca o servidor noutra porta com
  `DB_DIR` temporario. Nao usar `npm run dev:server` para testes que criam
  dados: esse usa `server/data`.
- Nao servir `web/dist` do repo sem trocar o `runtime-config.json`: o ficheiro
  do repo aponta para o FadeHost.
- Nao reutilizar uma porta antiga de outro teste: o service worker pode servir
  um bundle velho. O script escolhe sempre uma porta livre nova.
- Se o agente precisar de o manter aberto, correr em background, ler a URL e as
  credenciais da saida e, no fim, enviar Ctrl+C/SIGTERM.

## Condicao de paragem

- A app abriu e `/api/health` respondeu.
- A URL e as credenciais estao impressas e o browser (ou a instrucao para abrir)
  esta pronto.
- No fim, o servidor parou e a pasta `meida-teste-manual-*` foi apagada.
