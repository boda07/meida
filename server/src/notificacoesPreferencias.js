// Preferências de notificação por tipo.
//
// Vivem em `users.meta.notificacoes` (o mesmo JSON das metas). A regra é
// fechada: só os quatro tipos que o sino conhece, e só `false` desliga. Um
// valor em falta, corrompido ou desconhecido fica ligado — o contrário calava
// avisos antigos sem ninguém pedir.
export const TIPOS_NOTIFICACAO = ["reply", "like", "follow", "mention"];

export const PREFERENCIAS_NOTIFICACAO_OMISSAO = Object.freeze({
  reply: true,
  like: true,
  follow: true,
  mention: true,
});

/** Devolve sempre os quatro tipos, com booleans. */
export function normalizarPreferenciasNotificacao(valor) {
  const out = { ...PREFERENCIAS_NOTIFICACAO_OMISSAO };
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return out;
  for (const tipo of TIPOS_NOTIFICACAO) {
    if (valor[tipo] === false) out[tipo] = false;
    else if (valor[tipo] === true) out[tipo] = true;
  }
  return out;
}

/** Lê as preferências do objeto `meta` do utilizador. */
export function preferenciasNotificacaoDoMeta(meta) {
  return normalizarPreferenciasNotificacao(
    meta && typeof meta === "object" && !Array.isArray(meta) ? meta.notificacoes : null
  );
}

/** Um tipo desconhecido continua a passar: só os quatro conhecidos se desligam. */
export function notificacaoPermitida(meta, kind) {
  if (!TIPOS_NOTIFICACAO.includes(kind)) return true;
  return preferenciasNotificacaoDoMeta(meta)[kind] !== false;
}
