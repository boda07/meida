## Resumo

<!-- O quê e porquê. Liga a issue, se existir: "Fecha #123". -->

## Tipo de alteração

- [ ] Correção de erro
- [ ] Funcionalidade nova ou melhoria
- [ ] Desempenho
- [ ] Refatoração ou qualidade de código
- [ ] Documentação ou processo
- [ ] Dependências ou build

## Como testei

<!-- Comandos, passos manuais e resultados. Em mudanças de desempenho, inclui os números antes/depois, a carga usada e o número de execuções (ver SKILLS.md). -->

## Checklist

- [ ] A alteração é focada e limitada ao objetivo do PR.
- [ ] Adicionei ou atualizei testes para o comportamento alterado.
- [ ] `npm test` passa (ou indiquei os testes que não consegui correr e porquê).
- [ ] `npm run lint` e `npm run build` passam quando mexo em `web/` ou `electron/`.
- [ ] Não fiz bump de versão nem alterei `web/src/changelog.js` ou `CHANGELOG.md`; a release é feita pelo mantenedor.
- [ ] Não incluí segredos, dados reais, ficheiros temporários nem caracteres CJK (`node scripts/verificar-cjk.mjs <ficheiros>`).
- [ ] Atualizei a documentação afetada; decisões duradouras ficaram registadas em `DECISIONS.md`.
- [ ] Se mexi em segurança, proxy, autenticação ou rate limit, expliquei o impacto e o que testei.

## Interface (se aplicável)

<!-- Capturas antes/depois, modo claro/escuro e tamanhos de ecrã relevantes. -->

## Notas para o mantenedor

<!-- Opcional: riscos, migrações, trabalho de seguimento ou algo que o revisor deva saber. -->
