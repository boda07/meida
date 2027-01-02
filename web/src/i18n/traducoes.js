// As traducoes da interface.
//
// A CHAVE E' O PROPRIO TEXTO EM PORTUGUES. Nao e' por preguiça: e' o que faz o
// `t()` nunca falhar. Se uma chave nao existe no ingles, sai o portugues em vez
// de um `nav.home` no ecra. `scripts/testar-i18n.mjs` avisa das faltantes.
//
// COMO ACRESCENTAR UM TEXTO:
//   1. No componente: `t("O texto em portugues")` — o texto tem de ser um
//      LITERAL, nunca uma variavel. `t("texto")` traduz, `t(variavel)` nao.
//   2. Aqui: acrescenta a linha no bloco certo, nos dois idiomas.
//
// COMO ACRESCENTAR UMA LINGUA:
//   1. `IDIOMAS` em baixo ganha o codigo ("es", "fr", ...).
//   2. `detectarIdioma()` em `I18nContext.jsx` compara com `IDIOMAS`, por isso
//      passa a funcionar sem mais alteracoes.
//   3. Um bloco novo nesta pagina com `{ ... }` para o novo idioma.
//
// NOTA SOBRE O INGLES: e' americano neutro. "Watchlist" fica "Watchlist" (e' o
// que toda a gente reconhece), mas "a ver agora" e' "Watching now" e nao
// "Currently watching" — mais curto, cabe no menu, e e' o que se espera ver.
export const IDIOMAS = ["pt", "en"];

export const NOMES_IDIOMA = {
  pt: "Português",
  en: "English",
};

/**
 * O dicionario. Cada idioma tem o SEU objecto com TODAS as chaves — nao se
 * parte de PT e se junta o resto, porque assim uma chave que falte num dos
 * lados e' visivel aqui (e o teste apanha) em vez de virar um undefined
 * silencioso em runtime.
 */
export const DICIONARIO = {
  pt: {
    "Watch Party, 1 participante": "Watch Party, 1 participante",
    "Watch Party, {n} participantes": "Watch Party, {n} participantes",
    "A ligação a {servico} está indisponível neste servidor.": "A ligação a {servico} está indisponível neste servidor.",
    "Gerir watchlist": "Gerir watchlist",
    "Seguidor": "Seguidor",
    "Título exato": "Título exato",
    "Reproduzir {episodio}": "Reproduzir {episodio}",
    "✓ Terminei {episodio}": "✓ Terminei {episodio}",
    "Registar sessão no diário": "Registar sessão no diário",
    "dia seguido": "dia seguido",
    "dias seguidos": "dias seguidos",
    "Limpar": "Limpar",
    "Adicionados": "Adicionados",
    "Título": "Título",
    "Nota da comunidade": "Nota da comunidade",
    "Esquerda": "Esquerda",
    "Direita": "Direita",
    "Simples": "Simples",
    "Grelha": "Grelha",
    "Malha": "Malha",
    "Imagem": "Imagem",
    "Pontos": "Pontos",
    "Aurora": "Aurora",
    "Exportar JSON": "Exportar JSON",
    "Exportar CSV": "Exportar CSV",
    "Notificações, {n} por ler": "Notificações, {n} por ler",
    "Diagnóstico": "Diagnóstico",
    "Adicionado a {nome}": "Adicionado a {nome}",
    "Renomear lista {nome}": "Renomear lista {nome}",
    "Apagar lista {nome}": "Apagar lista {nome}",
    "1 título sem data de visionamento.": "1 título sem data de visionamento.",
    "{n} títulos sem data de visionamento.": "{n} títulos sem data de visionamento.",
    "Sem duração registada": "Sem duração registada",
    "Duração registada em {n} de {total} episódio.": "Duração registada em {n} de {total} episódio.",
    "Duração registada em {n} de {total} episódios.": "Duração registada em {n} de {total} episódios.",
    "Guarda a palavra-passe. Se a perderes, só o administrador do servidor a pode repor.": "Guarda a palavra-passe. Se a perderes, só o administrador do servidor a pode repor.",
    "Pesquisa pelo nome de utilizador para encontrares amigos.": "Pesquisa pelo nome de utilizador para encontrares amigos.",
    "Mais géneros": "Mais géneros",
    "Mostrar menos": "Mostrar menos",
    "Com base nos teus filtros": "Com base nos teus filtros",
    "Escolha aleatória": "Escolha aleatória",
    "Ver {ano}": "Ver {ano}",
    "filme": "filme",
    "Catálogo": "Catálogo",
    "Descobrir": "Descobrir",
    "MEIDA Wrapped": "MEIDA Wrapped",
    "Ver o teu ano": "Ver o teu ano",
    "Incluir o meu nome de utilizador": "Incluir o meu nome de utilizador",
    "Guardar PNG": "Guardar PNG",
    "Gostaste mais": "Gostaste mais",
    "Foste mais exigente": "Foste mais exigente",
    "A tua nota {tua}/10 · TMDB {tmdb}/10": "A tua nota {tua}/10 · TMDB {tmdb}/10",
    "Sem diferenças de nota para mostrar.": "Sem diferenças de nota para mostrar.",
    "{n} de {total} títulos avaliados com pelo menos 50 votos no TMDB.": "{n} de {total} títulos avaliados com pelo menos 50 votos no TMDB.",
    "{tempo} de duração registada": "{tempo} de duração registada",
    "O teu ano em números": "O teu ano em números",
    "Séries e anime": "Séries e anime",
    "Ainda não há durações registadas para este ano.": "Ainda não há durações registadas para este ano.",
    "Duração disponível para {n} de {total} conclusões.": "Duração disponível para {n} de {total} conclusões.",
    "O resumo usa as últimas conclusões registadas de cada filme e episódio.": "O resumo usa as últimas conclusões registadas de cada filme e episódio.",
    "Os teus favoritos": "Os teus favoritos",
    "Géneros mais vistos": "Géneros mais vistos",
    "O teu dia de maratona": "O teu dia de maratona",
    "{n} conclusões nesse dia": "{n} conclusões nesse dia",
    "Mês com mais conclusões: {mes}": "Mês com mais conclusões: {mes}",
    "Tu e o TMDB": "Tu e o TMDB",
    "A tua nota média: {nota}/10": "A tua nota média: {nota}/10",
    "Quem tem o teu gosto?": "Quem tem o teu gosto?",
    "{nome} teve o gosto mais parecido contigo.": "{nome} teve o gosto mais parecido contigo.",
    "{n} títulos avaliados pelos dois neste ano.": "{n} títulos avaliados pelos dois neste ano.",
    "O teu ano numa imagem": "O teu ano numa imagem",
    "Ano da retrospectiva": "Ano da retrospectiva",
    "Entra na tua conta para ver a retrospectiva.": "Entra na tua conta para ver a retrospectiva.",
    "Não foi possível carregar a retrospectiva.": "Não foi possível carregar a retrospectiva.",
    "O servidor de dados ainda não disponibiliza a retrospectiva.": "O servidor de dados ainda não disponibiliza a retrospectiva.",
    "Ainda não tens filmes ou episódios concluídos neste ano.": "Ainda não tens filmes ou episódios concluídos neste ano.",
    "Progresso da retrospectiva": "Progresso da retrospectiva",
    "Navegação da retrospectiva": "Navegação da retrospectiva",
    "{n} filmes": "{n} filmes",
    "{n} episódios": "{n} episódios",
    // --- guia de estilo (pagina /styleguide) ---
    "Demasiadas variantes": "Demasiadas variantes",
    "7 classes de botão com paddings, raios e cores diferentes.":
      "7 classes de botão com paddings, raios e cores diferentes.",
    "O mesmo gesto parece outra coisa em cada ecrã.":
      "O mesmo gesto parece outra coisa em cada ecrã.",
    "Migrar as 7 classes antigas para a base.":
      "Migrar as 7 classes antigas para a base.",
    "Cores fora dos tokens": "Cores fora dos tokens",
    "231 brancos `rgba`, 191 valores hex e 42 tokens.":
      "231 brancos `rgba`, 191 valores hex e 42 tokens.",
    "Mudar uma borda é procurar em dezenas de sítios.":
      "Mudar uma borda é procurar em dezenas de sítios.",
    "Substituir os valores crus pelos tokens.":
      "Substituir os valores crus pelos tokens.",
    "Sem escala de letra": "Sem escala de letra",
    "24 tamanhos entre 9 px e 34 px.": "24 tamanhos entre 9 px e 34 px.",
    "Cada ecrã inventa o seu tamanho de texto.":
      "Cada ecrã inventa o seu tamanho de texto.",
    "Aplicar os 6 passos de `--text-*`.":
      "Aplicar os 6 passos de `--text-*`.",
    "Raios e espaço ad hoc": "Raios e espaço ad hoc",
    "27 valores de raio e 30 valores de espaço até 48 px; 6 raios são tokens.":
      "27 valores de raio e 30 valores de espaço até 48 px; 6 raios são tokens.",
    "Ajustar o aspeto exige editar regras uma a uma.":
      "Ajustar o aspeto exige editar regras uma a uma.",
    "Usar `--radius-sm/md/lg` e a escala de espaço.":
      "Usar `--radius-sm/md/lg` e a escala de espaço.",
    "Estados sem token": "Estados sem token",
    "Verde e vermelho crus; sem `--success`/`--danger`.":
      "Verde e vermelho crus; sem `--success`/`--danger`.",
    "O contraste e o significado mudam sem aviso.":
      "O contraste e o significado mudam sem aviso.",
    "Tokens semânticos + teste de contraste.":
      "Tokens semânticos + teste de contraste.",
    "Foco inconsistente": "Foco inconsistente",
    "`.set-input` tira o outline e só muda a borda.":
      "`.set-input` tira o outline e só muda a borda.",
    "O teclado perde a pista do sítio onde está.":
      "O teclado perde a pista do sítio onde está.",
    "Um só anel de foco em todos os controlos.":
      "Um só anel de foco em todos os controlos.",
    "Sistema visual": "Sistema visual",
    "Guia de estilo": "Guia de estilo",
    "Ferramenta interna com os componentes e as medidas da interface.":
      "Ferramenta interna com os componentes e as medidas da interface.",
    "Abrir o guia de estilo": "Abrir o guia de estilo",
    "Os exemplos são componentes reais da app. A auditoria no fim mostra o que está inconsistente e o que falta.":
      "Os exemplos são componentes reais da app. A auditoria no fim mostra o que está inconsistente e o que falta.",
    "Resumo": "Resumo",
    "tokens com nome": "tokens com nome",
    "brancos rgba à mão": "brancos rgba à mão",
    "tamanhos de letra": "tamanhos de letra",
    "pontos de quebra": "pontos de quebra",
    "A base é boa, mas ainda não é um sistema: 8 920 linhas no `styles.css` da app.":
      "A base é boa, mas ainda não é um sistema: 8 920 linhas no `styles.css` da app.",
    "As contagens medem só `styles.css` (a app). O CSS desta página está em `Styleguide.css` e fica fora da conta. Medido a 2026-12-31.":
      "As contagens medem só `styles.css` (a app). O CSS desta página está em `Styleguide.css` e fica fora da conta. Medido a 2026-12-31.",
    "O que está bem": "O que está bem",
    "Duas famílias com papéis claros: Archivo para títulos, Manrope para texto.":
      "Duas famílias com papéis claros: Archivo para títulos, Manrope para texto.",
    "O acento de texto (`--accent-text`) resolve o contraste sem mudar a cor da marca.":
      "O acento de texto (`--accent-text`) resolve o contraste sem mudar a cor da marca.",
    "Os três raios principais e as superfícies escuras já estão em tokens.":
      "Os três raios principais e as superfícies escuras já estão em tokens.",
    "Os quatro raios principais (pílula, cartão, modal e campo) e as superfícies escuras já estão em tokens.":
      "Os quatro raios principais (pílula, cartão, modal e campo) e as superfícies escuras já estão em tokens.",
    "Um só anel de foco (`--focus-ring`) em todos os controlos, campos incluídos, e `prefers-reduced-motion`.":
      "Um só anel de foco (`--focus-ring`) em todos os controlos, campos incluídos, e `prefers-reduced-motion`.",
    "Um só campo (`.field`) com label, ajuda e erro em todos os formulários.":
      "Um só campo (`.field`) com label, ajuda e erro em todos os formulários.",
    "O `.btn` base e as variantes `ghost`, `danger` e `icon` já existem.":
      "O `.btn` base e as variantes `ghost`, `danger` e `icon` já existem.",
    "O perigo, o sucesso e o aviso já são tokens.":
      "O perigo, o sucesso e o aviso já são tokens.",
    "O que falta": "O que falta",
    "Sem `--danger`, `--success` e `--warning`; o verde e o vermelho são valores crus.":
      "Sem `--danger`, `--success` e `--warning`; o verde e o vermelho são valores crus.",
    "Escala de espaço e de texto por aplicar.":
      "Escala de espaço e de texto por aplicar.",
    "Sem componente de campo: cada formulário tem o seu input.":
      "Sem componente de campo: cada formulário tem o seu input.",
    "Sem estados documentados para vazio, erro e carregamento.":
      "Sem estados documentados para vazio, erro e carregamento.",
    "Cores da app": "Cores da app",
    "Fundo": "Fundo",
    "Superfície": "Superfície",
    "Superfície 2": "Superfície 2",
    "Superfície 3": "Superfície 3",
    "Acento": "Acento",
    "Acento como texto": "Acento como texto",
    "Texto": "Texto",
    "Texto secundário": "Texto secundário",
    "Texto muted": "Texto muted",
    "Cores de estado": "Cores de estado",
    "O verde, o vermelho e o aviso já são tokens. Falta usá-los em todos os sítios.":
      "O verde, o vermelho e o aviso já são tokens. Falta usá-los em todos os sítios.",
    "Sucesso": "Sucesso",
    "sem token": "sem token",
    "Perigo": "Perigo",
    "Aviso": "Aviso",
    "não existe": "não existe",
    "Tipografia da app": "Tipografia da app",
    "Título de secção": "Título de secção",
    "Subtítulo": "Subtítulo",
    "Um texto de corpo para mostrar a leitura normal da app, com a largura e o ritmo que já usamos.":
      "Um texto de corpo para mostrar a leitura normal da app, com a largura e o ritmo que já usamos.",
    "12 episódios · 2026": "12 episódios · 2026",
    "Forma e espaço": "Forma e espaço",
    "Raio de pílula": "Raio de pílula",
    "Raio de cartão": "Raio de cartão",
    "Raio de modal": "Raio de modal",
    "Raio de campo": "Raio de campo",
    "Escala proposta": "Escala proposta",
    "Hoje o CSS usa 30 valores de espaço até 48 px e 27 valores de raio. Estes 7 passos e 3 raios chegavam para quase tudo.":
      "Hoje o CSS usa 30 valores de espaço até 48 px e 27 valores de raio. Estes 7 passos e 3 raios chegavam para quase tudo.",
    "Botões e controlos": "Botões e controlos",
    "Os quatro últimos botões são a base e as variantes `ghost`, `danger` e `icon`. O onboarding e a página de erro usam a base e o `ghost`.":
      "Os quatro últimos botões são a base e as variantes `ghost`, `danger` e `icon`. O onboarding e a página de erro usam a base e o `ghost`.",
    "Formulários e estados": "Formulários e estados",
    "Erro": "Erro",
    "Vazio": "Vazio",
    "Auditoria": "Auditoria",
    "O que está mal": "O que está mal",
    "Prova": "Prova",
    "Porque importa": "Porque importa",
    "Próximo passo": "Próximo passo",
    "não redesenhar. Primeiro criar os tokens em falta e a escala de texto. O aspeto fica igual; as exceções desaparecem.":
      "não redesenhar. Primeiro criar os tokens em falta e a escala de texto. O aspeto fica igual; as exceções desaparecem.",
    "cores fora dos tokens": "cores fora dos tokens",
    "As cores da app já são todas tokens: 0 valores crus fora do `:root`.":
      "As cores da app já são todas tokens: 0 valores crus fora do `:root`.",
    "Os brancos rgba e os hex da app já são tokens: 0 valores crus fora do `:root`.":
      "Os brancos rgba e os hex da app já são tokens: 0 valores crus fora do `:root`.",
    "A escala de texto (6 passos) e a de espaço (7 passos) já está aplicada.":
      "A escala de texto (6 passos) e a de espaço (7 passos) já está aplicada.",
    "O `.btn` base e as variantes `ghost`, `danger` e `icon` já existem; as classes antigas já partilham a forma.":
      "O `.btn` base e as variantes `ghost`, `danger` e `icon` já existem; as classes antigas já partilham a forma.",
    "O `.btn` base e as variantes `ghost`, `danger` e `icon` já existem; todos os botões partilham altura, padding e estados.":
      "O `.btn` base e as variantes `ghost`, `danger` e `icon` já existem; todos os botões partilham altura, padding e estados.",
    "As cores de estado já são tokens e não há valores crus no CSS.":
      "As cores de estado já são tokens e não há valores crus no CSS.",
    "As cores de estado já são tokens.":
      "As cores de estado já são tokens.",
    "Escala em uso": "Escala em uso",
    "O CSS já usa os 7 passos de espaço. Restam 27 valores de raio; estes 3 raios chegavam para quase tudo.":
      "O CSS já usa os 7 passos de espaço. Restam 27 valores de raio; estes 3 raios chegavam para quase tudo.",
    "O CSS já usa os 7 passos de espaço. Há 27 valores de raio; 6 usam tokens e 21 são crus. Os quatro raios mostrados cobrem quase tudo.":
      "O CSS já usa os 7 passos de espaço. Há 27 valores de raio; 6 usam tokens e 21 são crus. Os quatro raios mostrados cobrem quase tudo.",
    "Os quatro últimos botões são a base e as variantes `ghost`, `danger` e `icon`. As classes antigas já partilham a forma; falta unificar o padding.":
      "Os quatro últimos botões são a base e as variantes `ghost`, `danger` e `icon`. As classes antigas já partilham a forma; falta unificar o padding.",
    "Os quatro últimos botões são a base e as variantes `ghost`, `danger` e `icon`. Todos os botões — as classes antigas incluídas — partilham a altura (`--btn-h`), o padding (`--btn-pad`) e os estados.":
      "Os quatro últimos botões são a base e as variantes `ghost`, `danger` e `icon`. Todos os botões — as classes antigas incluídas — partilham a altura (`--btn-h`), o padding (`--btn-pad`) e os estados.",
    "Paddings de botão diferentes": "Paddings de botão diferentes",
    "As classes antigas já partilham a base, mas cada uma tem o seu padding.":
      "As classes antigas já partilham a base, mas cada uma tem o seu padding.",
    "O mesmo gesto ainda parece outra coisa em cada ecrã.":
      "O mesmo gesto ainda parece outra coisa em cada ecrã.",
    "Unificar o padding e a cor com os tokens.":
      "Unificar o padding e a cor com os tokens.",
    "Raios ad hoc": "Raios ad hoc",
    "27 valores de raio; 6 raios são tokens.":
      "27 valores de raio; 6 raios são tokens.",
    "27 valores de raio; 6 usam tokens e 21 são crus.":
      "27 valores de raio; 6 usam tokens e 21 são crus.",
    "Usar os tokens de raio em vez de valores crus.":
      "Usar os tokens de raio em vez de valores crus.",
    "Usar `--radius-sm/md/lg`.": "Usar `--radius-sm/md/lg`.",
    "Campos sem componente": "Campos sem componente",
    "`.set-input`, `.auth-card input` e a pesquisa têm regras próprias.":
      "`.set-input`, `.auth-card input` e a pesquisa têm regras próprias.",
    "O mesmo campo parece diferente em cada formulário.":
      "O mesmo campo parece diferente em cada formulário.",
    "Um `.field` com label, ajuda e erro.":
      "Um `.field` com label, ajuda e erro.",
    "Sem componentes de estado: erro, vazio e carregamento repetem marcação.":
      "Sem componentes de estado: erro, vazio e carregamento repetem marcação.",
    "não redesenhar. Unificar os raios e o padding dos botões. O aspeto fica igual; as exceções desaparecem.":
      "não redesenhar. Unificar os raios e o padding dos botões. O aspeto fica igual; as exceções desaparecem.",
    "não redesenhar. Reduzir os raios ad hoc com os tokens. O aspeto fica igual; as exceções desaparecem.":
      "não redesenhar. Reduzir os raios ad hoc com os tokens. O aspeto fica igual; as exceções desaparecem.",
    "A base é boa, mas ainda não é um sistema: 10 707 linhas no `styles.css` da app.":
      "A base é boa, mas ainda não é um sistema: 10 707 linhas no `styles.css` da app.",
    "A base é boa, mas ainda não é um sistema: 10 794 linhas no `styles.css` da app.":
      "A base é boa, mas ainda não é um sistema: 10 794 linhas no `styles.css` da app.",

    // --- historico por episodio, presets e saude das fontes (2026-12-11) ---
    "Histórico": "Histórico",
    "para veres o teu histórico. Só tu o vês.":
      "para veres o teu histórico. Só tu o vês.",
    "Cada episódio que acabas fica aqui, com a data e a duração. Só tu vês isto.":
      "Cada episódio que acabas fica aqui, com a data e a duração. Só tu vês isto.",
    "Tempo por mês": "Tempo por mês",
    "Tempo por título": "Tempo por título",
    "episódio": "episódio",
    "episódios": "episódios",
    "tempo": "tempo",
    "A duração só está medida em {n} de {total} episódios. Os mais antigos não têm esse dado.":
      "A duração só está medida em {n} de {total} episódios. Os mais antigos não têm esse dado.",
    "Ainda não há episódios no histórico. Acaba um episódio e ele aparece aqui.":
      "Ainda não há episódios no histórico. Acaba um episódio e ele aparece aqui.",
    "Sessões": "Sessões",
    "Arranque": "Arranque",
    "Travagens": "Travagens",
    "Conclusão": "Conclusão",
    "Só conta o player nativo dos últimos 90 dias. As fontes em iframe não deixam medir o arranque nem as travagens.":
      "Só conta o player nativo dos últimos 90 dias. As fontes em iframe não deixam medir o arranque nem as travagens.",
    "Predefinições": "Predefinições",
    "O meu": "O meu",
    "Guardar atual": "Guardar atual",
    "Fundo claro": "Fundo claro",
    "Filme": "Filme",
    "As minhas legendas": "As minhas legendas",
    "Carregar ficheiro": "Carregar ficheiro",
    "A ler...": "A ler...",
    "Remover legenda": "Remover legenda",
    "SRT, VTT ou ASS, até 2 MB. Fica guardado neste dispositivo.":
      "SRT, VTT ou ASS, até 2 MB. Fica guardado neste dispositivo.",
    "Ficheiro demasiado grande (máx. 2 MB).": "Ficheiro demasiado grande (máx. 2 MB).",
    "Não encontrei legendas neste ficheiro.": "Não encontrei legendas neste ficheiro.",
    "Já tens 4 legendas neste episódio.": "Já tens 4 legendas neste episódio.",
    "Não consegui ler o ficheiro.": "Não consegui ler o ficheiro.",

    // --- navegacao (Header.jsx) ---
    "Início": "Início",
    "Filmes": "Filmes",
    "Séries": "Séries",
    "Anime": "Anime",
    "Pesquisar": "Pesquisar",
    "Pesquisas recentes": "Pesquisas recentes",
    "Limpar pesquisas": "Limpar pesquisas",
    "Não foi possível carregar os resultados.": "Não foi possível carregar os resultados.",
    "Títulos, pessoas, géneros": "Títulos, pessoas, géneros",
    "Escolhe algo para mim": "Escolhe algo para mim",

    // --- menu do perfil (ProfileMenu.jsx) ---
    "Biblioteca": "Biblioteca",
    "Diário": "Diário",
    "Inícios": "Inícios",
    "Conclusões": "Conclusões",
    "Todos os anos": "Todos os anos",
    "Filtrar por ano": "Filtrar por ano",
    "Filtrar entradas": "Filtrar entradas",
    "Sem entradas com estes filtros.": "Sem entradas com estes filtros.",
    "Ainda não tens entradas no diário.": "Ainda não tens entradas no diário.",
    "Visto em": "Visto em",
    "Não foi possível carregar o diário.": "Não foi possível carregar o diário.",
    "Não foi possível guardar a entrada.": "Não foi possível guardar a entrada.",
    "Não foi possível remover a entrada.": "Não foi possível remover a entrada.",
    "Conquistas": "Conquistas",
    // "Estatísticas" esta' mais abaixo, na secção das estatísticas.
    "Compara as tuas notas": "Compara as tuas notas",
    "Definições": "Definições",
    "Sair": "Sair",

    // --- accoes e estados comuns ---
    "A carregar…": "A carregar…",
    "Carregando…": "Carregando…",
    "Tentar outra vez": "Tentar outra vez",
    "Voltar atrás": "Voltar atrás",
    "Recarregar": "Recarregar",
    "Fechar": "Fechar",
    "Guardar": "Guardar",
    "Cancelar": "Cancelar",
    "Apagar": "Apagar",
    "Remover": "Remover",
    "Editar": "Editar",
    "Continuar": "Continuar",
    "Ver tudo": "Ver tudo",
    "Ver todos": "Ver todos",

    // --- biblioteca ---
    "Vistos": "Vistos",
    "Para ver": "Para ver",
    "A ver agora": "A ver agora",
    "Em pausa": "Em pausa",
    "Abandonados": "Abandonados",
    "Marcar como visto": "Marcar como visto",
    "Marcar como não visto": "Marcar como não visto",
    "Adicionar à lista": "Adicionar à lista",
    "Remover da lista": "Remover da lista",
    "A tua biblioteca está vazia": "A tua biblioteca está vazia",

    // --- estatisticas (Stats.jsx, ProfileStats.jsx) ---
    "Estatísticas": "Estatísticas",
    "títulos": "títulos",
    "vistos": "vistos",
    "para ver": "para ver",
    "género mais visto": "género mais visto",
    "nota mais alta": "nota mais alta",
    "década favorita": "década favorita",
    "tempo visto": "tempo visto",
    "Só tu vês isto. Os números saem da tua biblioteca e do teu histórico.":
      "Só tu vês isto. Os números saem da tua biblioteca e do teu histórico.",
    "Ainda não há durações medidas no histórico. Acaba um episódio no player e o tempo aparece aqui.":
      "Ainda não há durações medidas no histórico. Acaba um episódio no player e o tempo aparece aqui.",
    "O resto": "O resto",
    "Como distribuis as notas": "Como distribuis as notas",
    "Por estado": "Por estado",
    "Ainda não há títulos na biblioteca, por isso ainda não há nada para contar.":
      "Ainda não há títulos na biblioteca, por isso ainda não há nada para contar.",
    "Ainda não deste nota a nenhum título. Dá nota a um e o histograma aparece aqui.":
      "Ainda não deste nota a nenhum título. Dá nota a um e o histograma aparece aqui.",

    // --- login / conta ---
    "Entrar": "Entrar",
    "Criar conta": "Criar conta",
    "Utilizador": "Utilizador",
    "Palavra-passe": "Palavra-passe",
    "Utilizador ou password inválidos.": "Utilizador ou password inválidos.",

    // --- definicoes ---
    "Geral": "Geral",
    "Aparência": "Aparência",
    "Reprodução": "Reprodução",
    "Conta": "Conta",
    "Dados": "Dados",
    "Avançado": "Avançado",
    "Perfil": "Perfil",
    "Conteúdo": "Conteúdo",
    "Idioma da interface": "Idioma da interface",
    "Títulos": "Títulos",
    "Idioma dos nomes de filmes, séries e anime.":
      "Idioma dos nomes de filmes, séries e anime.",
    "Procurar atualização": "Procurar atualização",
    "Atualizações automáticas só na app instalada.":
      "Atualizações automáticas só na app instalada.",
    "A procurar...": "A procurar...",
    "Nova versão {v} — a descarregar...": "Nova versão {v} — a descarregar...",
    "A versão {v} será instalada quando fechares o MEIDA.": "A versão {v} será instalada quando fechares o MEIDA.",
    "Já tens a versão mais recente. ✓": "Já tens a versão mais recente. ✓",
    "Indisponível em desenvolvimento.": "Indisponível em desenvolvimento.",
    "Não foi possível verificar agora.": "Não foi possível verificar agora.",
    "A minha lista": "A minha lista",
    "O meu perfil": "O meu perfil",
    "Encontrar pessoas": "Encontrar pessoas",
    "Contas": "Contas",
    "Secções das definições": "Secções das definições",
    "A lingua dos botoes, menus e textos da app.":
      "A lingua dos botoes, menus e textos da app.",
    // --- definicoes ---
    "Autoriza no browser e volta a esta janela.":
      "Autoriza no browser e volta a esta janela.",
    "Entra": "Entra",
    "A importar...": "A importar...",
    "Desligar conta": "Desligar conta",
    "Falha na sincronização.": "Falha na sincronização.",
    "A sincronizar...": "A sincronizar...",
    "Conta ligada. Carrega em Importar para trazer os teus filmes.":
      "Conta ligada. Carrega em Importar para trazer os teus filmes.",
    "Username do Letterboxd": "Username do Letterboxd",
    "URL da imagem": "URL da imagem",
    "Ligar": "Ligar",
    "A ligar...": "A ligar...",
    "Real-Debrid ligado. Os torrents em cache no DeBrid reproduzem logo.":
      "Real-Debrid ligado. Os torrents em cache no DeBrid reproduzem logo.",
    "Token do Real-Debrid": "Token do Real-Debrid",
    "Não foi possível guardar.": "Não foi possível guardar.",
    "Guardado. A reiniciar...": "Guardado. A reiniciar...",
    "Ficheiro descarregado. Vai à pasta de downloads do teu sistema.":
      "Ficheiro descarregado. Vai à pasta de downloads do teu sistema.",
    "Não foi possível exportar.": "Não foi possível exportar.",
    "Não foi possível importar.": "Não foi possível importar.",
    "Servidor": "Servidor",
    "Este computador": "Este computador",
    "Servidor remoto": "Servidor remoto",
    "Endereço do servidor": "Endereço do servidor",
    "Sinopses": "Sinopses",
    "Idioma das descrições/sinopses.": "Idioma das descrições/sinopses.",
    "Géneros": "Géneros",
    "Tipos": "Tipos",
    "Seguir": "Seguir",
    "Idioma dos géneros e temas (na tua lista, filtros e detalhes).":
      "Idioma dos géneros e temas (na tua lista, filtros e detalhes).",
    "Legendas": "Legendas",
    "Anime: áudio": "Anime: áudio",
    "Anime: títulos": "Anime: títulos",
    "Conteúdo adulto (anime)": "Conteúdo adulto (anime)",
    "Separador inicial": "Separador inicial",
    "Onde abrir por defeito ao ver um título.":
      "Onde abrir por defeito ao ver um título.",
    "Tamanho dos cartazes": "Tamanho dos cartazes",
    "Largura": "Largura",
    "Altura": "Altura",
    "Cor de destaque": "Cor de destaque",
    "Cor de fundo": "Cor de fundo",
    "Estilo de fundo": "Estilo de fundo",
    "Cola o URL de uma imagem (https://...)":
      "Cola o URL de uma imagem (https://...)",
    "MyAnimeList": "MyAnimeList",
    "AniList": "AniList",
    "Os teus dados": "Os teus dados",
    "A exportar...": "A exportar...",
    "Discord": "Discord",
    "Mostrar no Discord o que estou a ver":
      "Mostrar no Discord o que estou a ver",
    "Importar dados": "Importar dados",
    "Letterboxd": "Letterboxd",
    "Real-Debrid": "Real-Debrid",
    "Bio": "Bio",
    "Uma frase sobre os teus gostos...": "Uma frase sobre os teus gostos...",
    "Avatar": "Avatar",
    "...ou cola o URL de uma imagem (https://...)":
      "...ou cola o URL de uma imagem (https://...)",
    "Estado dos providers": "Estado dos providers",
    "A testar providers...": "A testar providers...",
    "Sem informação.": "Sem informação.",
    "Atualizado há 24h+": "Atualizado há 24h+",
    "Atualizações": "Atualizações",
    "Desinstalar": "Desinstalar",
    // --- definicoes ---
    "A guardar...": "A guardar...",
    "Guardar e reiniciar": "Guardar e reiniciar",
    "O servidor remoto tem de correr o MEIDA com a web incluída (ex.: {cmd}).":
      "O servidor remoto tem de correr o MEIDA com a web incluída (ex.: {cmd}).",
    "Importar lista do MAL": "Importar lista do MAL",
    // --- resto da app ---
    "Mangá, Manhwa &amp; Manhua": "Mangá, Manhwa &amp; Manhua",
    "A ver o que andas a ler": "A ver o que andas a ler",
    "Tipo (vazio = todos)": "Tipo (vazio = todos)",
    "Com base em:": "Com base em:",
    "A escolher recomendações": "A escolher recomendações",
    "A procurar mais...": "A procurar mais...",
    "A carregar a tua lista": "A carregar a tua lista",
    "Estado (vazio = qualquer)": "Estado (vazio = qualquer)",
    "Ordenar": "Ordenar",
    "Tem de ter todos os géneros escolhidos":
      "Tem de ter todos os géneros escolhidos",
    "Basta ter um dos géneros escolhidos": "Basta ter um dos géneros escolhidos",
    "Opções": "Opções",
    "Precisa de teres o MyAnimeList ligado":
      "Precisa de teres o MyAnimeList ligado",
    "Procurar género/tema (ex.: time travel)":
      "Procurar género/tema (ex.: time travel)",
    "A carregar géneros...": "A carregar géneros...",
    "Perfil privado": "Perfil privado",
    // --- faixa de numeros do perfil (UserProfile.jsx) ---
    "Seguidores": "Seguidores",
    "A seguir": "A seguir",
    "Ver seguidores": "Ver seguidores",
    "Ver a seguir": "Ver a seguir",
    // --- bloqueios (UserProfile.jsx, Settings.jsx) ---
    "Bloquear": "Bloquear",
    "Desbloquear": "Desbloquear",
    "Bloqueados": "Bloqueados",
    "Ninguém bloqueado.": "Ninguém bloqueado.",
    "para veres quem bloqueaste.": "para veres quem bloqueaste.",
    "Bloqueaste este utilizador. Não vê o teu perfil, os teus comentários nem as tuas notificações.":
      "Bloqueaste este utilizador. Não vê o teu perfil, os teus comentários nem as tuas notificações.",
    "Os utilizadores bloqueados não podem seguir-te, mencionar-te nem enviar-te notificações.":
      "Os utilizadores bloqueados não podem seguir-te, mencionar-te nem enviar-te notificações.",
    "Bloquear {nome}?": "Bloquear {nome}?",
    "As ligações de seguir e as notificações entre vocês são apagadas. Desbloquear não as restaura.":
      "As ligações de seguir e as notificações entre vocês são apagadas. Desbloquear não as restaura.",
    // --- apagar conta (Settings.jsx, Login.jsx, Comments.jsx) ---
    "Apagar conta": "Apagar conta",
    "Apagar a minha conta": "Apagar a minha conta",
    "A apagar...": "A apagar...",
    "Palavra-passe atual": "Palavra-passe atual",
    "Escreve DELETE para confirmar.": "Escreve DELETE para confirmar.",
    "para apagares a conta.": "para apagares a conta.",
    "Apagar a conta é permanente. Perdes a biblioteca, as listas, o histórico, os comentários, os seguidores e as notificações.":
      "Apagar a conta é permanente. Perdes a biblioteca, as listas, o histórico, os comentários, os seguidores e as notificações.",
    "Os teus comentários ficam como apagados, para não quebrar as conversas dos outros. Não há email de recuperação; se esqueceres a palavra-passe, só o administrador a pode repor.":
      "Os teus comentários ficam como apagados, para não quebrar as conversas dos outros. Não há email de recuperação; se esqueceres a palavra-passe, só o administrador a pode repor.",
    "Password invalida.": "Password invalida.",
    "Conta apagada": "Conta apagada",
    "Esqueceste-te da palavra-passe? Sem email, pede ao administrador do servidor para a repor.":
      "Esqueceste-te da palavra-passe? Sem email, pede ao administrador do servidor para a repor.",
    "em pausa": "em pausa",
    "média": "média",
    "Segue o utilizador, mas a biblioteca só ele a vê.":
      "Segue o utilizador, mas a biblioteca só ele a vê.",
    "Entra para o adicionares.": "Entra para o adicionares.",
    "A biblioteca está vazia.": "A biblioteca está vazia.",
    "Ainda sem listas.": "Ainda sem listas.",
    "Esta lista está vazia.": "Esta lista está vazia.",
    "Ninguém por aqui.": "Ninguém por aqui.",
    "Este título não tem IMDB id — torrents indisponiveis.":
      "Este título não tem IMDB id — torrents indisponiveis.",
    "A procurar torrents...": "A procurar torrents...",
    "Nenhum torrent encontrado.": "Nenhum torrent encontrado.",
    "A preparar stream no Real-Debrid...": "A preparar stream no Real-Debrid...",
    "Mais seeders": "Mais seeders",
    "Qualidade": "Qualidade",
    "Maior tamanho": "Maior tamanho",
    "Menor tamanho": "Menor tamanho",
    "Só torrents que já estão em cache no Real-Debrid (reproduzem logo)":
      "Só torrents que já estão em cache no Real-Debrid (reproduzem logo)",
    "Só torrents x264 (mais compatíveis com o browser)":
      "Só torrents x264 (mais compatíveis com o browser)",
    "Só torrents x265/HEVC (mais pequenos, mas o browser não reproduz)":
      "Só torrents x265/HEVC (mais pequenos, mas o browser não reproduz)",
    "Já está em cache no Real-Debrid — reproduz logo":
      "Já está em cache no Real-Debrid — reproduz logo",
    "Reproduz nativamente no browser (mp4/webm)":
      "Reproduz nativamente no browser (mp4/webm)",
    ".mkv x265 — o Chrome/Safari não reproduzem este codec. Prefere .mp4 x264.":
      ".mkv x265 — o Chrome/Safari não reproduzem este codec. Prefere .mp4 x264.",
    "Nenhum torrent nesta qualidade.": "Nenhum torrent nesta qualidade.",
    "Guardado no diário.": "Guardado no diário.",
    "Sem sinopse.": "Sem sinopse.",
    "Temporada:": "Temporada:",
    "A carregar fontes...": "A carregar fontes...",
    "Torrents": "Torrents",
    "Sem anúncios": "Sem anúncios",
    "Se gostaste disto": "Se gostaste disto",
    "Parte de {nome}": "Parte de {nome}",
    "Coleção": "Coleção",
    "Filmes da coleção": "Filmes da coleção",
    "Esta coleção ainda não tem filmes.": "Esta coleção ainda não tem filmes.",
    "Não consegui carregar esta coleção.": "Não consegui carregar esta coleção.",
    "Ordenar por": "Ordenar por",
    "Renomear": "Renomear",
    "Apagar lista": "Apagar lista",
    "Ex.: Para ver com amigos": "Ex.: Para ver com amigos",
    "Limpar watchlist": "Limpar watchlist",
    "Filtrar por género/tema": "Filtrar por género/tema",
    "Nada nesta categoria.": "Nada nesta categoria.",
    "Ir para esse comentário": "Ir para esse comentário",
    "Comentário apagado": "Comentário apagado",
    "Responder": "Responder",
    "Apagar este comentário?": "Apagar este comentário?",
    "Comentários": "Comentários",
    "Diz o que achaste... (escreve @ para chamar alguém)":
      "Diz o que achaste... (escreve @ para chamar alguém)",
    "Momento do vídeo (opcional). Aceita 2:05 ou 125.":
      "Momento do vídeo (opcional). Aceita 2:05 ou 125.",
    "Usar o momento em que estás": "Usar o momento em que estás",
    "A carregar comentários...": "A carregar comentários...",
    "Ainda sem comentários. Sê o primeiro.":
      "Ainda sem comentários. Sê o primeiro.",
    "Baixar 1": "Baixar 1",
    "Baixar": "Baixar",
    "Subir 1": "Subir 1",
    "Aumentar": "Aumentar",
    "A carregar a tua lista...": "A carregar a tua lista...",
    "Filtra por tipo:": "Filtra por tipo:",
    "séries": "séries",
    "Estão bem assim — vai para o próximo par":
      "Estão bem assim — vai para o próximo par",
    "Manter e próximo": "Manter e próximo",
    "Começou:": "Começou:",
    "Acabou:": "Acabou:",
    "A ver": "A ver",
    "Terminado": "Terminado",
    "A média bate certo com a mediana, por isso as notas estão todas pela mesma banda.":
      "A média bate certo com a mediana, por isso as notas estão todas pela mesma banda.",
    "A tua nota": "A tua nota",
    "Comparar avaliação": "Comparar avaliação",
    "Já viste": "Já viste",
    "Copiado!": "Copiado!",
    "O teu nome": "O teu nome",
    "Como queres aparecer": "Como queres aparecer",
    "ou entrar numa sala": "ou entrar numa sala",
    "Codigo da sala": "Codigo da sala",
    "Comecei mas parei": "Comecei mas parei",
    "Não vou acabar isto": "Não vou acabar isto",
    "Abrir no Letterboxd": "Abrir no Letterboxd",
    "Comparar com a comunidade": "Comparar com a comunidade",
    "Comunidade:": "Comunidade:",
    "Tu:": "Tu:",
    "com nota": "com nota",
    "Ao longo do ano": "Ao longo do ano",
    "As tuas notas": "As tuas notas",
    "sem nota": "sem nota",
    "Nada encontrado com esses filtros. Tira alguns e tenta de novo.":
      "Nada encontrado com esses filtros. Tira alguns e tenta de novo.",
    "não quero": "não quero",
    "A escolher...": "A escolher...",
    "A tua escolha": "A tua escolha",
    "A carregar conquistas": "A carregar conquistas",
    "dias de racha": "dias de racha",
    "melhor:": "melhor:",
    "Nada encontrado com estes filtros.": "Nada encontrado com estes filtros.",
    "Filtrar por género": "Filtrar por género",
    "Falhou ao adicionar.": "Falhou ao adicionar.",
    "Falhou ao criar a lista.": "Falhou ao criar a lista.",
    "Adicionar a que lista?": "Adicionar a que lista?",
    "Ainda nao tens listas.": "Ainda nao tens listas.",
    "Nome da nova lista": "Nome da nova lista",
    "A extrair stream sem anúncios...": "A extrair stream sem anúncios...",
    "Sem stream direto para este título de momento.":
      "Sem stream direto para este título de momento.",
    "Providers": "Providers",
    "Carregar o video": "Carregar o video",
    "Carregar video": "Carregar video",
    "Recarregar fonte (se nao carregar / erro 520)":
      "Recarregar fonte (se nao carregar / erro 520)",
    "Recarregar fonte": "Recarregar fonte",
    "Nativo indisponível: o MegaPlay mudou e já não encontramos este episódio.":
      "Nativo indisponível: o MegaPlay mudou e já não encontramos este episódio.",
    "Nativo indisponível: o endereço do MegaPlay não é válido.":
      "Nativo indisponível: o endereço do MegaPlay não é válido.",
    "Nativo indisponível: o MegaPlay respondeu com um erro.":
      "Nativo indisponível: o MegaPlay respondeu com um erro.",
    "Nativo indisponível: não foi possível contactar o MegaPlay.":
      "Nativo indisponível: não foi possível contactar o MegaPlay.",
    "Nativo indisponível: o MegaPlay mudou a proteção do vídeo.":
      "Nativo indisponível: o MegaPlay mudou a proteção do vídeo.",
    "Nativo indisponível: o MegaPlay não devolveu nenhum vídeo.":
      "Nativo indisponível: o MegaPlay não devolveu nenhum vídeo.",
    "Nativo indisponível: não foi possível reproduzir agora.":
      "Nativo indisponível: não foi possível reproduzir agora.",
    "Nativo indisponível: o servidor do vídeo demorou demasiado a responder.":
      "Nativo indisponível: o servidor do vídeo demorou demasiado a responder.",
    "Nativo indisponível: este título não está disponível no leitor nativo.":
      "Nativo indisponível: este título não está disponível no leitor nativo.",
    "Nativo indisponível: não foi possível contactar o servidor do vídeo.":
      "Nativo indisponível: não foi possível contactar o servidor do vídeo.",
    "Nativo indisponível: o servidor do vídeo respondeu com um erro.":
      "Nativo indisponível: o servidor do vídeo respondeu com um erro.",
    "A usar o leitor alternativo. Se o vídeo não começar, escolhe outra fonte acima ou tenta de novo.":
      "A usar o leitor alternativo. Se o vídeo não começar, escolhe outra fonte acima ou tenta de novo.",
    "O pedido ao servidor falhou.": "O pedido ao servidor falhou.",
    "Escreve algo na pesquisa.": "Escreve algo na pesquisa.",
    "Sem resultados para": "Sem resultados para",
    "Resultados para": "Resultados para",
    "Escreve um nome de utilizador...": "Escreve um nome de utilizador...",
    "Nenhum utilizador encontrado.": "Nenhum utilizador encontrado.",
    "Fonte:": "Fonte:",
    "em baixo": "em baixo",
    "Site externo:": "Site externo:",
    "Procurar este filme/episódio no Google":
      "Procurar este filme/episódio no Google",
    "Não consegui carregar o catálogo:": "Não consegui carregar o catálogo:",
    "Sem stream sem anúncios para este episódio de momento.":
      "Sem stream sem anúncios para este episódio de momento.",
    "O extrator não devolveu fontes.": "O extrator não devolveu fontes.",
    "Fontes": "Fontes",
    "Continua a ver": "Continua a ver",
    "Remover de Continua a ver": "Remover de Continua a ver",
    "Anterior": "Anterior",
    "Seguinte": "Seguinte",
    "Avançar": "Avançar",
    "Scroll esquerda": "Scroll esquerda",
    "Scroll direita": "Scroll direita",
    "Notificações": "Notificações",
    "Nada por aqui. Quando alguém responder a um comentário teu ou gostar dele, aparece um aviso aqui.":
      "Nada por aqui. Quando alguém responder a um comentário teu ou gostar dele, aparece um aviso aqui.",
    "para escolheres as tuas notificações.": "para escolheres as tuas notificações.",
    "Escolhe que avisos queres receber no sino. As preferências aplicam-se só a notificações novas.":
      "Escolhe que avisos queres receber no sino. As preferências aplicam-se só a notificações novas.",
    "Respostas aos meus comentários": "Respostas aos meus comentários",
    "Gostos nos meus comentários": "Gostos nos meus comentários",
    "Novos seguidores": "Novos seguidores",
    "Menções (@)": "Menções (@)",
    "Não foi possível carregar as preferências.": "Não foi possível carregar as preferências.",
    "Não foi possível guardar a preferência.": "Não foi possível guardar a preferência.",
    "Legendas:": "Legendas:",
    "Desligadas": "Desligadas",
    "Trailer": "Trailer",
    "Ecra inteiro": "Ecra inteiro",
    "Enviar por AirPlay": "Enviar por AirPlay",
    "Enviar para Chromecast": "Enviar para Chromecast",
    "Parar Chromecast": "Parar Chromecast",
    "Não foi possível enviar este vídeo para a TV.": "Não foi possível enviar este vídeo para a TV.",
    "Velocidade": "Velocidade",
    "Picture-in-picture": "Picture-in-picture",
    "Sair do picture-in-picture": "Sair do picture-in-picture",
    "Novidades": "Novidades",
    "Algo correu mal": "Algo correu mal",
    "Sem fonte.": "Sem fonte.",
    "A parar...": "A parar...",
    // --- final ---
    "A carregar o diário": "A carregar o diário",
    "Editar —": "Editar —",
    "Visto": "Visto",
    "NOVO": "NOVO",
    "A carregar...": "A carregar...",
    "A carregar o perfil": "A carregar o perfil",
    "a ver agora": "a ver agora",
    "A ver ...": "A ver ...",
    "A carregar": "A carregar",
    "{n} {o}": "{n} {o}",
    "série": "série",
    "{n} ano": "{n} ano",
    "{n} anos": "{n} anos",
    "tudo": "tudo",
    "Período mostrado": "Período mostrado",
    "o getSources não devolveu vídeo em claro":
      "o getSources não devolveu vídeo em claro",
    "não": "não",
    // --- pesquisa e hero ---
    "A procurar \"{q}\"": "A procurar \"{q}\"",
    "Sem resultados para \"{q}\".": "Sem resultados para \"{q}\".",
    "Resultados para \"{q}\"": "Resultados para \"{q}\"",
    "Série": "Série",
    "Nada por aqui. Quando alguém responder a um comentário teu ou gostar dele, aparece aqui.":
      "Nada por aqui. Quando alguém responder a um comentário teu ou gostar dele, aparece aqui.",
    "A procurar \"{q}\" em categorias...": "A procurar \"{q}\" em categorias...",
    // --- changelog ---
    "Fixe!": "Fixe!",
    // --- erros do servidor ---
    "a lista precisa de um nome": "a lista precisa de um nome",
    "AniList nao configurado no servidor.":
      "AniList nao configurado no servidor.",
    "Anime nao encontrado no AniList": "Anime nao encontrado no AniList",
    "Cola o teu token do Real-Debrid.": "Cola o teu token do Real-Debrid.",
    "Comentario a responder nao existe.": "Comentario a responder nao existe.",
    "Comentario nao existe.": "Comentario nao existe.",
    "Conta AniList nao ligada.": "Conta AniList nao ligada.",
    "Conta MAL nao ligada.": "Conta MAL nao ligada.",
    "Escreve alguma coisa.": "Escreve alguma coisa.",
    "Esse utilizador ja existe.": "Esse utilizador ja existe.",
    "Este perfil é privado.": "Este perfil é privado.",
    "Extrator de anime nao configurado.": "Extrator de anime nao configurado.",
    "falta o parametro tmdb": "falta o parametro tmdb",
    "falta o parametro url": "falta o parametro url",
    "url tem de ser https://megaplay.buzz/stream/...": "url tem de ser https://megaplay.buzz/stream/...",
    "Payload invalido.": "Payload invalido.",
    "Caminho de navegacao invalido.": "Caminho de navegacao invalido.",
    "Nao es' membro desta sala.": "Nao es' membro desta sala.",
    "faltam parametros id e season": "faltam parametros id e season",
    "faltam parametros type e id": "faltam parametros type e id",
    "faltam tmdb e title": "faltam tmdb e title",
    "faltam tmdbId e type": "faltam tmdbId e type",
    "faltam type e tmdb": "faltam type e tmdb",
    "faltam type e tmdbId": "faltam type e tmdbId",
    "faltam type, tmdbId e position": "faltam type, tmdbId e position",
    "formato invalido": "formato invalido",
    "Indica o teu username do Letterboxd.":
      "Indica o teu username do Letterboxd.",
    "Liga primeiro a tua conta Letterboxd.":
      "Liga primeiro a tua conta Letterboxd.",
    "Liga primeiro o Real-Debrid.": "Liga primeiro o Real-Debrid.",
    "Nao autenticado.": "Nao autenticado.",
    "Não consegui adicionar o magnet no Real-Debrid.":
      "Não consegui adicionar o magnet no Real-Debrid.",
    "Nao encontrado.": "Nao encontrado.",
    "Nao podes bloquear-te a ti proprio.": "Nao podes bloquear-te a ti proprio.",
    "Nao podes gostar deste comentario.": "Nao podes gostar deste comentario.",
    "Nao podes responder a este comentario.": "Nao podes responder a este comentario.",
    "Nao podes seguir este utilizador.": "Nao podes seguir este utilizador.",
    "Nao podes seguir-te a ti proprio.": "Nao podes seguir-te a ti proprio.",
    "Nenhuma preferência para guardar.": "Nenhuma preferência para guardar.",
    "Nome de utilizador do Letterboxd invalido.":
      "Nome de utilizador do Letterboxd invalido.",
    "O comentario e' demasiado longo.": "O comentario e' demasiado longo.",
    "Password tem de ter 4+ caracteres.": "Password tem de ter 4+ caracteres.",
    "Preferência inválida.": "Preferência inválida.",
    "Real-Debrid não devolveu link para o ficheiro.":
      "Real-Debrid não devolveu link para o ficheiro.",
    "room e client sao obrigatorios.": "room e client sao obrigatorios.",
    "room e kind sao obrigatorios.": "room e kind sao obrigatorios.",
    "score tem de estar entre 1 e 100": "score tem de estar entre 1 e 100",
    "series precisam de season e episode": "series precisam de season e episode",
    "só funciona em iframe": "só funciona em iframe",
    "So podes apagar os teus comentarios.":
      "So podes apagar os teus comentarios.",
    "status invalido (paused|dropped|null)":
      "status invalido (paused|dropped|null)",
    "Stream expirado ou inexistente.": "Stream expirado ou inexistente.",
    "tmdbId e type (movie|tv|anime) sao obrigatorios":
      "tmdbId e type (movie|tv|anime) sao obrigatorios",
    "tmdbId invalido": "tmdbId invalido",
    "Token do Real-Debrid inválido ou expirado.":
      "Token do Real-Debrid inválido ou expirado.",
    "torrent nao ativo": "torrent nao ativo",
    "type invalido": "type invalido",
    "type tem de ser 'movie' ou 'tv'": "type tem de ser 'movie' ou 'tv'",
    "type tem de ser movie, tv ou anime": "type tem de ser movie, tv ou anime",
    "Utilizador nao encontrado.": "Utilizador nao encontrado.",
    "Utilizador ou password invalidos.": "Utilizador ou password invalidos.",
    "Utilizador tem de ter 3+ caracteres.":
      "Utilizador tem de ter 3+ caracteres.",
    "Lista nao encontrada.": "Lista nao encontrada.",
    "linha desconhecida": "linha desconhecida",
    // --- erros do servidor ---
    "lista nao encontrada": "lista nao encontrada",
    "MAL nao configurado no servidor.": "MAL nao configurado no servidor.",
    "entrada nao encontrada": "entrada nao encontrada",
    "este titulo nao tem IMDB id": "este titulo nao tem IMDB id",
    // --- auditoria 2 ---
    "Diz o que achaste...  (escreve @ para chamar alguém)":
      "Diz o que achaste...  (escreve @ para chamar alguém)",
    "Adicionar à minha lista": "Adicionar à minha lista",
    "{quem} respondeu ao teu comentário": "{quem} respondeu ao teu comentário",
    "{quem} gostou do teu comentário": "{quem} gostou do teu comentário",
    "alguém": "alguém",
    "como visto na ficha do título (ou na \"A minha lista\") e volta aqui.":
      "como visto na ficha do título (ou na \"A minha lista\") e volta aqui.",
    "Esta lista está vazia. Abre um filme/série e usa o botão «+ Lista».":
      "Esta lista está vazia. Abre um filme/série e usa o botão «+ Lista».",
    "A tua lista está vazia. Abre um filme/série e adiciona à watchlist, marca como visto ou dá nota.":
      "A tua lista está vazia. Abre um filme/série e adiciona à watchlist, marca como visto ou dá nota.",
    "Remover {t} da lista": "Remover {t} da lista",
    "Importados {n} filmes vistos.": "Importados {n} filmes vistos.",
    "Importados {n} vistos + {w} da watchlist.":
      "Importados {n} vistos + {w} da watchlist.",
    "Guardar perfil": "Guardar perfil",
    "A média está acima da mediana: poucos títulos com nota muito alta estão a puxar a média para cima.":
      "A média está acima da mediana: poucos títulos com nota muito alta estão a puxar a média para cima.",
    "A média está abaixo da mediana: há muitos títulos bem avaliados a puxar a média para baixo.":
      "A média está abaixo da mediana: há muitos títulos bem avaliados a puxar a média para baixo.",
    "Sem ligação ao Watch Party.": "Sem ligação ao Watch Party.",
    // --- auditoria 2 ---
    "Ainda não tens pelo menos 2 títulos marcados como vistos. Marca algo como visto na ficha do título (ou na \"A minha lista\") e volta aqui.":
      "Ainda não tens pelo menos 2 títulos marcados como vistos. Marca algo como visto na ficha do título (ou na \"A minha lista\") e volta aqui.",
    // --- auditoria 2 ---
    "Importados {n} animes para a tua lista.":
      "Importados {n} animes para a tua lista.",
    "✓ Marcar como visto": "✓ Marcar como visto",
    "✓ Terminei o episódio {n}": "✓ Terminei o episódio {n}",
    "{nome}: abrir {o} num novo separador":
      "{nome}: abrir {o} num novo separador",
    "o filme": "o filme",
    "o episódio": "o episódio",
    // --- textos das notificacoes ---
    "{quem} começou a seguir-te": "{quem} começou a seguir-te",
    "{quem} chamou-te num comentário": "{quem} chamou-te num comentário",
    "Novidade": "Novidade",
    // --- auditoria: textos de 1 palavra e atributos ---
    "Sair de ecra inteiro": "Sair de ecra inteiro",
    "Sem fontes internas disponíveis.": "Sem fontes internas disponíveis.",
    "+ Lista": "+ Lista",
    "Mais recentes": "Mais recentes",
    "para veres as tuas conquistas.": "para veres as tuas conquistas.",
    "Episódio {n}": "Episódio {n}",
    "T{s} · E{e}": "T{s} · E{e}",
    "T{s} E{e}": "T{s} E{e}",
    "Continuar {episodio}": "Continuar {episodio}",
    "Falta 1 min": "Falta 1 min",
    "Faltam {n} min": "Faltam {n} min",
    "Episódios": "Episódios",
    "A carregar episódios…": "A carregar episódios…",
    "Sem episódios disponíveis.": "Sem episódios disponíveis.",
    "Biblioteca e avaliação": "Biblioteca e avaliação",
    "Destaques da biblioteca": "Destaques da biblioteca",
    "Episódio visto": "Episódio visto",
    "Progresso de reprodução": "Progresso de reprodução",
    "Ep. {n}": "Ep. {n}",
    "Atualizaste a MEIDA para a versão {v}. Novidades:":
      "Atualizaste a MEIDA para a versão {v}. Novidades:",
    "Destaques": "Destaques",
    "Popularidade": "Popularidade",
    "Nota": "Nota",
    // --- auditoria completa ---
    "(com anúncios) ou": "(com anúncios) ou",
    "). É um serviço pago (mas barato) que guarda os torrents em cache — por isso o stream começa imediatamente, como no Stremio.":
      "). É um serviço pago (mas barato) que guarda os torrents em cache — por isso o stream começa imediatamente, como no Stremio.",
    "...": "...",
    "A entrar": "A entrar",
    "A extrair stream sem anúncios (a 1a vez pode demorar ~30s a acordar o servidor)...":
      "A extrair stream sem anúncios (a 1a vez pode demorar ~30s a acordar o servidor)...",
    "Ainda nao ha titulos na biblioteca, por isso ainda nao ha nada para contar.":
      "Ainda nao ha titulos na biblioteca, por isso ainda nao ha nada para contar.",
    "Ainda não tens outros títulos marcados como vistos para comparar. Marca algo como visto e volta aqui.":
      "Ainda não tens outros títulos marcados como vistos para comparar. Marca algo como visto e volta aqui.",
    "Apagar esta lista? Os títulos continuam na biblioteca, só saem da lista.":
      "Apagar esta lista? Os títulos continuam na biblioteca, só saem da lista.",
    "Aparece ao lado do teu nome no Discord o que estás a ver, como no Stremio. Só funciona com a app do Discord aberta neste computador, e nada é enviado para a internet — a MEIDA escreve directamente no Discord do teu PC.":
      "Aparece ao lado do teu nome no Discord o que estás a ver, como no Stremio. Só funciona com a app do Discord aberta neste computador, e nada é enviado para a internet — a MEIDA escreve directamente no Discord do teu PC.",
    "Autoplay liga/desliga o arranque automático. Autoskip tenta saltar a intro/genéricos (funciona nos nossos players; nos providers externos depende do site).":
      "Autoplay liga/desliga o arranque automático. Autoskip tenta saltar a intro/genéricos (funciona nos nossos players; nos providers externos depende do site).",
    "Carrega um ficheiro JSON ou CSV exportado da MEIDA para voltar a carregar a tua biblioteca e diário. É um merge: não apaga notas nem visto que o ficheiro não traga.":
      "Carrega um ficheiro JSON ou CSV exportado da MEIDA para voltar a carregar a tua biblioteca e diário. É um merge: não apaga notas nem visto que o ficheiro não traga.",
    "Carregar mais": "Carregar mais",
    "Compara com o que já viste e ajusta a tua nota com ↑/↓ (ou escreve-a na caixa). A nota deste título é guardada de imediato.":
      "Compara com o que já viste e ajusta a tua nota com ↑/↓ (ou escreve-a na caixa). A nota deste título é guardada de imediato.",
    "Cor dos botões e realces. Predefinidas, as tuas últimas escolhas, ou o picker.":
      "Cor dos botões e realces. Predefinidas, as tuas últimas escolhas, ou o picker.",
    "Criar e adicionar": "Criar e adicionar",
    "Cross-sync concluído: +{m} no MAL, +{a} no AniList.":
      "Cross-sync concluído: +{m} no MAL, +{a} no AniList.",
    "Descarrega a tua biblioteca e diário. Em JSON (para fazer backup ou voltar a usar depois) ou CSV (para abrir no Excel/Sheets).":
      "Descarrega a tua biblioteca e diário. Em JSON (para fazer backup ou voltar a usar depois) ou CSV (para abrir no Excel/Sheets).",
    "Episódio": "Episódio",
    "Erro {n}": "Erro {n}",
    "Escolhe outra": "Escolhe outra",
    "Escolhe um ou mais tipos, um ou mais estados e os géneros/temas (ex.: Romance, Viagem no tempo) — eu trago títulos com essas tags.":
      "Escolhe um ou mais tipos, um ou mais estados e os géneros/temas (ex.: Romance, Viagem no tempo) — eu trago títulos com essas tags.",
    "Escolher do PC": "Escolher do PC",
    "Escreve o teu nome, depois cria uma sala e envia o codigo ao teu amigo — ou entra com o codigo dele.":
      "Escreve o teu nome, depois cria uma sala e envia o codigo ao teu amigo — ou entra com o codigo dele.",
    "Esse momento não se percebe. Escreve 2:05 ou 125.":
      "Esse momento não se percebe. Escreve 2:05 ou 125.",
    "Fontes de stream usadas no player (embeds). Quando um está morto fica riscado e é saltado na escolha automática.":
      "Fontes de stream usadas no player (embeds). Quando um está morto fica riscado e é saltado na escolha automática.",
    "Fontes dedicadas de anime (sub/dub via MyAnimeList). O seletor de áudio em cima só afeta este título.":
      "Fontes dedicadas de anime (sub/dub via MyAnimeList). O seletor de áudio em cima só afeta este título.",
    "Fundo da app. Predefinidas (escuras, texto legível), as tuas últimas escolhas, ou o picker.":
      "Fundo da app. Predefinidas (escuras, texto legível), as tuas últimas escolhas, ou o picker.",
    "Importa todos os filmes vistos (com as tuas notas) e/ou a watchlist completa. Em listas grandes pode demorar alguns segundos. Em cada filme tens um botao para o abrir no Letterboxd.":
      "Importa todos os filmes vistos (com as tuas notas) e/ou a watchlist completa. Em listas grandes pode demorar alguns segundos. Em cada filme tens um botao para o abrir no Letterboxd.",
    "Importados {n} da watchlist.": "Importados {n} da watchlist.",
    "Importar lista do AniList": "Importar lista do AniList",
    "Importar vistos": "Importar vistos",
    "Indica o teu username do Letterboxd para importar a tua watchlist e os filmes vistos (com as tuas notas), e usar a nota da comunidade do Letterboxd.":
      "Indica o teu username do Letterboxd para importar a tua watchlist e os filmes vistos (com as tuas notas), e usar a nota da comunidade do Letterboxd.",
    "Legenda preferida (ativada automaticamente nos players sem anúncios e de torrents).":
      "Legenda preferida (ativada automaticamente nos players sem anúncios e de torrents).",
    "Legendado (sub) ou dobrado (dub). Aplica-se às fontes dedicadas de anime (MegaPlay/VidLink/VidSrc.cc por MyAnimeList).":
      "Legendado (sub) ou dobrado (dub). Aplica-se às fontes dedicadas de anime (MegaPlay/VidLink/VidSrc.cc por MyAnimeList).",
    "Liga a tua conta MyAnimeList para receberes recomendações com base no que lês (e já leste).":
      "Liga a tua conta MyAnimeList para receberes recomendações com base no que lês (e já leste).",
    "Liga a tua conta para importar a tua lista e marcar episódios vistos.":
      "Liga a tua conta para importar a tua lista e marcar episódios vistos.",
    "Ligado como {u}. A nota da comunidade dos teus filmes":
      "Ligado como {u}. A nota da comunidade dos teus filmes",
    "Ligado como {u}. Nos torrents, os que estiverem em cache no Real-Debrid reproduzem {logo} (sem esperar por peers).":
      "Ligado como {u}. Nos torrents, os que estiverem em cache no Real-Debrid reproduzem {logo} (sem esperar por peers).",
    "Ligado como {u}. Os episódios de anime que vires são marcados no teu MAL automaticamente.":
      "Ligado como {u}. Os episódios de anime que vires são marcados no teu MAL automaticamente.",
    "Ligado como {u}. Quando não tens o MyAnimeList":
      "Ligado como {u}. Quando não tens o MyAnimeList",
    "Melhores notas": "Melhores notas",
    "Na lista": "Na lista",
    "Nota:": "Nota:",
    "Notas entre {a} e {b}, em {n} títulos.":
      "Notas entre {a} e {b}, em {n} títulos.",
    "Notas entre {a} e {b}.": "Notas entre {a} e {b}.",
    "Não consegui recomendar nada com estes tipos. Tira alguns filtros, ou lê (e marca no MAL) títulos com géneros, e tenta de novo.":
      "Não consegui recomendar nada com estes tipos. Tira alguns filtros, ou lê (e marca no MAL) títulos com géneros, e tenta de novo.",
    "Não tens conta?": "Não tens conta?",
    "O browser não consegue reproduzir este ficheiro (provavelmente .mkv ou codec x265). Usa o filtro {filtro} na lista de torrents e escolhe um {formato}.":
      "O browser não consegue reproduzir este ficheiro (provavelmente .mkv ou codec x265). Usa o filtro {filtro} na lista de torrents e escolhe um {formato}.",
    "O servidor não tem o AniList configurado (falta ANILIST_CLIENT_ID).":
      "O servidor não tem o AniList configurado (falta ANILIST_CLIENT_ID).",
    "O servidor não tem o MyAnimeList configurado (falta MAL_CLIENT_ID).":
      "O servidor não tem o MyAnimeList configurado (falta MAL_CLIENT_ID).",
    "O tempo visto só conta a partir de agora — a app nunca mediu tempo, e não há como saber quanto viste antes disto. Volta a ver alguma coisa e o número começa a aparecer.":
      "O tempo visto só conta a partir de agora — a app nunca mediu tempo, e não há como saber quanto viste antes disto. Volta a ver alguma coisa e o número começa a aparecer.",
    "Ocorreu um erro ao mostrar esta página. Recarrega para tentar de novo.":
      "Ocorreu um erro ao mostrar esta página. Recarrega para tentar de novo.",
    "Procura uma versão nova da MEIDA. Não precisas de ter conta.":
      "Procura uma versão nova da MEIDA. Não precisas de ter conta.",
    "Remove a MEIDA do computador. A app fecha e o desinstalador abre.":
      "Remove a MEIDA do computador. A app fecha e o desinstalador abre.",
    "Remove os títulos da watchlist (os que já viste ou avaliaste ficam, só perdem a marca de watchlist). Que watchlist queres apagar?":
      "Remove os títulos da watchlist (os que já viste ou avaliaste ficam, só perdem a marca de watchlist). Que watchlist queres apagar?",
    "Remover avatar": "Remover avatar",
    "Remover {titulo} da lista": "Remover {titulo} da lista",
    "Rever agora": "Rever agora",
    "Sair da sala": "Sair da sala",
    "Sem internet — a mostrar os dados guardados.":
      "Sem internet — a mostrar os dados guardados.",
    "Simples (só a cor), um padrão por cima, ou uma imagem tua (como o fundo do WhatsApp). O padrão usa a tua cor de destaque.":
      "Simples (só a cor), um padrão por cima, ou uma imagem tua (como o fundo do WhatsApp). O padrão usa a tua cor de destaque.",
    "Sincronizar com MAL": "Sincronizar com MAL",
    "Usar URL": "Usar URL",
    "Verifica que criaste {ficheiro} com a tua chave do TMDB.":
      "Verifica que criaste {ficheiro} com a tua chave do TMDB.",
    "a mais alta": "a mais alta",
    "a mais baixa": "a mais baixa",
    "agora mesmo": "agora mesmo",
    "data não disponível": "data não disponível",
    "para comentar.": "para comentar.",
    "para comparares as notas dos títulos que viste.":
      "para comparares as notas dos títulos que viste.",
    "para ligares o AniList.": "para ligares o AniList.",
    "para ligares o Letterboxd.": "para ligares o Letterboxd.",
    "para ligares o MyAnimeList.": "para ligares o MyAnimeList.",
    "para ligares o Real-Debrid.": "para ligares o Real-Debrid.",
    // --- auditoria completa 2 ---
    "para marcares como visto e dares nota.":
      "para marcares como visto e dares nota.",
    "para veres a tua lista.": "para veres a tua lista.",
    "para veres as tuas estatísticas. Só tu as vês.":
      "para veres as tuas estatísticas. Só tu as vês.",
    "para veres o teu diário.": "para veres o teu diário.",
    "{n} {r} atras": "{n} {r} atras",
    "{r} ({n})": "{r} ({n})",
    "sem legendas": "sem legendas",
    "{n} legendas": "{n} legendas",
    // --- auditoria completa 3 ---
    "É o que os outros veem quando visitam o teu perfil. A biblioteca e as listas só aparecem se o perfil estiver público.":
      "É o que os outros veem quando visitam o teu perfil. A biblioteca e as listas só aparecem se o perfil estiver público.",
    "🎲 Escolhe algo para mim": "🎲 Escolhe algo para mim",
    "📚 Recomendar": "📚 Recomendar",
    // --- textos encontrados pela regra de frase ---
    "Criar sala": "Criar sala",
    "Desinstalar MEIDA": "Desinstalar MEIDA",
    "Este título": "Este título",
    "Guarda no diário e avança o {b} para o próximo episódio":
      "Guarda no diário e avança o {b} para o próximo episódio",
    "Importar tudo": "Importar tudo",
    "Importar watchlist": "Importar watchlist",
    "Ligar AniList": "Ligar AniList",
    "Ligar MyAnimeList": "Ligar MyAnimeList",
    "Próximo par →": "Próximo par →",
    "Seguinte →": "Seguinte →",
    "Trocar referência ↻": "Trocar referência ↻",
    "Ver detalhes": "Ver detalhes",
    "Vês as notas da comunidade de 2 coisas que já viste. No meio podes ajustar a tua nota de cada uma: nota exata na caixa, ou ↑/↓ (↑/↓ no teclado ajustam a esquerda). Espaço ou \"Manter e próximo\" passa ao próximo par.":
      "Vês as notas da comunidade de 2 coisas que já viste. No meio podes ajustar a tua nota de cada uma: nota exata na caixa, ou ↑/↓ (↑/↓ no teclado ajustam a esquerda). Espaço ou \"Manter e próximo\" passa ao próximo par.",
    "Watch Party": "Watch Party",
    "a mediana": "a mediana",
    "← Anterior": "← Anterior",
    "⏱ neste momento": "⏱ neste momento",
    "⚖ Comparar avaliação": "⚖ Comparar avaliação",
    "🔍 Pesquisar no Google ↗": "🔍 Pesquisar no Google ↗",
    // --- placeholder de resposta ---
    "Responder a {u}...  (escreve @ para chamar alguém)":
      "Responder a {u}...  (escreve @ para chamar alguém)",
    // --- audio do torrent ---
    "DUB": "DUB",
    "Legendado": "Legendado",
    // --- chaves em falta 2 ---
    " (agora está privado: só tu vês)": " (agora está privado: só tu vês)",
    "\"Escolhe algo para mim\". Desligado por defeito.":
      "\"Escolhe algo para mim\". Desligado por defeito.",
    "+ Nova lista": "+ Nova lista",
    ". Depois carrega no botao.": ". Depois carrega no botao.",
    "A procura mais...": "A procura mais...",
    "A tua lista de \"para ler\" está vazia. Adiciona mangá ao plan to read no MAL.":
      "A tua lista de \"para ler\" está vazia. Adiciona mangá ao plan to read no MAL.",
    "Ajusta a largura e a altura dos posters (útil em ecrãs pequenos).":
      "Ajusta a largura e a altura dos posters (útil em ecrãs pequenos).",
    "Autoplay desligado": "Autoplay desligado",
    "Autoplay ligado": "Autoplay ligado",
    "Autoskip desligado": "Autoskip desligado",
    "Autoskip ligado": "Autoskip ligado",
    "Como mostrar os nomes dos animes (catálogo, pesquisa e a tua lista).":
      "Como mostrar os nomes dos animes (catálogo, pesquisa e a tua lista).",
    "Editar perfil": "Editar perfil",
    "Entra para gostar": "Entra para gostar",
    "Escolher ficheiro": "Escolher ficheiro",
    "Estás em desenvolvimento — esta opção só se aplica à app instalada.":
      "Estás em desenvolvimento — esta opção só se aplica à app instalada.",
    "Fonte: {p}": "Fonte: {p}",
    "Gostar": "Gostar",
    "Há mais respostas aqui abaixo que não foi possível mostrar.":
      "Há mais respostas aqui abaixo que não foi possível mostrar.",
    "Imagem do computador": "Imagem do computador",
    "Imagem por URL": "Imagem por URL",
    "Isto só funciona na app de computador (Electron), não na versão web.":
      "Isto só funciona na app de computador (Electron), não na versão web.",
    "Liga a tua conta MyAnimeList para veres aqui a tua lista de \"para ler\"":
      "Liga a tua conta MyAnimeList para veres aqui a tua lista de \"para ler\"",
    "Ligar o MyAnimeList nas Definições": "Ligar o MyAnimeList nas Definições",
    "Mais info": "Mais info",
    "Mais recomendações": "Mais recomendações",
    "Minuto do vídeo: {t} ({s} segundos)": "Minuto do vídeo: {t} ({s} segundos)",
    "Nada na tua lista com estes filtros.":
      "Nada na tua lista com estes filtros.",
    "Nome da lista:": "Nome da lista:",
    "Nova lista": "Nova lista",
    "Onde ficam os teus dados. {a} guarda tudo localmente.":
      "Onde ficam os teus dados. {a} guarda tudo localmente.",
    "Os títulos que marcaste como \"para ler\" (plan to read) no MyAnimeList{n}.":
      "Os títulos que marcaste como \"para ler\" (plan to read) no MyAnimeList{n}.",
    "Para ler": "Para ler",
    "Para ti": "Para ti",
    "Perfil atualizado. ✓": "Perfil atualizado. ✓",
    "Procurar por filtros": "Procurar por filtros",
    "Remover imagem": "Remover imagem",
    "Renomear lista": "Renomear lista",
    "Repor tamanho": "Repor tamanho",
    "Reproduzir": "Reproduzir",
    "Sem ficheiro": "Sem ficheiro",
    "Tirar o gosto": "Tirar o gosto",
    "para editares o teu perfil.": "para editares o teu perfil.",
    "para escolheres um avatar.": "para escolheres um avatar.",
    "{a} liga a app a um MEIDA alojado noutro sítio, para partilhares conta, biblioteca, seguidores e comentários entre dispositivos.":
      "{a} liga a app a um MEIDA alojado noutro sítio, para partilhares conta, biblioteca, seguidores e comentários entre dispositivos.",
    "{e} {c} — pode não reproduzir no browser. Prefere .mp4.":
      "{e} {c} — pode não reproduzir no browser. Prefere .mp4.",
    "⚡ Debrid": "⚡ Debrid",
    "✓ Reproduz no browser": "✓ Reproduz no browser",
    "✓ Visto": "✓ Visto",
    "✓ browser": "✓ browser",
    // --- botao de descarregar a app (so no site) ---
    "Descarregar a app": "Descarregar a app",
    "Descarregar a app para o computador": "Descarregar a app para o computador",
    // --- textos que estavam por traduzir (achados pelo auditor: JSX misturado com expressao) ---
    "Debrid indisponível, a tocar via torrent local":
      "Debrid indisponível, a tocar via torrent local",
    "{erro} — usa o separador {separador}.":
      "{erro} — usa o separador {separador}.",
    "Fonte: {fonte} · {audio} · {n} legendas (liga/desliga no player)":
      "Fonte: {fonte} · {audio} · {n} legendas (liga/desliga no player)",
    "Dobrado": "Dobrado",
    "Os extractores gratuitos são instaveis. Usa o separador {a} (com anúncios) ou {b}.":
      "Os extractores gratuitos são instaveis. Usa o separador {a} (com anúncios) ou {b}.",
    "Para reprodução sem anúncios fiavel, liga um extractor (Consumet) em {chave} no {onde}.":
      "Para reprodução sem anúncios fiavel, liga um extractor (Consumet) em {chave} no {onde}.",
    "título": "título",
    "{titulos} com actividade nos últimos {n} meses. O que conta é a última vez que mexeste em cada um — a nota que deste, o momento em que o puseste na lista.":
      "{titulos} com actividade nos últimos {n} meses. O que conta é a última vez que mexeste em cada um — a nota que deste, o momento em que o puseste na lista.",
    "{titulos} com nota, por faixa de 10 pontos. Passa o rato sobre uma barra para o número exacto.":
      "{titulos} com nota, por faixa de 10 pontos. Passa o rato sobre uma barra para o número exacto.",
    "{nome} · a carregar...": "{nome} · a carregar...",
    "{fonte} nao carregou · a usar {nome}":
      "{fonte} nao carregou · a usar {nome}",
    "{fonte} falhou · a usar {nome}":
      "{fonte} falhou · a usar {nome}",
    "{fonte} falhou":
      "{fonte} falhou",
    "{n} com nota": "{n} com nota",
    "{pct}% · 👤 {peers} peers · ⬇ {vel} MB/s":
      "{pct}% · 👤 {peers} peers · ⬇ {vel} MB/s",
    "{a} de {b} conquistadas": "{a} de {b} conquistadas",
    "A carregar {titulo}": "A carregar {titulo}",
    "A tua nota: {nota}": "A tua nota: {nota}",
    "Não consegui carregar o catálogo: {erro}":
      "Não consegui carregar o catálogo: {erro}",
    "Página {p} de {n} · {t} títulos": "Página {p} de {n} · {t} títulos",
    "Página {p} de {n}": "Página {p} de {n}",
    "Paginação": "Paginação",
    "Não consegui carregar esta lista.": "Não consegui carregar esta lista.",
    "Não há títulos nesta página.": "Não há títulos nesta página.",
    "Não consegui carregar esta pessoa.": "Não consegui carregar esta pessoa.",
    "Recomendações com base nas tags que mais lês na tua lista do MAL{analisados}. Nunca te recomendo nada que já tenhas na lista.":
      "Recomendações com base nas tags que mais lês na tua lista do MAL{analisados}. Nunca te recomendo nada que já tenhas na lista.",
    "({n} títulos analisados)": "({n} títulos analisados)",
    "Esconder o que já tenho na lista": "Esconder o que já tenho na lista",
    "Cola o teu token do Real-Debrid (obtém-no em {ligacao}){fim}":
      "Cola o teu token do Real-Debrid (obtém-no em {ligacao}){fim}",
    "A ligar a: {destino}": "A ligar a: {destino}",
    "servidor local deste computador": "servidor local deste computador",
    "Perfil público — qualquer pessoa pode ver a tua biblioteca, listas e atividade.{estado}":
      "Perfil público — qualquer pessoa pode ver a tua biblioteca, listas e atividade.{estado}",
    "Mostrar anime adulto (NSFW/hentai) na pesquisa, nos filtros de género e no \"Escolhe algo para mim\". Desligado por defeito.":
      "Mostrar anime adulto (NSFW/hentai) na pesquisa, nos filtros de género e no \"Escolhe algo para mim\". Desligado por defeito.",
    "Mostra a atividade de quem segues no topo da Home. Desliga para veres só o catálogo.":
      "Mostra a atividade de quem segues no topo da Home. Desliga para veres só o catálogo.",
    "média {media} · mediana {mediana}": "média {media} · mediana {mediana}",
    "A década conta {ano} dos {n} títulos: os restantes ainda não têm ano guardado. Abre a ficha de alguns, ou corre o preenchimento, e este número fica mais firme.":
      "A década conta {ano} dos {n} títulos: os restantes ainda não têm ano guardado. Abre a ficha de alguns, ou corre o preenchimento, e este número fica mais firme.",
    "{n} a seguir": "{n} a seguir",
    "🔒 Este perfil é privado.": "🔒 Este perfil é privado.",
    // --- Details.jsx: legendas, avisos do iframe e o botao de terminar episodio ---
    "As legendas próprias (incl. português) só funcionam no separador {torrents}{extra} (os Providers são páginas externas em iframe).":
      "As legendas próprias (incl. português) só funcionam no separador {torrents}{extra} (os Providers são páginas externas em iframe).",
    "Nas fontes em iframe a legenda é a da página externa: as opções de aspeto — tamanho, cor e fundo — não lhe chegam.":
      "Nas fontes em iframe a legenda é a da página externa: as opções de aspeto — tamanho, cor e fundo — não lhe chegam.",
    "🔴 Watch Party: aqui (Providers) o play/pausa {nao} sincroniza — usem {torrents}{extra} para verem em sincronia.":
      "🔴 Watch Party: aqui (Providers) o play/pausa {nao} sincroniza — usem {torrents}{extra} para verem em sincronia.",
    "Guarda no diário e avança o {b} para o próximo episódio{mal}":
      "Guarda no diário e avança o {b} para o próximo episódio{mal}",
    "(e marca no MAL)": "(e marca no MAL)",
    // --- Details.jsx: separadores e avisos ---
    "Áudio deste título:": "Áudio deste título:",
    "🔴 Watch Party: estas fontes são em iframe, o play/pausa {nao} sincroniza — usem {torrents} para verem em sincronia.":
      "🔴 Watch Party: estas fontes são em iframe, o play/pausa {nao} sincroniza — usem {torrents} para verem em sincronia.",
    // --- texto de uma palavra dentro de tags (o auditor nao os via) ---
    "abandonados": "abandonados",
    "mediana": "mediana",
    "segues": "segues",
    "Todas": "Todas",
    "Ordenar:": "Ordenar:",
    "Todos": "Todos",
    "Veem o mesmo ao mesmo tempo. O host manda na reprodução: quando ele pausa ou continua, o vídeo para e continua para todos. Sincroniza nos separadores {a}, {b} e nas fontes VidRift.":
      "Veem o mesmo ao mesmo tempo. O host manda na reprodução: quando ele pausa ou continua, o vídeo para e continua para todos. Sincroniza nos separadores {a}, {b} e nas fontes VidRift.",
    "Copiar codigo": "Copiar codigo",
    "melhor: {n}": "melhor: {n}",
    "Aplicar": "Aplicar",
    "Limpar{n}": "Limpar{n}",
    "Tudo": "Tudo",
    "todos": "todos",
    "filmes": "filmes",
    "animes": "animes",
    "Já tens conta?": "Já tens conta?",
    "{n} seguidores": "{n} seguidores",
    "Toca nos géneros: 1x = {quero}, 2x = {nao}. Depois carrega no botão.":
      "Toca nos géneros: 1x = {quero}, 2x = {nao}. Depois carrega no botão.",
    "quero": "quero",
    "Estado": "Estado",
    "Começou": "Começou",
    "Acabou": "Acabou",
    "Temporada": "Temporada",
    "Temporada {n}": "Temporada {n}",
    "Especiais": "Especiais",
    "Começou: {data}": "Começou: {data}",
    // --- identicos nos dois idiomas (codecs, unidades, marcas) ---
    "x264": "x264",
    "x265": "x265",
    "min": "min",
    // --- LibraryControls.jsx: watchlist, pausa, abandonar e a barra de comunidade ---
    "✓ Na watchlist": "✓ Na watchlist",
    "+ Watchlist": "+ Watchlist",
    "✓ Em pausa": "✓ Em pausa",
    "Pausar": "Pausar",
    "Mudar de fonte": "Mudar de fonte",
    "Pausar vídeo": "Pausar vídeo",
    "✓ Abandonado": "✓ Abandonado",
    "Abandonar": "Abandonar",
    "Comunidade: {n}": "Comunidade: {n}",
    "Tu: {n}": "Tu: {n}",
    // --- Library/Stats: Guardar/Criar e a frase do tempo visto ---
    "Criar": "Criar",
    "{n} título medido até agora. Avançar no vídeo não conta; recuar para ver de novo também não.":
      "{n} título medido até agora. Avançar no vídeo não conta; recuar para ver de novo também não.",
    "{n} títulos medidos até agora. Avançar no vídeo não conta; recuar para ver de novo também não.":
      "{n} títulos medidos até agora. Avançar no vídeo não conta; recuar para ver de novo também não.",
    // --- SourceSelector: o que distingue a fonte nativa do iframe ---
    "{nome} — reproduz aqui, sem iframe (legendas escolhíveis, sincroniza no Watch Party)":
      "{nome} — reproduz aqui, sem iframe (legendas escolhíveis, sincroniza no Watch Party)",
    // --- HlsPlayer: botao de pular a abertura e o fim ---
    "Saltar a abertura": "Saltar a abertura",
    "Saltar o fim": "Saltar o fim",
    "Ir para {t}": "Ir para {t}",
    // --- HlsPlayer: menu de qualidade ---
    "Automático": "Automático",
    "Opções de reprodução": "Opções de reprodução",
    "Modo de reprodução": "Modo de reprodução",
    "A preparar o vídeo…": "A preparar o vídeo…",
    "Não foi possível carregar o vídeo.": "Não foi possível carregar o vídeo.",
    "Este vídeo não está disponível de momento.": "Este vídeo não está disponível de momento.",
    "Detalhes da fonte": "Detalhes da fonte",
    "Escolher torrent": "Escolher torrent",
    "Esta fonte não sincroniza a reprodução com o grupo. Experimenta outra opção do player.": "Esta fonte não sincroniza a reprodução com o grupo. Experimenta outra opção do player.",
    // --- subtitles.jsx: opcoes de displaying das legendas ---
    "Legenda": "Legenda",
    "Como mostrar": "Como mostrar",
    "Tamanho": "Tamanho",
    "Posição": "Posição",
    "Opacidade": "Opacidade",
    "Opacidade do fundo": "Opacidade do fundo",
    "Fonte": "Fonte",
    "Contorno do texto": "Contorno do texto",
    "Cor do texto": "Cor do texto",
    "Cor do fundo": "Cor do fundo",
    "Atraso": "Atraso",
    "Atraso das legendas: {valor}": "Atraso das legendas: {valor}",
    "Exemplo de legenda": "Exemplo de legenda",
    "Repor": "Repor",
    "Normal": "Normal",
    "Pequeno": "Pequeno",
    "Grande": "Grande",
    "Muito grande": "Muito grande",
    "Do sistema": "Do sistema",
    "Sem serifa": "Sem serifa",
    "Com serifa": "Com serifa",
    "Monoespaçada": "Monoespaçada",
    // --- subtitles.jsx: contorno e cores ---
    "Nenhum": "Nenhum",
    "Sombra": "Sombra",
    "Contorno": "Contorno",
    "Realçado": "Realçado",
    "Branco": "Branco",
    "Preto": "Preto",
    "Amarelo": "Amarelo",
    "Cinza": "Cinza",
    "Azul": "Azul",
    // --- PlayerControls: botoes da barra de controlos ---
    "Com som": "Com som",
    "Sem som": "Sem som",
    "Volume": "Volume",
    "Posição no vídeo": "Posição no vídeo",
    // --- HeatmapAtividade: mapa de calor de atividade ---
    "Quando te mexeste": "Quando te mexeste",
    "Atividade por dia": "Atividade por dia",
    "{n} no dia": "{n} no dia",
    "sem atividade": "sem atividade",
    "1 dia com atividade": "1 dia com atividade",
    "{n} dias com atividade": "{n} dias com atividade",
    "menos": "menos",
    "mais": "mais",
    "Sem atividade registada ainda. Assim que marcares ou deres nota a alguma coisa, o mapa enche.":
      "Sem atividade registada ainda. Assim que marcares ou deres nota a alguma coisa, o mapa enche.",
    // --- heatmap: data por extenso (12 meses + o formato) ---
    "{dia} de {mes} de {ano}": "{dia} de {mes} de {ano}",
    "janeiro": "janeiro",
    "fevereiro": "fevereiro",
    "marco": "marco",
    "abril": "abril",
    "maio": "maio",
    "junho": "junho",
    "julho": "julho",
    "agosto": "agosto",
    "setembro": "setembro",
    "outubro": "outubro",
    "novembro": "novembro",
    "dezembro": "dezembro",
    // --- Stats: decadas e horas (graficos de barras) ---
    "De que décadas": "De que décadas",
    "mais vistos: {d}": "mais vistos: {d}",
    "{n} {titulos} com nota, por faixa de 10 pontos.": "{n} {titulos} com nota, por faixa de 10 pontos.",
    "Filtros e ordenação": "Filtros e ordenação",
    "Ocultar filtros": "Ocultar filtros",
    "Catálogo indisponível": "Catálogo indisponível",
    "Configura a ligação ao TMDB para veres o catálogo.": "Configura a ligação ao TMDB para veres o catálogo.",
    "Não foi possível carregar o catálogo. Tenta novamente.": "Não foi possível carregar o catálogo. Tenta novamente.",
    "Ver instruções": "Ver instruções",
    "{n} títulos por década, pelo ano de lançamento.":
      "{n} títulos por década, pelo ano de lançamento.",
    "{n} dos teus títulos não têm ano, por isso não entram aqui.":
      "{n} dos teus títulos não têm ano, por isso não entram aqui.",
    "A que horas mexes": "A que horas mexes",
    "{n} mexidas pela tua hora local. Conta a última vez que tocaste em cada título.":
      "{n} mexidas pela tua hora local. Conta a última vez que tocaste em cada título.",
    // --- Conquistas (/achievements): textos do servidor ("Biblioteca" ja' existe acima) ---
    "Primeiro passo": "Primeiro passo",
    "Marcaste o teu primeiro título como visto.": "Marcaste o teu primeiro título como visto.",
    "Matiné": "Matiné",
    "Viste 10 filmes.": "Viste 10 filmes.",
    "Cinéfilo": "Cinéfilo",
    "Viste 50 filmes.": "Viste 50 filmes.",
    "Colecionador": "Colecionador",
    "Viste 100 filmes.": "Viste 100 filmes.",
    "Maratonista": "Maratonista",
    "Viste 5 séries.": "Viste 5 séries.",
    "Viciado": "Viciado",
    "Viste 20 séries.": "Viste 20 séries.",
    "Otaku": "Otaku",
    "Viste 10 animes.": "Viste 10 animes.",
    "Mestre anime": "Mestre anime",
    "Viste 50 animes.": "Viste 50 animes.",
    "Crítico": "Crítico",
    "Dás a tua primeira nota a 5 títulos.": "Dás a tua primeira nota a 5 títulos.",
    "Curador": "Curador",
    "Avaliaste 20 títulos.": "Avaliaste 20 títulos.",
    "Tens 100 títulos na tua lista.": "Tens 100 títulos na tua lista.",
    "Centenário": "Centenário",
    "Viste 100 títulos no total.": "Viste 100 títulos no total.",
    "Implacável": "Implacável",
    "7 dias de racha: viste ou marcaste algo por 7 dias seguidos.":
      "7 dias de racha: viste ou marcaste algo por 7 dias seguidos.",
    "Lenda": "Lenda",
    "30 dias de racha.": "30 dias de racha.",
    // --- Metas e desafios (/achievements) ---
    "Metas": "Metas",
    "Marcaste {n} de {a} filmes como vistos em {ano}.":
      "Marcaste {n} de {a} filmes como vistos em {ano}.",
    "Faltam {n}.": "Faltam {n}.",
    "Cumpreste. Já marcaste mais do que a meta.":
      "Cumpreste. Já marcaste mais do que a meta.",
    "Conta a data em que marcaste cada filme como visto (os títulos antigos sem essa data usam a última vez que os tocaste). O que puseste na lista não conta.":
      "Conta a data em que marcaste cada filme como visto (os títulos antigos sem essa data usam a última vez que os tocaste). O que puseste na lista não conta.",
    "A tua meta:": "A tua meta:",
    "A tua meta": "A tua meta",
    "Meta cumprida: {n} de {a}.": "Meta cumprida: {n} de {a}.",
    "{n} de {a}. Faltam {f}.": "{n} de {a}. Faltam {f}.",
    "As metas não carregaram.": "As metas não carregaram.",
    "Não consegui guardar a meta.": "Não consegui guardar a meta.",
    "Desafios": "Desafios",
    "Um filme de cada década, desde {a}.": "Um filme de cada década, desde {a}.",
    "{c} de {d} décadas com pelo menos um filme visto.":
      "{c} de {d} décadas com pelo menos um filme visto.",
    "{n} dos teus filmes vistos não têm ano guardado, por isso não contam para nenhuma década.":
      "{n} dos teus filmes vistos não têm ano guardado, por isso não contam para nenhuma década.",
    // --- Metas: alvo invalido ---
    "alvo invalido": "alvo invalido",
    // --- Cartao de partilha (imagem do ano) ---
    "O teu ano": "O teu ano",
    "títulos marcados como vistos": "títulos marcados como vistos",
    "dias com atividade": "dias com atividade",
    "mais ativo em": "mais ativo em",
    "Cartão do teu ano": "Cartão do teu ano",
    "A desenhar…": "A desenhar…",
    "Descarregado": "Descarregado",
    "Não consegui desenhar": "Não consegui desenhar",
    "Não consegui gerar a imagem. Uma das imagens não deixou o desenho ser exportado.":
      "Não consegui gerar a imagem. Uma das imagens não deixou o desenho ser exportado.",
    "Partilhar": "Partilhar",
    "Uma imagem com o teu ano. Sai para o teu computador como um ficheiro, e usa a cor que escolheste nas definições.":
      "Uma imagem com o teu ano. Sai para o teu computador como um ficheiro, e usa a cor que escolheste nas definições.",
    // --- Timeline da biblioteca ---
    "Ver por data": "Ver por data",
    "Ver em grelha": "Ver em grelha",
    "Sem data de visionamento": "Sem data de visionamento",
    "{n} dos teus títulos vistos não têm data de visionamento: foram marcados antes de a app a guardar. Ficam no fim, sem mês.":
      "{n} dos teus títulos vistos não têm data de visionamento: foram marcados antes de a app a guardar. Ficam no fim, sem mês.",
    "{n} com a data em que os marcaste como vistos.":
      "{n} com a data em que os marcaste como vistos.",
    // --- Barra de baixo no telefone ---
    "Mais": "Mais",
    "Navegação": "Navegação",
    "Comparar notas": "Comparar notas",
    "Pessoas": "Pessoas",
    "Pesquisa": "Pesquisa",
    // --- Onboarding ---
    "Primeiros passos": "Primeiros passos",
    "Passos": "Passos",
    "Importar": "Importar",
    "Cor": "Cor",
    "Pronto": "Pronto",
    "Agora não": "Agora não",
    "Ver a minha biblioteca": "Ver a minha biblioteca",
    "Traz os teus títulos de outra app, ou começa do zero — podes fazer isto mais tarde nas Definições.":
      "Traz os teus títulos de outra app, ou começa do zero — podes fazer isto mais tarde nas Definições.",
    "Nenhuma conta está ligada. A escrever o teu username do Letterboxd é o caminho mais rápido; nas Definições podes ligar o MyAnimeList e o AniList.":
      "Nenhuma conta está ligada. A escrever o teu username do Letterboxd é o caminho mais rápido; nas Definições podes ligar o MyAnimeList e o AniList.",
    "Só entram ficheiros exportados da MEIDA — o formato do Letterboxd tem de ser ligado pelo username, acima.":
      "Só entram ficheiros exportados da MEIDA — o formato do Letterboxd tem de ser ligado pelo username, acima.",
    "o teu username": "o teu username",
    "Ficheiro (JSON ou CSV exportado da MEIDA)":
      "Ficheiro (JSON ou CSV exportado da MEIDA)",
    "Importar de {fonte}": "Importar de {fonte}",
    "Importados {n} títulos do Letterboxd.":
      "Importados {n} títulos do Letterboxd.",
    "Importados {n} títulos do ficheiro.": "Importados {n} títulos do ficheiro.",
    "Importados {n} títulos.": "Importados {n} títulos.",
    "Não foi possível importar do Letterboxd.":
      "Não foi possível importar do Letterboxd.",
    "Não foi possível importar o ficheiro.":
      "Não foi possível importar o ficheiro.",
    "Escolhe até {n} gêneros. Vamos pôr títulos desse género em primeiro lugar na tua página inicial.":
      "Escolhe até {n} gêneros. Vamos pôr títulos desse género em primeiro lugar na tua página inicial.",
    "Podes mudar isto depois nas Definições.":
      "Podes mudar isto depois nas Definições.",
    "Escolhe a cor da app. Podes mudá-la quando quiseres.":
      "Escolhe a cor da app. Podes mudá-la quando quiseres.",
    "A tua biblioteca tem {n} títulos.": "A tua biblioteca tem {n} títulos.",
    "Pronto! A tua biblioteca está vazia — começa por guardar alguma coisa, ou procura no catálogo.":
      "Pronto! A tua biblioteca está vazia — começa por guardar alguma coisa, ou procura no catálogo.",
    "Vais ver {g} em primeiro na página inicial.":
      "Vais ver {g} em primeiro na página inicial.",
    "Mais tarde podes importar, ligar contas e mudar tudo isto nas Definições.":
      "Mais tarde podes importar, ligar contas e mudar tudo isto nas Definições.",
    // --- Home: linha dos generos ---
    "Porque escolheste estes": "Porque escolheste estes",
    // --- titulos das rows do catalogo (vêm do servidor; traduzem-se no cliente) ---
    "Em tendência": "Em tendência",
    "Filmes populares": "Filmes populares",
    "Top 10 da semana": "Top 10 da semana",
    "Séries populares": "Séries populares",
    "Filmes mais bem avaliados": "Filmes mais bem avaliados",
    "Mais bem avaliados": "Mais bem avaliados",
    "Mais bem avaliadas": "Mais bem avaliadas",
    "Agora nos cinemas": "Agora nos cinemas",
    "A passar agora": "A passar agora",
    "Anime popular": "Anime popular",
    "Anime mais bem avaliado": "Anime mais bem avaliado",
    "Esta epoca": "Esta epoca",
    "Filmes de anime": "Filmes de anime",

    // --- Seguranca: torrents e proxy (2026-10-16) ---
    "infoHash invalido": "infoHash invalido",
    "Este torrent nao foi encontrado nesta pesquisa. Procura-o outra vez.": "Este torrent nao foi encontrado nesta pesquisa. Procura-o outra vez.",
    "Não foi possível parar a descarga: {erro}": "Não foi possível parar a descarga: {erro}",

    // --- Limite de pedidos no login/registo (2026-10-16) ---
    "Muitos pedidos. Tenta de novo mais tarde.": "Muitos pedidos. Tenta de novo mais tarde.",
    "Muitas tentativas falhadas para esta conta. Tenta de novo mais tarde.": "Muitas tentativas falhadas para esta conta. Tenta de novo mais tarde.",

    // --- Assinatura do proxy (2026-10-16) ---
    "proxy requer assinatura valida": "proxy requer assinatura valida",

    // --- Contraste do texto de destaque (2026-10-16) ---
    "A cor de destaque escolhida tem pouco contraste sobre o fundo ({ratio}:1). O texto em destaque pode ser dificil de ler — escolha uma cor mais clara.": "A cor de destaque escolhida tem pouco contraste sobre o fundo ({ratio}:1). O texto em destaque pode ser dificil de ler — escolha uma cor mais clara.",

    // --- Assinatura de legendas externas (2026-10-16) ---
    "legendas requerem assinatura valida": "legendas requerem assinatura valida",
    "legenda excede o limite de 2 MB": "legenda excede o limite de 2 MB",

    // --- Validacao de registo/login (2026-10-16) ---
    "Utilizador tem de ter 3-20 caracteres (letras, numeros e sublinhado).": "Utilizador tem de ter 3-20 caracteres (letras, numeros e sublinhado).",
    "Password tem de ter 8-72 caracteres.": "Password tem de ter 8-72 caracteres.",

    // --- Avatar do utilizador (2026-10-16) ---
    "Sem avatar.": "Sem avatar.",

    // --- Watch Party (2026-10-16) ---
    "Codigo de sala invalido (6-12 A-Z0-9).": "Codigo de sala invalido (6-12 A-Z0-9).",
    // --- Watch Party: papel de host (2026-12-28) ---
    // Etiqueta no painel para quem manda na sala. A palavra e' a mesma nos
    // dois idiomas (ver IGUAIS_ESPERADOS em testar-i18n.mjs).
    "host": "host",

    // --- Watch Party (2026-10-16) ---
    "Login necessario.": "Login necessario.",
    "Evento nao permitido.": "Evento nao permitido.",
    "Payload demasiado grande (max 2 KB).": "Payload demasiado grande (max 2 KB).",
    "Sala nao encontrada.": "Sala nao encontrada.",
    "Limite de salas atingido. Tenta mais tarde.": "Limite de salas atingido. Tenta mais tarde.",
    "Limite de salas por IP atingido.": "Limite de salas por IP atingido.",
    "Sala cheia (maximo 20 membros).": "Sala cheia (maximo 20 membros).",
    // --- Settings.jsx: botoes e nomes de idioma que estavam sem t() ---
    // O auditor nao os via: `semComentarios` comia o `//` de um URL dentro de
    // uma string, perdia a aspa de fecho e o scanner deixava de correr (ver
    // `testar-auditor-i18n.mjs`, caso 7).
    "Esconder": "Esconder",
    "Mostrar": "Mostrar",
    "Português": "Português",
    "Inglês": "Inglês",
    "momento": "momento",
    "Comentar": "Comentar",
    // --- feed de atividade (Feed.jsx / UserProfile.jsx / FeedSection.jsx) ---
    "Atividade": "Atividade",
    "A tua rede": "A tua rede",
    "A atividade recente de quem segues.": "A atividade recente de quem segues.",
    "Descobrir pessoas": "Descobrir pessoas",
    "A carregar a atividade": "A carregar a atividade",
    "Não foi possível carregar a atividade: {erro}":
      "Não foi possível carregar a atividade: {erro}",
    "Sem título": "Sem título",
    "Alguém": "Alguém",
    "{user} viu o filme {title}": "{user} viu o filme {title}",
    "{user} viu a série {title}": "{user} viu a série {title}",
    "{user} viu {title}": "{user} viu {title}",
    "{user} viu o episódio {ep} da temporada {season} de {title}":
      "{user} viu o episódio {ep} da temporada {season} de {title}",
    "{user} viu o episódio {ep} de {title}":
      "{user} viu o episódio {ep} de {title}",
    "Ainda não há atividade.": "Ainda não há atividade.",
    "Ainda não há atividade. Marca um episódio ou um filme como visto e aparece aqui.":
      "Ainda não há atividade. Marca um episódio ou um filme como visto e aparece aqui.",
    "Ainda não há atividade por aqui.": "Ainda não há atividade por aqui.",
    "Segue pessoas para veres o que andam a ver.":
      "Segue pessoas para veres o que andam a ver.",
    // --- pagina /feed: visto, nota e comentario ---
    "Feed": "Feed",
    "O que andam a fazer": "O que andam a fazer",
    "O que as pessoas que segues viram, avaliaram e comentaram.":
      "O que as pessoas que segues viram, avaliaram e comentaram.",
    "A carregar o feed": "A carregar o feed",
    "Não foi possível carregar o feed: {erro}":
      "Não foi possível carregar o feed: {erro}",
    "Ainda não há atividade de quem segues.": "Ainda não há atividade de quem segues.",
    "Segue pessoas para veres o que andam a ver, avaliar e comentar.":
      "Segue pessoas para veres o que andam a ver, avaliar e comentar.",
    "Entra para ver o que as pessoas que segues andam a ver.":
      "Entra para ver o que as pessoas que segues andam a ver.",
    "{user} deu {score}/100 a {title}": "{user} deu {score}/100 a {title}",
    "{user} comentou {title}": "{user} comentou {title}",
    "{user} comentou o episódio {ep} da temporada {season} de {title}":
      "{user} comentou o episódio {ep} da temporada {season} de {title}",
    "{user} comentou o episódio {ep} de {title}":
      "{user} comentou o episódio {ep} de {title}",
    "Título desconhecido": "Título desconhecido",
    // --- calendario de estreias (Calendar.jsx, Header.jsx, menu) ---
    "Calendário": "Calendário",
    "A tua semana": "A tua semana",
    "As próximas estreias das séries e animes que vês ou tens na lista.":
      "As próximas estreias das séries e animes que vês ou tens na lista.",
    "Entra para ver o calendário das tuas séries e animes.":
      "Entra para ver o calendário das tuas séries e animes.",
    "A carregar o calendário": "A carregar o calendário",
    "Não foi possível carregar o calendário: {erro}":
      "Não foi possível carregar o calendário: {erro}",
    "Ainda não há estreias para as tuas séries e animes.":
      "Ainda não há estreias para as tuas séries e animes.",
    "Junta séries ou animes à lista para os veres aqui.":
      "Junta séries ou animes à lista para os veres aqui.",
    "Não há episódios nesta semana.": "Não há episódios nesta semana.",
    "Ver a próxima semana": "Ver a próxima semana",
    "Hoje": "Hoje",
    "Amanhã": "Amanhã",
    "Em {n} dias": "Em {n} dias",
    "Já saiu": "Já saiu",
    "Esta semana": "Esta semana",
    "Semana de {a} a {b}": "Semana de {a} a {b}",
    "Semana anterior": "Semana anterior",
    "Semana seguinte": "Semana seguinte",
    "Atualizar": "Atualizar",
    "A atualizar...": "A atualizar...",
    "A mostrar dados guardados; não foi possível atualizar.":
      "A mostrar dados guardados; não foi possível atualizar.",
    // --- nomes proprios: iguais nos dois idiomas ---
    "Romaji": "Romaji",
    "Igual à interface": "Igual à interface",

    // --- plurais com 1 (frases que antes diziam "1 títulos") ---
    "1 seguidor": "1 seguidor",
    "({n} título analisado)": "({n} título analisado)",
    "1 legenda": "1 legenda",
    "Fonte: {fonte} · {audio} · 1 legenda (liga/desliga no player)":
      "Fonte: {fonte} · {audio} · 1 legenda (liga/desliga no player)",
    "Notas entre {a} e {b}, em 1 título.": "Notas entre {a} e {b}, em 1 título.",
    "Vem do histórico por episódio. A duração está medida em {n} de {total} episódios.":
      "Vem do histórico por episódio. A duração está medida em {n} de {total} episódios.",
    "Vem do histórico por episódio. A duração está medida em {n} de {total} episódio.":
      "Vem do histórico por episódio. A duração está medida em {n} de {total} episódio.",
    "A duração só está medida em {n} de {total} episódio.":
      "A duração só está medida em {n} de {total} episódio.",
    "1 dos teus títulos não tem ano, por isso não entra aqui.":
      "1 dos teus títulos não tem ano, por isso não entra aqui.",
    "1 mexida pela tua hora local. Conta a última vez que tocaste num título.":
      "1 mexida pela tua hora local. Conta a última vez que tocaste num título.",
    "1 dos teus títulos vistos não tem data de visionamento: foi marcado antes de a app a guardar. Fica no fim, sem mês.":
      "1 dos teus títulos vistos não tem data de visionamento: foi marcado antes de a app a guardar. Fica no fim, sem mês.",
    "1 dos teus filmes vistos não tem ano guardado, por isso não conta para nenhuma década.":
      "1 dos teus filmes vistos não tem ano guardado, por isso não conta para nenhuma década.",
    "Marcaste {n} de 1 filme como visto em {ano}.":
      "Marcaste {n} de 1 filme como visto em {ano}.",
    "Importado 1 título do Letterboxd.": "Importado 1 título do Letterboxd.",
    "Importado 1 título do ficheiro.": "Importado 1 título do ficheiro.",
    "Importado 1 título.": "Importado 1 título.",
    "A tua biblioteca tem 1 título.": "A tua biblioteca tem 1 título.",
    "Importado 1 filme visto.": "Importado 1 filme visto.",
    "Importado 1 da watchlist.": "Importado 1 da watchlist.",
    "Importado 1 filme visto + {w} da watchlist.":
      "Importado 1 filme visto + {w} da watchlist.",
    "Importado 1 anime para a tua lista.": "Importado 1 anime para a tua lista.",
    "Importação: {titulos} e {entradas} do diário.":
      "Importação: {titulos} e {entradas} do diário.",
    "1 título": "1 título",
    "{n} títulos": "{n} títulos",
    "visto": "visto",
    "abandonado": "abandonado",
    "1 entrada": "1 entrada",
    "{n} entradas": "{n} entradas",
    "Página {p} de {n} · 1 título": "Página {p} de {n} · 1 título",
    "1 com a data em que o marcaste como visto.":
      "1 com a data em que o marcaste como visto.",
    "Falta {n}.": "Falta {n}.",
    "{n} de {a}. Falta {f}.": "{n} de {a}. Falta {f}.",
    // --- melhorias do leitor: saltar 10 s, definicoes, temporizador de sono ---
    "Definições do leitor": "Definições do leitor",
    "Retroceder 10 segundos": "Retroceder 10 segundos",
    "Retroceder {n} segundos": "Retroceder {n} segundos",
    "Avançar {n} segundos": "Avançar {n} segundos",
    "Intervalo dos saltos": "Intervalo dos saltos",
    "Recapitulação": "Recapitulação",
    "Saltar recapitulação": "Saltar recapitulação",
    "Início marcado em {tempo}. Avança até ao fim e marca-o.": "Início marcado em {tempo}. Avança até ao fim e marca-o.",
    "Marca o início e o fim no vídeo.": "Marca o início e o fim no vídeo.",
    "Marcar início aqui": "Marcar início aqui",
    "Marcar fim aqui": "Marcar fim aqui",
    "Apagar intervalo": "Apagar intervalo",
    "Avançar 10 segundos": "Avançar 10 segundos",
    "Encaixe": "Encaixe",
    "Original": "Original",
    "Preencher": "Preencher",
    "Esticar": "Esticar",
    "Brilho": "Brilho",
    "Temporizador de sono": "Temporizador de sono",
    "Desligado": "Desligado",
    "Falta {t}": "Falta {t}",
    "{n} min": "{n} min",
    "1 h": "1 h",
    // --- melhorias do player: mini-player, biblioteca, proximo episodio ---
    "Mini-player": "Mini-player",
    "Abrir na ficha": "Abrir na ficha",
    "Próximo episódio em {n} s": "Próximo episódio em {n} s",
    "Ver agora": "Ver agora",
    "Tentar de novo": "Tentar de novo",
    "Ainda estás a ver?": "Ainda estás a ver?",
    "Continuar a ver": "Continuar a ver",
    "Parar": "Parar",
    // --- ficha de anime: elenco de vozes e equipa técnica ---
    "Elenco de vozes e equipa técnica": "Elenco de vozes e equipa técnica",
    "Elenco de vozes": "Elenco de vozes",
    "Equipa técnica": "Equipa técnica",
    "Realizadores": "Realizadores",
    "Estúdios": "Estúdios",
    "Outros créditos": "Outros créditos",
    "Voz: {nome}": "Voz: {nome}",
    // --- pagina de pessoa (TMDB/AniList) e creditos de filmes/series ---
    "Elenco": "Elenco",
    "Elenco e equipa técnica": "Elenco e equipa técnica",
    "Criadores": "Criadores",
    "Argumentistas": "Argumentistas",
    "Ver toda a equipa": "Ver toda a equipa",
    "Ver menos": "Ver menos",
    "Tipo": "Tipo",
    "Papel": "Papel",
    "Ver mais": "Ver mais",
    "Não consegui carregar mais filmografia.": "Não consegui carregar mais filmografia.",
    "Voltar a {titulo}": "Voltar a {titulo}",
    "A carregar a pessoa": "A carregar a pessoa",
    "Nascimento": "Nascimento",
    "Local de nascimento": "Local de nascimento",
    "Biografia": "Biografia",
    "Sem biografia.": "Sem biografia.",
    "Filmografia": "Filmografia",
    "Sem filmografia.": "Sem filmografia.",
    "Pessoa nao encontrada.": "Pessoa nao encontrada.",
    "source tem de ser tmdb ou anilist": "source tem de ser tmdb ou anilist",
    "id invalido": "id invalido",
    // --- paleta de comandos (Ctrl/Cmd+K), filtro por nota e perfil ---
    "Paleta de comandos": "Paleta de comandos",
    "Abrir a paleta de comandos": "Abrir a paleta de comandos",
    "Paleta de comandos (Ctrl+K)": "Paleta de comandos (Ctrl+K)",
    "Pesquisar títulos ou páginas…": "Pesquisar títulos ou páginas…",
    "Páginas": "Páginas",
    "A pesquisar…": "A pesquisar…",
    "Ver todos os resultados para \"{q}\"": "Ver todos os resultados para \"{q}\"",
    "Nenhuma página encontrada.": "Nenhuma página encontrada.",
    "navegar": "navegar",
    "abrir": "abrir",
    "fechar": "fechar",
    "Comandos": "Comandos",
    "Ver o meu perfil": "Ver o meu perfil",
    "Nota mínima": "Nota mínima",
    "Qualquer nota": "Qualquer nota",
    "{n} ou mais": "{n} ou mais",
    "Ctrl K": "Ctrl K",
    "Esc": "Esc",
    "Enter": "Enter",
    // --- nota nos cartões, atalho "o" da Library e metas por watched_at ---
    "Marcar visto e dar nota": "Marcar visto e dar nota",
    "Nota (1 a 100):": "Nota (1 a 100):",
    "Deixa em branco para marcar só como visto.": "Deixa em branco para marcar só como visto.",
    "Nota tem de ser um número de 1 a 100.": "Nota tem de ser um número de 1 a 100.",
        "Dica: passa o rato ou foca um título e carrega em «o» para marcar visto e dar nota.": "Dica: passa o rato ou foca um título e carrega em «o» para marcar visto e dar nota.",
    // --- "Podias gostar": sugestoes a partir das notas altas (2026-12-28) ---
    "Podias gostar": "Podias gostar",
    // --- «Escolher para os dois» e compatibilidade de gosto (2026-12-30) ---
    "Compatibilidade de gosto": "Compatibilidade de gosto",
    "Ainda não há títulos com nota dos dois lados.": "Ainda não há títulos com nota dos dois lados.",
    "Ainda não têm títulos vistos em comum.": "Ainda não têm títulos vistos em comum.",
    "Com base em 1 título que os dois viram e avaliaram.": "Com base em 1 título que os dois viram e avaliaram.",
    "Com base em {n} títulos que os dois viram e avaliaram.": "Com base em {n} títulos que os dois viram e avaliaram.",
    "{n} títulos vistos pelos dois, sem nota dos dois lados.": "{n} títulos vistos pelos dois, sem nota dos dois lados.",
    "Maiores divergências": "Maiores divergências",
    "Tu: {a} · {nome}: {b}": "Tu: {a} · {nome}: {b}",
    "Tirar da lista": "Tirar da lista",
    "Guardado na lista dos dois.": "Guardado na lista dos dois.",
    "Escolher para os dois": "Escolher para os dois",
    "Entra na tua conta para escolher o que ver com outra pessoa.": "Entra na tua conta para escolher o que ver com outra pessoa.",
    "O que os dois querem ver, num só sítio.": "O que os dois querem ver, num só sítio.",
    "Ver perfil": "Ver perfil",
    "Watchlist em comum": "Watchlist em comum",
    "Ainda não há títulos na watchlist dos dois.": "Ainda não há títulos na watchlist dos dois.",
    "1 título que os dois querem ver.": "1 título que os dois querem ver.",
    "{n} títulos que os dois querem ver.": "{n} títulos que os dois querem ver.",
    "🎲 Escolher outra": "🎲 Escolher outra",
    "🎲 Escolher para os dois": "🎲 Escolher para os dois",
    "A escolha para os dois": "A escolha para os dois",
    "Guardar na lista dos dois": "Guardar na lista dos dois",
    "Lista dos dois": "Lista dos dois",
    "Ainda não há nada guardado. Escolhe um título e guarda-o aqui.": "Ainda não há nada guardado. Escolhe um título e guarda-o aqui.",
    "A lista dos dois está vazia.": "A lista dos dois está vazia.",
    "{n}% em comum": "{n}% em comum",
    // --- revisão externa apple-design-skill (2026-12-31) ---
    "Voltar ao catálogo": "Voltar ao catálogo",
    "Explorar catálogo": "Explorar catálogo",
    "Ler mais": "Ler mais",
    "Ler menos": "Ler menos",
    "Pausar destaques": "Pausar destaques",
    "Retomar destaques": "Retomar destaques",
    "Destaque {n}": "Destaque {n}",
    "Filtrar por tipo": "Filtrar por tipo",
    "Listas": "Listas",
    "Género": "Género",
    "Descendente": "Descendente",
    "Ascendente": "Ascendente",
    "Abrir lista {nome}": "Abrir lista {nome}",
    "Regras visuais, componentes da app e verificações para alterações à interface.":
      "Regras visuais, componentes da app e verificações para alterações à interface.",
    "Regras visuais": "Regras visuais",
    "Capas de catálogo com pouco texto": "Capas de catálogo com pouco texto",
    "Nas capas do catálogo, revela o título ao passar o rato ou com o foco do teclado. Em «Continua a ver», mantém o título e o progresso visíveis.":
      "Nas capas do catálogo, revela o título ao passar o rato ou com o foco do teclado. Em «Continua a ver», mantém o título e o progresso visíveis.",
    "Controlos essenciais no leitor": "Controlos essenciais no leitor",
    "Mantém a reprodução, o progresso e as legendas acessíveis. Agrupa as restantes opções nas definições e ajusta a barra à largura do vídeo.":
      "Mantém a reprodução, o progresso e as legendas acessíveis. Agrupa as restantes opções nas definições e ajusta a barra à largura do vídeo.",
    "As cores partilhadas são definidas em `:root`.": "As cores partilhadas são definidas em `:root`.",
    "Alguns ecrãs ainda repetem a marcação dos estados de erro e vazio.":
      "Alguns ecrãs ainda repetem a marcação dos estados de erro e vazio.",
    "Reutiliza a escala de espaçamento e os raios de pílula, cartão, modal e campo.":
      "Reutiliza a escala de espaçamento e os raios de pílula, cartão, modal e campo.",
    "Verificações de interface": "Verificações de interface",
    "Reutiliza as cores, o espaçamento e os raios de `:root`.": "Reutiliza as cores, o espaçamento e os raios de `:root`.",
    "Verifica se os controlos e os menus cabem num ecrã pequeno.": "Verifica se os controlos e os menus cabem num ecrã pequeno.",
    "Percorre a interface com Tab e confirma que o foco está sempre visível.": "Percorre a interface com Tab e confirma que o foco está sempre visível.",
    "Confirma o comportamento com `prefers-reduced-motion`.": "Confirma o comportamento com `prefers-reduced-motion`.",
    "Uma ação principal por ecrã": "Uma ação principal por ecrã",
    "Cada ecrã tem um botão principal; as restantes ações ficam secundárias ou no menu.":
      "Cada ecrã tem um botão principal; as restantes ações ficam secundárias ou no menu.",
    "A primeira fila vê-se sem scroll": "A primeira fila vê-se sem scroll",
    "O hero ocupa cerca de 80% do ecrã para a primeira fila espreitar por baixo.":
      "O hero ocupa cerca de 80% do ecrã para a primeira fila espreitar por baixo.",
    "Exemplos da app": "Exemplos da app",
    "Exemplos reais das classes que mais se veem na app: hero, fila, cartão e navegação.":
      "Exemplos reais das classes que mais se veem na app: hero, fila, cartão e navegação.",
    "Título de exemplo": "Título de exemplo",
    "Uma sinopse curta de exemplo para mostrar o bloco do hero.":
      "Uma sinopse curta de exemplo para mostrar o bloco do hero.",
    "O título do cartão aparece no hover ou com foco do teclado.":
      "O título do cartão aparece no hover ou com foco do teclado.",
    "Os nomes seguem a intensidade: `--text-secondary` é 80% e `--text-muted` é 60%.":
      "Os nomes seguem a intensidade: `--text-secondary` é 80% e `--text-muted` é 60%.",
  },

  en: {
    "Watch Party, 1 participante": "Watch Party, 1 participant",
    "Watch Party, {n} participantes": "Watch Party, {n} participants",
    "A ligação a {servico} está indisponível neste servidor.": "Connecting to {servico} is unavailable on this server.",
    "Gerir watchlist": "Manage watchlist",
    "Seguidor": "Follower",
    "Título exato": "Exact title",
    "Reproduzir {episodio}": "Play {episodio}",
    "✓ Terminei {episodio}": "✓ Finished {episodio}",
    "Registar sessão no diário": "Log in diary",
    "dia seguido": "day in a row",
    "dias seguidos": "days in a row",
    "Limpar": "Clear",
    "Adicionados": "Date added",
    "Título": "Title",
    "Nota da comunidade": "Community rating",
    "Esquerda": "Left",
    "Direita": "Right",
    "Simples": "Plain",
    "Grelha": "Grid",
    "Malha": "Mesh",
    "Imagem": "Image",
    "Pontos": "Dots",
    "Aurora": "Northern lights",
    "Exportar JSON": "Export JSON",
    "Exportar CSV": "Export CSV",
    "Notificações, {n} por ler": "Notifications, {n} unread",
    "Diagnóstico": "Diagnostics",
    "Adicionado a {nome}": "Added to {nome}",
    "Renomear lista {nome}": "Rename list {nome}",
    "Apagar lista {nome}": "Delete list {nome}",
    "1 título sem data de visionamento.": "1 title has no viewing date.",
    "{n} títulos sem data de visionamento.": "{n} titles have no viewing date.",
    "Sem duração registada": "No duration recorded",
    "Duração registada em {n} de {total} episódio.": "Duration recorded for {n} of {total} episode.",
    "Duração registada em {n} de {total} episódios.": "Duration recorded for {n} of {total} episodes.",
    "Guarda a palavra-passe. Se a perderes, só o administrador do servidor a pode repor.": "Keep your password safe. Only the server administrator can reset it for you.",
    "Pesquisa pelo nome de utilizador para encontrares amigos.": "Search by username to find friends.",
    "Mais géneros": "More genres",
    "Mostrar menos": "Show less",
    "Com base nos teus filtros": "Based on your filters",
    "Escolha aleatória": "Random pick",
    "Ver {ano}": "View {ano}",
    "filme": "film",
    "Catálogo": "Catalogue",
    "Descobrir": "Discover",
    "MEIDA Wrapped": "MEIDA Wrapped",
    "Ver o teu ano": "See your year",
    "Incluir o meu nome de utilizador": "Include my username",
    "Guardar PNG": "Save PNG",
    "Gostaste mais": "You liked it more",
    "Foste mais exigente": "You were more critical",
    "A tua nota {tua}/10 · TMDB {tmdb}/10": "Your rating {tua}/10 · TMDB {tmdb}/10",
    "Sem diferenças de nota para mostrar.": "No rating differences to show.",
    "{n} de {total} títulos avaliados com pelo menos 50 votos no TMDB.": "{n} of {total} rated titles with at least 50 TMDB votes.",
    "{tempo} de duração registada": "{tempo} of recorded runtime",
    "O teu ano em números": "Your year in numbers",
    "Séries e anime": "TV and anime",
    "Ainda não há durações registadas para este ano.": "There are no recorded runtimes for this year yet.",
    "Duração disponível para {n} de {total} conclusões.": "Runtime available for {n} of {total} completions.",
    "O resumo usa as últimas conclusões registadas de cada filme e episódio.": "The recap uses the latest recorded completion of each film and episode.",
    "Os teus favoritos": "Your favorites",
    "Géneros mais vistos": "Most-watched genres",
    "O teu dia de maratona": "Your biggest watch day",
    "{n} conclusões nesse dia": "{n} completions that day",
    "Mês com mais conclusões: {mes}": "Month with the most completions: {mes}",
    "Tu e o TMDB": "You and TMDB",
    "A tua nota média: {nota}/10": "Your average rating: {nota}/10",
    "Quem tem o teu gosto?": "Who shares your taste?",
    "{nome} teve o gosto mais parecido contigo.": "{nome} had the most similar taste to yours.",
    "{n} títulos avaliados pelos dois neste ano.": "{n} titles rated by both of you this year.",
    "O teu ano numa imagem": "Your year in one image",
    "Ano da retrospectiva": "Recap year",
    "Entra na tua conta para ver a retrospectiva.": "Sign in to see your recap.",
    "Não foi possível carregar a retrospectiva.": "Couldn't load the recap.",
    "O servidor de dados ainda não disponibiliza a retrospectiva.": "The data server doesn't offer the recap yet.",
    "Ainda não tens filmes ou episódios concluídos neste ano.": "You haven't completed any films or episodes this year yet.",
    "Progresso da retrospectiva": "Recap progress",
    "Navegação da retrospectiva": "Recap navigation",
    "{n} filmes": "{n} films",
    "{n} episódios": "{n} episodes",
    // --- style guide (/styleguide) ---
    "Demasiadas variantes": "Too many variants",
    "7 classes de botão com paddings, raios e cores diferentes.":
      "7 button classes with different paddings, radii and colours.",
    "O mesmo gesto parece outra coisa em cada ecrã.":
      "The same action looks different on each screen.",
    "Migrar as 7 classes antigas para a base.":
      "Migrate the 7 old classes to the base.",
    "Cores fora dos tokens": "Colours outside the tokens",
    "231 brancos `rgba`, 191 valores hex e 42 tokens.":
      "231 `rgba` whites, 191 hex values and 42 tokens.",
    "Mudar uma borda é procurar em dezenas de sítios.":
      "Changing a border means searching dozens of places.",
    "Substituir os valores crus pelos tokens.":
      "Replace the raw values with tokens.",
    "Sem escala de letra": "No type scale",
    "24 tamanhos entre 9 px e 34 px.": "24 sizes between 9 px and 34 px.",
    "Cada ecrã inventa o seu tamanho de texto.":
      "Each screen invents its own text size.",
    "Aplicar os 6 passos de `--text-*`.": "Apply the 6 steps from `--text-*`.",
    "Raios e espaço ad hoc": "Ad-hoc radii and spacing",
    "27 valores de raio e 30 valores de espaço até 48 px; 6 raios são tokens.":
      "27 radii and 30 spacing values up to 48 px; 6 radii are tokens.",
    "Ajustar o aspeto exige editar regras uma a uma.":
      "Tweaking the look means editing rules one by one.",
    "Usar `--radius-sm/md/lg` e a escala de espaço.":
      "Use `--radius-sm/md/lg` and the spacing scale.",
    "Estados sem token": "States without tokens",
    "Verde e vermelho crus; sem `--success`/`--danger`.":
      "Raw green and red; no `--success`/`--danger`.",
    "O contraste e o significado mudam sem aviso.":
      "Contrast and meaning change without warning.",
    "Tokens semânticos + teste de contraste.":
      "Semantic tokens + a contrast test.",
    "Foco inconsistente": "Inconsistent focus",
    "`.set-input` tira o outline e só muda a borda.":
      "`.set-input` removes the outline and only changes the border.",
    "O teclado perde a pista do sítio onde está.":
      "Keyboard users lose track of where they are.",
    "Um só anel de foco em todos os controlos.":
      "One focus ring on every control.",
    "Sistema visual": "Visual system",
    "Guia de estilo": "Style guide",
    "Ferramenta interna com os componentes e as medidas da interface.":
      "An internal tool with the interface components and measurements.",
    "Abrir o guia de estilo": "Open the style guide",
    "Os exemplos são componentes reais da app. A auditoria no fim mostra o que está inconsistente e o que falta.":
      "The examples are real app components. The audit at the end shows what is inconsistent and what is missing.",
    "Resumo": "Summary",
    "tokens com nome": "named tokens",
    "brancos rgba à mão": "hand-written rgba whites",
    "tamanhos de letra": "font sizes",
    "pontos de quebra": "breakpoints",
    "A base é boa, mas ainda não é um sistema: 8 920 linhas no `styles.css` da app.":
      "The base is good, but it is not a system yet: 8,920 lines in the app's `styles.css`.",
    "As contagens medem só `styles.css` (a app). O CSS desta página está em `Styleguide.css` e fica fora da conta. Medido a 2026-12-31.":
      "The counts cover only `styles.css` (the app). This page's CSS is in `Styleguide.css` and is not counted. Measured on 2026-12-31.",
    "O que está bem": "What works",
    "Duas famílias com papéis claros: Archivo para títulos, Manrope para texto.":
      "Two families with clear roles: Archivo for titles, Manrope for text.",
    "O acento de texto (`--accent-text`) resolve o contraste sem mudar a cor da marca.":
      "The text accent (`--accent-text`) fixes contrast without changing the brand colour.",
    "Os três raios principais e as superfícies escuras já estão em tokens.":
      "The three main radii and the dark surfaces are already tokens.",
    "Os quatro raios principais (pílula, cartão, modal e campo) e as superfícies escuras já estão em tokens.":
      "The four main radii (pill, card, modal and field) and the dark surfaces are already tokens.",
    "Um só anel de foco (`--focus-ring`) em todos os controlos, campos incluídos, e `prefers-reduced-motion`.":
      "One focus ring (`--focus-ring`) on every control, fields included, and `prefers-reduced-motion`.",
    "Um só campo (`.field`) com label, ajuda e erro em todos os formulários.":
      "One field (`.field`) with label, help and error across all forms.",
    "O `.btn` base e as variantes `ghost`, `danger` e `icon` já existem.":
      "The base `.btn` and the `ghost`, `danger` and `icon` variants already exist.",
    "O perigo, o sucesso e o aviso já são tokens.":
      "Danger, success and warning are already tokens.",
    "O que falta": "What is missing",
    "Sem `--danger`, `--success` e `--warning`; o verde e o vermelho são valores crus.":
      "No `--danger`, `--success` or `--warning`; green and red are raw values.",
    "Escala de espaço e de texto por aplicar.":
      "Spacing and type scale still to apply.",
    "Sem componente de campo: cada formulário tem o seu input.":
      "No field component: each form has its own input.",
    "Sem estados documentados para vazio, erro e carregamento.":
      "No documented states for empty, error and loading.",
    "Cores da app": "App colours",
    "Fundo": "Background",
    "Superfície": "Surface",
    "Superfície 2": "Surface 2",
    "Superfície 3": "Surface 3",
    "Acento": "Accent",
    "Acento como texto": "Accent as text",
    "Texto": "Text",
    "Texto secundário": "Secondary text",
    "Texto muted": "Muted text",
    "Cores de estado": "State colours",
    "O verde, o vermelho e o aviso já são tokens. Falta usá-los em todos os sítios.":
      "Green, red and warning are already tokens. They still need to be used everywhere.",
    "Sucesso": "Success",
    "sem token": "no token",
    "Perigo": "Danger",
    "Aviso": "Warning",
    "não existe": "does not exist",
    "Tipografia da app": "App typography",
    "Título de secção": "Section title",
    "Subtítulo": "Subtitle",
    "Um texto de corpo para mostrar a leitura normal da app, com a largura e o ritmo que já usamos.":
      "A body text to show the app's normal reading, with the width and rhythm we already use.",
    "12 episódios · 2026": "12 episodes · 2026",
    "Forma e espaço": "Shape and space",
    "Raio de pílula": "Pill radius",
    "Raio de cartão": "Card radius",
    "Raio de modal": "Modal radius",
    "Raio de campo": "Field radius",
    "Escala proposta": "Proposed scale",
    "Hoje o CSS usa 30 valores de espaço até 48 px e 27 valores de raio. Estes 7 passos e 3 raios chegavam para quase tudo.":
      "Today the CSS uses 30 spacing values up to 48 px and 27 radii. These 7 steps and 3 radii would cover almost everything.",
    "Botões e controlos": "Buttons and controls",
    "Os quatro últimos botões são a base e as variantes `ghost`, `danger` e `icon`. O onboarding e a página de erro usam a base e o `ghost`.":
      "The last four buttons are the base and the `ghost`, `danger` and `icon` variants. Onboarding and the error page use the base and `ghost`.",
    "Formulários e estados": "Forms and states",
    "Erro": "Error",
    "Vazio": "Empty",
    "Auditoria": "Audit",
    "O que está mal": "What is wrong",
    "Prova": "Evidence",
    "Porque importa": "Why it matters",
    "Próximo passo": "Next step",
    "não redesenhar. Primeiro criar os tokens em falta e a escala de texto. O aspeto fica igual; as exceções desaparecem.":
      "do not redesign. First create the missing tokens and the type scale. The look stays the same; the exceptions disappear.",
    "cores fora dos tokens": "colours outside the tokens",
    "As cores da app já são todas tokens: 0 valores crus fora do `:root`.":
      "Every app colour is now a token: 0 raw values outside `:root`.",
    "Os brancos rgba e os hex da app já são tokens: 0 valores crus fora do `:root`.":
      "The app's rgba whites and hex values are now tokens: 0 raw values outside `:root`.",
    "A escala de texto (6 passos) e a de espaço (7 passos) já está aplicada.":
      "The type scale (6 steps) and spacing scale (7 steps) are applied.",
    "O `.btn` base e as variantes `ghost`, `danger` e `icon` já existem; as classes antigas já partilham a forma.":
      "The base `.btn` and the `ghost`, `danger` and `icon` variants exist; the old classes now share the same shape.",
    "O `.btn` base e as variantes `ghost`, `danger` e `icon` já existem; todos os botões partilham altura, padding e estados.":
      "The base `.btn` and the `ghost`, `danger` and `icon` variants exist; all buttons share height, padding and states.",
    "As cores de estado já são tokens e não há valores crus no CSS.":
      "State colours are tokens and there are no raw values in the CSS.",
    "As cores de estado já são tokens.":
      "State colours are already tokens.",
    "Escala em uso": "Scale in use",
    "O CSS já usa os 7 passos de espaço. Restam 27 valores de raio; estes 3 raios chegavam para quase tudo.":
      "The CSS already uses the 7 spacing steps. 27 radius values remain; these 3 radii would cover almost everything.",
    "O CSS já usa os 7 passos de espaço. Há 27 valores de raio; 6 usam tokens e 21 são crus. Os quatro raios mostrados cobrem quase tudo.":
      "The CSS already uses the 7 spacing steps. There are 27 radius values; 6 use tokens and 21 are raw. The four radii shown cover almost everything.",
    "Os quatro últimos botões são a base e as variantes `ghost`, `danger` e `icon`. As classes antigas já partilham a forma; falta unificar o padding.":
      "The last four buttons are the base and the `ghost`, `danger` and `icon` variants. The old classes now share the same shape; their padding still differs.",
    "Os quatro últimos botões são a base e as variantes `ghost`, `danger` e `icon`. Todos os botões — as classes antigas incluídas — partilham a altura (`--btn-h`), o padding (`--btn-pad`) e os estados.":
      "The last four buttons are the base and the `ghost`, `danger` and `icon` variants. All buttons — old classes included — share the height (`--btn-h`), padding (`--btn-pad`) and states.",
    "Paddings de botão diferentes": "Different button paddings",
    "As classes antigas já partilham a base, mas cada uma tem o seu padding.":
      "The old classes share the base, but each one has its own padding.",
    "O mesmo gesto ainda parece outra coisa em cada ecrã.":
      "The same action still looks different on each screen.",
    "Unificar o padding e a cor com os tokens.":
      "Unify padding and colour with tokens.",
    "Raios ad hoc": "Ad-hoc radii",
    "27 valores de raio; 6 raios são tokens.":
      "27 radius values; 6 radii are tokens.",
    "27 valores de raio; 6 usam tokens e 21 são crus.":
      "27 radius values; 6 use tokens and 21 are raw.",
    "Usar os tokens de raio em vez de valores crus.":
      "Use the radius tokens instead of raw values.",
    "Usar `--radius-sm/md/lg`.": "Use `--radius-sm/md/lg`.",
    "Campos sem componente": "Fields without a component",
    "`.set-input`, `.auth-card input` e a pesquisa têm regras próprias.":
      "`.set-input`, `.auth-card input` and search have their own rules.",
    "O mesmo campo parece diferente em cada formulário.":
      "The same field looks different in each form.",
    "Um `.field` com label, ajuda e erro.":
      "One `.field` with label, help and error.",
    "Sem componentes de estado: erro, vazio e carregamento repetem marcação.":
      "No state components: error, empty and loading repeat markup.",
    "não redesenhar. Unificar os raios e o padding dos botões. O aspeto fica igual; as exceções desaparecem.":
      "do not redesign. Unify radii and button padding. The look stays the same; the exceptions disappear.",
    "não redesenhar. Reduzir os raios ad hoc com os tokens. O aspeto fica igual; as exceções desaparecem.":
      "do not redesign. Reduce ad-hoc radii with tokens. The look stays the same; the exceptions disappear.",
    "A base é boa, mas ainda não é um sistema: 10 794 linhas no `styles.css` da app.":
      "The base is good, but it is not a system yet: 10,794 lines in the app's `styles.css`.",
    "A base é boa, mas ainda não é um sistema: 10 707 linhas no `styles.css` da app.":
      "The base is good, but it is not a system yet: 10,707 lines in the app's `styles.css`.",

    // --- episode history, presets and source health (2026-12-11) ---
    "Histórico": "History",
    "para veres o teu histórico. Só tu o vês.": "to see your history. Only you see it.",
    "Cada episódio que acabas fica aqui, com a data e a duração. Só tu vês isto.":
      "Every episode you finish lands here, with its date and length. Only you see this.",
    "Tempo por mês": "Time per month",
    "Tempo por título": "Time per title",
    "episódio": "episode",
    "episódios": "episodes",
    "tempo": "time",
    "A duração só está medida em {n} de {total} episódios. Os mais antigos não têm esse dado.":
      "Length is only measured for {n} of {total} episodes. Older ones do not have that data.",
    "Ainda não há episódios no histórico. Acaba um episódio e ele aparece aqui.":
      "No episodes in the history yet. Finish one and it shows up here.",
    "Sessões": "Sessions",
    "Arranque": "Startup",
    "Travagens": "Stalls",
    "Conclusão": "Completion",
    "Só conta o player nativo dos últimos 90 dias. As fontes em iframe não deixam medir o arranque nem as travagens.":
      "Only the native player counts, for the last 90 days. Iframe sources do not expose startup or stalls.",
    "Predefinições": "Presets",
    "O meu": "Mine",
    "Guardar atual": "Save current",
    "Fundo claro": "Light background",
    "Filme": "Movie",
    "As minhas legendas": "My subtitles",
    "Carregar ficheiro": "Load file",
    "A ler...": "Reading...",
    "Remover legenda": "Remove subtitle",
    "SRT, VTT ou ASS, até 2 MB. Fica guardado neste dispositivo.":
      "SRT, VTT or ASS, up to 2 MB. It stays on this device.",
    "Ficheiro demasiado grande (máx. 2 MB).": "File too large (2 MB max).",
    "Não encontrei legendas neste ficheiro.": "I found no subtitles in this file.",
    "Já tens 4 legendas neste episódio.": "You already have 4 subtitles for this episode.",
    "Não consegui ler o ficheiro.": "I could not read the file.",

    // --- navegacao (Header.jsx) ---
    "Início": "Home",
    "Filmes": "Movies",
    "Séries": "TV Shows",
    "Anime": "Anime",
    "Pesquisar": "Search",
    "Pesquisas recentes": "Recent searches",
    "Limpar pesquisas": "Clear searches",
    "Não foi possível carregar os resultados.": "Couldn't load the search results.",
    "Títulos, pessoas, géneros": "Titles, people, genres",
    "Escolhe algo para mim": "Pick something for me",

    // --- menu do perfil (ProfileMenu.jsx) ---
    "Biblioteca": "Library",
    "Diário": "Diary",
    "Inícios": "Started",
    "Conclusões": "Finished",
    "Todos os anos": "All years",
    "Filtrar por ano": "Filter by year",
    "Filtrar entradas": "Filter entries",
    "Sem entradas com estes filtros.": "No entries match these filters.",
    "Ainda não tens entradas no diário.": "Your diary has no entries yet.",
    "Visto em": "Watched on",
    "Não foi possível carregar o diário.": "Couldn't load the diary.",
    "Não foi possível guardar a entrada.": "Couldn't save the entry.",
    "Não foi possível remover a entrada.": "Couldn't remove the entry.",
    "Conquistas": "Achievements",
    // "Estatísticas" esta' mais abaixo, na secção das estatísticas.
    "Compara as tuas notas": "Rate things",
    "Definições": "Settings",
    "Sair": "Log out",

    // --- accoes e estados comuns ---
    "A carregar…": "Loading…",
    "Carregando…": "Loading…",
    "Tentar outra vez": "Try again",
    "Voltar atrás": "Go back",
    "Recarregar": "Reload",
    "Fechar": "Close",
    "Guardar": "Save",
    "Cancelar": "Cancel",
    "Apagar": "Delete",
    "Remover": "Remove",
    "Editar": "Edit",
    "Continuar": "Continue",
    "Ver tudo": "See all",
    "Ver todos": "See all",

    // --- biblioteca ---
    "Vistos": "Watched",
    "Para ver": "Plan to watch",
    "A ver agora": "Watching now",
    "Em pausa": "Paused",
    "Abandonados": "Dropped",
    "Marcar como visto": "Mark as watched",
    "Marcar como não visto": "Mark as not watched",
    "Adicionar à lista": "Add to list",
    "Remover da lista": "Remove from list",
    "A tua biblioteca está vazia": "Your library is empty",

    // --- estatisticas (Stats.jsx, ProfileStats.jsx) ---
    "Estatísticas": "Statistics",
    "títulos": "titles",
    "vistos": "watched",
    "para ver": "to watch",
    "género mais visto": "most-watched genre",
    "nota mais alta": "highest rating",
    "década favorita": "favourite decade",
    "tempo visto": "time watched",
    "Só tu vês isto. Os números saem da tua biblioteca e do teu histórico.":
      "Only you can see this. The numbers come from your library and your history.",
    "Ainda não há durações medidas no histórico. Acaba um episódio no player e o tempo aparece aqui.":
      "No episode durations are measured yet. Finish an episode in the player and the time appears here.",
    "O resto": "The rest",
    "Como distribuis as notas": "How your ratings are spread",
    "Por estado": "By status",
    "Ainda não há títulos na biblioteca, por isso ainda não há nada para contar.":
      "There are no titles in your library yet, so there is nothing to count.",
    "Ainda não deste nota a nenhum título. Dá nota a um e o histograma aparece aqui.":
      "You haven't rated anything yet. Rate something and the histogram shows up here.",

    // --- login / conta ---
    "Entrar": "Log in",
    "Criar conta": "Sign up",
    "Utilizador": "Username",
    "Palavra-passe": "Password",
    "Utilizador ou password inválidos.": "Wrong username or password.",

    // --- definicoes ---
    "Geral": "General",
    "Aparência": "Appearance",
    "Reprodução": "Playback",
    "Conta": "Account",
    "Dados": "Data",
    "Avançado": "Advanced",
    "Perfil": "Profile",
    "Conteúdo": "Content",
    "Idioma da interface": "Interface language",
    "Títulos": "Titles",
    "Idioma dos nomes de filmes, séries e anime.":
      "Idioma dos nomes de filmes, séries e anime.",
    "Procurar atualização": "Check for updates",
    "Atualizações automáticas só na app instalada.":
      "Automatic updates only work in the installed app.",
    "A procurar...": "Checking...",
    "Nova versão {v} — a descarregar...":
      "New version {v} — downloading...",
    "A versão {v} será instalada quando fechares o MEIDA.": "Version {v} will install when you close MEIDA.",
    "Já tens a versão mais recente. ✓": "You're on the latest version. ✓",
    "Indisponível em desenvolvimento.": "Unavailable in development.",
    "Não foi possível verificar agora.": "Couldn't check right now.",
    "A minha lista": "My list",
    "O meu perfil": "My profile",
    "Encontrar pessoas": "Find people",
    "Contas": "Accounts",
    "Secções das definições": "Settings sections",
    "A lingua dos botoes, menus e textos da app.":
      "The language of buttons, menus and app text.",
    // --- definicoes ---
    "Autoriza no browser e volta a esta janela.":
      "Authorize in the browser and come back to this window.",
    "Entra": "Log in",
    "A importar...": "Importing...",
    "Desligar conta": "Disconnect account",
    "Falha na sincronização.": "Sync failed.",
    "A sincronizar...": "Syncing...",
    "Conta ligada. Carrega em Importar para trazer os teus filmes.":
      "Account connected. Click Import to bring in your movies.",
    "Username do Letterboxd": "Letterboxd username",
    "URL da imagem": "Image URL",
    "Ligar": "Connect",
    "A ligar...": "Connecting...",
    "Real-Debrid ligado. Os torrents em cache no DeBrid reproduzem logo.":
      "Real-Debrid connected. Cached torrents on DeBrid start right away.",
    "Token do Real-Debrid": "Real-Debrid token",
    "Não foi possível guardar.": "Couldn't save.",
    "Guardado. A reiniciar...": "Saved. Restarting...",
    "Ficheiro descarregado. Vai à pasta de downloads do teu sistema.":
      "File downloaded. Check your system's downloads folder.",
    "Não foi possível exportar.": "Couldn't export.",
    "Não foi possível importar.": "Couldn't import.",
    "Servidor": "Server",
    "Este computador": "This computer",
    "Servidor remoto": "Remote server",
    "Endereço do servidor": "Server address",
    "Sinopses": "Synopses",
    "Idioma das descrições/sinopses.": "Language of descriptions/synopses.",
    "Géneros": "Genres",
    "Tipos": "Types",
    "Seguir": "Follow",
    "Idioma dos géneros e temas (na tua lista, filtros e detalhes).":
      "Language for genres and themes (in your library, filters and details).",
    "Legendas": "Subtitles",
    "Anime: áudio": "Anime: audio",
    "Anime: títulos": "Anime: titles",
    "Conteúdo adulto (anime)": "Adult content (anime)",
    "Separador inicial": "Default page",
    "Onde abrir por defeito ao ver um título.":
      "Where to open by default when you open a title.",
    "Tamanho dos cartazes": "Poster size",
    "Largura": "Width",
    "Altura": "Height",
    "Cor de destaque": "Accent color",
    "Cor de fundo": "Background color",
    "Estilo de fundo": "Background style",
    "Cola o URL de uma imagem (https://...)": "Paste an image URL (https://...)",
    "MyAnimeList": "MyAnimeList",
    "AniList": "AniList",
    "Os teus dados": "Your data",
    "A exportar...": "Exporting...",
    "Discord": "Discord",
    "Mostrar no Discord o que estou a ver": "Show on Discord what I'm watching",
    "Importar dados": "Import data",
    "Letterboxd": "Letterboxd",
    "Real-Debrid": "Real-Debrid",
    "Bio": "Bio",
    "Uma frase sobre os teus gostos...": "A line about what you like...",
    "Avatar": "Avatar",
    "...ou cola o URL de uma imagem (https://...)":
      "...or paste an image URL (https://...)",
    "Estado dos providers": "Provider status",
    "A testar providers...": "Testing providers...",
    "Sem informação.": "No information.",
    "Atualizado há 24h+": "Updated 24h+ ago",
    "Atualizações": "Updates",
    "Desinstalar": "Uninstall",
    // --- definicoes ---
    "A guardar...": "Saving...",
    "Guardar e reiniciar": "Save and restart",
    "O servidor remoto tem de correr o MEIDA com a web incluída (ex.: {cmd}).":
      "The remote server must run MEIDA with the web included (e.g. {cmd}).",
    "Importar lista do MAL": "Import MAL list",
    // --- resto da app ---
    "Mangá, Manhwa &amp; Manhua": "Manga, Manhwa & Manhua",
    "A ver o que andas a ler": "See what you're reading",
    "Tipo (vazio = todos)": "Type (empty = all)",
    "Com base em:": "Based on:",
    "A escolher recomendações": "Picking recommendations",
    "A procurar mais...": "Looking for more...",
    "A carregar a tua lista": "Loading your library",
    "Estado (vazio = qualquer)": "Status (empty = any)",
    "Ordenar": "Sort",
    "Tem de ter todos os géneros escolhidos": "Must have all the selected genres",
    "Basta ter um dos géneros escolhidos": "Needs any one of the selected genres",
    "Opções": "Options",
    "Precisa de teres o MyAnimeList ligado": "You need MyAnimeList connected",
    "Procurar género/tema (ex.: time travel)":
      "Search genre/theme (e.g. time travel)",
    "A carregar géneros...": "Loading genres...",
    "Perfil privado": "Private profile",
    // --- profile number strip (UserProfile.jsx) ---
    "Seguidores": "Followers",
    "A seguir": "Following",
    "Ver seguidores": "See followers",
    "Ver a seguir": "See following",
    // --- blocks (UserProfile.jsx, Settings.jsx) ---
    "Bloquear": "Block",
    "Desbloquear": "Unblock",
    "Bloqueados": "Blocked",
    "Ninguém bloqueado.": "No one is blocked.",
    "para veres quem bloqueaste.": "to see who you blocked.",
    "Bloqueaste este utilizador. Não vê o teu perfil, os teus comentários nem as tuas notificações.":
      "You blocked this user. They cannot see your profile, your comments or your notifications.",
    "Os utilizadores bloqueados não podem seguir-te, mencionar-te nem enviar-te notificações.":
      "Blocked users cannot follow you, mention you or send you notifications.",
    "Bloquear {nome}?": "Block {nome}?",
    "As ligações de seguir e as notificações entre vocês são apagadas. Desbloquear não as restaura.":
      "The follow links and notifications between you are deleted now. Unblocking does not bring them back.",
    // --- account deletion (Settings.jsx, Login.jsx, Comments.jsx) ---
    "Apagar conta": "Delete account",
    "Apagar a minha conta": "Delete my account",
    "A apagar...": "Deleting...",
    "Palavra-passe atual": "Current password",
    "Escreve DELETE para confirmar.": "Type DELETE to confirm.",
    "para apagares a conta.": "to delete the account.",
    "Apagar a conta é permanente. Perdes a biblioteca, as listas, o histórico, os comentários, os seguidores e as notificações.":
      "Deleting the account is permanent. You lose your library, lists, history, comments, followers and notifications.",
    "Os teus comentários ficam como apagados, para não quebrar as conversas dos outros. Não há email de recuperação; se esqueceres a palavra-passe, só o administrador a pode repor.":
      "Your comments stay as deleted, so other people's conversations do not break. There is no recovery email; if you forget your password, only the administrator can reset it.",
    "Password invalida.": "Invalid password.",
    "Conta apagada": "Deleted account",
    "Esqueceste-te da palavra-passe? Sem email, pede ao administrador do servidor para a repor.":
      "Forgot your password? With no email, ask the server administrator to reset it.",
    "em pausa": "on pause",
    "média": "average",
    "Segue o utilizador, mas a biblioteca só ele a vê.":
      "You follow this user, but only they can see their library.",
    "Entra para o adicionares.": "Log in to follow them.",
    "A biblioteca está vazia.": "The library is empty.",
    "Ainda sem listas.": "No lists yet.",
    "Esta lista está vazia.": "This list is empty.",
    "Ninguém por aqui.": "Nobody here.",
    "Este título não tem IMDB id — torrents indisponiveis.":
      "This title has no IMDB id — torrents unavailable.",
    "A procurar torrents...": "Searching torrents...",
    "Nenhum torrent encontrado.": "No torrents found.",
    "A preparar stream no Real-Debrid...": "Preparing stream on Real-Debrid...",
    "Mais seeders": "More seeders",
    "Qualidade": "Quality",
    "Maior tamanho": "Larger size",
    "Menor tamanho": "Smaller size",
    "Só torrents que já estão em cache no Real-Debrid (reproduzem logo)":
      "Only torrents already cached on Real-Debrid (start right away)",
    "Só torrents x264 (mais compatíveis com o browser)":
      "Only x264 torrents (more browser-compatible)",
    "Só torrents x265/HEVC (mais pequenos, mas o browser não reproduz)":
      "Only x265/HEVC torrents (smaller, but the browser can't play them)",
    "Já está em cache no Real-Debrid — reproduz logo":
      "Already cached on Real-Debrid — starts right away",
    "Reproduz nativamente no browser (mp4/webm)":
      "Plays natively in the browser (mp4/webm)",
    ".mkv x265 — o Chrome/Safari não reproduzem este codec. Prefere .mp4 x264.":
      ".mkv x265 — Chrome/Safari can't play this codec. Prefer .mp4 x264.",
    "Nenhum torrent nesta qualidade.": "No torrents in this quality.",
    "Guardado no diário.": "Saved to the diary.",
    "Sem sinopse.": "No synopsis.",
    "Temporada:": "Season:",
    "A carregar fontes...": "Loading sources...",
    "Torrents": "Torrents",
    "Sem anúncios": "Ad-free",
    "Se gostaste disto": "If you liked this",
    "Parte de {nome}": "Part of {nome}",
    "Coleção": "Collection",
    "Filmes da coleção": "Movies in the collection",
    "Esta coleção ainda não tem filmes.": "This collection has no movies yet.",
    "Não consegui carregar esta coleção.": "Couldn't load this collection.",
    "Ordenar por": "Sort by",
    "Renomear": "Rename",
    "Apagar lista": "Delete list",
    "Ex.: Para ver com amigos": "E.g. To watch with friends",
    "Limpar watchlist": "Clear watchlist",
    "Filtrar por género/tema": "Filter by genre/theme",
    "Nada nesta categoria.": "Nothing in this category.",
    "Ir para esse comentário": "Go to that comment",
    "Comentário apagado": "Comment deleted",
    "Responder": "Reply",
    "Apagar este comentário?": "Delete this comment?",
    "Comentários": "Comments",
    "Diz o que achaste... (escreve @ para chamar alguém)":
      "Say what you thought... (type @ to call someone)",
    "Momento do vídeo (opcional). Aceita 2:05 ou 125.":
      "Video moment (optional). Accepts 2:05 or 125.",
    "Usar o momento em que estás": "Use the moment you're at",
    "A carregar comentários...": "Loading comments...",
    "Ainda sem comentários. Sê o primeiro.": "No comments yet. Be the first.",
    "Baixar 1": "Down 1",
    "Baixar": "Down",
    "Subir 1": "Up 1",
    "Aumentar": "Up",
    "A carregar a tua lista...": "Loading your library...",
    "Filtra por tipo:": "Filter by type:",
    "séries": "shows",
    "Estão bem assim — vai para o próximo par":
      "These are fine — go to the next pair",
    "Manter e próximo": "Keep and next",
    "Começou:": "Started:",
    "Acabou:": "Finished:",
    "A ver": "Watching",
    "Terminado": "Finished",
    "A média bate certo com a mediana, por isso as notas estão todas pela mesma banda.":
      "The average matches the median, so your ratings are all in the same band.",
    "A tua nota": "Your rating",
    "Comparar avaliação": "Compare ratings",
    "Já viste": "You've watched it",
    "Copiado!": "Copied!",
    "O teu nome": "Your name",
    "Como queres aparecer": "How you want to appear",
    "ou entrar numa sala": "or join a room",
    "Codigo da sala": "Room code",
    "Comecei mas parei": "Started but stopped",
    "Não vou acabar isto": "I'm not finishing this",
    "Abrir no Letterboxd": "Open on Letterboxd",
    "Comparar com a comunidade": "Compare with the community",
    "Comunidade:": "Community:",
    "Tu:": "You:",
    "com nota": "with a rating",
    "Ao longo do ano": "Throughout the year",
    "As tuas notas": "Your ratings",
    "sem nota": "no rating",
    "Nada encontrado com esses filtros. Tira alguns e tenta de novo.":
      "Nothing found with those filters. Remove some and try again.",
    "não quero": "don't want",
    "A escolher...": "Picking...",
    "A tua escolha": "Your pick",
    "A carregar conquistas": "Loading achievements",
    "dias de racha": "day streak",
    "melhor:": "best:",
    "Nada encontrado com estes filtros.": "Nothing found with these filters.",
    "Filtrar por género": "Filter by genre",
    "Falhou ao adicionar.": "Failed to add.",
    "Falhou ao criar a lista.": "Failed to create the list.",
    "Adicionar a que lista?": "Add to which list?",
    "Ainda nao tens listas.": "You don't have any lists yet.",
    "Nome da nova lista": "Name of the new list",
    "A extrair stream sem anúncios...": "Extracting ad-free stream...",
    "Sem stream direto para este título de momento.":
      "No direct stream for this title right now.",
    "Providers": "Providers",
    "Carregar o video": "Load the video",
    "Carregar video": "Load video",
    "Recarregar fonte (se nao carregar / erro 520)":
      "Reload source (if it doesn't load / error 520)",
    "Recarregar fonte": "Reload source",
    "Nativo indisponível: o MegaPlay mudou e já não encontramos este episódio.":
      "Native unavailable: MegaPlay changed and this episode can't be found anymore.",
    "Nativo indisponível: o endereço do MegaPlay não é válido.":
      "Native unavailable: the MegaPlay address is not valid.",
    "Nativo indisponível: o MegaPlay respondeu com um erro.":
      "Native unavailable: MegaPlay returned an error.",
    "Nativo indisponível: não foi possível contactar o MegaPlay.":
      "Native unavailable: could not reach MegaPlay.",
    "Nativo indisponível: o MegaPlay mudou a proteção do vídeo.":
      "Native unavailable: MegaPlay changed the video protection.",
    "Nativo indisponível: o MegaPlay não devolveu nenhum vídeo.":
      "Native unavailable: MegaPlay did not return any video.",
    "Nativo indisponível: não foi possível reproduzir agora.":
      "Native unavailable: could not play it right now.",
    "Nativo indisponível: o servidor do vídeo demorou demasiado a responder.":
      "Native unavailable: the video server took too long to respond.",
    "Nativo indisponível: este título não está disponível no leitor nativo.":
      "Native unavailable: this title is not available in the native player.",
    "Nativo indisponível: não foi possível contactar o servidor do vídeo.":
      "Native unavailable: could not reach the video server.",
    "Nativo indisponível: o servidor do vídeo respondeu com um erro.":
      "Native unavailable: the video server returned an error.",
    "A usar o leitor alternativo. Se o vídeo não começar, escolhe outra fonte acima ou tenta de novo.":
      "Using the alternative player. If the video does not start, pick another source above or try again.",
    "O pedido ao servidor falhou.": "The request to the server failed.",
    "Escreve algo na pesquisa.": "Type something in the search.",
    "Sem resultados para": "No results for",
    "Resultados para": "Results for",
    "Escreve um nome de utilizador...": "Type a username...",
    "Nenhum utilizador encontrado.": "No users found.",
    "Fonte:": "Source:",
    "em baixo": "down",
    "Site externo:": "External site:",
    "Procurar este filme/episódio no Google":
      "Search this movie/episode on Google",
    "Não consegui carregar o catálogo:": "Couldn't load the catalog:",
    "Sem stream sem anúncios para este episódio de momento.":
      "No ad-free stream for this episode right now.",
    "O extrator não devolveu fontes.": "The extractor returned no sources.",
    "Fontes": "Sources",
    "Continua a ver": "Continue watching",
    "Remover de Continua a ver": "Remove from Continue watching",
    "Anterior": "Previous",
    "Seguinte": "Next",
    "Avançar": "Go forward",
    "Scroll esquerda": "Scroll left",
    "Scroll direita": "Scroll right",
    "Notificações": "Notifications",
    "Nada por aqui. Quando alguém responder a um comentário teu ou gostar dele, aparece um aviso aqui.":
      "Nothing here. When someone replies to your comment or likes it, a notice shows up here.",
    "para escolheres as tuas notificações.": "to choose your notifications.",
    "Escolhe que avisos queres receber no sino. As preferências aplicam-se só a notificações novas.":
      "Choose which alerts you want in the bell. Preferences apply only to new notifications.",
    "Respostas aos meus comentários": "Replies to my comments",
    "Gostos nos meus comentários": "Likes on my comments",
    "Novos seguidores": "New followers",
    "Menções (@)": "Mentions (@)",
    "Não foi possível carregar as preferências.": "Could not load preferences.",
    "Não foi possível guardar a preferência.": "Could not save the preference.",
    "Legendas:": "Subtitles:",
    "Desligadas": "Off",
    "Trailer": "Trailer",
    "Ecra inteiro": "Fullscreen",
    "Enviar por AirPlay": "Play via AirPlay",
    "Enviar para Chromecast": "Cast to Chromecast",
    "Parar Chromecast": "Stop casting",
    "Não foi possível enviar este vídeo para a TV.": "This video couldn't be sent to the TV.",
    "Velocidade": "Speed",
    "Picture-in-picture": "Picture-in-picture",
    "Sair do picture-in-picture": "Exit picture-in-picture",
    "Novidades": "What's new",
    "Algo correu mal": "Something went wrong",
    "Sem fonte.": "No source.",
    "A parar...": "Stopping...",
    // --- final ---
    "A carregar o diário": "Loading the diary",
    "Editar —": "Edit —",
    "Visto": "Watched",
    "NOVO": "NEW",
    "A carregar...": "Loading...",
    "A carregar o perfil": "Loading the profile",
    "a ver agora": "watching now",
    "A ver ...": "Watching ...",
    "A carregar": "Loading",
    "{n} {o}": "{n} {o}",
    "série": "series",
    "{n} ano": "{n} year",
    "{n} anos": "{n} years",
    "tudo": "all",
    "Período mostrado": "Period shown",
    "o getSources não devolveu vídeo em claro":
      "getSources did not return the video in clear",
    "não": "not",
    // --- pesquisa e hero ---
    "A procurar \"{q}\"": "Searching \"{q}\"",
    "Sem resultados para \"{q}\".": "No results for \"{q}\".",
    "Resultados para \"{q}\"": "Results for \"{q}\"",
    "Série": "TV show",
    "Nada por aqui. Quando alguém responder a um comentário teu ou gostar dele, aparece aqui.":
      "Nothing here. When someone replies to your comment or likes it, a notice shows up here.",
    "A procurar \"{q}\" em categorias...": "Searching categories for \"{q}\"...",
    // --- changelog ---
    "Fixe!": "Got it!",
    // --- erros do servidor ---
    "a lista precisa de um nome": "the list needs a name",
    "AniList nao configurado no servidor.":
      "AniList is not configured on the server.",
    "Anime nao encontrado no AniList": "Anime not found on AniList",
    "Cola o teu token do Real-Debrid.": "Paste your Real-Debrid token.",
    "Comentario a responder nao existe.":
      "The comment you're replying to doesn't exist.",
    "Comentario nao existe.": "Comment doesn't exist.",
    "Conta AniList nao ligada.": "AniList account not connected.",
    "Conta MAL nao ligada.": "MyAnimeList account not connected.",
    "Escreve alguma coisa.": "Write something.",
    "Esse utilizador ja existe.": "That username already exists.",
    "Este perfil é privado.": "This profile is private.",
    "Extrator de anime nao configurado.": "Anime extractor not configured.",
    "falta o parametro tmdb": "missing the tmdb parameter",
    "falta o parametro url": "missing the url parameter",
    "url tem de ser https://megaplay.buzz/stream/...": "the url must be https://megaplay.buzz/stream/...",
    "Payload invalido.": "Invalid payload.",
    "Caminho de navegacao invalido.": "Invalid navigation path.",
    "Nao es' membro desta sala.": "You are not a member of this room.",
    "faltam parametros id e season": "missing id and season parameters",
    "faltam parametros type e id": "missing type and id parameters",
    "faltam tmdb e title": "missing tmdb and title",
    "faltam tmdbId e type": "missing tmdbId and type",
    "faltam type e tmdb": "missing type and tmdb",
    "faltam type e tmdbId": "missing type and tmdbId",
    "faltam type, tmdbId e position": "missing type, tmdbId and position",
    "formato invalido": "invalid format",
    "Indica o teu username do Letterboxd.": "Enter your Letterboxd username.",
    "Liga primeiro a tua conta Letterboxd.":
      "Connect your Letterboxd account first.",
    "Liga primeiro o Real-Debrid.": "Connect Real-Debrid first.",
    "Nao autenticado.": "Not signed in.",
    "Não consegui adicionar o magnet no Real-Debrid.":
      "Couldn't add the magnet on Real-Debrid.",
    "Nao encontrado.": "Not found.",
    "Nao podes bloquear-te a ti proprio.": "You can't block yourself.",
    "Nao podes gostar deste comentario.": "You can't like this comment.",
    "Nao podes responder a este comentario.": "You can't reply to this comment.",
    "Nao podes seguir este utilizador.": "You can't follow this user.",
    "Nao podes seguir-te a ti proprio.": "You can't follow yourself.",
    "Nenhuma preferência para guardar.": "No preferences to save.",
    "Nome de utilizador do Letterboxd invalido.": "Invalid Letterboxd username.",
    "O comentario e' demasiado longo.": "The comment is too long.",
    "Password tem de ter 4+ caracteres.":
      "Password must be at least 4 characters.",
    "Preferência inválida.": "Invalid preference.",
    "Real-Debrid não devolveu link para o ficheiro.":
      "Real-Debrid didn't return a link for the file.",
    "room e client sao obrigatorios.": "room and client are required.",
    "room e kind sao obrigatorios.": "room and kind are required.",
    "score tem de estar entre 1 e 100": "score must be between 1 and 100",
    "series precisam de season e episode": "series need season and episode",
    "só funciona em iframe": "only works in an iframe",
    "So podes apagar os teus comentarios.":
      "You can only delete your own comments.",
    "status invalido (paused|dropped|null)":
      "invalid status (paused|dropped|null)",
    "Stream expirado ou inexistente.": "Stream expired or doesn't exist.",
    "tmdbId e type (movie|tv|anime) sao obrigatorios":
      "tmdbId and type (movie|tv|anime) are required",
    "tmdbId invalido": "invalid tmdbId",
    "Token do Real-Debrid inválido ou expirado.":
      "Real-Debrid token invalid or expired.",
    "torrent nao ativo": "torrent not active",
    "type invalido": "invalid type",
    "type tem de ser 'movie' ou 'tv'": "type must be 'movie' or 'tv'",
    "type tem de ser movie, tv ou anime": "type must be movie, tv or anime",
    "Utilizador nao encontrado.": "User not found.",
    "Utilizador ou password invalidos.": "Wrong username or password.",
    "Utilizador tem de ter 3+ caracteres.":
      "Username must be at least 3 characters.",
    "Lista nao encontrada.": "List not found.",
    "linha desconhecida": "unknown row",
    // --- erros do servidor ---
    "lista nao encontrada": "list not found",
    "MAL nao configurado no servidor.":
      "MyAnimeList is not configured on the server.",
    "entrada nao encontrada": "entry not found",
    "este titulo nao tem IMDB id": "this title has no IMDB id",
    // --- auditoria 2 ---
    "Diz o que achaste...  (escreve @ para chamar alguém)":
      "Say what you thought...  (type @ to mention someone)",
    "Adicionar à minha lista": "Add to my list",
    "{quem} respondeu ao teu comentário": "{quem} replied to your comment",
    "{quem} gostou do teu comentário": "{quem} liked your comment",
    "alguém": "someone",
    "como visto na ficha do título (ou na \"A minha lista\") e volta aqui.":
      "as watched on the title page (or in \"My list\") and come back here.",
    "Esta lista está vazia. Abre um filme/série e usa o botão «+ Lista».":
      "This list is empty. Open a movie/series and use the \"+ List\" button.",
    "A tua lista está vazia. Abre um filme/série e adiciona à watchlist, marca como visto ou dá nota.":
      "Your library is empty. Open a movie/series and add it to your watchlist, mark it as watched or give it a rating.",
    "Remover {t} da lista": "Remove {t} from the list",
    "Importados {n} filmes vistos.": "Imported {n} watched films.",
    "Importados {n} vistos + {w} da watchlist.":
      "Imported {n} watched + {w} from the watchlist.",
    "Guardar perfil": "Save profile",
    "A média está acima da mediana: poucos títulos com nota muito alta estão a puxar a média para cima.":
      "The average is above the median: a few very highly rated titles are pulling the average up.",
    "A média está abaixo da mediana: há muitos títulos bem avaliados a puxar a média para baixo.":
      "The average is below the median: many well-rated titles are pulling the average down.",
    "Sem ligação ao Watch Party.": "Not connected to the Watch Party.",
    // --- auditoria 2 ---
    "Ainda não tens pelo menos 2 títulos marcados como vistos. Marca algo como visto na ficha do título (ou na \"A minha lista\") e volta aqui.":
      "You don't have at least 2 titles marked as watched yet. Mark something as watched on the title page (or in \"My list\") and come back here.",
    // --- auditoria 2 ---
    "Importados {n} animes para a tua lista.":
      "Imported {n} anime to your library.",
    "✓ Marcar como visto": "✓ Mark as watched",
    "✓ Terminei o episódio {n}": "✓ I finished episode {n}",
    "{nome}: abrir {o} num novo separador": "{nome}: open {o} in a new tab",
    "o filme": "the movie",
    "o episódio": "the episode",
    // --- textos das notificacoes ---
    "{quem} começou a seguir-te": "{quem} started following you",
    "{quem} chamou-te num comentário": "{quem} mentioned you in a comment",
    "Novidade": "Something new",
    // --- auditoria: textos de 1 palavra e atributos ---
    "Sair de ecra inteiro": "Exit fullscreen",
    "Sem fontes internas disponíveis.": "No internal sources available.",
    "+ Lista": "+ List",
    "Mais recentes": "Most recent",
    "para veres as tuas conquistas.": "to see your achievements.",
    "Episódio {n}": "Episode {n}",
    "T{s} · E{e}": "S{s} · E{e}",
    "T{s} E{e}": "S{s} E{e}",
    "Continuar {episodio}": "Continue {episodio}",
    "Falta 1 min": "1 min left",
    "Faltam {n} min": "{n} min left",
    "Episódios": "Episodes",
    "A carregar episódios…": "Loading episodes…",
    "Sem episódios disponíveis.": "No episodes available.",
    "Biblioteca e avaliação": "Library and rating",
    "Destaques da biblioteca": "Library highlights",
    "Episódio visto": "Episode watched",
    "Progresso de reprodução": "Playback progress",
    "Ep. {n}": "Episode {n}",
    "Atualizaste a MEIDA para a versão {v}. Novidades:":
      "You updated MEIDA to version {v}. What's new:",
    "Destaques": "Featured",
    "Popularidade": "Popularity",
    "Nota": "Rating",
    // --- auditoria completa ---
    "(com anúncios) ou": "(with ads) or",
    "). É um serviço pago (mas barato) que guarda os torrents em cache — por isso o stream começa imediatamente, como no Stremio.":
      "). It's a paid service (but cheap) that keeps torrents in cache — so the stream starts right away, like in Stremio.",
    "...": "...",
    "A entrar": "Signing in",
    "A extrair stream sem anúncios (a 1a vez pode demorar ~30s a acordar o servidor)...":
      "Extracting an ad-free stream (the first time can take ~30s to wake the server)...",
    "Ainda nao ha titulos na biblioteca, por isso ainda nao ha nada para contar.":
      "There are no titles in your library yet, so there's nothing to count.",
    "Ainda não tens outros títulos marcados como vistos para comparar. Marca algo como visto e volta aqui.":
      "You don't have any other titles marked as watched to compare. Mark something as watched and come back here.",
    "Apagar esta lista? Os títulos continuam na biblioteca, só saem da lista.":
      "Delete this list? The titles stay in your library, they just leave the list.",
    "Aparece ao lado do teu nome no Discord o que estás a ver, como no Stremio. Só funciona com a app do Discord aberta neste computador, e nada é enviado para a internet — a MEIDA escreve directamente no Discord do teu PC.":
      "What you're watching shows next to your name on Discord, like in Stremio. It only works with the Discord app open on this computer, and nothing is sent to the internet — MEIDA writes directly to the Discord on your PC.",
    "Autoplay liga/desliga o arranque automático. Autoskip tenta saltar a intro/genéricos (funciona nos nossos players; nos providers externos depende do site).":
      "Autoplay turns automatic start on/off. Autoskip tries to skip the intro/opening (it works on our own players; on external providers it depends on the site).",
    "Carrega um ficheiro JSON ou CSV exportado da MEIDA para voltar a carregar a tua biblioteca e diário. É um merge: não apaga notas nem visto que o ficheiro não traga.":
      "Loads a JSON or CSV file exported from MEIDA to reload your library and diary. It's a merge: it doesn't delete ratings or watched entries the file doesn't have.",
    "Carregar mais": "Load more",
    "Compara com o que já viste e ajusta a tua nota com ↑/↓ (ou escreve-a na caixa). A nota deste título é guardada de imediato.":
      "Compare with what you've already seen and adjust your rating with ↑/↓ (or type it in the box). The rating for this title is saved immediately.",
    "Cor dos botões e realces. Predefinidas, as tuas últimas escolhas, ou o picker.":
      "Button and highlight colours. The defaults, your recent choices, or the picker.",
    "Criar e adicionar": "Create and add",
    "Cross-sync concluído: +{m} no MAL, +{a} no AniList.":
      "Cross-sync complete: +{m} on MAL, +{a} on AniList.",
    "Descarrega a tua biblioteca e diário. Em JSON (para fazer backup ou voltar a usar depois) ou CSV (para abrir no Excel/Sheets).":
      "Downloads your library and diary. As JSON (to back up or reuse later) or CSV (to open in Excel/Sheets).",
    "Episódio": "Episode",
    "Erro {n}": "Error {n}",
    "Escolhe outra": "Pick another",
    "Escolhe um ou mais tipos, um ou mais estados e os géneros/temas (ex.: Romance, Viagem no tempo) — eu trago títulos com essas tags.":
      "Pick one or more types, one or more statuses and the genres/themes (e.g.: Romance, Time travel) — I'll bring titles with those tags.",
    "Escolher do PC": "Choose from PC",
    "Escreve o teu nome, depois cria uma sala e envia o codigo ao teu amigo — ou entra com o codigo dele.":
      "Type your name, then create a room and send the code to your friend — or join with their code.",
    "Esse momento não se percebe. Escreve 2:05 ou 125.":
      "Can't tell what moment that is. Write 2:05 or 125.",
    "Fontes de stream usadas no player (embeds). Quando um está morto fica riscado e é saltado na escolha automática.":
      "Stream sources used in the player (embeds). When one is dead it gets struck through and is skipped by the automatic choice.",
    "Fontes dedicadas de anime (sub/dub via MyAnimeList). O seletor de áudio em cima só afeta este título.":
      "Dedicated anime sources (sub/dub via MyAnimeList). The audio selector above only affects this title.",
    "Fundo da app. Predefinidas (escuras, texto legível), as tuas últimas escolhas, ou o picker.":
      "App background. The defaults (dark, readable text), your recent choices, or the picker.",
    "Importa todos os filmes vistos (com as tuas notas) e/ou a watchlist completa. Em listas grandes pode demorar alguns segundos. Em cada filme tens um botao para o abrir no Letterboxd.":
      "Imports all watched films (with your ratings) and/or the full watchlist. On large lists it can take a few seconds. Every film has a button to open it on Letterboxd.",
    "Importados {n} da watchlist.": "Imported {n} from the watchlist.",
    "Importar lista do AniList": "Import AniList list",
    "Importar vistos": "Import watched",
    "Indica o teu username do Letterboxd para importar a tua watchlist e os filmes vistos (com as tuas notas), e usar a nota da comunidade do Letterboxd.":
      "Enter your Letterboxd username to import your watchlist and watched films (with your ratings), and to use Letterboxd's community ratings.",
    "Legenda preferida (ativada automaticamente nos players sem anúncios e de torrents).":
      "Preferred subtitle language (enabled automatically on ad-free and torrent players).",
    "Legendado (sub) ou dobrado (dub). Aplica-se às fontes dedicadas de anime (MegaPlay/VidLink/VidSrc.cc por MyAnimeList).":
      "Subtitled (sub) or dubbed (dub). Applies to the dedicated anime sources (MegaPlay/VidLink/VidSrc.cc via MyAnimeList).",
    "Liga a tua conta MyAnimeList para receberes recomendações com base no que lês (e já leste).":
      "Connect your MyAnimeList account to get recommendations based on what you read (and have already read).",
    "Liga a tua conta para importar a tua lista e marcar episódios vistos.":
      "Connect your account to import your list and mark episodes as watched.",
    "Ligado como {u}. A nota da comunidade dos teus filmes":
      "Connected as {u}. The community rating of your films",
    "Ligado como {u}. Nos torrents, os que estiverem em cache no Real-Debrid reproduzem {logo} (sem esperar por peers).":
      "Connected as {u}. On torrents, the ones already in the Real-Debrid cache play {logo} (without waiting for peers).",
    "Ligado como {u}. Os episódios de anime que vires são marcados no teu MAL automaticamente.":
      "Connected as {u}. Anime episodes you watch are marked on your MAL automatically.",
    "Ligado como {u}. Quando não tens o MyAnimeList":
      "Connected as {u}. When you don't have MyAnimeList",
    "Melhores notas": "Top ratings",
    "Na lista": "On the list",
    "Nota:": "Rating:",
    "Notas entre {a} e {b}, em {n} títulos.":
      "Ratings between {a} and {b}, across {n} titles.",
    "Notas entre {a} e {b}.": "Ratings between {a} and {b}.",
    "Não consegui recomendar nada com estes tipos. Tira alguns filtros, ou lê (e marca no MAL) títulos com géneros, e tenta de novo.":
      "I couldn't recommend anything with these filters. Remove some filters, or read (and mark on MAL) titles with genres, and try again.",
    "Não tens conta?": "Don't have an account?",
    "O browser não consegue reproduzir este ficheiro (provavelmente .mkv ou codec x265). Usa o filtro {filtro} na lista de torrents e escolhe um {formato}.":
      "The browser can't play this file (probably .mkv or x265 codec). Use the {filtro} filter in the torrent list and pick an {formato}.",
    "O servidor não tem o AniList configurado (falta ANILIST_CLIENT_ID).":
      "The server doesn't have AniList configured (ANILIST_CLIENT_ID is missing).",
    "O servidor não tem o MyAnimeList configurado (falta MAL_CLIENT_ID).":
      "The server doesn't have MyAnimeList configured (MAL_CLIENT_ID is missing).",
    "O tempo visto só conta a partir de agora — a app nunca mediu tempo, e não há como saber quanto viste antes disto. Volta a ver alguma coisa e o número começa a aparecer.":
      "Watch time only counts from now on — the app never measured time, and there's no way to know how much you watched before this. Watch something and the number starts showing.",
    "Ocorreu um erro ao mostrar esta página. Recarrega para tentar de novo.":
      "Something went wrong showing this page. Reload to try again.",
    "Procura uma versão nova da MEIDA. Não precisas de ter conta.":
      "Looks for a newer version of MEIDA. You don't need an account.",
    "Remove a MEIDA do computador. A app fecha e o desinstalador abre.":
      "Removes MEIDA from the computer. The app closes and the uninstaller opens.",
    "Remove os títulos da watchlist (os que já viste ou avaliaste ficam, só perdem a marca de watchlist). Que watchlist queres apagar?":
      "Removes the titles from the watchlist (the ones you've watched or rated stay, they just lose the watchlist flag). Which watchlist do you want to delete?",
    "Remover avatar": "Remove avatar",
    "Remover {titulo} da lista": "Remove {titulo} from the list",
    "Rever agora": "Check again",
    "Sair da sala": "Leave the room",
    "Sem internet — a mostrar os dados guardados.":
      "No internet — showing the saved data.",
    "Simples (só a cor), um padrão por cima, ou uma imagem tua (como o fundo do WhatsApp). O padrão usa a tua cor de destaque.":
      "Plain (colour only), a pattern on top, or your own image (like the WhatsApp wallpaper). The pattern uses your accent colour.",
    "Sincronizar com MAL": "Sync with MAL",
    "Usar URL": "Use URL",
    "Verifica que criaste {ficheiro} com a tua chave do TMDB.":
      "Check that you created {ficheiro} with your TMDB key.",
    "a mais alta": "highest",
    "a mais baixa": "lowest",
    "agora mesmo": "just now",
    "data não disponível": "date unavailable",
    "para comentar.": "to comment.",
    "para comparares as notas dos títulos que viste.":
      "to compare the ratings of the titles you've seen.",
    "para ligares o AniList.": "to connect AniList.",
    "para ligares o Letterboxd.": "to connect Letterboxd.",
    "para ligares o MyAnimeList.": "to connect MyAnimeList.",
    "para ligares o Real-Debrid.": "to connect Real-Debrid.",
    // --- auditoria completa 2 ---
    "para marcares como visto e dares nota.":
      "to mark as watched and give a rating.",
    "para veres a tua lista.": "to see your list.",
    "para veres as tuas estatísticas. Só tu as vês.":
      "to see your statistics. Only you can see them.",
    "para veres o teu diário.": "to see your diary.",
    "{n} {r} atras": "{n} {r} ago",
    "{r} ({n})": "{r} ({n})",
    "sem legendas": "no subtitles",
    "{n} legendas": "{n} subtitles",
    // --- auditoria completa 3 ---
    "É o que os outros veem quando visitam o teu perfil. A biblioteca e as listas só aparecem se o perfil estiver público.":
      "What others see when they visit your profile. Your library and lists only show if the profile is public.",
    "🎲 Escolhe algo para mim": "🎲 Pick something for me",
    "📚 Recomendar": "📚 Recommend",
    // --- textos encontrados pela regra de frase ---
    "Criar sala": "Create room",
    "Desinstalar MEIDA": "Uninstall MEIDA",
    "Este título": "This title",
    "Guarda no diário e avança o {b} para o próximo episódio":
      "Saved to the diary and moves \"{b}\" to the next episode",
    "Importar tudo": "Import everything",
    "Importar watchlist": "Import watchlist",
    "Ligar AniList": "Connect AniList",
    "Ligar MyAnimeList": "Connect MyAnimeList",
    "Próximo par →": "Next pair →",
    "Seguinte →": "Next →",
    "Trocar referência ↻": "Swap reference ↻",
    "Ver detalhes": "See details",
    "Vês as notas da comunidade de 2 coisas que já viste. No meio podes ajustar a tua nota de cada uma: nota exata na caixa, ou ↑/↓ (↑/↓ no teclado ajustam a esquerda). Espaço ou \"Manter e próximo\" passa ao próximo par.":
      "You see the community ratings of 2 things you've already watched. In the middle you can adjust your own rating for each: the exact rating in the box, or ↑/↓ (↑/↓ on the keyboard adjust it leftwards). Space or \"Keep and next\" moves to the next pair.",
    "Watch Party": "Watch Party",
    "a mediana": "the median",
    "← Anterior": "← Previous",
    "⏱ neste momento": "⏱ at this moment",
    "⚖ Comparar avaliação": "⚖ Compare rating",
    "🔍 Pesquisar no Google ↗": "🔍 Search on Google ↗",
    // --- placeholder de resposta ---
    "Responder a {u}...  (escreve @ para chamar alguém)":
      "Reply to {u}...  (type @ to mention someone)",
    // --- audio do torrent ---
    "DUB": "DUB",
    "Legendado": "Subtitled",
    // --- chaves em falta 2 ---
    " (agora está privado: só tu vês)": "(now private: only you see it)",
    "\"Escolhe algo para mim\". Desligado por defeito.":
      "\"Pick something for me\". Off by default.",
    "+ Nova lista": "+ New list",
    ". Depois carrega no botao.": ". Then click the button.",
    "A procura mais...": "Searching more...",
    "A tua lista de \"para ler\" está vazia. Adiciona mangá ao plan to read no MAL.":
      "Your \"plan to read\" list is empty. Add manga to the plan to read in MAL.",
    "Ajusta a largura e a altura dos posters (útil em ecrãs pequenos).":
      "Adjust the width and height of the posters (useful on small screens).",
    "Autoplay desligado": "Autoplay off",
    "Autoplay ligado": "Autoplay on",
    "Autoskip desligado": "Autoskip off",
    "Autoskip ligado": "Autoskip on",
    "Como mostrar os nomes dos animes (catálogo, pesquisa e a tua lista).":
      "How to show anime names (catalogue, search and your library).",
    "Editar perfil": "Edit profile",
    "Entra para gostar": "Log in to like",
    "Escolher ficheiro": "Choose file",
    "Estás em desenvolvimento — esta opção só se aplica à app instalada.":
      "You're in development — this option only applies to the installed app.",
    "Fonte: {p}": "Source: {p}",
    "Gostar": "Like",
    "Há mais respostas aqui abaixo que não foi possível mostrar.":
      "There are more replies below that couldn't be shown.",
    "Imagem do computador": "Image from computer",
    "Imagem por URL": "Image by URL",
    "Isto só funciona na app de computador (Electron), não na versão web.":
      "This only works in the desktop app (Electron), not in the web version.",
    "Liga a tua conta MyAnimeList para veres aqui a tua lista de \"para ler\"":
      "Connect your MyAnimeList account to see your \"plan to read\" list here",
    "Ligar o MyAnimeList nas Definições": "Connect MyAnimeList in Settings",
    "Mais info": "More info",
    "Mais recomendações": "More recommendations",
    "Minuto do vídeo: {t} ({s} segundos)": "Video minute: {t} ({s} seconds)",
    "Nada na tua lista com estes filtros.":
      "Nothing on your list with these filters.",
    "Nome da lista:": "List name:",
    "Nova lista": "New list",
    "Onde ficam os teus dados. {a} guarda tudo localmente.":
      "Where your data is stored. {a} keeps everything locally.",
    "Os títulos que marcaste como \"para ler\" (plan to read) no MyAnimeList{n}.":
      "The titles you marked as \"plan to read\" (plan to read) in MyAnimeList{n}.",
    "Para ler": "Plan to read",
    "Para ti": "For you",
    "Perfil atualizado. ✓": "Profile updated. ✓",
    "Procurar por filtros": "Search by filters",
    "Remover imagem": "Remove image",
    "Renomear lista": "Rename list",
    "Repor tamanho": "Reset size",
    "Reproduzir": "Play",
    "Sem ficheiro": "No file",
    "Tirar o gosto": "Remove the like",
    "para editares o teu perfil.": "to edit your profile.",
    "para escolheres um avatar.": "to choose an avatar.",
    "{a} liga a app a um MEIDA alojado noutro sítio, para partilhares conta, biblioteca, seguidores e comentários entre dispositivos.":
      "{a} connects the app to a MEIDA hosted elsewhere, so you can share account, library, followers and comments across devices.",
    "{e} {c} — pode não reproduzir no browser. Prefere .mp4.":
      "{e} {c} — may not play in the browser. Prefer .mp4.",
    "⚡ Debrid": "⚡ Debrid",
    "✓ Reproduz no browser": "✓ Plays in browser",
    "✓ Visto": "✓ Watched",
    "✓ browser": "✓ browser",
    // --- botao de descarregar a app (so no site) ---
    "Descarregar a app": "Download the app",
    "Descarregar a app para o computador": "Download the app for your computer",
    // --- textos que estavam por traduzir (achados pelo auditor: JSX misturado com expressao) ---
    "Debrid indisponível, a tocar via torrent local":
      "Debrid unavailable, playing via local torrent",
    "{erro} — usa o separador {separador}.": "{erro} — use the {separador} tab.",
    "Fonte: {fonte} · {audio} · {n} legendas (liga/desliga no player)":
      "Source: {fonte} · {audio} · {n} subtitles (turn on/off in the player)",
    "Dobrado": "Dubbed",
    "Os extractores gratuitos são instaveis. Usa o separador {a} (com anúncios) ou {b}.":
      "The free extractors are unreliable. Use the {a} tab (with ads) or {b}.",
    "Para reprodução sem anúncios fiavel, liga um extractor (Consumet) em {chave} no {onde}.":
      "For reliable ad-free playback, set up an extractor (Consumet) at {chave} in {onde}.",
    "título": "title",
    "{titulos} com actividade nos últimos {n} meses. O que conta é a última vez que mexeste em cada um — a nota que deste, o momento em que o puseste na lista.":
      "{titulos} with activity in the last {n} months. What counts is the last time you touched each one — the rating you gave, the moment you added it to your list.",
    "{titulos} com nota, por faixa de 10 pontos. Passa o rato sobre uma barra para o número exacto.":
      "{titulos} rated, in bands of 10 points. Hover a bar for the exact number.",
    "{nome} · a carregar...": "{nome} · loading...",
    "{fonte} nao carregou · a usar {nome}": "{fonte} did not load · using {nome}",
    "{fonte} falhou · a usar {nome}": "{fonte} failed · using {nome}",
    "{fonte} falhou": "{fonte} failed",
    "{n} com nota": "{n} rated",
    "{pct}% · 👤 {peers} peers · ⬇ {vel} MB/s":
      "{pct}% · 👤 {peers} peers · ⬇ {vel} MB/s",
    "{a} de {b} conquistadas": "{a} of {b} unlocked",
    "A carregar {titulo}": "Loading {titulo}",
    "A tua nota: {nota}": "Your rating: {nota}",
    "Não consegui carregar o catálogo: {erro}":
      "Couldn't load the catalogue: {erro}",
    "Página {p} de {n} · {t} títulos": "Page {p} of {n} · {t} titles",
    "Página {p} de {n}": "Page {p} of {n}",
    "Paginação": "Pagination",
    "Não consegui carregar esta lista.": "Could not load this list.",
    "Não há títulos nesta página.": "There are no titles on this page.",
    "Não consegui carregar esta pessoa.": "Couldn't load this person.",
    "Recomendações com base nas tags que mais lês na tua lista do MAL{analisados}. Nunca te recomendo nada que já tenhas na lista.":
      "Recommendations based on the tags you read most in your MAL list{analisados}. I never recommend anything you already have.",
    "({n} títulos analisados)": "({n} titles analysed)",
    "Esconder o que já tenho na lista": "Hide what I already have in my list",
    "Cola o teu token do Real-Debrid (obtém-no em {ligacao}){fim}":
      "Paste your Real-Debrid token (get it at {ligacao}){fim}",
    "A ligar a: {destino}": "Connecting to: {destino}",
    "servidor local deste computador": "this computer's local server",
    "Mostrar anime adulto (NSFW/hentai) na pesquisa, nos filtros de género e no \"Escolhe algo para mim\". Desligado por defeito.":
      'Show adult anime (NSFW/hentai) in search, in the genre filters and in "Pick something for me". Off by default.',
    "Mostra a atividade de quem segues no topo da Home. Desliga para veres só o catálogo.":
      "Shows what the people you follow are watching at the top of Home. Turn it off to see only the catalog.",
    "Perfil público — qualquer pessoa pode ver a tua biblioteca, listas e atividade.{estado}":
      "Public profile — anyone can see your library, lists and activity.{estado}",
    "média {media} · mediana {mediana}": "average {media} · median {mediana}",
    "A década conta {ano} dos {n} títulos: os restantes ainda não têm ano guardado. Abre a ficha de alguns, ou corre o preenchimento, e este número fica mais firme.":
      "The decade accounts for {ano} of the {n} titles: the rest have no year stored yet. Open a few of them, or run the fill-in, and this number gets more solid.",
    "{n} a seguir": "{n} following",
    "🔒 Este perfil é privado.": "🔒 This profile is private.",
    // --- Details.jsx: legendas, avisos do iframe e o botao de terminar episodio ---
    "As legendas próprias (incl. português) só funcionam no separador {torrents}{extra} (os Providers são páginas externas em iframe).":
      "The app's own subtitles (including Portuguese) only work in the {torrents}{extra} tab (Providers are external pages in an iframe).",
    "Nas fontes em iframe a legenda é a da página externa: as opções de aspeto — tamanho, cor e fundo — não lhe chegam.":
      "On iframe sources the subtitle belongs to the external page: the appearance options — size, colour and background — never reach it.",
    "🔴 Watch Party: aqui (Providers) o play/pausa {nao} sincroniza — usem {torrents}{extra} para verem em sincronia.":
      "🔴 Watch Party: here (Providers) play/pause does {nao} sync — use {torrents}{extra} to watch in sync.",
    "Guarda no diário e avança o {b} para o próximo episódio{mal}":
      "Saves to the diary and moves \"{b}\" to the next episode{mal}",
    "(e marca no MAL)": "(and marks it on MAL)",
    // --- Details.jsx: separadores e avisos ---
    "Áudio deste título:": "Audio for this title:",
    "🔴 Watch Party: estas fontes são em iframe, o play/pausa {nao} sincroniza — usem {torrents} para verem em sincronia.":
      "🔴 Watch Party: these sources are in an iframe, so play/pause does {nao} sync — use {torrents} to watch in sync.",
    // --- texto de uma palavra dentro de tags (o auditor nao os via) ---
    "abandonados": "abandoned",
    "mediana": "median",
    "segues": "following",
    "Todas": "All",
    "Ordenar:": "Sort by:",
    "Todos": "All",
    "Veem o mesmo ao mesmo tempo. O host manda na reprodução: quando ele pausa ou continua, o vídeo para e continua para todos. Sincroniza nos separadores {a}, {b} e nas fontes VidRift.":
      "Watch the same thing at the same time. The host controls playback: when they pause or resume, the video pauses and resumes for everyone. It syncs on the {a} and {b} tabs and on VidRift sources.",
    "Copiar codigo": "Copy code",
    "melhor: {n}": "best: {n}",
    "Aplicar": "Apply",
    "Limpar{n}": "Clear{n}",
    "Tudo": "All",
    "todos": "all",
    "filmes": "movies",
    "animes": "anime",
    "Já tens conta?": "Already have an account?",
    "{n} seguidores": "{n} followers",
    "Toca nos géneros: 1x = {quero}, 2x = {nao}. Depois carrega no botão.":
      "Tap the genres: 1x = {quero}, 2x = {nao}. Then press the button.",
    "quero": "want",
    "Estado": "Status",
    "Começou": "Started",
    "Acabou": "Finished",
    "Temporada": "Season",
    "Temporada {n}": "Season {n}",
    "Especiais": "Specials",
      "Começou: {data}": "Started: {data}",
    // --- identicos nos dois idiomas (codecs, unidades, marcas) ---
    "x264": "x264",
    "x265": "x265",
    "min": "min",
    // --- LibraryControls.jsx: watchlist, pausa, abandonar e a barra de comunidade ---
    "✓ Na watchlist": "✓ In your watchlist",
    "+ Watchlist": "+ Watchlist",
    "✓ Em pausa": "✓ On hold",
    "Pausar": "Put on hold",
    "Mudar de fonte": "Switch source",
    "Pausar vídeo": "Pause",
    "✓ Abandonado": "✓ Dropped",
    "Abandonar": "Drop",
    "Comunidade: {n}": "Community: {n}",
    "Tu: {n}": "You: {n}",
    // --- Library/Stats: Guardar/Criar e a frase do tempo visto ---
    "Criar": "Create",
    "{n} título medido até agora. Avançar no vídeo não conta; recuar para ver de novo também não.":
      "{n} title measured so far. Skipping ahead does not count; rewinding to watch it again does not either.",
    "{n} títulos medidos até agora. Avançar no vídeo não conta; recuar para ver de novo também não.":
      "{n} titles measured so far. Skipping ahead does not count; rewinding to watch them again does not either.",
    // --- SourceSelector: o que distingue a fonte nativa do iframe ---
    "{nome} — reproduz aqui, sem iframe (legendas escolhíveis, sincroniza no Watch Party)":
      "{nome} — plays here, no iframe (selectable subtitles, syncs in Watch Party)",
    // --- HlsPlayer: botao de pular a abertura e o fim ---
    "Saltar a abertura": "Skip the opening",
    "Saltar o fim": "Skip the ending",
    "Ir para {t}": "Go to {t}",
    // --- HlsPlayer: menu de qualidade ---
    "Automático": "Automatic",
    "Opções de reprodução": "Playback options",
    "Modo de reprodução": "Playback mode",
    "A preparar o vídeo…": "Getting the video ready…",
    "Não foi possível carregar o vídeo.": "Couldn't load the video.",
    "Este vídeo não está disponível de momento.": "This video isn't available right now.",
    "Detalhes da fonte": "Source details",
    "Escolher torrent": "Choose torrent",
    "Esta fonte não sincroniza a reprodução com o grupo. Experimenta outra opção do player.": "This source doesn't sync playback with the group. Try another playback option.",
    // --- subtitles.jsx: opcoes de displaying das legendas ---
    "Legenda": "Subtitle",
    "Como mostrar": "How to show",
    "Tamanho": "Size",
    "Posição": "Position",
    "Opacidade": "Opacity",
    "Opacidade do fundo": "Background opacity",
    "Fonte": "Font",
    "Contorno do texto": "Text edge",
    "Cor do texto": "Text color",
    "Cor do fundo": "Background color",
    "Atraso": "Delay",
    "Atraso das legendas: {valor}": "Subtitle delay: {valor}",
    "Exemplo de legenda": "Sample subtitle",
    "Repor": "Reset",
    "Normal": "Normal",
    "Pequeno": "Small",
    "Grande": "Large",
    "Muito grande": "Very large",
    "Do sistema": "System default",
    "Sem serifa": "Sans-serif",
    "Com serifa": "Serif",
    "Monoespaçada": "Monospace",
    // --- subtitles.jsx: contorno e cores ---
    "Nenhum": "None",
    "Sombra": "Shadow",
    "Contorno": "Outline",
    "Realçado": "Raised",
    "Branco": "White",
    "Preto": "Black",
    "Amarelo": "Yellow",
    "Cinza": "Gray",
    "Azul": "Blue",
    // --- PlayerControls: botoes da barra de controlos ---
    "Com som": "Unmute",
    "Sem som": "Mute",
    "Volume": "Volume",
    "Posição no vídeo": "Video position",
    // --- HeatmapAtividade: mapa de calor de atividade ---
    "Quando te mexeste": "When you were active",
    "Atividade por dia": "Activity per day",
    "{n} no dia": "{n} that day",
    "sem atividade": "no activity",
    "1 dia com atividade": "1 day with activity",
    "{n} dias com atividade": "{n} days with activity",
    "menos": "less",
    "mais": "more",
    "Sem atividade registada ainda. Assim que marcares ou deres nota a alguma coisa, o mapa enche.":
      "No activity recorded yet. As soon as you mark something or give it a score, the map fills up.",
    // --- heatmap: data por extenso (12 meses + o formato) ---
    "{dia} de {mes} de {ano}": "{day} of {month} of {year}",
    "janeiro": "January",
    "fevereiro": "February",
    "marco": "March",
    "abril": "April",
    "maio": "May",
    "junho": "June",
    "julho": "July",
    "agosto": "August",
    "setembro": "September",
    "outubro": "October",
    "novembro": "November",
    "dezembro": "December",
    // --- Stats: decadas e horas (graficos de barras) ---
    "De que décadas": "From which decades",
    "mais vistos: {d}": "most watched: {d}",
    "{n} {titulos} com nota, por faixa de 10 pontos.": "{n} rated {titulos}, grouped in 10-point bands.",
    "Filtros e ordenação": "Filters and sort",
    "Ocultar filtros": "Hide filters",
    "Catálogo indisponível": "Catalogue unavailable",
    "Configura a ligação ao TMDB para veres o catálogo.": "Set up TMDB to browse the catalogue.",
    "Não foi possível carregar o catálogo. Tenta novamente.": "The catalogue couldn't load. Try again.",
    "Ver instruções": "View setup instructions",
    "{n} títulos por década, pelo ano de lançamento.":
      "{n} titles by decade, by release year.",
    "{n} dos teus títulos não têm ano, por isso não entram aqui.":
      "{n} of your titles have no year, so they are not counted here.",
    "A que horas mexes": "What hours you use it",
    "{n} mexidas pela tua hora local. Conta a última vez que tocaste em cada título.":
      "{n} by your local time. It counts the last time you touched each title.",
    // --- Conquistas (/achievements): textos do servidor ("Biblioteca" ja' existe acima) ---
    "Primeiro passo": "First step",
    "Marcaste o teu primeiro título como visto.": "You marked your first title as watched.",
    "Matiné": "Matinee",
    "Viste 10 filmes.": "You watched 10 films.",
    "Cinéfilo": "Cinephile",
    "Viste 50 filmes.": "You watched 50 films.",
    "Colecionador": "Collector",
    "Viste 100 filmes.": "You watched 100 films.",
    "Maratonista": "Binge watcher",
    "Viste 5 séries.": "You watched 5 TV shows.",
    "Viciado": "Hooked",
    "Viste 20 séries.": "You watched 20 TV shows.",
    "Otaku": "Otaku",
    "Viste 10 animes.": "You watched 10 anime.",
    "Mestre anime": "Anime master",
    "Viste 50 animes.": "You watched 50 anime.",
    "Crítico": "Critic",
    "Dás a tua primeira nota a 5 títulos.": "You give your first rating to 5 titles.",
    "Curador": "Curator",
    "Avaliaste 20 títulos.": "You rated 20 titles.",
    "Tens 100 títulos na tua lista.": "You have 100 titles in your list.",
    "Centenário": "Centurion",
    "Viste 100 títulos no total.": "You watched 100 titles in total.",
    "Implacável": "Relentless",
    "7 dias de racha: viste ou marcaste algo por 7 dias seguidos.":
      "7-day streak: you watched or marked something for 7 days in a row.",
    "Lenda": "Legend",
    "30 dias de racha.": "30-day streak.",
    // --- Metas e desafios (/achievements) ---
    "Metas": "Goals",
    "Marcaste {n} de {a} filmes como vistos em {ano}.":
      "You marked {n} of {a} films as watched in {ano}.",
    "Faltam {n}.": "{n} to go.",
    "Cumpreste. Já marcaste mais do que a meta.":
      "Done. You have already marked more than the goal.",
    "Conta a data em que marcaste cada filme como visto (os títulos antigos sem essa data usam a última vez que os tocaste). O que puseste na lista não conta.":
      "It counts the date you marked each film as watched (older titles without that date use the last time you touched them). What you added to the watchlist does not count.",
    "A tua meta:": "Your goal:",
    "A tua meta": "Your goal",
    "Meta cumprida: {n} de {a}.": "Goal reached: {n} of {a}.",
    "{n} de {a}. Faltam {f}.": "{n} of {a}. {f} to go.",
    "As metas não carregaram.": "The goals did not load.",
    "Não consegui guardar a meta.": "Could not save the goal.",
    "Desafios": "Challenges",
    "Um filme de cada década, desde {a}.":
      "One film from each decade, since {a}.",
    "{c} de {d} décadas com pelo menos um filme visto.":
      "{c} of {d} decades with at least one film watched.",
    "{n} dos teus filmes vistos não têm ano guardado, por isso não contam para nenhuma década.":
      "{n} of your watched films have no year stored, so they count for no decade.",
    // --- Metas: alvo invalido ---
    "alvo invalido": "invalid goal",
    // --- Cartao de partilha (imagem do ano) ---
    "O teu ano": "Your year",
    "títulos marcados como vistos": "titles marked as watched",
    "dias com atividade": "days with activity",
    "mais ativo em": "busiest in",
    "Cartão do teu ano": "Your year card",
    "A desenhar…": "Drawing…",
    "Descarregado": "Downloaded",
    "Não consegui desenhar": "Could not draw it",
    "Não consegui gerar a imagem. Uma das imagens não deixou o desenho ser exportado.":
      "Could not generate the image. One of the images would not let the drawing be exported.",
    "Partilhar": "Share",
    "Uma imagem com o teu ano. Sai para o teu computador como um ficheiro, e usa a cor que escolheste nas definições.":
      "An image of your year. It is saved to your computer as a file, and uses the colour you picked in settings.",
    // --- Timeline da biblioteca ---
    "Ver por data": "View by date",
    "Ver em grelha": "View as grid",
    "Sem data de visionamento": "No viewing date",
    "{n} dos teus títulos vistos não têm data de visionamento: foram marcados antes de a app a guardar. Ficam no fim, sem mês.":
      "{n} of your watched titles have no viewing date: they were marked before the app started recording one. They stay at the end, with no month.",
    "{n} com a data em que os marcaste como vistos.":
      "{n} with the date you marked them as watched.",
    // --- Barra de baixo no telefone ---
    "Mais": "More",
    "Navegação": "Navigation",
    "Comparar notas": "Compare ratings",
    "Pessoas": "People",
    "Pesquisa": "Search",
    // --- Onboarding ---
    "Primeiros passos": "First steps",
    "Passos": "Steps",
    "Importar": "Import",
    "Cor": "Colour",
    "Pronto": "Done",
    "Agora não": "Not now",
    "Ver a minha biblioteca": "See my library",
    "Traz os teus títulos de outra app, ou começa do zero — podes fazer isto mais tarde nas Definições.":
      "Bring your titles from another app, or start from scratch — you can do this later in Settings.",
    "Nenhuma conta está ligada. A escrever o teu username do Letterboxd é o caminho mais rápido; nas Definições podes ligar o MyAnimeList e o AniList.":
      "No account is linked. Typing your Letterboxd username is the fastest way; in Settings you can link MyAnimeList and AniList.",
    "Só entram ficheiros exportados da MEIDA — o formato do Letterboxd tem de ser ligado pelo username, acima.":
      "Only files exported from MEIDA work — for Letterboxd, use the username above.",
    "o teu username": "your username",
    "Ficheiro (JSON ou CSV exportado da MEIDA)":
      "File (JSON or CSV exported from MEIDA)",
    "Importar de {fonte}": "Import from {fonte}",
    "Importados {n} títulos do Letterboxd.":
      "Imported {n} titles from Letterboxd.",
    "Importados {n} títulos do ficheiro.": "Imported {n} titles from the file.",
    "Importados {n} títulos.": "Imported {n} titles.",
    "Não foi possível importar do Letterboxd.":
      "Could not import from Letterboxd.",
    "Não foi possível importar o ficheiro.": "Could not import the file.",
    "Escolhe até {n} gêneros. Vamos pôr títulos desse género em primeiro lugar na tua página inicial.":
      "Pick up to {n} genres. We'll put titles in those genres first on your home page.",
    "Podes mudar isto depois nas Definições.":
      "You can change this later in Settings.",
    "Escolhe a cor da app. Podes mudá-la quando quiseres.":
      "Choose the app colour. You can change it whenever you like.",
    "A tua biblioteca tem {n} títulos.": "Your library has {n} titles.",
    "Pronto! A tua biblioteca está vazia — começa por guardar alguma coisa, ou procura no catálogo.":
      "Done! Your library is empty — start by saving something, or browse the catalogue.",
    "Vais ver {g} em primeiro na página inicial.":
      "You'll see {g} first on the home page.",
    "Mais tarde podes importar, ligar contas e mudar tudo isto nas Definições.":
      "Later you can import, link accounts and change all of this in Settings.",
    // --- Home: linha dos generos ---
    "Porque escolheste estes": "Because you chose these",
    // --- titulos das rows do catalogo (vêm do servidor; traduzem-se no cliente) ---
    "Em tendência": "Trending",
    "Filmes populares": "Popular movies",
    "Top 10 da semana": "Top 10 this week",
    "Séries populares": "Popular TV shows",
    "Filmes mais bem avaliados": "Top rated movies",
    "Mais bem avaliados": "Top rated",
    "Mais bem avaliadas": "Top rated",
    "Agora nos cinemas": "Now in theaters",
    "A passar agora": "Airing now",
    "Anime popular": "Popular anime",
    "Anime mais bem avaliado": "Top rated anime",
    "Esta epoca": "This season",
    "Filmes de anime": "Anime movies",

    // --- Seguranca: torrents e proxy (2026-10-16) ---
    "infoHash invalido": "invalid infoHash",
    "Este torrent nao foi encontrado nesta pesquisa. Procura-o outra vez.": "This torrent was not found in that search. Look for it again.",
    "Não foi possível parar a descarga: {erro}": "Couldn't stop the download: {erro}",

    // --- Limite de pedidos no login/registo (2026-10-16) ---
    "Muitos pedidos. Tenta de novo mais tarde.": "Too many requests. Try again later.",
    "Muitas tentativas falhadas para esta conta. Tenta de novo mais tarde.": "Too many failed attempts for this account. Try again later.",

    // --- Assinatura do proxy (2026-10-16) ---
    "proxy requer assinatura valida": "proxy requires a valid signature",

    // --- Contraste do texto de destaque (2026-10-16) ---
    "A cor de destaque escolhida tem pouco contraste sobre o fundo ({ratio}:1). O texto em destaque pode ser dificil de ler — escolha uma cor mais clara.": "The accent color you chose has low contrast against the background ({ratio}:1). Highlighted text may be hard to read — choose a lighter color.",

    // --- Assinatura de legendas externas (2026-10-16) ---
    "legendas requerem assinatura valida": "subtitles require a valid signature",
    "legenda excede o limite de 2 MB": "subtitle exceeds the 2 MB limit",

    // --- Validacao de registo/login (2026-10-16) ---
    "Utilizador tem de ter 3-20 caracteres (letras, numeros e sublinhado).": "Username must be 3-20 characters (letters, numbers and underscore).",
    "Password tem de ter 8-72 caracteres.": "Password must be 8-72 characters.",

    // --- Avatar do utilizador (2026-10-16) ---
    "Sem avatar.": "No avatar.",

    // --- Watch Party (2026-10-16) ---
    "Codigo de sala invalido (6-12 A-Z0-9).": "Invalid room code (6-12 A-Z0-9).",
    "host": "host",

    // --- Watch Party (2026-10-16) ---
    "Login necessario.": "Login required.",
    "Evento nao permitido.": "Event not permitted.",
    "Payload demasiado grande (max 2 KB).": "Payload too large (max 2 KB).",
    "Sala nao encontrada.": "Room not found.",
    "Limite de salas atingido. Tenta mais tarde.": "Room limit reached. Try again later.",
    "Limite de salas por IP atingido.": "Room limit per IP reached.",
    "Sala cheia (maximo 20 membros).": "Room full (max 20 members).",
    "Esconder": "Hide",
    "Mostrar": "Show",
    "Português": "Portuguese",
    "Inglês": "English",
    "momento": "timestamp",
    "Comentar": "Comment",
    // --- activity feed (Feed.jsx / UserProfile.jsx / FeedSection.jsx) ---
    "Atividade": "Activity",
    "A tua rede": "Your circle",
    "A atividade recente de quem segues.": "Recent activity from the people you follow.",
    "Descobrir pessoas": "Discover people",
    "A carregar a atividade": "Loading activity",
    "Não foi possível carregar a atividade: {erro}":
      "Couldn't load activity: {erro}",
    "Sem título": "Untitled",
    "Alguém": "Someone",
    "{user} viu o filme {title}": "{user} watched the movie {title}",
    "{user} viu a série {title}": "{user} watched the series {title}",
    "{user} viu {title}": "{user} watched {title}",
    "{user} viu o episódio {ep} da temporada {season} de {title}":
      "{user} watched season {season}, episode {ep} of {title}",
    "{user} viu o episódio {ep} de {title}":
      "{user} watched episode {ep} of {title}",
    "Ainda não há atividade.": "No activity yet.",
    "Ainda não há atividade. Marca um episódio ou um filme como visto e aparece aqui.":
      "No activity yet. Mark an episode or a movie as watched and it will show up here.",
    "Ainda não há atividade por aqui.": "No activity around here yet.",
    "Segue pessoas para veres o que andam a ver.":
      "Follow people to see what they're watching.",
    "Feed": "Feed",
    "O que andam a fazer": "What everyone's up to",
    "O que as pessoas que segues viram, avaliaram e comentaram.":
      "What the people you follow watched, rated and commented on.",
    "A carregar o feed": "Loading the feed",
    "Não foi possível carregar o feed: {erro}":
      "Couldn't load the feed: {erro}",
    "Ainda não há atividade de quem segues.":
      "No activity from the people you follow yet.",
    "Segue pessoas para veres o que andam a ver, avaliar e comentar.":
      "Follow people to see what they watch, rate and comment on.",
    "Entra para ver o que as pessoas que segues andam a ver.":
      "Sign in to see what the people you follow are up to.",
    "{user} deu {score}/100 a {title}": "{user} rated {title} {score}/100",
    "{user} comentou {title}": "{user} commented on {title}",
    "{user} comentou o episódio {ep} da temporada {season} de {title}":
      "{user} commented on season {season}, episode {ep} of {title}",
    "{user} comentou o episódio {ep} de {title}":
      "{user} commented on episode {ep} of {title}",
    "Título desconhecido": "Unknown title",
    // --- release calendar (Calendar.jsx, Header.jsx, menu) ---
    "Calendário": "Calendar",
    "A tua semana": "Your week",
    "As próximas estreias das séries e animes que vês ou tens na lista.":
      "Upcoming episodes of the shows and anime you watch or have on your list.",
    "Entra para ver o calendário das tuas séries e animes.":
      "Sign in to see the calendar for your shows and anime.",
    "A carregar o calendário": "Loading the calendar",
    "Não foi possível carregar o calendário: {erro}":
      "Couldn't load the calendar: {erro}",
    "Ainda não há estreias para as tuas séries e animes.":
      "No upcoming episodes for your shows and anime yet.",
    "Junta séries ou animes à lista para os veres aqui.":
      "Add shows or anime to your list to see them here.",
    "Não há episódios nesta semana.": "No episodes this week.",
    "Ver a próxima semana": "See next week",
    "Hoje": "Today",
    "Amanhã": "Tomorrow",
    "Em {n} dias": "In {n} days",
    "Já saiu": "Already out",
    "Esta semana": "This week",
    "Semana de {a} a {b}": "Week of {a} to {b}",
    "Semana anterior": "Previous week",
    "Semana seguinte": "Next week",
    "Atualizar": "Refresh",
    "A atualizar...": "Refreshing...",
    "A mostrar dados guardados; não foi possível atualizar.":
      "Showing saved data; couldn't refresh.",
    "Romaji": "Romaji",
    "Igual à interface": "Same as the interface",

    // --- plurais com 1 (frases que antes diziam "1 títulos") ---
    "1 seguidor": "1 follower",
    "({n} título analisado)": "({n} title analysed)",
    "1 legenda": "1 subtitle",
    "Fonte: {fonte} · {audio} · 1 legenda (liga/desliga no player)":
      "Source: {fonte} · {audio} · 1 subtitle (toggle in the player)",
    "Notas entre {a} e {b}, em 1 título.": "Ratings between {a} and {b}, in 1 title.",
    "Vem do histórico por episódio. A duração está medida em {n} de {total} episódios.":
      "This comes from episode history. Duration is measured for {n} of {total} episodes.",
    "Vem do histórico por episódio. A duração está medida em {n} de {total} episódio.":
      "This comes from episode history. Duration is measured for {n} of {total} episode.",
    "A duração só está medida em {n} de {total} episódio.":
      "Length is only measured for {n} of {total} episode.",
    "1 dos teus títulos não tem ano, por isso não entra aqui.":
      "1 of your titles has no year, so it does not count here.",
    "1 mexida pela tua hora local. Conta a última vez que tocaste num título.":
      "1 action at your local time. It counts the last time you touched a title.",
    "1 dos teus títulos vistos não tem data de visionamento: foi marcado antes de a app a guardar. Fica no fim, sem mês.":
      "1 of your watched titles has no watch date: it was marked before the app saved it. It stays at the end, with no month.",
    "1 dos teus filmes vistos não tem ano guardado, por isso não conta para nenhuma década.":
      "1 of your watched films has no saved year, so it does not count for any decade.",
    "Marcaste {n} de 1 filme como visto em {ano}.":
      "You marked {n} of 1 film as watched in {ano}.",
    "Importado 1 título do Letterboxd.": "Imported 1 title from Letterboxd.",
    "Importado 1 título do ficheiro.": "Imported 1 title from the file.",
    "Importado 1 título.": "Imported 1 title.",
    "A tua biblioteca tem 1 título.": "Your library has 1 title.",
    "Importado 1 filme visto.": "Imported 1 watched film.",
    "Importado 1 da watchlist.": "Imported 1 from the watchlist.",
    "Importado 1 filme visto + {w} da watchlist.":
      "Imported 1 watched film + {w} from the watchlist.",
    "Importado 1 anime para a tua lista.": "Imported 1 anime to your list.",
    "Importação: {titulos} e {entradas} do diário.":
      "Import: {titulos} and {entradas} from the diary.",
    "1 título": "1 title",
    "{n} títulos": "{n} titles",
    "visto": "watched",
    "abandonado": "abandoned",
    "1 entrada": "1 entry",
    "{n} entradas": "{n} entries",
    "Página {p} de {n} · 1 título": "Page {p} of {n} · 1 title",
    "1 com a data em que o marcaste como visto.":
      "1 with the date you marked it as watched.",
    "Falta {n}.": "{n} to go.",
    "{n} de {a}. Falta {f}.": "{n} of {a}. {f} to go.",
    // --- player improvements: skip 10 s, settings, sleep timer ---
    "Definições do leitor": "Player settings",
    "Retroceder 10 segundos": "Rewind 10 seconds",
    "Retroceder {n} segundos": "Rewind {n} seconds",
    "Avançar {n} segundos": "Skip forward {n} seconds",
    "Intervalo dos saltos": "Seek interval",
    "Recapitulação": "Recap",
    "Saltar recapitulação": "Skip recap",
    "Início marcado em {tempo}. Avança até ao fim e marca-o.": "Start marked at {tempo}. Jump ahead and mark the end.",
    "Marca o início e o fim no vídeo.": "Mark the start and end in the video.",
    "Marcar início aqui": "Mark start here",
    "Marcar fim aqui": "Mark end here",
    "Apagar intervalo": "Remove interval",
    "Avançar 10 segundos": "Forward 10 seconds",
    "Encaixe": "Fit",
    "Original": "Original",
    "Preencher": "Fill",
    "Esticar": "Stretch",
    "Brilho": "Brightness",
    "Temporizador de sono": "Sleep timer",
    "Desligado": "Off",
    "Falta {t}": "{t} left",
    "{n} min": "{n} min",
    "1 h": "1 h",
    // --- player improvements: mini player, library, next episode ---
    "Mini-player": "Mini player",
    "Abrir na ficha": "Open details",
    "Próximo episódio em {n} s": "Next episode in {n} s",
    "Ver agora": "Play now",
    "Tentar de novo": "Try again",
    "Ainda estás a ver?": "Still watching?",
    "Continuar a ver": "Keep watching",
    "Parar": "Stop",
    // --- anime details: voice cast and technical crew ---
    "Elenco de vozes e equipa técnica": "Voice cast and technical crew",
    "Elenco de vozes": "Voice cast",
    "Equipa técnica": "Technical crew",
    "Realizadores": "Directors",
    "Estúdios": "Studios",
    "Outros créditos": "Other credits",
    "Voz: {nome}": "Voice: {nome}",
    // --- person page (TMDB/AniList) and movie/series credits ---
    "Elenco": "Cast",
    "Elenco e equipa técnica": "Cast and technical crew",
    "Criadores": "Creators",
    "Argumentistas": "Writers",
    "Ver toda a equipa": "Show full crew",
    "Ver menos": "Show less",
    "Tipo": "Type",
    "Papel": "Role",
    "Ver mais": "Show more",
    "Não consegui carregar mais filmografia.": "Could not load more filmography.",
    "Voltar a {titulo}": "Back to {titulo}",
    "A carregar a pessoa": "Loading person",
    "Nascimento": "Born",
    "Local de nascimento": "Place of birth",
    "Biografia": "Biography",
    "Sem biografia.": "No biography.",
    "Filmografia": "Filmography",
    "Sem filmografia.": "No filmography.",
    "Pessoa nao encontrada.": "Person not found.",
    "source tem de ser tmdb ou anilist": "source must be tmdb or anilist",
    "id invalido": "invalid id",
    // --- command palette (Ctrl/Cmd+K), score filter and profile ---
    "Paleta de comandos": "Command palette",
    "Abrir a paleta de comandos": "Open the command palette",
    "Paleta de comandos (Ctrl+K)": "Command palette (Ctrl+K)",
    "Pesquisar títulos ou páginas…": "Search titles or pages…",
    "Páginas": "Pages",
    "A pesquisar…": "Searching…",
    "Ver todos os resultados para \"{q}\"": "See all results for \"{q}\"",
    "Nenhuma página encontrada.": "No page found.",
    "navegar": "navigate",
    "abrir": "open",
    "fechar": "close",
    "Comandos": "Commands",
    "Ver o meu perfil": "View my profile",
    "Nota mínima": "Minimum score",
    "Qualquer nota": "Any score",
    "{n} ou mais": "{n} or more",
    "Ctrl K": "Ctrl K",
    "Esc": "Esc",
    "Enter": "Enter",
    // --- nota nos cartões, atalho "o" da Library e metas por watched_at ---
    "Marcar visto e dar nota": "Mark watched and rate",
    "Nota (1 a 100):": "Score (1 to 100):",
    "Deixa em branco para marcar só como visto.": "Leave empty to only mark as watched.",
    "Nota tem de ser um número de 1 a 100.": "Score must be a number from 1 to 100.",
    "Dica: passa o rato ou foca um título e carrega em «o» para marcar visto e dar nota.":
      "Tip: hover or focus a title and press “o” to mark it watched and rate it.",
    "Podias gostar": "You might like",
    // --- «Escolher para os dois» e compatibilidade de gosto (2026-12-30) ---
    "Compatibilidade de gosto": "Taste compatibility",
    "Ainda não há títulos com nota dos dois lados.": "You have not both rated any titles yet.",
    "Ainda não têm títulos vistos em comum.": "You have no titles watched in common yet.",
    "Com base em 1 título que os dois viram e avaliaram.": "Based on 1 title you both watched and rated.",
    "Com base em {n} títulos que os dois viram e avaliaram.": "Based on {n} titles you both watched and rated.",
    "{n} títulos vistos pelos dois, sem nota dos dois lados.": "{n} titles watched by both, with no score from both.",
    "Maiores divergências": "Biggest differences",
    "Tu: {a} · {nome}: {b}": "You: {a} · {nome}: {b}",
    "Tirar da lista": "Remove from list",
    "Guardado na lista dos dois.": "Saved to your shared list.",
    "Escolher para os dois": "Pick for both",
    "Entra na tua conta para escolher o que ver com outra pessoa.": "Sign in to pick what to watch with someone else.",
    "O que os dois querem ver, num só sítio.": "What you both want to watch, in one place.",
    "Ver perfil": "View profile",
    "Watchlist em comum": "Shared watchlist",
    "Ainda não há títulos na watchlist dos dois.": "No titles are on both watchlists yet.",
    "1 título que os dois querem ver.": "1 title you both want to watch.",
    "{n} títulos que os dois querem ver.": "{n} titles you both want to watch.",
    "🎲 Escolher outra": "🎲 Pick another",
    "🎲 Escolher para os dois": "🎲 Pick for both",
    "A escolha para os dois": "The pick for both",
    "Guardar na lista dos dois": "Save to shared list",
    "Lista dos dois": "Shared list",
    "Ainda não há nada guardado. Escolhe um título e guarda-o aqui.": "Nothing saved yet. Pick a title and save it here.",
    "A lista dos dois está vazia.": "Your shared list is empty.",
    "{n}% em comum": "{n}% in common",
    // --- apple-design-skill external review (2026-12-31) ---
    "Voltar ao catálogo": "Back to catalog",
    "Explorar catálogo": "Browse catalog",
    "Ler mais": "Read more",
    "Ler menos": "Read less",
    "Pausar destaques": "Pause featured",
    "Retomar destaques": "Resume featured",
    "Destaque {n}": "Featured {n}",
    "Filtrar por tipo": "Filter by type",
    "Listas": "Lists",
    "Género": "Genre",
    "Descendente": "Descending",
    "Ascendente": "Ascending",
    "Abrir lista {nome}": "Open list {nome}",
    "Regras visuais, componentes da app e verificações para alterações à interface.":
      "Visual rules, app components, and checks for interface changes.",
    "Regras visuais": "Visual rules",
    "Capas de catálogo com pouco texto": "Keep catalog artwork clear",
    "Nas capas do catálogo, revela o título ao passar o rato ou com o foco do teclado. Em «Continua a ver», mantém o título e o progresso visíveis.":
      "Reveal catalog card titles on hover or keyboard focus. Keep titles and progress visible in Continue Watching.",
    "Controlos essenciais no leitor": "Keep essential player controls visible",
    "Mantém a reprodução, o progresso e as legendas acessíveis. Agrupa as restantes opções nas definições e ajusta a barra à largura do vídeo.":
      "Keep playback, progress, and subtitles within reach. Group the remaining options in settings and adapt the controls to the video width.",
    "As cores partilhadas são definidas em `:root`.": "Shared colors are defined in `:root`.",
    "Alguns ecrãs ainda repetem a marcação dos estados de erro e vazio.":
      "Some screens still duplicate the markup for error and empty states.",
    "Reutiliza a escala de espaçamento e os raios de pílula, cartão, modal e campo.":
      "Reuse the spacing scale and the pill, card, modal, and field radii.",
    "Verificações de interface": "Interface checks",
    "Reutiliza as cores, o espaçamento e os raios de `:root`.": "Reuse the colors, spacing, and radii from `:root`.",
    "Verifica se os controlos e os menus cabem num ecrã pequeno.": "Check that controls and menus fit on a small screen.",
    "Percorre a interface com Tab e confirma que o foco está sempre visível.": "Tab through the interface and check that focus is always visible.",
    "Confirma o comportamento com `prefers-reduced-motion`.": "Check the interface with `prefers-reduced-motion` enabled.",
    "Uma ação principal por ecrã": "One primary action per screen",
    "Cada ecrã tem um botão principal; as restantes ações ficam secundárias ou no menu.":
      "Each screen has one primary button; other actions are secondary or in the menu.",
    "A primeira fila vê-se sem scroll": "The first row is visible without scrolling",
    "O hero ocupa cerca de 80% do ecrã para a primeira fila espreitar por baixo.":
      "The hero takes about 80% of the screen so the first row peeks out below.",
    "Exemplos da app": "App examples",
    "Exemplos reais das classes que mais se veem na app: hero, fila, cartão e navegação.":
      "Real examples of the classes seen most in the app: hero, row, card and navigation.",
    "Título de exemplo": "Example title",
    "Uma sinopse curta de exemplo para mostrar o bloco do hero.":
      "A short example synopsis to show the hero block.",
    "O título do cartão aparece no hover ou com foco do teclado.":
      "The card title appears on hover or keyboard focus.",
    "Os nomes seguem a intensidade: `--text-secondary` é 80% e `--text-muted` é 60%.":
      "Names follow brightness: `--text-secondary` is 80% and `--text-muted` is 60%.",
  },
};

/**
 * Os textos que dependem de numeros. Ficam aqui e nao espalhados pelos
 * componentes para o plural ser resolvido num sitio so (e para o ingles ter o
 * "1 title" vs "2 titles" certo, que o portugues nao tem).
 *
 * `{n}` e' substituido pelo valor. O `plural` e' a forma de ingles: 1 usa a
 * primeira, o resto a segunda.
 */
export const PLURAIS = {
  pt: {
    titulos: (n) => (n === 1 ? "1 título" : `${n} títulos`),
    dias: (n) => (n === 1 ? "1 dia" : `${n} dias`),
    horas: (n) => (n === 1 ? "1 hora" : `${n} horas`),
    horasMin: (h, m) => `${h} h ${m} min`,
  },
    en: {
    titulos: (n) => (n === 1 ? "1 title" : `${n} titles`),
    dias: (n) => (n === 1 ? "1 day" : `${n} days`),
    horas: (n) => (n === 1 ? "1 hour" : `${n} hours`),
    horasMin: (h, m) => (h && m ? `${h} h ${m} min` : h ? `${h} h` : `${m} min`),
  },
};

/**
 * Regista o dicionario ingles em runtime.
 *
 * Na build o bloco `en` literal sai do bundle principal e vive num chunk
 * proprio (`virtual:dicionario-ingles.js`), pedido so' quando o idioma e'
 * ingles. O `main.jsx` chama esta funcao antes de montar o React. Em Node
 * (testes) o objeto ja' traz o ingles completo e esta funcao nao e' precisa.
 */
export function registarDicionarioIngles(dicionario) {
  DICIONARIO.en = dicionario && typeof dicionario === "object" ? dicionario : {};
}
