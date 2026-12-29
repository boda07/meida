---
name: triagem-provider-player
description: Triagem de um titulo ou episodio que nao reproduz ou que salta de fonte no player MEIDA. Segue a fonte escolhida, o health-check e o caminho nativo antes de mexer em providers, sem adivinhar dominios.
---

# Triagem de provider/player

## Quando usar

- Um filme, serie ou anime fica sem fontes ou nao abre no player.
- O player troca de fonte sozinho, fica em erro ou o nativo falha.
- O health-check diz uma coisa e o utilizador ve outra.

## 1. Identificar o caso

Guardar antes de mexer:

- tipo (`movie`, `tv`, `anime`), id TMDB/MAL/AniList, temporada, episodio e audio;
- fonte que o player escolheu (ou que devia escolher), e se o modo era
  automatico ou manual;
- mensagem exata do ecra e o pedido `/api/sources` que falhou.

O health-check do nativo e o do iframe sao coisas diferentes: uma pagina HTTP
200 nao prova que o nativo extrai e desencripta o video. As duas entradas do
MegaPlay tambem tem estado proprio.

## 2. Ver o que o servidor registou

Os logs JSONL ficam em `server/data/logs/` (ou `<DB_DIR>/logs/`). Para erros do
browser/Electron:

```bash
node scripts/resumir-erros-cliente.mjs
node scripts/resumir-erros-cliente.mjs server/data/logs/2026-12-29.log
```

Procurar tambem falhas de `provider`, `sources`, `proxy` e timeouts no log do
processo/servidor. Nao colar tokens nem query strings em issues ou respostas.

## 3. Testes focados (sem rede externa primeiro)

```bash
node scripts/testar-health-nativo.mjs
node scripts/testar-nativo-motivo.mjs
node scripts/testar-provider-vidapi.mjs
node scripts/testar-fonte-lembrada.mjs
node scripts/testar-player-fonte.mjs
node scripts/testar-fontes-anime.mjs
```

- A ordem em `server/src/services/providers.js` e a preferencia: a 1.a viva e a
  fonte por omissao. Mortos ficam no fim, nao se apagam.
- `motivoDePaginaMorta` tem marcadores exatos (`DEAD_HINTS`): uma pagina de erro
  pode vir com HTTP 200.
- Ao mudar as regras de saude, mudar a `CACHE_KEY` (`provider-health-3`) para
  nao esperar 6 h pela cache antiga.
- O limite de fontes/health e a seguranca do proxy seguem a skill 9 de
  `SKILLS.md` (SSRF, redirects, assinatura).

## 4. Diagnostico ao vivo (so quando for preciso)

Os scripts de rede ja tem prazo e `AbortSignal`; usar os existentes em vez de
inventar pedidos soltos:

```bash
node scripts/diagnostico-megaplay.mjs "https://megaplay.buzz/stream/ani/<anilistId>/<ep>/sub"
node scripts/testar-megaplay.mjs
node scripts/testar-anikoto.mjs
node scripts/testar-fontes-anime.mjs
```

- Nao adivinhar dominios novos nem escrever scrapers paralelos. Medir a fonte
  real e confirmar o contrato (pagina -> getSources/enc -> playlist -> 1.o
  segmento) antes de alterar codigo.
- Um 403/404 de um embed pode ser embed morto; um timeout pode ser rede lenta.
  Distinguir os dois no veredito.

## 5. Confirmar no browser, se o sintoma for visual/player

```bash
npm run abrir:local
# ou o fumo automatico:
npm run test:fumo
```

Confirmar que a fonte escolhida e a esperada, que o fallback automatico so
troca quando deve e que o modo manual nao troca sozinho. Se nao viste o ecra,
dizer isso no resumo.

## Condicao de paragem

- Causa identificada com evidencia (fonte viva/morta, resposta do health,
  extraccao nativa, playlist/segmento ou erro do browser/Electron).
- Teste focado que reproduz o caso passa (e falha sem a correcao, quando for
  possivel).
- Nenhum dominio, provider ou dado real foi alterado sem pedido.
