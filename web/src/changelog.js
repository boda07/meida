// Novidades por versao, em linguagem simples (sem termos tecnicos). Mostradas no
// "o que mudou" depois de o utilizador atualizar a app. Mais recente em cima.
//
// O changelog tambem tem versao em ingles (`en`). Quem so' fala ingles ve a sua
// versao; quem nao encontra a sua ve o portugues (a lingua original).
export const CHANGELOG = [
  {
    version: "2.0.9",
    items: [
      "A app abre com mais fiabilidade: espera pelo servidor local na porta certa e, se ele não responder em 30 segundos, mostra um aviso com «Tentar novamente» em vez de um ecrã preto.",
      "Na ficha podes escrever a nota (1 a 100) e carregar em «Guardar». O botão principal abre logo o episódio guardado, mesmo de outra temporada, e diz «Reproduzir episódio N» quando é outro episódio. Nos filmes, o botão de visto passa a «Registar sessão no diário».",
      "O menu de definições do leitor junta as legendas e a lista de fontes. Os painéis sobem para ficarem visíveis, e a barra de navegação esconde-se enquanto um menu do leitor está aberto.",
      "Em «Continua a ver», os cartões usam imagens horizontais e um fundo desfocado quando a imagem não enche o cartão. Episódios sem imagem mostram só o número.",
      "A Biblioteca ganha título e filtros recolhíveis também no computador, com um resumo dos filtros ativos. A ordenação fica desligada na cronologia e «Limpar watchlist» fica dentro de «Gerir watchlist».",
      "A pesquisa mostra primeiro o «Título exato» e tem um botão «Limpar» quando não há resultados. As pesquisas recentes ficam separadas por conta.",
      "«Escolhe algo para mim» tem o botão no topo, mostra os cinco géneros mais populares (com «Mais géneros» e filtro) e, no resultado, o ano, a duração e «Ver detalhes». Numa categoria, escolher géneros só muda os resultados depois de «Aplicar».",
      "O perfil mostra os seguidores e quem segues no cabeçalho, com número certo no singular. A página de pessoas mostra quem segues enquanto não pesquisas.",
      "O MEIDA Wrapped mostra os géneros no idioma certo, sem duplicar «Ação» e «Action», e deixa saltar para o ano anterior com atividade quando um ano está vazio. O cartão usa «1 filme» e «1 episódio» quando é um só.",
      "As Definições guardam a aba no endereço e, no computador, mostram as abas numa barra lateral. Há uma pré-visualização do tamanho dos cartazes; mais textos ficam traduzidos e o diagnóstico técnico fica escondido em «Diagnóstico».",
      "O Histórico e as Estatísticas dizem «Sem duração registada» em vez de «—», e «Tempo por mês» só aparece quando há duração. A cronologia usa meses no idioma da interface.",
      "Mais textos e nomes de botões ficam traduzidos: sino, contagem do Watch Party, comparação de notas, listas, conquistas, gráfico de atividade e diário. A paleta de comandos prende o foco do teclado, e os menus de conta e Watch Party fecham com Esc.",
      "A navegação entre páginas começa no topo, e voltar atrás mantém a posição. Ao mudar de conta, o cabeçalho e a pesquisa reiniciam; ao sair, a app volta à página inicial.",
      "O Watch Party só envia comandos depois de entrar na sala e volta a pedir o estado a quem criou a sala quando a ligação cai.",
    ],
    items_en: [
      "The app starts more reliably: it waits for the local server on the right port and, if it does not answer within 30 seconds, shows a notice with «Try again» instead of a black screen.",
      "On the title page you can type the rating (1 to 100) and press «Save». The main button opens the saved episode straight away, even from another season, and says «Play episode N» when it is a different episode. On films, the watched button is now «Log in diary».",
      "The player settings menu now brings subtitles and the source list together. Panels scroll into view, and the navigation bar hides while a player menu is open.",
      "In «Continue watching», cards use landscape images and a blurred background when the image does not fill the card. Episodes without an image show only the number.",
      "The Library has a title and collapsible filters on desktop too, with a summary of active filters. Sorting is disabled in the timeline and «Clear watchlist» is now inside «Manage watchlist».",
      "Search shows an «Exact title» group first and has a «Clear» button when there are no results. Recent searches are kept separate for each account.",
      "«Pick something for me» has the button at the top, shows the five most popular genres first (with «More genres» and a filter) and, in the result, the year, runtime and «View details». In a category, choosing genres only changes results after «Apply».",
      "Profiles show followers and following in the header, with the right singular label. The people page shows who you follow while you are not searching.",
      "MEIDA Wrapped shows genres in the right language, without duplicating «Ação» and «Action», and lets you jump to the previous year with activity when a year is empty. The card uses «1 film» and «1 episode» for a single item.",
      "Settings keep the tab in the address and, on desktop, show tabs in a side bar. There is a preview of the poster size; more text is translated and technical diagnostics are hidden under «Diagnostics».",
      "History and Stats say «No duration recorded» instead of «—», and «Time per month» only appears when there is duration. The timeline uses months in the interface language.",
      "More text and button names are translated: bell, Watch Party count, rating comparison, lists, achievements, activity chart and diary. The command palette keeps keyboard focus inside, and account and Watch Party menus close with Esc.",
      "Moving between pages starts at the top, and going back keeps your position. When the account changes, the header and search reset; signing out takes you back to the home page.",
      "Watch Party only sends commands after you join the room and asks the room creator for the current state again when the connection drops.",
    ],
  },
  {
    version: "2.0.8",
    items: [
      "A navegação, os menus e o leitor têm um novo visual translúcido. No telemóvel, as abas da biblioteca ocupam duas filas.",
      "Podes escolher o intervalo dos saltos e definir que parte da recapitulação queres saltar.",
      "A app lembra a posição e o tamanho da janela e instala as atualizações quando fechas.",
      "Melhorámos as capas no diário, o gráfico de atividade, os destaques e o MEIDA Wrapped.",
    ],
    items_en: [
      "Navigation, menus and the player have a new translucent look. On phones, the library tabs fit into two rows.",
      "Choose the skip interval and set which part of the recap you want to skip.",
      "The app remembers its window position and size and installs updates when you close it.",
      "We improved diary covers, the activity chart, featured titles and MEIDA Wrapped.",
    ],
  },
  {
    version: "2.0.7",
    items: [
      "O MEIDA Wrapped fica visível na página inicial até 7 de janeiro. Em janeiro abre no ano que acabou.",
    ],
    items_en: [
      "MEIDA Wrapped stays on the home page until 7 January. In January it opens on the year that just ended.",
    ],
  },
  {
    version: "2.0.6",
    items: [
      "Corrigido: ao atualizar a app, as chaves e definições do servidor deixam de se perder. Ficam guardadas numa pasta do utilizador e são copiadas automaticamente na primeira atualização.",
    ],
    items_en: [
      "Fixed: updating the app no longer loses server keys and settings. They are kept in a user folder and copied automatically on the first update.",
    ],
  },
  {
    version: "2.0.5",
    items: [
      "O MEIDA Wrapped mostra o teu ano e permite guardar um cartão para partilhar.",
      "As fichas têm um novo visual e uma fila horizontal de episódios. O botão Continuar mostra quanto tempo falta quando há progresso guardado.",
      "O perfil e as estatísticas foram redesenhados. O tempo visto aparece no topo.",
      "O menu Mais está mais curto e o ecrã inteiro voltou a ter botão próprio. A atividade social está na página Feed.",
    ],
    items_en: [
      "MEIDA Wrapped recaps your year and lets you save a card to share.",
      "Title pages have a new look and a horizontal episode row. Continue shows the time left when progress is saved.",
      "Profiles and statistics have a new layout, with time watched at the top.",
      "The More menu is shorter and fullscreen has its own button again. Social activity is on the Feed page.",
    ],
  },
  {
    version: "2.0.4",
    items: [
      "A página inicial tem um Top 10, cartões horizontais e pré-visualizações no computador. As capas carregam sem deslocar o conteúdo.",
      "Os episódios mostram imagem, duração, sinopse e progresso quando disponíveis. Podes retomar diretamente de «Continua a ver» ou da ficha.",
      "A pesquisa mostra resultados enquanto escreves, guarda as pesquisas recentes e abre com a tecla /.",
      "O leitor nativo tem controlos maiores no telemóvel e mostra o tempo ao percorrer a barra. Se uma fonte falhar, podes tentar novamente ou mudar de fonte e continuar do mesmo ponto.",
    ],
    items_en: [
      "The home page has a Top 10, horizontal cards, and desktop previews. Artwork loads without shifting the layout.",
      "Episodes show artwork, duration, a synopsis, and progress when available. Resume directly from Continue Watching or the title page.",
      "Search shows results as you type, remembers recent searches, and opens with the / key.",
      "The native player has larger controls on phones and shows the timestamp as you scrub. If a source fails, retry or switch sources and continue from the same point.",
    ],
  },
  {
    version: "2.0.3",
    items: [
      "Melhorado: os controlos do leitor nativo estão mais claros. A barra de progresso, o botão de reprodução, o volume, os menus e os botões de saltar a abertura ou o fim ficaram mais fáceis de ver e de usar.",
      "Corrigido: atualizámos bibliotecas usadas pelo servidor e pelas ferramentas do projeto para corrigir falhas de segurança.",
    ],
    items_en: [
      "Improved: the native player controls are clearer. The progress bar, play button, volume, menus and skip intro or credits buttons are easier to see and use.",
      "Fixed: we updated libraries used by the server and project tools to fix security issues.",
    ],
  },
  {
    version: "2.0.2",
    items: [
      "Corrigido: as verificações automáticas da app voltaram a correr como deve ser, para os próximos testes e versões serem validados sem falhas falsas.",
    ],
    items_en: [
      "Fixed: the app's automatic checks run properly again, so future tests and releases are validated without false failures.",
    ],
  },
  {
    version: "2.0.1",
    items: [
      "Melhorado: as capas na página inicial estão mais limpas. O título e o texto aparecem só quando passas o rato por cima ou usas o teclado.",
      "Melhorado: o destaque da página inicial ocupa cerca de 80% do ecrã, por isso a primeira fila de títulos já aparece por baixo. O título, a sinopse e os botões ficam juntos.",
      "Melhorado: o destaque mostra o logotipo do título, quando existe, e só usa os melhores títulos (nota 7 ou mais).",
      "Mudado: no computador, os atalhos Feed, Calendário e Escolhe algo para mim passaram para o menu «Mais». Na página inicial já não aparecem os botões de voltar e avançar.",
      "Mudado: as novidades e o ecrã inteiro passaram para o menu do perfil.",
      "Melhorado: o guia visual tem regras e exemplos da app, e os nomes das cores de texto ficaram mais claros.",
    ],
    items_en: [
      "Improved: covers on the home page are cleaner. The title and text appear only when you hover over them or use the keyboard.",
      "Improved: the home highlight takes about 80% of the screen, so the first row of titles peeks out below. The title, synopsis and buttons stay together.",
      "Improved: the highlight shows the title logo when available, and only uses the best titles (rating 7 or higher).",
      "Changed: on desktop, the Feed, Calendar and Choose something for me shortcuts moved to the «More» menu. The back and forward buttons no longer appear on the home page.",
      "Changed: what's new and full screen moved to the profile menu.",
      "Improved: the style guide has rules and examples from the app, and the names of the text colours are clearer.",
    ],
  },
  {
    version: "2.0.0",
    items: [
      "Novo: a compatibilidade de gosto aparece no teu perfil e na lista de pessoas. Mostra a percentagem e os filmes, séries e anime em que as vossas notas mais diferem.",
      "Novo: «Escolher para os dois» junta os títulos que os dois querem ver numa lista partilhada. Os dois podem acrescentar e tirar títulos; só quem criou a lista pode mudar o nome ou apagá-la.",
      "Melhorado: no perfil, os seguidores e as pessoas que segues abrem numa janela sem saíres da página. O gráfico por meses e a divisão por estado só te aparecem a ti.",
      "Melhorado: a app está mais fácil de usar no telemóvel e com teclado. No ecrã táctil, os botões e campos têm pelo menos 44px; há um só contorno de foco, e os campos e botões têm o mesmo aspeto em todas as páginas.",
      "Melhorado: as janelas prendem o foco do teclado e fecham com Esc, e as abas das Definições ficam numa só linha.",
      "Melhorado: a pesquisa tem um campo visível e editável, e os filtros mostram o que está escolhido. Quando a biblioteca está vazia, aparece uma ligação para o catálogo em vez de filtros que não fazem nada.",
      "Melhorado: na ficha, «Reproduzir» leva-te logo ao leitor e as sinopses longas abrem com «Ler mais». No destaque da página inicial podes pausar o slideshow, e o ecrã de entrada está mais limpo.",
    ],
    items_en: [
      "New: taste compatibility appears on your profile and in the people list. It shows the percentage and the films, series and anime where your ratings differ most.",
      "New: «Choose for two» puts the titles you both want to watch into a shared list. You both can add and remove titles; only the list creator can change its name or delete it.",
      "Improved: on your profile, followers and people you follow open in a window without leaving the page. The monthly chart and the status breakdown only appear to you.",
      "Improved: the app is easier to use on a phone and with a keyboard. On touch screens, buttons and fields are at least 44px; there is one focus outline, and fields and buttons look the same on every page.",
      "Improved: windows keep keyboard focus inside and close with Esc, and Settings tabs stay on a single line.",
      "Improved: search has a visible, editable field, and filters show what is selected. When the library is empty, a link to the catalogue appears instead of filters that do nothing.",
      "Improved: on a title page, «Play» takes you straight to the player and long synopses open with «Read more». On the home highlight you can pause the slideshow, and the sign-in screen is cleaner.",
    ],
  },
  {
    version: "1.9.9",
    items: [
      "Corrigido: no leitor nativo de filmes e séries, quando a Cinejoy não tem o título, o leitor alternativo abre logo. A app deixa de perder tempo com a VidLink, que já não dá uma fonte que toque.",
      "Corrigido: o calendário passa a mostrar séries e anime que estão em dia, mesmo quando o último episódio já foi visto ou terminado.",
      "Corrigido: a fonte VidNest de filmes e séries passa a usar o endereço novo. A verificação diária das fontes também deixa de marcar como mortas as que bloqueiam o GitHub com proteção anti-robô.",
      "Melhorado: a verificação diária dos serviços de filmes e séries passa a confirmar que o vídeo toca mesmo. Assim, uma fonte que responde mas não reproduz é detetada.",
      "Corrigido: a app ficou mais segura e estável. Foram corrigidos limites de utilização, ligações externas e registos de erros, e atualizadas bibliotecas usadas pela app.",
    ],
    items_en: [
      "Fixed: in the native film and series player, when Cinejoy does not have the title, the fallback player opens straight away. The app no longer wastes time on VidLink, which no longer gives a source that plays.",
      "Fixed: the calendar now shows series and anime that are up to date, even when the last episode was already watched or marked as finished.",
      "Fixed: the VidNest film and series source now uses the new address. The daily source check also stops marking sources as dead when GitHub is blocked by bot protection.",
      "Improved: the daily check of film and series services now confirms that the video plays. This way, a source that responds but does not play is detected.",
      "Fixed: the app is now safer and more stable. Usage limits, external links and error records were fixed, and libraries used by the app were updated.",
    ],
  },
  {
    version: "1.9.8",
    items: [
      "Corrigido: alguns filmes e séries do leitor nativo (como «The Guardians of the Galaxy Holiday Special») ficavam no ecrã preto porque o vídeo não arrancava. Já começam normalmente.",
    ],
    items_en: [
      "Fixed: some films and series in the native player (such as “The Guardians of the Galaxy Holiday Special”) were stuck on a black screen because the video would not start. They now start normally.",
    ],
  },
  {
    version: "1.9.7",
    items: [
      "Novo: a opção «Posição» no menu de legendas do leitor nativo. Podes subir ou descer as legendas e voltar ao lugar normal com «Repor».",
      "Corrigido: na página «Comparar notas», guardar uma nota atualiza logo o cartão e os botões ↑/↓ passam a usar o valor novo.",
      "Mudado: o botão de marcador «Biblioteca» saiu do canto superior direito do vídeo. A biblioteca continua disponível na ficha do título.",
    ],
    items_en: [
      "New: a “Position” option in the native player's subtitle menu. You can move subtitles up or down and reset them to the normal place with “Reset”.",
      "Fixed: on the “Compare ratings” page, saving a rating now updates the card straight away and the ↑/↓ buttons use the new value.",
      "Changed: the “Library” bookmark button is no longer in the top right corner of the video. The library is still available on the title page.",
    ],
  },
  {
    version: "1.9.6",
    items: [
      "Novo: a linha «Podias gostar» na página inicial. Quando tens pelo menos dois títulos com nota 80 ou mais, a app sugere filmes, séries e anime dos mesmos géneros que ainda não estão na tua biblioteca.",
      "Melhorado: as legendas do leitor nativo carregam só a faixa escolhida, por isso o vídeo arranca mais depressa. Se a legenda preferida falhar, a app tenta a inglesa ou desliga as legendas sem prender o vídeo.",
      "Melhorado: na Watch Party, se quem criou a sala sair ou perder a ligação, o papel de host passa para o membro mais antigo e a sala continua sincronizada. O painel marca quem é o host.",
      "Melhorado: quando a app falha, guarda um registo técnico do erro para ser corrigido, sem guardar pesquisas, nomes de utilizador nem texto que escrevas.",
      "Corrigido: a app atualiza-se sozinha para a versão nova. O build novo é ativado, a página recarrega e o cache antigo é limpo.",
      "Corrigido: as conquistas e o estado do Discord passam a seguir o idioma da interface. A paleta de comandos e a pesquisa já não deixam a app em branco com caracteres inválidos.",
      "Mudado: a paleta de comandos abre só com Ctrl+K (ou Cmd+K no Mac); o botão do cabeçalho e a entrada «Comandos» no menu do telemóvel saíram.",
    ],
    items_en: [
      "New: a “You might like” row on the home page. When you have at least two titles rated 80 or higher, the app suggests films, series and anime from the same genres that are not in your library yet.",
      "Improved: subtitles in the native player load only the selected track, so the video starts faster. If the preferred subtitle fails, the app tries English or turns subtitles off without holding up the video.",
      "Improved: in Watch Party, if the room creator leaves or loses connection, the host role goes to the longest-standing member and the room stays in sync. The panel marks who the host is.",
      "Improved: when the app fails, it keeps a technical error record so it can be fixed, without storing searches, usernames or text you type.",
      "Fixed: the app updates itself to the new version. The new build is activated, the page reloads and the old cache is cleared.",
      "Fixed: achievements and Discord status now follow the interface language. The command palette and search no longer leave the app blank with invalid characters.",
      "Changed: the command palette opens only with Ctrl+K (or Cmd+K on Mac); the header button and the “Commands” entry in the phone menu are gone.",
    ],
  },
  {
    version: "1.9.5",
    items: [
      "Novo: paleta de comandos com Ctrl+K (ou Cmd+K no Mac). Pesquisa títulos, páginas e ações e abre tudo sem largares o teclado.",
      "Novo: filtro por nota mínima na Biblioteca (60, 70, 80 ou 90). O filtro fica no link da página, por isso voltar de uma ficha mantém a mesma vista.",
      "Novo: link «Ver o meu perfil» nas definições, para veres o teu perfil como os outros o veem.",
      "Novo: os cartões mostram uma barra colorida com a tua nota.",
      "Novo: dar nota a um título marca-o logo como visto e tira-o da lista de «para ver».",
      "Novo: na Biblioteca, prime a tecla O num cartão para marcar como visto e dar nota de uma vez.",
      "Corrigido: as metas e o topo do ano contam os títulos pelo dia em que os marcaste como vistos, e não pelo dia em que lhes deste nota.",
      "Corrigido: na Watch Party, o play, a pausa e o salto de tempo do host param e continuam o vídeo de todos; só o host manda na reprodução e na mudança de episódio ou fonte. O código da sala já pode ser escrito por inteiro para entrar.",
      "Corrigido: os cartões da Biblioteca mostravam «{t}» no lugar do título.",
    ],
    items_en: [
      "New: a command palette with Ctrl+K (or Cmd+K on Mac). Search titles, pages and actions and open anything without leaving the keyboard.",
      "New: a minimum rating filter in the Library (60, 70, 80 or 90). The filter stays in the page link, so coming back from a title keeps the same view.",
      "New: a “View my profile” link in settings, so you can see your profile the way others see it.",
      "New: cards show a coloured bar with your rating.",
      "New: rating a title marks it as watched straight away and removes it from the “to watch” list.",
      "New: in the Library, press the O key on a card to mark it as watched and rate it in one go.",
      "Fixed: goals and the top of the year count titles by the day you marked them as watched, not by the day you rated them.",
      "Fixed: in Watch Party, the host's play, pause and seek now pause and resume everyone's video; only the host controls playback and episode or source changes. You can now type the full room code to join.",
      "Fixed: Library cards showed “{t}” instead of the title.",
    ],
  },
  {
    version: "1.9.4",
    items: [
      "Melhorado: a página inicial está mais rápida no computador. O primeiro ecrã, o slideshow e os cartazes carregam menos dados e a página deixa de saltar enquanto abre. Medido no Lighthouse: 99 de desempenho no computador (era 86) e 95 no telemóvel (era 83).",
      "Novo: o leitor nativo de filmes, séries e anime já escolhe as legendas em português de Portugal automaticamente. Quando não há PT-PT, liga as legendas em inglês. Funciona com a Cinejoy, a VidLink e o MegaPlay.",
      "Novo: o estado do Discord mostra o minuto em que estás («23:02 / 1:01:21») e escreve «Pausado» quando pausas.",
      "Corrigido: os botões de retroceder e avançar 10 segundos no leitor estavam com as setas trocadas.",
      "Corrigido: o menu de legendas do anime já não mostra uma opção vazia.",
      "Corrigido: guardar progresso, posições ou comentários com dados inválidos deixa de dar erro; o avatar até cerca de 200 KB volta a poder ser guardado; e a biografia das pessoas já não perde texto com os sinais «<» ou «>».",
      "Corrigido: em comentários e perfis, a tua conta volta a ser reconhecida quando os dados estão na nuvem; um nome com ponto final («@ana.») é reconhecido e ligado da mesma forma no servidor e na app.",
      "Corrigido: na Watch Party, o link da sala já não leva o teu código de sessão; o leitor deixa de mudar de fonte sozinho quando o vídeo já carregou e volta a guardar o progresso quando o vídeo é recriado.",
      "Corrigido: as notificações passam a trazer a data certa, o estado do catálogo de anime volta a mostrar a última atualização e a escolha de inglês pelo idioma do browser respeita a ordem de preferência. Limpeza dos avisos do linter.",
    ],
    items_en: [
      "Improved: the home page is faster on desktop. The first screen, slideshow and posters load less data, and the page no longer jumps while it opens. Measured with Lighthouse: 99 performance on desktop (was 86) and 95 on mobile (was 83).",
      "New: the native film, series and anime reader now picks European Portuguese subtitles automatically. When there is no PT-PT, it turns on English subtitles. Works with Cinejoy, VidLink and MegaPlay.",
      "New: the Discord status shows your position in the video (“23:02 / 1:01:21”) and says “Paused” when you pause.",
      "Fixed: the 10-second back and forward buttons in the player had the arrows swapped.",
      "Fixed: the anime subtitle menu no longer shows an empty option.",
      "Fixed: saving progress, positions or comments with invalid values no longer causes errors; avatars up to about 200 KB can be saved again; and people's biographies no longer lose text with “<” or “>” signs.",
      "Fixed: in comments and profiles, your account is recognised again when data is in the cloud; a name ending in a dot (“@ana.”) is recognised and linked the same way on the server and in the app.",
      "Fixed: in Watch Party, the room link no longer carries your session code; the player no longer switches source by itself when the video has loaded and saves progress again when the video is recreated.",
      "Fixed: notifications now carry the right date, the anime catalogue status shows its last update again, and English selection from the browser language follows the preference order. Linter warnings cleaned up.",
    ],
  },
  {
    version: "1.9.3",
    items: [
      "Melhorado: a app abre mais depressa em redes lentas. O visual do primeiro ecrã vem logo com a página; o resto do visual, o leitor de vídeo e as partes que ainda não abriste (como o assistente de primeiros passos, o feed, o sino e o mini-player) só são descarregados quando são precisos. A preparação offline só começa depois de a página estar pronta.",
      "Melhorado: o servidor passa a comprimir os ficheiros e as respostas da app, e os cartazes começam a ligar ao TMDB mais cedo.",
      "Melhorado: as fontes da interface passam a vir da própria app, sem esperar por um serviço externo.",
      "Melhorado: na Home, as notas do Letterboxd esperam no máximo um quarto de segundo; se demorarem, aparece primeiro a lista do TMDB e as notas chegam depois. As fichas repetidas do TMDB ficam guardadas cinco minutos em memória.",
      "Novo: a ficha de um filme que faz parte de uma coleção mostra «Parte de X» e abre uma página com a sinopse e os filmes dessa coleção, pela ordem certa.",
      "Corrigido: o leitor nativo de filmes e séries abre outra vez os títulos disponíveis na Cinejoy. A preparação deixou de depender de um serviço externo lento, testa os servidores da fonte por ordem e confirma o vídeo antes de o abrir. Se falhar, o aviso explica o motivo e tem Tentar de novo.",
      "Corrigido: no sino, o tempo relativo («agora mesmo», «há 5 min») passa a acompanhar a troca de idioma e as atualizações da lista.",
      "Corrigido: fechar ou concluir o assistente de primeiros passos guarda a escolha e fecha logo a folha, sem precisar de recarregar a página.",
    ],
    items_en: [
      "Improved: the app opens faster on slow networks. The first screen's styling comes with the page; the rest of the styling, the video reader and parts you have not opened yet (such as the first-steps guide, the feed, the bell and the mini-player) are downloaded only when needed. Offline preparation starts only after the page is ready.",
      "Improved: the server now compresses files and app responses, and posters start connecting to TMDB earlier.",
      "Improved: interface fonts now come from the app itself, with no wait for an external service.",
      "Improved: on Home, Letterboxd scores wait at most a quarter of a second; if they take longer, the TMDB list appears first and the scores arrive later. Repeated TMDB title pages stay cached in memory for five minutes.",
      "New: a film page that belongs to a collection shows “Part of X” and opens a page with the collection's overview and films in the right order.",
      "Fixed: the native film and series reader opens titles available on Cinejoy again. Setup no longer depends on a slow external service, tries the source servers in order and checks the video before opening it. If it fails, the notice explains why and has Try again.",
      "Fixed: in the bell, relative time (“just now”, “5 min ago”) now follows language changes and list updates.",
      "Fixed: closing or finishing the first-steps guide saves the choice and closes the sheet at once, with no page reload.",
    ],
  },
  {
      version: "1.9.2",
      items: [
        "Novo: entraram duas fontes de filmes e séries, o VidRift e o VixSrc. O VidRift também está disponível para anime.",
        "Novo: nas fontes VidRift e VixSrc, o tempo visto fica guardado para continuares onde paraste. Na Watch Party, o play e a pausa sincronizam no VidRift; o VixSrc envia o que está a passar, mas não recebe comandos da sala.",
        "Corrigido: os anúncios dos novos players ficam bloqueados no Electron. A lista de fontes põe primeiro as que estão a funcionar e marca a fonte que está a ser usada.",
        "Novo: o player passa a ter um mini-player. Quando sais de uma ficha, o vídeo nativo continua num canto e podes voltar no mesmo segundo.",
        "Novo: no fim de um episódio, o próximo aparece em 5 segundos, com Ver agora e Cancelar. Ao fim de 3 episódios seguidos em autoplay, a app pergunta «Ainda estás a ver?».",
        "Novo: o player ganhou saltos de 10 segundos, um painel de definições (velocidade, encaixe da imagem, brilho e temporizador de sono), um menu de fontes dentro do player e a biblioteca no canto do vídeo, com watchlist, visto, nota e terminei o episódio. No telemóvel, dá para tocar duas vezes para saltar e deslizar para mudar o volume ou o brilho.",
        "Melhorado: o vídeo nativo começa em 1080p quando a rede aguenta, e trocar de fonte mantém o minuto onde ias. Se uma fonte falhar, aparece um aviso com Tentar de novo, e a fonte escolhida à mão é respeitada. Em ecrãs pequenos, a barra do player encolhe para caber.",
        "Novo: as fichas de anime mostram o elenco de vozes e a equipa técnica. Os nomes dos créditos, em filmes, séries e anime, abrem uma página com a filmografia da pessoa, filtros e Ver mais.",
        "Novo: cada pessoa pode escolher que avisos quer receber no sino (respostas, gostos, novos seguidores e menções) em Definições → Perfil → Notificações. Só afecta avisos novos.",
        "Corrigido: importar listas do MAL, AniList ou Letterboxd já não apaga valores que já tens (notas, visto, watchlist) quando a lista importada vem vazia.",
        "Novo: a Home volta a abrir com o slideshow dos destaques no topo e um fundo ambiente por trás. Os filtros e a ordenação da Biblioteca ficam no endereço, por isso voltar atrás mantém a vista.",
      ],
      items_en: [
        "New: two film and series sources arrived, VidRift and VixSrc. VidRift is also available for anime.",
        "New: on VidRift and VixSrc, your watched time is saved so you can continue where you stopped. In Watch Party, play and pause stay in sync on VidRift; VixSrc sends what is playing but does not take commands from the room.",
        "Fixed: ads on the new players are blocked in Electron. The source list shows the working sources first and marks the source in use.",
        "New: the player now has a mini-player. When you leave a title page, the native video keeps playing in a corner and you can return to the same second.",
        "New: at the end of an episode, the next one starts in 5 seconds, with Watch now and Cancel. After 3 episodes in a row on autoplay, the app asks “Are you still watching?”.",
        "New: the player gained 10-second skips, a settings panel (speed, picture fit, brightness and sleep timer), a source menu inside the player and the library in the corner of the video, with watchlist, watched, score and finished the episode. On a phone, double-tap to skip and swipe to change volume or brightness.",
        "Improved: native video starts at 1080p when the network allows, and switching sources keeps the minute where you were. If a source fails, a notice appears with Try again, and a source you picked by hand is respected. On small screens, the player bar shrinks to fit.",
        "New: anime pages show the voice cast and technical crew. Credit names on films, series and anime open a page with the person's filmography, filters and See more.",
        "New: each person can choose which notices they get in the bell (replies, likes, new followers and mentions) in Settings → Profile → Notifications. Only new notices are affected.",
        "Fixed: importing lists from MAL, AniList or Letterboxd no longer erases values you already have (scores, watched, watchlist) when the imported list is empty.",
        "New: the Home page opens again with the highlights slideshow at the top and an ambient background behind it. Library filters and sorting stay in the address, so going back keeps the view.",
      ],
    },
  {
      version: "1.9.1",
      items: [
        "Novo: o leitor próprio de filmes e séries já funciona na versão web. Escolhe a fonte «Nativo» e o vídeo abre no nosso leitor, com legendas à escolha, retoma onde ficaste e sincroniza o play/pausa na Watch Party.",
        "O vídeo da versão web passa pelo mesmo servidor dos dados. O primeiro arranque pode demorar alguns segundos; se o leitor próprio falhar, a página da fonte abre como antes.",
        "Novo: quando a fonte de anime só traz legendas em inglês, a app procura legendas em português de Portugal no OpenSubtitles e escolhe-as automaticamente. Se não houver, fica sem legenda.",
        "Novo: podes bloquear um utilizador. O bloqueio corta os follows nos dois sentidos, apaga as notificações entre vocês e esconde o perfil e os comentários um do outro.",
        "Corrigido: deixar de seguir ou tirar o gosto a um comentário apaga também a notificação que tinha sido criada.",
        "Novo: podes apagar a tua conta em Definições → Contas. A biblioteca, as listas, os seguidores e as notificações desaparecem; os comentários ficam como apagados para não quebrar as conversas dos outros.",
        "Novo: o administrador do servidor pode repor a password de uma conta. Repor a password termina as sessões antigas dessa conta.",
        "Novo: a página inicial abre um feed com o que as pessoas que segues viram, avaliaram e comentaram. Só aparecem perfis públicos.",
        "Novo: o Histórico passou a ser um separador da Biblioteca e mostra o tempo visto por título e por mês.",
        "Novo: em Estatísticas, o tempo por mês aparece em barras, com a duração dos episódios.",
        "Novo: calendário dos próximos episódios, retoma no ponto de cada episódio e as tuas próprias legendas.",
        "Novo: enquanto a página carrega, aparecem cartões cinzentos no lugar dos filmes e das séries. O ecrã deixa de saltar quando chegam os resultados.",
        "Melhorado: bloquear um utilizador passou a pedir confirmação, porque os follows e as notificações dos dois lados não voltam ao desbloquear.",
        "Corrigido: quando há um só dia, título ou episódio, o texto passa a estar no singular.",
      ],
      items_en: [
        "New: our own film and series player now works on the web version. Choose the «Nativo» source and the video opens in our player, with subtitle choice, resume where you stopped, and play/pause synced in Watch Party.",
        "Web video goes through the same server as your data. The first start can take a few seconds; if our player fails, the source page opens as before.",
        "New: when an anime source only has English subtitles, the app looks for European Portuguese subtitles on OpenSubtitles and selects them automatically. If there are none, the video has no subtitles.",
        "New: you can block a user. A block cuts follows both ways, deletes the notifications between you, and hides your profile and comments from each other.",
        "Fixed: unfollowing or removing a like now also removes the notification it created.",
        "New: you can delete your account in Settings → Accounts. Your library, lists, followers and notifications are removed; your comments stay as deleted so other people's conversations do not break.",
        "New: the server administrator can reset an account's password. A reset ends that account's old sessions.",
        "New: the home page opens a feed with what the people you follow watched, rated and commented on. Only public profiles appear.",
        "New: History is now a Library tab and shows the time watched by title and by month.",
        "New: in Stats, time per month appears in bars, with the length of the episodes.",
        "New: a calendar of upcoming episodes, resume at the point of each episode, and your own subtitles.",
        "New: while the page loads, grey cards take the place of films and series. The screen no longer jumps when the results arrive.",
        "Improved: blocking a user now asks for confirmation, because follows and notifications on both sides do not come back when you unblock.",
        "Fixed: when there is only one day, title or episode, the text is now singular.",
      ],
    },
  {
      version: "1.9.0",
      items: [
        "Melhorado: quando o leitor próprio não consegue abrir o vídeo por um problema de rede, volta a tentar sozinho e experimenta outro servidor da fonte. Assim que consegue, troca para o leitor próprio sem ser preciso fazer nada.",
        "Corrigido: na versão web, o leitor próprio já não mostra o aviso de indisponível por cima do player da página, que continua a funcionar.",
        "Manutenção: duas dependências usadas só na preparação da app foram actualizadas para fechar avisos de segurança.",
      ],
      items_en: [
        "Improved: when our own player can't start the video because of a network problem, it keeps retrying and tries another server from the source. As soon as it succeeds, it switches to our player without you doing anything.",
        "Fixed: on the web version, our player no longer shows an unavailable notice on top of the page's player, which keeps working.",
        "Maintenance: two dependencies used only when preparing the app were updated to close security advisories.",
      ],
    },
  {
      version: "1.8.9",
      items: [
        "Novo: o leitor próprio de filmes e séries passou a usar uma fonte que funciona mesmo quando a anterior estava bloqueada. Quando a fonte não traz legendas em português, elas são buscadas automaticamente.",
        "Corrigido: em fontes do leitor próprio já não aparecem os avisos a dizer que as legendas e a sincronização da Watch Party só funcionam noutro sítio.",
        "Melhorado: se a fonte demorar, o leitor desiste em poucos segundos e abre a página normal, em vez de ficar à espera.",
      ],
      items_en: [
        "New: our own film and series player now uses a source that works even when the previous one was blocked. When the source has no Portuguese subtitles, they are fetched automatically.",
        "Fixed: on our own player, the notes saying subtitles and Watch Party sync only work elsewhere no longer appear.",
        "Improved: if a source is slow, the player gives up within seconds and opens the normal page instead of waiting.",
      ],
    },
  {
      version: "1.8.8",
      items: [
        "Novo: os filmes e as séries já podem ser vistos no nosso próprio leitor, e não numa janela do site — com legendas à escolha e o play/pausa sincronizado na Watch Party. Quando a fonte não o permitir, abre como antes.",
        "Novo: entrou mais uma fonte de filmes e séries, o VidNest.",
        "Corrigido: o MoviesAPI, que era a primeira fonte, deixou de estar online. Passou para o fim da lista, por isso a app abre agora numa fonte que funciona.",
        "Corrigido: os anúncios voltaram aos players porque as redes mudaram de endereço. A lista de bloqueio foi refeita com os domínios medidos hoje.",
      ],
      items_en: [
        "New: films and series can now play in our own player instead of the site's window — with subtitle choice and play/pause synced in Watch Party. When the source doesn't allow it, it opens as before.",
        "New: one more film and series source, VidNest.",
        "Fixed: MoviesAPI, which was the first source, went offline. It moved to the end of the list, so the app now opens on one that works.",
        "Fixed: ads came back to the players because the networks changed addresses. The block list was rebuilt from today's measured domains.",
      ],
    },
  {
      version: "1.8.7",
      items: [
        "Manutenção: as ferramentas de build passaram para as versões que corrigem os avisos do Dependabot. Não muda nada no que vês.",
      ],
      items_en: [
        "Maintenance: the build tools moved to the versions that fix the Dependabot advisories. Nothing changes in what you see.",
      ],
    },
  {
      version: "1.8.6",
      items: [
        "Segurança: parâmetros repetidos ou mal formados já não conseguem confundir o servidor, e os erros das legendas deixaram de trazer HTML.",
        "As páginas passaram para o react-router 7, a versão que corrige os avisos de segurança da navegação. O aspeto e o comportamento são os mesmos.",
      ],
      items_en: [
        "Security: repeated or malformed parameters can no longer confuse the server, and subtitle errors no longer carry HTML.",
        "Pages moved to react-router 7, the version that fixes the navigation security advisories. Look and behaviour are unchanged.",
      ],
    },
  {
      version: "1.8.5",
      items: [
        "Segurança: as legendas externas deixaram de conseguir usar redirecionamentos para chegar a endereços internos da tua rede. Não muda nada no que vês.",
      ],
      items_en: [
        "Security: external subtitles can no longer use redirects to reach internal addresses on your network. Nothing changes in what you see.",
      ],
    },
  {
      version: "1.8.4",
      items: [
        "Manutenção: três bibliotecas do servidor receberam as correções de segurança que lhes faltavam. Não muda nada no que vês.",
      ],
      items_en: [
        "Maintenance: three server libraries received the security fixes they were missing. Nothing changes in what you see.",
      ],
    },
  {
      version: "1.8.3",
      items: [
        "Manutenção: os avisos de segurança das bibliotecas que a app usa passam a chegar agrupados, em vez de um de cada vez. Não muda nada no que vês.",
        "Manutenção: os testes internos do projeto deixaram de falhar ao calhas por a porta de rede estar ocupada. Não muda nada no que vês.",
      ],
      items_en: [
        "Maintenance: security alerts for the libraries the app uses now arrive grouped instead of one at a time. Nothing changes in what you see.",
        "Maintenance: the project's internal tests no longer fail at random because a network port was taken. Nothing changes in what you see.",
      ],
    },
  {
      version: "1.8.2",
      items: [
        "Manutenção: a verificação automática do projeto — que corre a cada alteração para os erros não chegarem à app — passou a correr também no Windows, onde os instaladores são compilados. Não muda nada no que vês.",
      ],
      items_en: [
        "Maintenance: the project's automatic check — which runs on every change so mistakes don't reach the app — now runs on Windows too, where the installers are built. Nothing changes in what you see.",
      ],
    },
  {
      version: "1.8.1",
      items: [
        "Melhoria: a Home ficou muito mais curta. A secção da atividade mostra só 4 entradas e um link «Ver toda a atividade», que abre o teu perfil com a lista completa — o catálogo volta a aparecer no primeiro ecrã.",
        "Correção: o feed da Home já não mostra a tua própria atividade, só a de quem segues. A tua lista continua no teu perfil, como sempre.",
        "Novidade: podes tirar a secção da atividade da Home. Definições → Conteúdo → Atividade na Home → Esconder, e voltas a mostrar quando quiseres.",
        "Novidade: o atraso das legendas passou a ser ajustável no leitor — o menu das legendas ganhou um controlo para adiantar ou atrasar, com prévia ao vivo enquanto arrastas, e as setas do teclado andam 0,5 s. O 0 repõe o valor.",
        "Correção: o atraso fica guardado por fonte e por título. Antes, acertar a legenda num episódio estragava os outros; agora cada título lembra o seu ajuste (os 24 mais recentes) e o resto segue o valor geral.",
        "Correção: no leitor, o aviso de que a legenda das fontes em iframe é a da página externa aparece agora na ficha do título, e o menu das legendas devolve o foco ao botão quando o fechas com Esc.",
      ],
      items_en: [
        "Improvement: Home is much shorter now. The activity section shows just 4 entries and a «See all activity» link that opens your profile with the full list — the catalog is back on the first screen.",
        "Fix: the Home feed no longer shows your own activity, only what the people you follow are watching. Your list is still on your profile, as always.",
        "New: you can remove the activity section from Home. Settings → Content → Activity on Home → Hide, and bring it back whenever you want.",
        "New: subtitle delay can now be adjusted in the player — the subtitle menu has a control to move it earlier or later, with a live preview while you drag, and the arrow keys step 0.5 s. 0 resets it.",
        "Fix: the delay is now stored per source and title. Before, fixing the subtitles on one episode broke every other; each title now remembers its own value (the 24 most recent) and the rest follows the general setting.",
        "Fix: in the player, the note that iframe sources use the external page's subtitles now shows on the title page, and the subtitle menu returns focus to the button when you close it with Esc.",
      ],
    },
  {
      version: "1.8.0",
      items: [
        "Novidade: o menu das legendas ganhou as opções que faltavam — contorno do texto (nenhum, sombra, contorno, realçado), cor do texto e cor do fundo, além do tamanho e da fonte.",
        "Correção: a opacidade das legendas passou a ser a do fundo. Antes, a meia opacidade apagava o texto e a caixa ao mesmo tempo; agora a legenda fica sempre nítida e o que se esbate é o preto por trás. Quem já tinha uma opacidade escolhida fica com o mesmo aspeto de antes.",
        "Melhoria: o menu das legendas ficou mais fácil de usar — fundo mais definido, a opção escolhida realçada com um visto, cada opção com o seu controlo na mesma linha, e os sliders de opacidade e atraso com a largura toda.",
        "Correção: o menu das legendas saía pela esquerda do ecrã quando o leitor era estreito. Agora abre sempre encostado à direita do leitor.",
        "Melhoria: a barra do leitor responde ao toque (os botões afundam ao carregar), a bolinha da barra de progresso tem um contorno que se vê sobre imagens claras, e numa janela estreita o volume esconde-se para dar lugar aos botões que fazem falta.",
      ],
      items_en: [
        "New: the subtitle menu has the options that were missing — text edge (none, shadow, outline, raised), text colour and background colour, on top of size and font.",
        "Fix: subtitle opacity now applies to the background. Before, half opacity faded the text and the box together; now the subtitle stays sharp and only the black behind it fades. Anyone who had already picked an opacity keeps the same look as before.",
        "Improvement: the subtitle menu is easier to use — a more defined surface, the selected option highlighted with a check, each option with its control on the same row, and the opacity and delay sliders using the full width.",
        "Fix: the subtitle menu ran off the left of the screen on a narrow player. It now always opens against the player's right edge.",
        "Improvement: the player bar responds to touch (buttons sink when pressed), the progress knob has an outline that shows over bright scenes, and on a narrow window the volume slider hides to make room for the buttons that matter.",
      ],
    },
  {
      version: "1.7.9",
      items: [
        "Correção: o site público (a versão web) podia ficar preso na versão anterior — a publicação automática falhava depois de tudo estar pronto. Passou a ser feita em dois passos, para não voltar a acontecer.",
      ],
      items_en: [
        "Fix: the public site (the web version) could stay stuck on the previous version — the automatic publish failed after everything was ready. It now happens in two steps, so it doesn't happen again.",
      ],
    },
  {
      version: "1.7.8",
      items: [
        "Manutenção: as páginas de detalhe e de definições passaram a ser montadas a partir de peças pequenas — cada uma trata de uma coisa (episódios, progresso, legendas, presença, perfis, ligações a serviços). Nada muda no ecrã.",
        "Manutenção: o servidor teve o mesmo tratamento — cada endereço passou a ter uma linha que valida e chama a regra, e a regra vive no seu próprio ficheiro.",
        "Manutenção: os três ficheiros maiores do servidor (TMDB, AniList/Jikan e o proxy de vídeo) foram divididos por assunto; o ficheiro antigo passou a ser só a porta de entrada.",
        "Fica uma regra nova: quando se divide um ficheiro, os testes que o procuravam por texto passam a ler o sítio certo — e há um teste que parte o código de propósito para provar que as verificações ainda apanham os erros.",
      ],
      items_en: [
        "Maintenance: the details and settings pages are now built from small pieces — each one handles a single thing (episodes, progress, subtitles, presence, profiles, service connections). Nothing changes on screen.",
        "Maintenance: the server got the same treatment — every endpoint now has a one-line route that validates and calls the rule, and the rule lives in its own file.",
        "Maintenance: the server's three largest files (TMDB, AniList/Jikan and the video proxy) were split by subject; the old file is now just the entry point.",
        "New project rule: when a file is split, the tests that searched it by text read the right place — and one test breaks the code on purpose to prove the checks still catch the errors.",
      ],
    },
  {
      version: "1.7.7",
      items: [
        "Manutenção: a app foi reorganizada por dentro — cada parte passou a ter o seu ficheiro, com uma só responsabilidade. Nada muda no ecrã; é trabalho de bastidores para as próximas novidades não partirem o que já existe.",
        "Manutenção: as preferências (idioma dos títulos, cores, legendas, reprodução automática) passaram a ser lidas e guardadas num só sítio, em vez de espalhadas pelo código.",
        "Manutenção: o servidor teve o mesmo tratamento — biblioteca, progresso, listas, comentários, notificações e perfis têm agora o seu próprio ficheiro, e o antigo ficheiro único passou a ser só a porta de entrada.",
        "Fica uma regra nova no projeto: páginas e componentes não leem nem guardam preferências sozinhos — isso vive nos ganchos e na camada de dados. Há um teste que falha se alguém o fizer (e apanha o que as regras de lint não conseguem).",
      ],
      items_en: [
        "Maintenance: the app was reorganized internally — each part now has its own file with a single responsibility. Nothing changes on screen; it's behind-the-scenes work so the next features don't break what already exists.",
        "Maintenance: preferences (title language, colors, subtitles, autoplay) are now read and saved in one place, instead of being scattered across the code.",
        "Maintenance: the server got the same treatment — library, progress, lists, comments, notifications and profiles each have their own file, and the old single file is now just the entry point.",
        "New project rule: pages and components don't read or save preferences on their own — that lives in the hooks and the data layer. A test fails if anyone does it (and it catches what the lint rules can't).",
      ],
    },
  {
      version: "1.7.6",
      items: [
        "Novidade: a página inicial começa pelo **feed de atividade** — o que as pessoas que segues andam a ver, com o título, o episódio e a temporada.",
        "Novidade: cada perfil tem a aba **Atividade**, com o histórico do que a pessoa viu (só o dono a vê, se o perfil for privado).",
        "Novidade: as atividades levam à ficha no sítio certo (um episódio abre nesse episódio) e mostram o cartaz do título.",
        "Correção: mudar o áudio (Dobrado/Legendado) na lista de torrents não guardava a preferência — ficava só para aquela lista. Agora guarda e fica igual ao separador Fontes.",
        "Correção: um filme de anime marcado como visto pela biblioteca não aparecia no feed (só pela ficha). Agora aparece.",
      ],
      items_en: [
        "New: the home page starts with the **activity feed** — what the people you follow are watching, with the title, episode and season.",
        "New: every profile has an **Activity** tab with the person's history (only the owner sees it, if the profile is private).",
        "New: activities open the title in the right place (an episode opens on that episode) and show the title poster.",
        "Fix: changing the audio (Dubbed/Subtitled) in the torrent list didn't save the preference — it only applied to that list. Now it's saved and matches the Sources tab.",
        "Fix: an anime movie marked as watched from the library didn't show up in the feed (only from the details page). Now it does.",
      ],
    },
  {
      version: "1.7.5",
      items: [
        "Correção: com o site em inglês, a página inicial mostrava os títulos das linhas em português (\"Em tendência\", \"Filmes populares\", \"Séries populares\", ...). Agora são traduzidos.",
        "Correção: o cartão dos títulos mostrava \"Série\" em português no canto inferior. Agora diz \"TV show\" em inglês (e \"Série\" em português).",
        "Correção: o rótulo \"NOVO\" e o título de \"Visto\" do cartão também passam a ser traduzidos.",
      ],
      items_en: [
        "Fix: with the site in English, the home page showed the row titles in Portuguese (\"Em tendência\", \"Filmes populares\", \"Séries populares\", ...). They are now translated.",
        "Fix: the title card showed \"Série\" in Portuguese at the bottom. It now says \"TV show\" in English (and \"Série\" in Portuguese).",
        "Fix: the \"NOVO\" badge and the \"Visto\" tooltip on the card are now translated too.",
      ],
    },
  {
      version: "1.7.4",
      items: [
        "Correção: o leitor de fontes parou de funcionar em todos os provedores (erro 'Sandboxing is not allowed'). O iframe do player deixou de ter o atributo `sandbox`, que bloqueava os provedores de vídeo grátis.",
        "A proteção contra anúncios que levam a app para fora continua ativa: o `will-redirect` do iframe nunca bloqueia, e o frame principal para fora é bloqueado sem abrir o browser.",
      ],
      items_en: [
        "Fix: the source player stopped working on all providers ('Sandboxing is not allowed'). The player iframe no longer has the `sandbox` attribute, which was blocking free video providers.",
        "Protection against ads taking the app away remains active: iframe `will-redirect` never blocks, and the main frame going away is blocked without opening the browser.",
      ],
    },
  {
      version: "1.7.3",
      items: [
        "Correção: a app travava com um erro no processo principal ao pedir permissões (ex.: ecrã inteiro do vídeo). Foi o `ReferenceError: origemPermitida is not defined` da 1.7.2.",
        "Correção: abrir a atalho com a MEIDA já aberta já não arranca uma segunda cópia que morre na porta 5175. A janela que já está aberta vem para a frente.",
        "O leitor de fontes continua sem abrir o browser ao tocar um episódio (correção do MoviesAPI/VidSpark da 1.7.2).",
      ],
      items_en: [
        "Fix: the app crashed with a main-process error when requesting permissions (e.g. video fullscreen). It was the 1.7.2 `ReferenceError: origemPermitida is not defined`.",
        "Fix: opening the shortcut with MEIDA already open no longer starts a second copy that dies on port 5175. The window already open comes to the front.",
        "The source player still doesn't open the browser when playing an episode (MoviesAPI/VidSpark fix from 1.7.2).",
      ],
    },
  {
      version: "1.7.2",
      items: [
        "Correção: ao abrir um episódio, a fonte MoviesAPI deixava de tocar no leitor e abria o site no browser. Agora o episódio toca dentro da app.",
        "Os anúncios dos sites das fontes já não conseguem abrir janelas nem levar a app para fora do leitor. O vídeo continua a passar.",
        "Bloqueados mais dois serviços de anúncios que o MoviesAPI usa, para o leitor carregar mais limpo.",
      ],
      items_en: [
        "Fix: opening an episode from the MoviesAPI source stopped playing in the player and opened the site in the browser. Episodes now play inside the app.",
        "Ads on the source sites can no longer open windows or take the app away from the player. The video keeps playing.",
        "Two more ad services used by MoviesAPI are now blocked, so the player loads cleaner.",
      ],
    },
  {
      version: "1.7.1",
      items: [
        "O botão da velocidade já não mostra um triângulo parecido com o play: mostra só o multiplicador (1x, 1.5x, 2x).",
        "Quando uma fonte de vídeo está em baixo, a app passa a usar outra automaticamente. O VidAPI estava a devolver uma página de erro em todos os títulos e era a fonte principal; agora fica no fim e o MoviesAPI passa a ser o primeiro.",
        "O teste de saúde das fontes passou a reconhecer as páginas de erro que vêm disfarçadas de resposta normal, para uma fonte em baixo deixar de aparecer como boa.",
      ],
      items_en: [
        "The speed button no longer shows a triangle that looks like the play button: it shows only the multiplier (1x, 1.5x, 2x).",
        "When a video source is down, the app now switches to another one automatically. VidAPI was returning an error page for every title and was the main source; it is now last and MoviesAPI is first.",
        "The source health check now recognises error pages that arrive disguised as a normal response, so a source that is down no longer looks healthy.",
      ],
    },
  {
      version: "1.7.0",
      items: [
        "Novo visual dos cartazes: ao passar o rato aparece um botão de reprodução e a imagem escurece, como nas apps de streaming.",
        "As listas ganharam setas nas laterais para percorrer os títulos. Cada seta só aparece quando há mesmo mais títulos para esse lado.",
        "Cada lista tem agora um \"Ver todos\" no cabeçalho, que abre a lista completa daquela lista — por exemplo, \"Filmes populares\" mostra todos os filmes populares, com paginação numerada.",
        "A última fila das grelhas fica centrada, em vez de deixar um espaço vazio à direita.",
        "Quem não tem sessão iniciada passa a ter um menu na conta com Entrar, Criar conta e Definições. As Definições deixam de estar escondidas.",
        "A barra de controlos do vídeo volta a aparecer quando mexes o rato ou tocas no ecrã, e fica visível quando o vídeo está em pausa.",
        "O aviso da fonte nativa (anime) aparece na língua da interface e diz o motivo real, em vez de uma mensagem genérica.",
        "Correção: no fim de um vídeo, o progresso era enviado duas vezes. Agora é enviado uma só vez.",
      ],
      items_en: [
        "New poster look: hovering shows a play button and darkens the image, like on streaming apps.",
        "Rows now have arrows on the sides to browse titles. Each arrow only appears when there really are more titles in that direction.",
        "Every row now has a \"See all\" in the header that opens that row's complete list — for example, \"Popular movies\" shows all popular movies, with numbered pages.",
        "The last row of a grid is now centred, instead of leaving an empty space on the right.",
        "Signed-out users now get an account menu with Log in, Sign up and Settings. Settings are no longer hidden.",
        "The video controls bar comes back when you move the mouse or touch the screen, and stays visible while the video is paused.",
        "The native source (anime) warning now appears in the interface language and gives the real reason instead of a generic message.",
        "Fix: at the end of a video, progress was sent twice. It is now sent only once.",
      ],
    },
  {
      version: "1.6.9",
      items: [
        "Correção: ao minimizar e voltar a abrir a app, o episódio que estava a dar mantém-se onde estava. Já não aparece o botão 'Carregar vídeo' nem o vídeo volta ao início.",
        "Correção: a app deixava de recarregar os dados da conta sempre que a janela voltava ao primeiro plano. Esse recarregamento fazia o leitor reiniciar sem necessidade.",
        "A falha notava-se sobretudo com o arranque automático do vídeo desligado, que era quando o episódio voltava sempre ao ecrã de carregar.",
      ],
      items_en: [
        "Fix: minimising and reopening the app now keeps the episode where it was. The 'Load video' button no longer appears, and the video no longer jumps back to the start.",
        "Fix: the app no longer reloads the account data every time the window comes back to the front. That reload made the player restart for no reason.",
        "The problem showed up mostly with automatic video start turned off, which was when the episode always went back to the load screen.",
      ],
    },
  {
      version: "1.6.8",
      items: [
        "Anime: o episodio deixava de arrancar e ficava parado em 0:00 na fonte nativa. Agora o leitor de video liga-se ao video antes de carregar os segmentos, e um ficheiro que nao e' HLS deixa de ser tratado como se fosse.",
        "Anime: quando a fonte nativa falha, a app mostra o motivo verdadeiro (por exemplo, o site do player mudou) em vez de uma mensagem generica.",
        "Anime: a escolha manual da fonte nativa passa a valer mesmo que a verificacao de saude a tenha marcado como indisponivel.",
        "Torrents: parar uma descarga so fecha o video depois de o servidor confirmar, e um erro aparece traduzido em vez de ficar em silencio.",
        "Correcao: o arranque do Electron nao trava mais o processo principal. A espera pela porta do servidor agora e assincrona, evitando que a janela fique preta no arranque.",
        "Consola: o icone de velocidade do player ja nao gera avisos do React.",
        "Diagnostico: adicionado script scripts/diagnostico-megaplay.mjs para verificar passo a passo as fontes de anime (pagina do player, data-id, getSources, desencriptacao e playlist).",
      ],
      items_en: [
        "Anime: episodes no longer sat at 0:00 on the native source. The video player now attaches to the video element before loading segments, and a file that is not HLS is no longer treated as one.",
        "Anime: when the native source fails, the app shows the real reason (for example, the player site changed) instead of a generic message.",
        "Anime: a manual choice of the native source now counts even if the health check marked it as unavailable.",
        "Torrents: stopping a download only closes the video after the server confirms, and an error is shown translated instead of silently.",
        "Fix: Electron startup no longer blocks the main process. Waiting for the server port is now asynchronous, preventing a blank window on launch.",
        "Console: the player speed icon no longer triggers React warnings.",
        "Diagnostics: added scripts/diagnostico-megaplay.mjs to check anime sources step by step (player page, data-id, getSources, decryption and playlist).",
      ],
    },
  {
      version: "1.6.7",
      items: [
        "Electron: o arranque da app deixa de travar durante ate 5 segundos. A espera pela porta do servidor deixa de ocupar o processador a 100 % e agora aguarda sem bloquear a janela nem o IPC.",
        "Qualidade de video: o contador de erros de rede do hls.js e reposto a cada segmento carregado, para uma rede instavel nao trocar de fonte so por uns poucos erros esporadicos.",
        "Autenticacao: ao abrir a app com o servidor em baixo, o utilizador guardado na cache e mostrado de imediato; o token so e apagado se o servidor disser 401. A app tenta de novo quando a rede volta ou a janela ganha foco.",
      ],
      items_en: [
        "Electron: app startup no longer freezes for up to 5 seconds. Waiting for the server port no longer blocks the processor at 100 % — it waits without freezing the window or IPC.",
        "Video quality: the hls.js network error counter resets on every loaded segment, so an unstable connection no longer switches source over a few sporadic errors.",
        "Authentication: when opening the app with the server down, the cached user is shown immediately; the token is only removed if the server says 401. The app retries when the network returns or the window regains focus.",
      ],
    },
  {
      version: "1.6.6",
      items: [
        "Erro da fonte nativa (anime): quando nao ha fonte alternativa, o player mostra '{fonte} falhou' com um botao 'Tentar de novo' em vez de ficar parado. O botao recarrega a fonte. A mensagem fica acima da barra de controlos e usa a cor de acento da app.",
      ],
      items_en: [
        "Native source error (anime): when there is no alternative source, the player shows '{fonte} falhou' with a 'Try again' button instead of staying stuck. The button reloads the source. The message appears above the controls bar and uses the app's accent color.",
      ],
    },
  {
      version: "1.6.5",
      items: [
        "Corrigido: nos animes o vídeo não corria e não se conseguia trocar de provider. O player usava sempre o primeiro provider da lista, ignorando a escolha do utilizador. Agora muda para a fonte escolhida no seletor.",
        "Corrigido: o player ignorava o índice da fonte escolhida e arrancava sempre no primeiro provider da lista.",
      ],
      items_en: [
        "Fixed: on anime the video wouldn't play and you couldn't switch provider. The player always used the first provider in the list, ignoring your choice. Now it switches to the source you picked in the selector.",
        "Fixed: the player ignored the index of the chosen source and always started on the first provider in the list.",
      ],
    },
  {
      version: "1.6.4",
      items: [
        "Reforço da qualidade de código: a barra de controlos, o player, o HlsPlayer, as legendas, os torrents, os comentários, o mapa de calor e a comparação de avaliações foram divididos em pequenos ganchos com uma responsabilidade cada. A app funciona da mesma forma, mas o código é mais fácil de manter e de testar.",
      ],
      items_en: [
        "Code quality boost: the player controls, player, HLS player, subtitles, torrents, comments, heatmap and rating comparison were split into small hooks, each with one responsibility. The app works the same, but the code is easier to maintain and test.",
      ],
    },
  {
      version: "1.6.3",
      items: [
        "Legendas de vídeo agora visíveis: o tamanho deixava as letras com cerca de 1 px (5% de 5% da altura); agora usam o tamanho base do navegador e o menu \"Tamanho\" funciona como multiplicador.",
        "Legendas sobem automaticamente quando a barra de controlos está visível, para não ficar em cima da barra de progresso nem sob o gradiente escuro.",
        "Botão de legendas (CC) fica na mesma linha dos outros controlos em ecrã inteiro, em vez de aparecer solto acima da barra.",
        "Botão de pausa do player diz \"Pause\" quando a aplicação está em inglês (antes dizia \"Put on hold\", que é o estado da biblioteca).",
      ],
      items_en: [
        "Video subtitles are now visible: the size left letters at about 1 px (5% of 5% of the height); they now use the browser base size and the \"Size\" menu works as a multiplier.",
        "Subtitles move up automatically when the player controls bar is visible, so they don't overlap the progress bar or sit under the dark gradient.",
        "The subtitles (CC) button stays on the same line as the other controls in fullscreen, instead of floating above the bar.",
        "The player pause button now says \"Pause\" when the app is in English (it used to say \"Put on hold\", which is the library state).",
      ],
    },
  {
      version: "1.6.2",
      items: [
        "A barra de controlos do vídeo agora desaparece passados alguns segundos sem mexer o rato, e volta a aparecer ao mexer.",
        "Se um episódio falhar a meio (erro de rede ou segmento perdido), o player tenta recuperar e, se não conseguir, passa automaticamente para a fonte seguinte em vez de ficar parado.",
        "O progresso visto agora guarda-se quando se recua no vídeo, quando se pausa e no fim — ao mudar de episódio o \"Continua a ver\" retoma no sítio certo.",
        "O botão do som repõe o volume quando está a zero — não precisa de arrastar o slider para voltar a ouvir.",
        "O volume e o modo mudo são lembrados entre episódios: muda de episódio e continua com o mesmo volume.",
        "A qualidade escolhida (por exemplo 720p) é lembrada entre episódios, em vez de voltar ao automático.",
        "Os atalhos do teclado (espaço, setas, mudo, ecrã inteiro) já não entram em conflito com combinações do navegador (Ctrl+F, Alt+seta, etc.).",
        "Ao saltar a introdução automaticamente, a Watch Party fica sincronizada — os outros participantes veem o salto em vez de ficarem dessincronizados.",
        "O tempo do vídeo agora mostra horas acima de uma hora (ex.: 1:05:00 em vez de 65:00).",
        "A barra de progresso mostra a zona já carregada do vídeo, e aparece um indicador quando está a aguardar dados.",
        "Nova opção de velocidade de reprodução: 0.5×, 1×, 1.5× e 2×.",
        "Novo botão de picture-in-picture: o vídeo continua a ver-se numa janela flutuante enquanto navega noutra página.",
      ],
      items_en: [
        "The video controls now hide after a few seconds without moving the mouse, and reappear when you move it.",
        "If an episode fails mid-way (network error or lost segment), the player tries to recover and, if it can't, automatically switches to the next source instead of staying stuck.",
        "Watched progress now saves when you rewind the video, pause, or reach the end — when changing episode, \"Continue watching\" resumes in the right place.",
        "The sound button restores volume when it's at zero — no need to drag the slider to hear again.",
        "Volume and mute are remembered between episodes: change episode and keep the same volume.",
        "The chosen quality (e.g. 720p) is remembered between episodes, instead of going back to automatic.",
        "Keyboard shortcuts (space, arrows, mute, fullscreen) no longer clash with browser combinations (Ctrl+F, Alt+arrow, etc.).",
        "When automatically skipping the intro, the Watch Party stays in sync — other participants see the jump instead of getting out of sync.",
        "The video time now shows hours above one hour (e.g. 1:05:00 instead of 65:00).",
        "The progress bar shows the already-loaded part of the video, and an indicator appears when it's waiting for data.",
        "New playback speed option: 0.5×, 1×, 1.5× and 2×.",
        "New picture-in-picture button: the video keeps playing in a floating window while you browse another page.",
      ],
    },
  {
      version: "1.6.1",
      items: [
        "Corrigido: o avatar não mudava quando se alterava de perfil ou de utilizador nos comentários. O avatar ficava preso ao valor antigo até recarregar a página.",
        "Corrigido: a página de comentários e as notificações faziam pedidos desnecessários para baixar o avatar de cada autor — agora só pedem o que precisam.",
      ],
      items_en: [
        "Fixed: the avatar didn't update when switching profiles or users in comments. The avatar stayed stuck on the old value until you reloaded the page.",
        "Fixed: the comments page and notifications made unnecessary requests to download each author's avatar — now they only fetch what they need.",
      ],
    },
  {
      version: "1.6.0",
      items: [
        "Corrigido: abrir um perfil (o teu ou de outra pessoa) dava \"utilizador não encontrado\" mesmo estando logado. A app estava a pedir o perfil ao servidor local em vez do servidor partilhado (FadeHost). Agora volta a funcionar.",
        "Corrigido: abrir a biblioteca e as listas de outra pessoa também dava erro por causa do mesmo problema. Agora carregam corretamente.",
        "Corrigido: seguir e deixar de seguir utilizadores deixou de funcionar porque o pedido ia para o servidor errado.",
        "Corrigido: os avatares nos comentários e nas menções (@) voltaram a carregar.",
      ],
      items_en: [
        "Fixed: opening your profile (or someone else's) said \"user not found\" even when logged in. The app was asking the local server instead of the shared server (FadeHost). It works again.",
        "Fixed: opening someone else's library and lists also failed because of the same problem. They load correctly again.",
        "Fixed: following and unfollowing users stopped working because the request went to the wrong server.",
        "Fixed: avatars in comments and mentions (@) are back.",
      ],
    },
  {
      version: "1.5.9",
      items: [
        "Corrigido: quando um anime ficava sem fontes, a app dizia que faltava um parâmetro do catálogo de filmes — o que não tinha nada a ver com o problema. A app agora diz o que está realmente a acontecer, e a culpa é de um serviço externo que está temporariamente desligado.",
        "Corrigido: a app já não perde as referências dos animes de cada vez que reinicia. Antes, um anime que já tinha funcionado deixava de ter fontes depois de um reinício do servidor.",
      ],
      items_en: [
        "Fixed: when an anime ended up with no sources, the app said a film catalogue parameter was missing — which had nothing to do with the problem. The app now says what is actually going on, and the cause is an outside service that is temporarily switched off.",
        "Fixed: the app no longer loses its references to anime every time it restarts. Before, an anime that had already worked stopped having sources after the server restarted.",
      ],
    },
  {
      version: "1.5.8",
      items: [
        "Corrigido: a versão da app que se abre no navegador deixava de responder depois de uma actualização. Ao arrancar, o servidor voltava a reconstruir a página inteira antes de abrir, e o serviço onde está hospedado desistia de o esperar — e a página ficava em baixo até alguém corrigir. Agora abre logo.",
        "Corrigido: a página da app no GitHub Pages voltou a ser publicada.",
        "Interno: o servidor agora fica na porta que o serviço de hospedagem lhe dá, mesmo que essa porta esteja ocupada. Antes mudava de porta, e o serviço deixava de o encontrar.",
      ],
      items_en: [
        "Fixed: the version of the app you open in the browser stopped responding after an update. On startup the server rebuilt the whole page before opening, and the service hosting it gave up waiting — so the page stayed down until someone fixed it. It opens straight away now.",
        "Fixed: the app's page on GitHub Pages is being published again.",
        "Internal: the server now stays on the port the hosting service gives it, even when that port is busy. Before it moved to another port, and the service stopped being able to find it.",
      ],
    },
  {
      version: "1.5.7",
      items: [
        "Corrigido: um link de vídeo com a marca errada conseguia parar o servidor de vez. Bastava abrir esse link, sem sequer entrar na app. Agora o servidor recusa o pedido e continua a funcionar.",
        "Corrigido: os vídeos partilhados deixavam de funcionar passados dez minutos. Se viasse um filme de três horas, a meio perdias a imagem; e uma pausa de dez minutos estragava o mesmo vídeo. Agora a autorização dura o dia todo.",
        "Corrigido: quando o endereço de um vídeo mudava de sítio, a imagem ficava a branco. Agora o servidor segue a mudança e o vídeo continua a aparecer.",
        "Corrigido: a app podia ser mandada buscar ficheiros da tua rede — o computador, a box, o router. E o sítio onde se busca a série de anime podia ser enganado para ir buscar o que quisesse. Agora só aceita endereços públicos, e cada destino é verificado antes de ir lá.",
        "Corrigido: o limite de tentativas de entrada contava também as entradas certas. Quem entrasse dez vezes seguidas ficava trancado fora da app, mesmo com a password certa. Agora há muito mais folga, e só quem se engana repetidamente fica bloqueado — e já não se pode trocar o endereço de outra pessoa para fugir ao limite.",
        "Corrigido: a fotografia de perfil às vezes continuava igual depois de a mudares. A app voltava a pedir a antiga ao servidor e ficava com ela. Agora muda logo.",
        "Corrigido: entrar na app demorava muito mais quando a conta não existia do que quando existia. Essa diferença dava a volta de quem tem conta na app. Agora demora o mesmo nos dois casos.",
        "Corrigido: a sala de ver em conjunto estava aberta a toda a gente. Qualquer pessoa com conta podia mandar mensagens para uma sala onde nem estava, e um membro da sala podia mandar o browser de toda a gente para fora da app. Agora só quem está na sala pode falar nela, e a app nunca sai de si própria.",
        "Corrigido: ao fim de dez salas, quem as tinha criado ficava com o limite gasto até o servidor reiniciar. Já não fica.",
        "Corrigido: o mapa de calor e a racha contavam os dias pelas horas de Londres, e não pelas tuas. O que viste à noite caía no dia seguinte — e desaparecia do mapa. Agora contam pelo teu fuso, como o mapa desenha.",
      ],
      items_en: [
        "Fixed: a video link with a bad mark could stop the server for good. Opening that link was enough, without even signing in. The server now refuses the request and keeps running.",
        "Fixed: shared videos stopped working after ten minutes. Watch a three-hour film and you'd lose the picture halfway through; and a ten-minute pause would spoil the same video. The authorization now lasts all day.",
        "Fixed: when a video moved to a different address, the picture went blank. The server now follows the move and the video keeps showing.",
        "Fixed: the app could be made to fetch files from your own network — the computer, the box, the router. And the site where the anime is looked up could be tricked into fetching whatever it liked. Only public addresses are accepted now, and every destination is checked before it is visited.",
        "Fixed: the limit on sign-in attempts also counted the successful ones. Ten correct sign-ins in a row left you locked out, even with the right password. There's far more slack now, and only repeated mistakes get you blocked — and you can no longer swap in somebody else's address to dodge the limit.",
        "Fixed: your profile picture sometimes stayed the same after you changed it. The app asked the server for the old one and kept it. It changes now.",
        "Fixed: signing in took much longer when the account didn't exist than when it did. That difference gave away who has an account in the app. It now takes the same either way.",
        "Fixed: the watch-together room was open to everyone. Anyone with an account could post into a room they weren't in, and a member could send the whole room's browser off the app. Only people in the room can talk in it now, and the app never leaves itself.",
        "Fixed: after ten rooms, whoever had created them was left with the limit spent until the server restarted. Not any more.",
        "Fixed: the heatmap and the streak counted days by London time, not by yours. What you watched late at night landed on the next day — and vanished from the map. They count by your timezone now, the way the map draws.",
      ],
    },
  {
      version: "1.5.6",
      items: [
        "Corrigido: o botão de ecrã inteiro voltou a funcionar. Na 1.5.5 deixou de funcionar porque a app respondia ao pedido de autorização com um valor em vez de o aceitar — e como ninguém ia ler esse valor, o pedido ficava à espera para sempre, sem erro nenhum, sem aviso nenhum. Afetava o botão no canto do ecrã, o do leitor de vídeo, o atalho F e a cópia do código da sala de ver em conjunto.",
        "Corrigido: os títulos dos filmes e das séries passam agora a seguir o idioma que escolheste. Antes o idioma dos títulos era uma definição à parte e o padrão era inglês — por isso escolher português na interface não mudava nada nos títulos. Agora existe uma opção «Igual à interface» e é essa que vem por omissão. Se já tinhas escolhido «Inglês» à mão, passou a «Igual à interface» uma vez só.",
        "Corrigido: a tua biblioteca, o «Continua a ver» e os perfis públicos mostravam os títulos no idioma em que tinham sido guardados e nunca mais mudavam sozinhos. Agora mostram no idioma que escolheste — e sem apagar nada do que tens.",
        "Corrigido: alguns botões das Definições estavam por traduzir e apareciam sempre em português mesmo com a interface noutro idioma: «Esconder» e «Mostrar» no conteúdo adulto, os nomes dos idiomas e mais alguns.",
        "Corrigido: quando mudas o idioma da interface, os títulos da página inicial, da pesquisa, das categorias e da ficha de um título actualizam-se sozinhos. Antes era preciso recarregar a página à mão.",
        "Interno: quando um pedido de ecrã inteiro é recusado, a app escreve agora o motivo na consola em vez de falhar em silêncio.",
      ],
      items_en: [
        "Fixed: the fullscreen button works again. In 1.5.5 it stopped because the app answered the permission request with a value instead of accepting it — and since nothing was ever going to read that value, the request just sat there forever, with no error and no warning. It hit the corner button, the video player button, the F shortcut, and copying the watch-together room code.",
        "Fixed: film and series titles now follow the language you picked. Before, the title language was a setting of its own and the default was English — so choosing Portuguese for the interface didn't change a single title. There's now a \"Same as the interface\" option and that's what it defaults to. If you had deliberately picked \"English\", it became \"Same as the interface\" once.",
        "Fixed: your library, \"Continue watching\" and public profiles showed titles in whatever language they happened to be saved in, and never changed on their own after that. They now follow the language you picked — and nothing you have is deleted.",
        "Fixed: some Settings buttons were never translated and always showed in Portuguese even with the interface in another language: \"Hide\" and \"Show\" under adult content, the language names, and a few more.",
        "Fixed: when you change the interface language, the titles on the home page, in search, in categories and on a title's page now refresh by themselves. Before you had to reload the page by hand.",
        "Internal: when a fullscreen request is refused, the app now writes the reason to the console instead of failing silently.",
      ],
    },
  {
      version: "1.5.5",
      items: [
        "Corrigido: alguns animes apareciam sem episódios. A lista vinha vazia de um dos sites que consultamos e a app aceitava isso sem tentar mais nada. Agora tenta todos, e se mesmo assim não trouxer os títulos, mostra os episódios que sabe que existem — em vez de escrever «Temporada 1 (0 eps)» e não ter mais para mostrar.",
        "Corrigido: a app ficou mais difícil de abusar. Já não se pode tentar palavra-passe nenhuma vezes sem parar nem criar contas apresse; os vídeos partilhados e as salas de ver em conjunto só entram com identificação; e os caminhos que traziam legendas ou vídeos de fora deixaram de aceitar pedidos sem uma marca de que vêm da app.",
        "Corrigido: nas listas e nos comentários, a tua fotografia de perfil já não é carregada uma vez por cada pessoa. Passa a ser buscada uma só vez: a página fica muito mais leve e a lista abre mais depressa.",
        "Novo: a fonte que escolheste passa a ser lembrada. Escolhes uma num episódio e os seguintes já abrem nessa fonte, sem teres de escolher de cada vez. Se essa fonte deixar de funcionar, volta ao normal sozinha.",
        "Corrigido: quando o vídeo directo de um anime e o normal dão o mesmo, já não aparecem como duas opções iguais.",
        "Corrigido: a app já não pode ser mandada abrir páginas da internet sozinha quando carrega um vídeo, e só pede o que tem mesmo a ver.",
        "Corrigido: as atualizações já não ficam a meio. Se o envio falhar depois de a versão estar criada, o que faltou é enviado sozinho e depois verificado — antes havia versões que apareciam na página de atualizações sem ficheiro para instalar.",
      ],
      items_en: [
        "Fixed: some anime showed up with no episodes. The list came back empty from one of the sites we ask and the app took that without trying anything else. Now it tries them all, and if the titles still don't come, it shows the episodes it knows exist — instead of writing \"Season 1 (0 eps)\" and having nothing to show.",
        "Fixed: the app is harder to abuse. You can no longer try passwords endlessly or create accounts in a hurry; shared videos and watch-together rooms now need to sign in; and the paths that brought in subtitles or videos from elsewhere no longer accept requests that don't carry a mark saying they come from the app.",
        "Fixed: in lists and comments, your profile picture is no longer loaded once per person. It's fetched just once: pages get much lighter and lists open faster.",
        "New: the source you pick is now remembered. Choose one on an episode and the following ones open on that source, without choosing every time. If that source stops working, it goes back to normal on its own.",
        "Fixed: when an anime's direct video and the normal one give the same thing, they no longer show up as two identical options.",
        "Fixed: the app can no longer be made to open web pages on its own while loading a video, and it only asks for what it actually has open.",
        "Fixed: updates no longer stop halfway. If the upload fails after the version is created, whatever was missing is sent on its own and then checked — before, versions would show up on the updates page with no file to install.",
      ],
    },
  {
      version: "1.5.4",
      items: [
        "Corrigido: a app já não fica 40 segundos a dizer que o servidor está a acordar. O ecrã de espera desapareceu: a app abre logo, mesmo quando o servidor de dados tarda ou não responde. Se algo não carregar, é a parte concreta que não carregou que mostra o seu estado, em vez de um ecrã inteiro a dizer uma coisa que ninguém sabe ser verdade.",
        "Novo: os primeiros 60 segundos. Quando crias a conta, a app pergunta de onde queres trazer os títulos, que genres te interessam e que cor queres. Só aparece a quem ainda não tem nada, e só uma vez.",
        "Novo: barra de navegação em baixo no telefone. Os separadores ficam ao alcance do dedo, e o que não cabia foi para um menu.",
        "Corrigido: no telefone, a barra de cima deixava o \"Início\" cortado e os botões ficavam por cima dela, o que fazia tocar no sino responder a outra coisa.",
      ],
      items_en: [
        "Fixed: the app no longer sits for 40 seconds saying the server is waking up. The waiting screen is gone: the app opens straight away, even when the data server is slow or not answering. If something doesn't load, it's that specific part that shows its own state, instead of a full screen claiming something we don't actually know to be true.",
        "New: the first 60 seconds. When you create your account, the app asks where you want to bring your titles from, which genres you're into and which colour you want. It only shows to people who don't have anything yet, and only once.",
        "New: a navigation bar at the bottom on phones. The tabs are within thumb reach, and what didn't fit went into a menu.",
        "Fixed: on phones, the top bar left \"Home\" cut off and the buttons sat on top of it, so tapping the bell answered something else.",
      ],
    },
    {
    version: "1.5.3",
    items: [
      "Novo: uma vista por data na tua lista. Mostra quando marcaste cada filme como visto, mês a mês, numa linha do tempo. A partir de agora a app guarda essa data; o que já estava visto aparece separado, sem mês, porque não se sabe quando o viste.",
      "Novo: metas e desafios. Escolhes quanto queres ver por ano (10, 25, 50, 100, 200 ou 365) e ves um anel a encher. Há também um desafio de ver um filme de cada década desde 1930.",
      "Novo: nas estatísticas, dois gráficos novos — de que décadas são os teus filmes e a que horas mexes mais na app.",
      "Novo: podes descarregar uma imagem com o resumo do teu ano, para partilhar onde quiseres.",
      "Corrigido: a barra de pesquisa já volta ao normal depois de escreveres. Ficas com o menu de volta e, se quiseres corrigir o que procuraste, basta tocar outra vez na pesquisa.",
      "Corrigido: as letras dos meses nos gráficos estavam tortas — aparecia “Jan Fev Abr Jun” em vez de um de cada dois.",
    ],
    items_en: [
      "New: a date view in your library. It shows when you marked each film as watched, month by month, on a timeline. From now on the app records that date; what was watched before appears separately, with no month, because there is no telling when you watched it.",
      "New: goals and challenges. You choose how much you want to watch a year (10, 25, 50, 100, 200 or 365) and see a ring fill up. There is also a challenge to watch a film from every decade since 1930.",
      "New: two new charts on the stats page — which decades your films are from, and the hours you use the app most.",
      "New: you can save an image with your year in review, to share wherever you like.",
      "Fixed: the search bar now goes back to normal after you type. You get the menu back, and if you want to correct what you searched for, you just tap search again.",
      "Fixed: the month labels on the charts were wrong — they read \"Jan Feb Apr Jun\" instead of every other one.",
    ],
  },
  {
    version: "1.5.2",
    items: [
      "Corrigido: o fundo escolhido nas Definições não aparecia. A imagem ficava escondida atrás de uma cor escura, por isso o ecrã continuava preto como se não houvesse nada.",
      "Corrigido: o mesmo atingia todos os outros estilos de fundo (o brilho, a aurora, a malha, os pontos, a grelha) — nenhum deles aparecia.",
    ],
    items_en: [
      "Fixed: the background chosen at the bottom of Settings wasn't showing. The background image was hidden behind a dark colour, so the screen stayed black as if nothing had been set.",
      "Fixed: the same problem affected every other background style (glow, aurora, mesh, dots, grid) — none of them were showing.",
    ],
  },
  {
    version: "1.5.1",
    items: [
      "Corrigido: a app ficava presa no ecrã «a carregar» em vez de abrir. Acontecia quando a app acorda o servidor partilhado — já agora, quem tem o servidor na mão não vê este ecrã de todo.",
    ],
    items_en: [
      "Fixed: the app could get stuck on the \"connecting\" screen instead of opening. It happened when the app wakes up the shared server — and now, if you already have that server up, you don't see this screen at all.",
    ],
  },
  {
    version: "1.5.0",
    items: [
      "Corrigido: as novidades da 1.4.9 estavam só em português — quem tem a app em inglês via agora a versão em inglês dessa e de todas as versões novas daqui em diante.",
    ],
    items_en: [
      "Fixed: the 1.4.9 notes were only in Portuguese — if your app is in English you now get the English version of those, and of every new version from now on.",
    ],
  },
  {
    version: "1.4.9",
    items: [
      "Corrigido: a versão web ficava com o ecrã todo preto enquanto o servidor estava a acordar — e canse até um minuto, sem dizer nada. Agora aparece logo o nome da app a carregar, com uma mensagem que vai mudando e a dizer há quanto tempo vai.",
      "Corrigido: se as tuas preferências se corrompessem, a app perdia-as sem avisar (a imagem de fundo desaparecia e o ecrã ficava preto). Agora guarda uma cópia e escreve um aviso.",
      "Melhorado: se não houver espaço no navegador para guardar uma imagem de fundo, as Definições avisam em vez de fingir que guardaram — antes a imagem desaparecia ao fechar a app.",
    ],
    items_en: [
      "Fixed: the web version showed a completely black screen while the server was waking up — it can take up to a minute, with no sign of what was happening. Now the app name appears straight away, with a message that changes and tells you how long it's been.",
      "Fixed: if your preferences got corrupted, the app lost them without saying anything (the background image disappeared and the screen went black). Now it keeps a copy and writes a warning.",
      "Improved: if the browser has no room to save a background image, the Settings say so instead of pretending they saved it — before, the image vanished when you closed the app.",
    ],
  },
  {
    version: "1.4.7",
    items: [
      "Novo: o player tem agora barra de controlos própria — play, barra de progresso, tempo, volume e ecrã inteiro, todos no sítio certo. O botão de legendas já não choca com nada.",
      "Novo: a qualidade do vídeo mudou-se para dentro dessa barra. O botão mostra a resolução que está a dar (1080p, 720p…) e o menu só aparece quando o episode tem mesmo mais que uma.",
      "Nota: muitos episódios só têm uma qualidade disponível — isso é do site, não da app. Onde há várias, agora dá para escolher.",
      "Corrigido: os torrents também ficaram com a barra nova (o botão de ecrã inteiro que estava no canto passou para a barra).",
      "Corrigido: quando um vídeo não existe no site, a app agora diz isso logo. Antes respondia «está tudo bem» com a página de erro disfarçada de lista de reprodução, e o erro só aparecia mais tarde.",
    ],
    items_en: [
      "New: the player now has its own control bar — play, progress bar, time, volume and fullscreen, all in the right place. The subtitles button no longer collides with anything.",
      "New: video quality moved into that bar. The button shows the resolution you're watching at (1080p, 720p…) and the menu only appears when the episode really has more than one.",
      "Note: many episodes only have one quality available — that's the site, not the app. Where there are several, you can now choose.",
      "Fixed: torrents now use the new bar too (the fullscreen button that was in the corner moved into the bar).",
      "Fixed: when a video doesn't exist on the site, the app now says so straight away. Before it replied \"everything's fine\" with the error page disguised as a playlist, and the error only showed up later.",
    ],
  },
  {
    version: "1.4.6",
    items: [
      "Corrigido: já dá para escolher as legendas no MegaPlay nativo. O menu estava a ser cortado pela caixa do vídeo e não se via.",
      "Corrigido: no texto que aparece no fim do episódio, o «Continua a ver» estava sempre em português mesmo com a interface em inglês.",
      "Nota: o menu de qualidade existe mas ainda não aparece — o site dá só uma qualidade (1080p), por isso não há o que escolher.",
    ],
    items_en: [
      "Fixed: subtitles can now be chosen on native MegaPlay — the menu was being clipped by the video box and wasn't visible.",
      "Fixed: in the text shown at the end of an episode, \"Continua a ver\" stayed in Portuguese even with the interface in English.",
      "Note: the quality menu exists but doesn't show yet — the site only serves one quality (1080p), so there's nothing to pick.",
    ],
  },
  {
    version: "1.4.5",
    items: [
      "Corrigido: a fonte escolhida no selector de providers passa agora a ser lembrada entre episodios (guardada no localStorage, com chave por tipo e episodio). Quando se muda de episodio, o player arranca na fonte do anterior, se ainda existir e nao estiver morta pelo health-check.",
      "Corrigido: no MegaPlay nativo já se podem escolher as legendas — o menu estava a ser cortado e não se via. O menu de qualidade também existe, mas o site só dá uma variante (1080p), por isso ainda não aparece.",
      "Corrigido: o ErrorBoundary usava `this.context.t()` quando o contexto do i18n e' a propria funcao `t` (e nao `{t}`). Isso fazia a app rebentar com um ecra em branco quando uma pagina lancava — o teu amigo viu-o no perfil. Corrigido, e agora a mensagem de erro aparece sempre, com um botao para recarregar ou voltar atras.",
      "Corrigido: no fim de um episódio, o texto que diz 'Continua a ver' estava sempre em português mesmo com a interface em inglês.",
      "Corrigido: no Compare.jsx, um `const t = displayTitle(...)` tapava o tradutor `t`, e a linha do titulo acabava por chamar uma string como se fosse funcao — a pagina /compare rebentava sempre que havia um titulo visto.",
      "Corrigido: no `Hero.jsx`, os eventos de swipe (`e.touches[0]`) usavam `t` como variavel, que tapava o tradutor dentro do componente.",
      "Corrigido: o `testar-i18n.mjs` tem agora um teste que verifica que `t` nao e' tapado por uma declaracao local num ficheiro que usa `useT()`, com uma regra estreita que nao apanha timers inofensivos.",
      "Corrigido: o harness das mutacoes (testar-pular-intro.mjs) cortava o process.exit — os sub-testes saiam com 0 mesmo quando falhavam, e o harness reportava a mutacao como nao apanhada quando a apanhara (custou uma hora). Passa a incluir o exit e imprime o que o sub-teste disse quando nao apanha.",
    ],
    items_en: [
      "Fixed: the source picked in the provider selector is now remembered across episodes (stored in localStorage, keyed by title type and episode). When changing episode, the player starts with the previous source, if it still exists and isn't dead from the health check.",
      "Fixed: subtitles can now be chosen on native MegaPlay — the menu was being clipped and wasn't visible. The quality menu exists too, but the site only serves one variant (1080p), so it doesn't show yet.",
      "Fixed: the ErrorBoundary called `this.context.t()` when the i18n context value is the `t` function itself (not `{t}`). This made the app crash with a blank white screen whenever any page threw — your friend saw it on the profile page. Fixed, and the error message now always shows, with reload/back buttons.",
      "Fixed: the text after finishing an episode said 'Continua a ver' in Portuguese even with the interface in English.",
      "Fixed: in Compare.jsx, a `const t = displayTitle(...)` overwrote the translator `t`, and the title line ended up calling a string as a function — the /compare page always crashed when there was a watched title.",
      "Fixed: in `Hero.jsx`, swipe events (`e.touches[0]`) used `t` as a variable, overwriting the translator inside the component.",
      "Fixed: `testar-i18n.mjs` now has a test that checks `t` isn't overwritten by a local declaration in a file that uses `useT()`, with a narrow rule that doesn't flag harmless timers.",
      "Fixed: the mutation harness (testar-pular-intro.mjs) cut the process.exit — sub-tests exited with 0 even when failing, and the harness reported the mutation as not caught when it was (cost an hour). It now includes the exit and prints the sub-test output when not caught.",
    ],
  },
  {
    version: "1.4.4",
    items: [
      "Novo: nos episódios de anime reproduzidos aqui dentro (MegaPlay nativo), aparece agora um botão \"Saltar a abertura\" no início e outro \"Saltar o fim\" no final, com a hora para onde salta. Se tiveres o Autoskip ligado nas Definições, a abertura salta sozinha sem botão.",
      "Corrigido: a definição Autoskip dizia que funcionava \"nos nossos players\" — nos episódios de anime isso era mentira, porque o salto dependia de um parâmetro do site.",
    ],
    items_en: [
      "New: on anime episodes played here (native MegaPlay) there's now a \"Skip the opening\" button at the start and a \"Skip the ending\" one at the end, showing the time it jumps to. If you have Autoskip on in Settings, the opening skips by itself with no button.",
      "Fixed: the Autoskip setting said it worked \"in our players\" — on anime episodes that was untrue, because the skip relied on a parameter of the site.",
    ],
  },
  {
    version: "1.4.3",
    items: [
      "Novo: na lista de fontes de anime aparece agora o MegaPlay (nativo), ao lado do de sempre. São o mesmo site, mas reproduzido aqui dentro em vez de numa página à parte — assim as legendas podem ser escolhidas, o play/pausa fica sincronizado no Watch Party, e a posição entra no \"Continua a ver\".",
      "Novo: uma fonte de anime extra a partir do catálogo do Anikoto, para os episódios que o MegaPlay não encontra. Vem no fim da lista e nunca substitui as outras.",
      "Corrigido: em baixo de tudo na app havia botões e etiquetas que estavam só em português (Apagar, Cancelar, Entrar, Utilizador, as datas do diário, os avisos de legendas). Agora estão traduzidos.",
      "Corrigido: a etiqueta das fontes avariadas dizia \"below\"; está agora \"down\".",
      "Corrigido: a app já não pode falhar a arrancar por causa do catálogo de anime.",
    ],
    items_en: [
      "New: the anime source list now has MegaPlay (native) next to the usual one. Same site, but played here instead of on a separate page — so subtitles can be chosen, play/pause syncs in Watch Party, and the position counts for \"Continue watching\".",
      "New: an extra anime source from the Anikoto catalogue, for episodes MegaPlay can't find. It comes last in the list and never replaces the others.",
      "Fixed: there were buttons and labels only in Portuguese (Delete, Cancel, Join, Username, the diary dates, the subtitle warnings). They're translated now.",
      "Fixed: the broken-source label said \"below\"; it now says \"down\".",
      "Fixed: the app can no longer fail to start because of the anime catalogue.",
    ],
  },
  {
    version: "1.4.2",
    items: [
      "Melhorado: ver um episódio sem Real-Debrid começa logo. Antes ficava à espera de o ficheiro inteiro acabar de descarregar — agora começa a tocar enquanto vai buscando.",
      "Melhorado: as partes do vídeo que estás a ver chegam primeiro, em vez de irem todas ao mesmo ritmo.",
      "Corrigido: quando um torrent não tem ninguém, a app diz isso e deixa-te escolher outro em vez de ficar a carregar para sempre.",
      "Corrigido: mais de 50 textos que estavam só em português (botões como Apagar, Entrar, Utilizador, Conquistas, as datas do diário, os avisos de legendas) estão agora traduzidos.",
      "Corrigido: a etiqueta das fontes avariadas dizia “below”; está agora “down”.",
    ],
    items_en: [
      "Improved: watching an episode without Real-Debrid now starts straight away. Before it waited for the whole file to finish downloading — now it plays while it fetches.",
      "Improved: the parts of the video you're watching arrive first, instead of everything coming at the same rate.",
      "Fixed: when a torrent has nobody seeding it, the app says so and lets you pick another one instead of loading forever.",
      "Fixed: over 50 texts that were only in Portuguese (buttons like Delete, Join, Username, Achievements, the diary dates, the subtitle warnings) are now translated.",
      "Fixed: the broken-source label said “below”; it now says “down”.",
    ],
  },
  {
    version: "1.4.1",
    items: [
      "Novo: no site (meida.onrender.com) aparece um botão no topo para descarregar a app para o computador. Na app já instalada não aparece — não faz sentido oferecer a quem já tem.",
    ],
    items_en: [
      "New: on the website (meida.onrender.com) there's a button at the top to download the app for your computer. It doesn't appear in the installed app — there's no point offering it to someone who already has it.",
    ],
  },
  {
    version: "1.4.0",
    items: [
      "Tradução completa da interface para português e inglês (284 textos de interface + 46 mensagens de erro do servidor).",
      "Correção: comentários aninhados aceitam respostas a respostas (até 30 níveis), com citação do pai.",
    ],
    items_en: [
      "Complete interface translation (284 texts + 46 server errors).",
      "Fix: nested comments accept replies to replies (up to 30 levels), with quote of parent.",
    ],
  },
  {
    version: "1.3.9",
    items: [
      "Nova aba Estatisticas (`/stats`): as seis figuras da biblioteca, mais tempo visto, mais um histograma das notas e a decada favorita. O tempo so' conta a partir de agora — antes nao se media. A decada so' conta os titulos com ano guardado; abre a ficha de alguns e ela fica mais firme.",
      "Quando abres uma ficha, o ano guarda-se automaticamente. O import do MAL e do Letterboxd tambem traz o ano. Corre `scripts/preencher-anos.mjs` se quiseres preencher o resto.",
      "Corrigido: responder a uma resposta agora funciona (o fio e' real, com citacao do pai e limite de 30 niveis). A notificacao vai para a pessoa certa.",
      "Corrigido: o tempo visto nao contava saltos para a frente nem recuos para ver de novo. O limite de 120 s impede contar o que nao se viu.",
    ],
    items_en: [
      "New Statistics tab (`/stats`): the six figures from your library, plus time watched, a histogram of your ratings and your favourite decade. Time only counts from now on — it wasn't measured before. The decade only counts titles that have a year saved; open a few more and it gets firmer.",
      "When you open a title page, its year is now saved automatically. Importing from MyAnimeList or Letterboxd brings the year too. Run `scripts/preencher-anos.mjs` if you want to fill in the rest.",
      "Fixed: replying to a reply now works (the thread is real, with a quote of what you're replying to and a 30-level limit). The notification goes to the right person.",
      "Fixed: time watched wasn't counting forward seeks or rewinds. The 120-second limit stops counting what you didn't watch.",
    ],
  },
  {
    version: "1.3.8",
    items_en: [
      "New: you can @mention someone in a comment, like on TikTok or Instagram. Type @ and a list appears; choose with the arrow keys and Enter. Whoever you mention gets a notification in the bell.",
      "New: in the list of people, the ones you follow or who follow you come first, marked as \"you follow\".",
      "New: inside a comment, @name is now red and clickable to go to their profile. An email like a@b.com isn't mistaken for a mention.",
    ],
    items: [
      "Novo: podes chamar alguém num comentário, como no TikTok ou no Instagram. Escreves @ e aparece uma lista; escolhes com as setas e o Enter. Quem é chamado leva um aviso no sino.",
      "Novo: na lista de quem aparece, quem segues ou quem te segue aparece primeiro, marcado como “segues”.",
      "Novo: dentro de um comentário, o @fulano fica a vermelho e podes clicar para ir ao perfil. Um email como a@b.com não é confundido com uma chamada.",
    ],
  },
  {
    version: "1.3.7",
    items: [
      "Corrigido: ao abrir a ficha de um anime, série ou filme, aparecia o ecrã de erro “Algo correu mal”. A app não abria nenhum título — era preciso reiniciar depois de atualizar para 1.3.6. Desculpa: foi um erro meu na 1.3.6.",
      "Corrigido: o atalho da MEIDA no menu Iniciar apontava para uma pasta de compilação em vez da app instalada, e por isso deixava de funcionar. Se te aparece um atalho que não abre, apaga-o: a 1.3.7 cria-o no sítio certo.",
      "Corrigido: em computadores Windows com chip ARM (Snapdragon, por exemplo), a instalação ficava a meio — o programa não abria de todo e ficavas sem atalho no ambiente de trabalho. Agora o instalador leva a versão completa para qualquer computador, ARM incluído. Corre um bocadinho mais devagar aí, porque é emulado.",
    ],
  },
  {
    version: "1.3.6",
    items: [
      "Corrigido: o que aparecia no Discord já não contava tempo quando o vídeo está parado. Agora aparece “Pausado” e o contador pára. Antes só parava quando saías do episódio.",
      "Corrigido: nos servidores de vídeo que são uma janela por cima (o MegaPlay, o VidLove e outros), o Discord já não fica a dizer “Pausado” o tempo todo. Não sabemos se estão a dar, por isso agora aparece só o título, sem tempo a contar e sem dizer que está em pausa. Continua a aparecer que estás a ver.",
      "Corrigido: escolher um servidor de vídeo já não põe nada no Discord antes de carregares no play.",
    ],
  },
  {
    version: "1.3.5",
    items: [
      "Corrigido: quando escolhias um servidor de vídeo, ele mudava sozinho passados uns segundos — chegaste a escolher o VidLove e aparecia o VidLink sem teres pedido nada. Agora a fonte que escolhes fica até mudares de escolha.",
      "Corrigido: a barra do topo já não se mexe ao escrever na pesquisa — o fundo desfocado saltava de lado.",
      "Corrigido: ao escrever na pesquisa, o campo não aparece por cima dos botões de navegação. Agora ocupa o lugar deles.",
      "Corrigido: o campo da pesquisa já não é uma caixa de cor diferente dentro da barra.",
      "Corrigido: a linha vermelha que aparecia ao escrever na pesquisa já não sai para fora da barra.",
      "Corrigido: a barra do topo já não fica esticada com um espaço vazio quando a pesquisa está fechada.",
    ],
  },
  {
    version: "1.3.4",
    items: [
      "Corrigido: o aviso “a carregar” ficava no canto do vídeo mesmo com o vídeo a passar, e o servidor de vídeo mudava sozinho uns segundos depois de começares. Acontecia por causa de uma verificação interna que acabava a correr duas vezes.",
      "Novo: a tua biblioteca no perfil passou a ter páginas. Antes eram as 700 ou tal títulos todos de uma vez, sem se ver o fim; agora são 60 por página.",
      "Novo: podes dar “gostar” a um comentário. Antes o coração lá estava mas não se percebia que era um botão, e o número só aparecia quando alguém já tinha gostado. Agora a contagem está sempre visível e o coração fica preenchido quando já deste gosto.",
      "Novo: as datas dos comentários passaram a ser relativas: “agora mesmo”, “há 10 segundos”, “há 3 minutos”, “há 2 dias”. Passa a data só depois de uma semana.",
      "Corrigido: no comentário já não se escreve o tempo em segundos. Podes escrever 2:05 ou 125, e há um botão que põe o momento em que estás a ver.",
      "Novo: sino de notificações no topo. Avisa-te quando alguém responde a um comentário teu, quando alguém gosta de um comentário teu, ou quando alguém começa a seguir-te.",
      "Corrigido: nas estatísticas do perfil, “vistos” e “para ver” apareciam em branco.",
      "Melhorado: os nomes dos géneros nas estatísticas estão agora em português.",
      "Corrigido: ao escrever na pesquisa, o fundo desfocado da barra mexia de lado.",
      "Corrigido: ao filtrar a biblioteca, se estavas numa página alta, saltavas para o fim da lista filtrada em vez de para o início.",
    ],
  },
  {
    version: "1.3.3",
    items: [
      "Corrigido: com o autoplay desligado nas definições, o vídeo do MegaPlay começava na mesma. Não há forma de o travar pelo lado do sítio, por isso agora o vídeo só carrega depois de carregares nele — assim funciona com todos os sítios, e não só com os que respeitam a definição.",
      "Novo: podes marcar um título como “Em pausa” ou “Abandonado” na ficha. Aparecem também como filtros na tua biblioteca e entram nas estatísticas do perfil.",
      "Corrigido: o perfil dizia que estavas “a ver” 389 coisas, quando era a tua lista de “para ver”. Agora são duas coisas separadas: “para ver” é a lista, e “a ver agora” é o que realmente começaste.",
      "Melhorado: as estatísticas do perfil deixaram de mostrar um gráfico que não dizia nada — quase todas as notas caíam em duas barras. Agora mostram onde estão a tua nota mais baixa, a mediana e a mais alta.",
      "Corrigido: a lista que se chamava “Mais vistos” mostrava os títulos com nota mais alta. Passou a chamar-se “Melhores notas”.",
    ],
  },
  {
    version: "1.3.2",
    items: [
      "Novo: o perfil tem uma aba de Estatísticas, com os teus géneros mais vistos, que tipos vês, como se distribuem as tuas notas e os títulos que mais te marcaram.",
      "Melhorado: o perfil deixou de ter aquela faixa com uma imagem esticada no topo, que tapava o teu nome e ficava esquisita quando o ecrã era grande. O nome é agora a coisa maior do perfil, e o bloco usa a largura toda do ecrã.",
      "Corrigido: quando acabavas um episódio de anime, o título saía do “Continua a ver” em vez de passar ao episódio seguinte. Só sai mesmo quando já não há episódios a seguir — e numa série, quando acaba a temporada, passa para a primeira da seguinte.",
      "Corrigido: as legendas deixavam de aparecer em alguns episódios. Era o mesmo problema do aviso que fica no ecrã: a app achava que o vídeo não carregou e mudava de servidor a meio, já com o vídeo a dar.",
      "Corrigido: o aviso “a carregar” ficava no canto do vídeo mesmo depois de o vídeo estar a passar.",
      "Novo: o áudio (legendado ou dobrado) fica agora guardado por título. Antes tinhas de escolher de todas as vezes, porque não se guardava — e como há animes que só existem dobrados, a escolha nas definições não resolvia.",
      "Corrigido: o 111Movies deixou de funcionar (o sítio desapareceu da internet). Passou a usar o servidor de vídeo que ficou de pé, que é mais rápido e traz legendas, Chromecast e janela flutuante.",
      "Melhorado: o bloqueador de anúncios aprendeu 16 sítios novos que passavam por ele. Entre eles havia um que estava a gravar o que fazias dentro do leitor e a mandar para a Microsoft — esse já não carrega.",
      "Melhorado: quando decides se queres legendado ou dobrado dentro da lista de transferências, a escolha também fica guardada.",
    ],
  },
  {
    version: "1.3.1",
    items: [
      "Corrigido: o vídeo começava sozinho mesmo com a reprodução automática desligada nas definições.",
      "Corrigido: o player deixava de mostrar um vídeo à partida e saltava sozinho para outro servidor. Agora só usa servidores que funcionam, e se mudar de servidor avisa-te qual falhou.",
      "Corrigido: aparecia um erro a dizer que a janela ficou em branco quando a app estava perfeitamente bem. Era um aviso falso que aparecia a cada 500 ms durante o arranque.",
      "Corrigido: quando a app consegue mesmo abrir, o erro que sobra é menos barulhento e indica onde está o registo com o detalhe.",
    ],
  },
  {
    version: "1.3.0",
    items: [
      "Melhorado: a versão no browser e a app instalada passam a ver as mesmas coisas — a mesma conta, a mesma biblioteca, os mesmos comentários. Antes cada uma tinha os seus dados.",
      "Melhorado: já não é preciso reinstalar a app para trocar de servidor de dados. Agora dá para mudar uma definição e pronto.",
      "Corrigido: se escolheste usar a app semligação partilhada, os teus dados deixam de ir para o servidor sem isso acontecer.",
    ],
  },
  {
    version: "1.2.9",
    items: [
      "Corrigido: a app deixava de abrir em vários computadores depois de uma atualização, sem dar nenhum erro — o ecrã ficava preto. Agora, antes de cada versão ser publicada, a app é verificada automaticamente e esse tipo de problema já não consegue passar despercebido.",
      "Melhorado: as versões publicadas passam por uma conferência que abre o instalador e confirma que está tudo bem dentro dele, em vez de confiar que está.",
    ],
  },
  {
    version: "1.2.8",
    items: [
      "Corrigido: os links magneto voltam a funcionar — agora sim, em qualquer computador, tanto nos de processador normal como nos mais novos.",
      "Corrigido: quando fazes a app, o programa de origem dos ficheiros é colocado já no formato certo para cada tipo de computador. Antes ia sempre o do meu computador, e por isso não funcionava nos outros.",
    ],
  },
  {
    version: "1.2.7",
    items: [
      "Corrigido: a app não abria de todo em vários computadores. Acontecia porque um componente de origem dos ficheiros tinha um programa próprio para o tipo de processador do meu computador, e em vez de mostrar a app dava um erro. Se não te abria, atualiza para esta versão.",
      "Corrigido: se usas links magneto para ver vídeos, eles deixam de funcionar em alguns computadores — o resto da app funciona normalmente.",
      "Corrigido: a app não fica mais presa numa versão antiga das novidades depois de atualizar.",
      "Corrigido: o servidor interno já não morre em silêncio — escreve um registo e mostra o erro na janela.",
    ],
  },
  {
    version: "1.2.6",
    items: [
      "Corrigido: a app abria com a janela preta. Acontecia quando o servidor interno não conseguia arrancar porque a porta já estava ocupada — fechavas a app e reabrias, e a nova não tinha tempo de ficar com a porta. Agora o servidor usa outra porta automaticamente.",
      "Corrigido: quando a app não consegue abrir, agora aparece uma janela a dizer porquê e onde está o registo do erro. Antes a janela ficava preta sem explicar nada.",
      "Corrigido: a app limpa o cache da interface ao arrancar, para as novidades não ficarem presas numa versão antiga.",
      "Corrigido: o servidor agora escreve um registo do que faz, para se poder ver o que está errado quando algo falha.",
    ],
  },
  {
    version: "1.2.5",
    items: [
      "Corrigido: a app não abria — aparecia um erro em vez de mostrar o conteúdo. Acontecia porque o programa de instalação vinha com a versão errada do motor que faz a app correr. Se a tua app está a dar erro ao abrir, atualiza para esta versão e fica resolvido.",
      "Corrigido: o botão para procurar atualizações já não precisa de ter conta. Fica também em Definições › Avançado › Atualizações, para quem ainda não criou conta.",
      "Melhorado: ao entrar na conta, o botão mostra agora uma animação de espera, para ficar claro que a app está a trabalhar e não encravada.",
      "Corrigido: o script que instala a app em PCs onde a instalação ficou a meio foi melhorado — diz o tipo de processador do PC, confirma que o programa instalado é do tipo certo e apanha a versão mais recente.",
    ],
  },
  {
    version: "1.2.4",
    items: [
      "Corrigido: se já tinhas usado a app antes de atualizar, podia acontecer a janela abrir ainda com a versão antiga em memória — a lista de novidades aparecia desatualizada e por vezes dava erro \"fail to fetch\". Agora a app vai sempre buscar a versão nova ao arrancar, por isso deixa de ficar presa na versão antiga.",
    ],
  },
  {
    version: "1.2.3",
    items: [
      "Corrigido: a app não instalava em Almost todos os computadores. O ficheiro que era descarregado tinha sido feito para o tipo de processador errado, por isso o instalador acabava sem pôr a app — só sobrando o ícone de desinstalar. Se ficaste com a app a meio, volta a instalar esta versão e fica resolvido.",
      "Novo: se a instalação correr mal, agora há um script que apaga as sobras e instala de novo sozinho, conferindo que o ficheiro não chega cortado.",
      "Melhorado: a versão web está publicada em meida.onrender.com — dá para usar a MEIDA no navegador, sem instalar nada.",
    ],
  },
  {
    version: "1.2.2",
    items: [
      "Novo: os animes ganharam uma fonte de reprodução nova, que é a primeira da lista. Traz as legendas já ligadas, vai a 1080p e, ao contrário das outras, não enche o ecrã de anúncios.",
      "Novo: a app bloqueia os anúncios dos sites de vídeo. Não tens de instalar nada — funciona dentro da app e vale para todos os sites, e o vídeo continua a passar.",
      "Corrigido: na lista de fontes de anime já não aparecem duas entradas iguais do mesmo site.",
      "Melhorado: as Definições deixaram de ser uma parede comprida para rolar. Agora estão divididas em abas (Perfil, Aparência, Reprodução, Conteúdo, Contas, Dados, Avançado) e a app lembra em qual ficaste da última vez.",
      "Melhorado: a marca de \"visto\" nos cartazes passou a ser um visto bem desenhado, em vez do rabisco que o Windows desenhava.",
      "Corrigido: às vezes a atualização não chegava a instalar e o ícone do Menu Iniciar ficava a apontar para o sítio errado, sem a app abrir. Agora a app espera pelo servidor interno antes de se atualizar.",
    ],
  },
  {
    version: "1.2.1",
    items: [
      "Novo: o Discord passa a mostrar o que estás a ver, como no Stremio — o nome do título, o episódio e o progresso. Só funciona com a app do Discord aberta no computador e não custa nada. Podes desligar quando quiseres em Definições → Discord.",
      "Corrigido: os botões de exportar e importar dados tinham um aspecto diferente do resto dos Definições.",
    ],
  },
  {
    version: "1.2.0",
    items: [
      "Novo: a tua biblioteca, o teu diário e os teus comentários passam a ficar guardados na nuvem. Assim a tua conta é a mesma em qualquer computador — se instalares esta versão noutro PC, entras com o mesmo nome e já tens tudo lá dentro.",
      "Novo: cada pessoa tem uma página de perfil, com foto, descrição e a lista do que viu. Podes ver o que os outros viram e segui-los.",
      "Novo: uma página para procurar as pessoas que usam a MEIDA.",
      "Novo: comentários nos títulos e nos episódios. Escreves o que achaste, podes marcar o minuto do vídeo a que te referes, responder a outra pessoa e dar \"gosto\".",
      "Melhorado: o vídeo NÃO vai para a nuvem. Continua a correr no teu próprio computador, por isso não fica mais lento nem depende de mais nada para ver.",
      "Melhorado: a app está mais rápida e já não se atrapalha quando fica tempo sem ser usada.",
    ],
  },
  {
    version: "1.1.3",
    items: [
      "Adicionado: no ecrã de erro \"Algo correu mal\", já tens um botão \"Voltar atrás\" para regressares à página anterior (ou ao início) — além do \"Recarregar\".",
    ],
  },
  {
    version: "1.1.2",
    items: [
      "Corrigido: ao abrir a ficha de um título (série, filme ou anime), aparecia às vezes o ecrã de erro \"Algo correu mal — Recarrega para tentar de novo\" e nada carregava. Agora a ficha abre sempre correctamente.",
    ],
  },
  {
    version: "1.1.1",
    items: [
      "Novo: nos animes, podes escolher entre \"Legendado\" e \"Dobrado\" logo na ficha do título (em cima, antes das fontes) — só para esse título, sem alterar as tuas Definições. Útil para veres um anime dobrado sem mudar o resto.",
      "Corrigido: ao tocar em \"Continua a ver\", o título abria outra vez mas às vezes na fonte errada (a primeira disponível em vez da que estavas a usar). Agora a app lembra-se da fonte e abre a mesma.",
      "Corrigido (telemóvel/tablet): os botões do seletor \"Legendado/Dobrado\" e das fontes ficavam todos juntos em ecrãs pequenos — agora quebram a linha e ficam bem espaçados.",
    ],
  },
  {
    version: "1.1.0",
    items: [
      "Novo: Real-Debrid! Liga a tua conta nas Definições (pegando o teu token em real-debrid.com/apitoken). Os torrents que já estão na cache do Real-Debrid aparecem com um selo e dão para ver de imediato, sem descarregar nada no teu computador — o Real-Debrid descarrega e a app reproduz. Os que não estão na cache são adicionados e descarregam lá também.",
      "Melhorado (torrents): agora vêm de várias fontes (Torrentio, YTS…) agrupadas na lista, por isso há mais opções e mais hipóteses de encontrar um que dê para ver logo.",
      "Novo: nas fontes de reprodução aparece uma lista de atalhos para abrir o título em sites externos (ex.: no site original), sem sair da app.",
      "Melhorado: a app abre mais depressa — as páginas só são carregadas quando as abres, em vez de tudo de uma vez.",
      "Melhorado: os teus dados são guardados com mais segurança — a app faz uma cópia de segurança automática e, se alguma vez um ficheiro se corromper, recupera sozinha sem perderes nada.",
      "Melhorado: o Watch Party deixou de depender de um serviço externo (Supabase) — agora funciona no próprio servidor da app, por isso continua a funcionar sempre e sem precisares de contas de terceiros.",
      "Melhorado (telemóvel/tablet): em ecrãs pequenos o menu, as fichas e o slideshow adaptam-se automaticamente; e em ecrãs muito largos o conteúdo fica centrado, sem se esticar.",
      "Novo: no slideshow podes passar para o título seguinte com um gesto (arrastar para o lado) no ecrã táctil.",
    ],
  },
  {
    version: "1.0.0",
    items: [
      "Novo: conquistas e racha diário! Abre o menu da conta e carrega em 'Conquistas' para ver as tuas medalhas (ex.: 'Primeiro passo', 'Otaku', 'Implacável') e quantos dias seguidos estás ativo.",
      "Melhorado: podes agora guardar um backup da tua lista e diário. Nas Definições, em 'Os teus dados', carrega 'Exportar JSON' ou 'Exportar CSV' para descarregar tudo; e 'Importar dados' para voltar a carregar um ficheiro que exportaste antes.",
      "Melhorado: nos cartões (home, pesquisa, categorias) aparece um botão '+' para adicionar rapidamente à watchlist ou marcar como visto, sem ter de abrir cada ficha. A tua nota também aparece directamente no cartão.",
      "Melhorado: na ficha dos títulos, já vês a teu nota lado a lado com a média da comunidade numa barra, para comparares rapidamente.",
      "Corrigido: a déploy na Render falhava por não instalar as dependências da web (vite). Build reconfigurada para instalar tudo antes de compilar.",
    ],
  },
  {
    version: "0.9.9",
    items: [
      "Corrigido: quando um site de filmes deixava de funcionar, o leitor ficava preso no \"a carregar\" com o ecrã vazio. Agora, se a fonte não responder em 15 segundos, a app muda sozinha para a próxima — sem precisares de fazer nada.",
      "Melhorado: as fontes que estão em baixo aparecem riscadas na lista e a app já não as tenta usar por defeito.",
      "Melhorado: a app verifica as fontes com mais frequência (6 em 6 horas em vez de 24 em 24), para estar mais atualizada.",
      "Fontes de reprodução: removidas duas fontes que funcionavam mal — uma era muito lenta (e dava sempre o filme dobrado) e a outra mostrava a página mas o vídeo falhava. As restantes ficaram ordenadas das mais rápidas para as mais lentas.",
      "Melhorado (torrents): cada download mostra agora se dá para ver logo no browser (✓) ou se é provável que não funcione (⚠ .mkv). Novo filtro para ver só os que funcionam, e a mensagem de erro explica-te isso.",
      "Melhorado (torrents): novo botão para parar um download a meio (libera espaço e ligações). Mais formas de organizar a lista (por qualidade, por tamanho) e filtros.",
      "Melhorado (legendas): menos falhas ao carregar as legendas quando se pedem várias ao mesmo tempo.",
      "Corrigido: ao tocar em \"Continua a ver\", a série às vezes abria na temporada certa mas no episódio errado (no 1º em vez de onde ficaste) — agora retoma sempre no episódio certo.",
      "Novo: \"Compara as tuas notas\" (menu do perfil) — vês dois títulos que já viste lado a lado e, no meio, podes ajustar a tua nota de cada um (escreves na caixa ou usas ↑/↓ para subir/baixar de 1 em 1). Serve para comparares as tuas notas com as da comunidade.",
      "Novo: nas fichas dos títulos, o botão \"Comparar avaliação\" — abre uma janela em que o título atual fica de um lado e um que já viste do outro; sobes/baixas a nota do título atual com ↑/↓ e podes trocar a referência para continuares a comparar.",
      "Corrigido: as Definições podiam ficar em branco enquanto a app ainda estava a arrancar — agora mostra \"A testar fontes...\" e, se algo correr mal, aparece uma mensagem com um botão para recarregar.",
    ],
  },
  {
    version: "0.9.6",
    items: [
      "Novo: liga a tua conta AniList nas Definições. A app passa a marcar episódios vistos no AniList automaticamente (quando o MyAnimeList não está ligado) e, se ligares **as duas**, faz uma sincronização entre elas: compara o progresso entre as duas contas e usa sempre a mais avançada — nada do que já marcaste se perde.",
      "Importa a tua lista completa do AniList (o que já viste, a ver, watchlist, notas) com um botão, e podes sincronizar de novo a qualquer momento.",
      "Melhorado: catálogos e pesquisas agora ficam guardados no computador — se um site de informação estiver em baixo, a app usa os últimos dados em vez de ficar sem resultados.",
    ],
  },
  {
    version: "0.9.5",
    items: [
      "Novo: modo offline da \"A minha lista\" — sem internet, a lista continua a abrir com os títulos, cartazes, notas e géneros que já tinham sido carregados alguma vez (um aviso discreto diz que estás sem internet; os dados em falta são preenchidos quando a rede voltar).",
    ],
  },
  {
    version: "0.9.4",
    items: [
      "Melhorado: \"A minha lista\" abre agora quase instantaneamente — as notas do Letterboxd e as fichas são carregadas em segundo plano e aparecem mal estejam prontas (antes podia demorar vários segundos sempre que a app arrancava).",
      "Acessibilidade: ao navegar com o teclado (Tab) aparece agora um contorno visível à volta da opção onde estás, e os botões que só mostram um ícone passaram a ter descrição para leitores de ecrã.",
    ],
  },
  {
    version: "0.9.3",
    items: [
      "Corrigido: ao abrir um filme, série ou anime, o ecrã podia ficar preto (a página não abria) — agora os detalhes abrem normalmente.",
    ],
  },
  {
    version: "0.9.2",
    items: [
      "Nova animação de carregamento: enquanto a app está a trabalhar (por exemplo, ao mudar de Filmes/Séries/Anime ou a abrir páginas), aparece um anel animado com \"A carregar\" e pontinhos a mexer — já não ficas sem saber se está mesmo a funcionar.",
      "O \"o que mudou\" passou a abrir sempre na versão certa, mesmo quando a versão instalada não está na lista de novidades.",
      "Nas Definições, o idioma dos títulos passou a mostrar primeiro \"Português\" e depois \"Inglês\", como nas outras opções de idioma.",
      "Corrigido: mudar o idioma das sinopses já não muda o idioma dos géneros ao mesmo tempo (os géneros ficam no idioma que estavam).",
      "Novas fontes de reprodução: SuperEmbed, VidAPI e MegaEmbed (filmes e séries).",
      "Novas fontes de reprodução: SMASHYStream (filmes e séries) — player com legendas em vários idiomas.",
      "Legendas: o português de Portugal (PT) passou a ser preferido em relação ao português do Brasil (PT-BR) — nos resultados do OpenSubtitles e na escolha automática da legenda.",
      "Corrigido: no \"Escolhe algo para mim\" de anime, os géneros podiam não carregar e a escolha podia falhar quando o MyAnimeList estava instável — agora carregam e a escolha usa a AniList como reserva.",
      "Anime: nova fonte MegaVid (legendado/dobrado), agora também a fonte default do anime.",
      "Anime: removida a fonte MegaPlay, que deixou de funcionar (dava erro para todos os títulos).",
      "Anime: removida a fonte VidPlus, que deixou de funcionar e ficou redundante com o MegaVid.",
      "Anime: removida a fonte VidLink (no anime não devolvia stream; continua a funcionar em filmes e séries).",
      "Corrigido: quando o MyAnimeList falha, a app passa a usar automaticamente uma fonte alternativa de catálogo (Tenrai) antes de desistir — catálogo, pesquisa, géneros e episódios continuam a funcionar.",
      "Melhorado: as fichas de anime (catálogo, pesquisa, detalhes e episódios) ficam agora guardadas no computador — se o MyAnimeList e a fonte alternativa estiverem ambos em baixo, a app usa os últimos dados conhecidos em vez de mostrar páginas vazias.",
      "Novo: atalhos de teclado no player — Espaço ou K para reproduzir/pausar, setas ←/→ para saltar 10 segundos, setas ↑/↓ para o volume, M para mudo e F para ecrã inteiro.",
      "Corrigido: no manga, os géneros podiam não carregar quando o MyAnimeList estava instável — agora usam a fonte alternativa e o que ficou guardado, como o anime.",
      "Melhorado: quando o MyAnimeList está em baixo, a app demora agora muito menos a obter catálogo, géneros e episódios (passa logo para a fonte alternativa em vez de insistir várias vezes).",
      "Novo: botão \"Trailer\" nas fichas de filmes, séries e anime — abre o trailer oficial (YouTube) sem sair da app.",
      "Novo: as fontes de reprodução são agora testadas automaticamente 1x por dia — as que estiverem em baixo aparecem sinalizadas na lista (riscadas, com \"em baixo\") e a app deixa de escolher por defeito uma fonte partida.",
      "Novo: listas personalizadas — podes criar as tuas listas (\"Para ver\", \"Favoritos\", listas temáticas), adicionar filmes/séries/anime com o botão \"+ Lista\" nas fichas, e vê-las na página \"A minha lista\" (criar, renomear, apagar e remover títulos).",
      "Novo: \"Continua a ver\" retoma agora mesmo a meio de um episódio — nos torrents e nos players sem anúncios, a posição é guardada automaticamente e os cards mostram uma barra de progresso; ao voltar, o vídeo começa onde ficaste (se mudares de episódio, recomeça do início).",
    ],
  },
  {
    version: "0.9.1",
    items: [
      "A aba Anime volta a carregar mesmo quando o MyAnimeList está em baixo: a app usa a AniList como reserva para manter catálogo, pesquisa e filtros a funcionar.",
      "A pesquisa de anime ficou mais resistente a falhas temporárias dos sites de onde vêm os dados.",
    ],
  },
  {
    version: "0.9.0",
    items: [
      "Removidas as fontes que não funcionavam (VidSrc.cc, VidSrc, VidSrc.su e Embed.su): davam erro de vídeo e/ou eram bloqueadas por alguns operadores, obrigando a mexer no DNS. Ficam as que funcionam sem mexer em nada: VidFast, VidLink, MoviesAPI, 2Embed e 111Movies.",
      "A aba \"Sem anúncios\" (filmes/séries) deixa de aparecer quando não está configurada — só confundia. Para legendas em português usa os Torrents: o leitor próprio liga a legenda PT automaticamente.",
    ],
  },
  {
    version: "0.8.9",
    items: [
      "Fontes atualizadas: removido o AutoEmbed (domínio morto), o VidSrc.vip passou a VidSrc.su e o MoviesAPI passou para o domínio novo (moviesapi.to).",
    ],
  },
  {
    version: "0.8.8",
    items: [
      "A fila \"Filmes mais bem avaliados\" (Início e Filmes) passou a ser ordenada pela nota da comunidade do Letterboxd, não pela do TMDB — deixam de aparecer lá estreias com poucos votos e nota inflacionada (ex.: o \"Swapped\").",
    ],
  },
  {
    version: "0.8.7",
    items: [
      "Notas de filmes mais fiáveis: passam a ser a média da comunidade do Letterboxd (em vez do TMDB, que em estreias com poucos votos dava notas erradas, tipo 9 num filme fraco). Aplica-se aos detalhes e à tua lista (corrige também as que já estavam guardadas).",
    ],
  },
  {
    version: "0.8.6",
    items: [
      "Mangá \"Para ler\": nos géneros podes escolher entre \"Todos (E)\" — tem de ter todos — e \"Qualquer (OU)\" — basta ter um.",
    ],
  },
  {
    version: "0.8.5",
    items: [
      "Mangá \"Para ler\": passou a ter também filtro por Estado (Completo, A publicar, Em pausa, Descontinuado), e os cartões mostram esse estado.",
    ],
  },
  {
    version: "0.8.4",
    items: [
      "Mangá \"Para ti\": o botão passou a ser \"Mais recomendações\" e traz títulos NOVOS de cada vez (deixou de repetir os mesmos).",
      "Mangá \"Para ler\": já dá para filtrar por tipo e género e ordenar por nota ou título (crescente/decrescente).",
    ],
  },
  {
    version: "0.8.3",
    items: [
      "O Mangá saiu da barra de cima (estava a deixá-la grande) e passou a ser uma opção dentro de \"Escolhe algo para mim\" (o dado).",
      "Na procura de mangá já podes escolher vários estados ao mesmo tempo (ex.: Completo + A publicar).",
      "Nova ordenação por Nota, crescente ou decrescente, na procura de mangá.",
      "Corrigida a escrita: passou a dizer \"Mangá\".",
    ],
  },
  {
    version: "0.8.2",
    items: [
      "Manga: já podes escolher vários tipos ao mesmo tempo (ex.: Manhwa + Manhua).",
      "Manga: nova opção \"Esconder o que já tenho na lista\" na procura por filtros — só te mostra coisas novas (precisa do MyAnimeList ligado).",
      "Manga: novo separador \"Para ler\" que mostra a tua lista de plan to read do MyAnimeList (como uma watchlist).",
      "As recomendações \"Para ti\" deixaram de sugerir títulos que já tens na lista.",
    ],
  },
  {
    version: "0.8.1",
    items: [
      "Nova secção Manga (Manhwa & Manhua)! Em \"Para ti\", recomendamos com base nas tags que mais lês na tua lista do MyAnimeList. Em \"Procurar por filtros\", escolhes o tipo (manhwa/manhua/...), o estado (completo, a publicar...) e os géneros/temas (ex.: Romance, Viagem no tempo) e trazemos títulos com essas tags. Os cartões abrem a página do MAL para leres/adicionares à lista.",
      "A sinopse do slideshow ficou com uma sombra mais forte (lê-se melhor sobre imagens claras).",
    ],
  },
  {
    version: "0.8.0",
    items: [
      "No slideshow (sobretudo no Anime), os títulos muito grandes deixam de empurrar a informação e os botões para fora — o título encolhe conforme o tamanho e limita-se a 2 linhas.",
    ],
  },
  {
    version: "0.7.9",
    items: [
      "Podes escolher o idioma dos géneros (Português ou Inglês) à parte das sinopses, nas Definições.",
    ],
  },
  {
    version: "0.7.8",
    items: [
      "No slideshow, o título fica em cima e a informação/sinopse/botões em baixo.",
      "O slideshow de Anime passou a ter o mesmo tamanho dos outros, e a sinopse usa reticências quando é grande (deixa de cortar de forma estranha).",
    ],
  },
  {
    version: "0.7.7",
    items: [
      "Nova opção nas Definições: mostrar conteúdo adulto de anime (NSFW/hentai) na pesquisa, nos filtros de género e no \"Escolhe algo para mim\". Vem desligada por defeito.",
    ],
  },
  {
    version: "0.7.6",
    items: [
      "Já dá mesmo para usar uma imagem do PC como avatar (antes dava erro \"avatar inválido\").",
      "No slideshow, o título e a informação passam para o topo.",
    ],
  },
  {
    version: "0.7.5",
    items: [
      "O estilo de fundo (padrão ou imagem) passa a cobrir a página toda, mesmo ao fazer scroll — acabou aquele retângulo só com a cor.",
      "O avatar de perfil também pode ser uma imagem do teu computador (não só um link).",
    ],
  },
  {
    version: "0.7.4",
    items: [
      "Slideshow do Anime: a caixa ficou mais baixa para os banners (que são largos e baixos) encaixarem sem ficarem ampliados.",
    ],
  },
  {
    version: "0.7.3",
    items: [
      "Slideshow: título e descrição com sombra (lê-se melhor) e afastados da seta da esquerda.",
      "Slideshow: as imagens ficam menos \"esticadas\"/com menos zoom.",
      "Nas páginas de detalhe, o teu wallpaper volta a aparecer à volta da imagem (sem ficar um bloco escuro).",
    ],
  },
  {
    version: "0.7.2",
    items: [
      "Atualizações mais leves: o instalador deixou de incluir ficheiros desnecessários, por isso ocupa menos espaço e descarrega mais depressa (continua a baixar só o que mudou).",
    ],
  },
  {
    version: "0.7.1",
    items: [
      "O slideshow passou a aparecer também na página de Anime (com as imagens widescreen do AniList).",
    ],
  },
  {
    version: "0.7.0",
    items: [
      "O slideshow do banner passou a ter setas para a esquerda/direita, além das bolinhas.",
    ],
  },
  {
    version: "0.6.9",
    items: [
      "O slideshow do banner passou a ser uma caixa arredondada por cima do fundo (estilo miruro) — o teu wallpaper aparece à volta, sem misturas estranhas.",
      "Nas páginas de detalhe, o fundo deixou de estar desfocado e o texto ganhou sombra para se ler bem.",
      "Os géneros do \"Escolhe algo para mim\" aparecem agora no teu idioma (filmes, séries e anime).",
      "O botão \"Procurar atualização\" está sempre visível e diz-te quando já estás na versão mais recente.",
    ],
  },
  {
    version: "0.6.8",
    items: [
      "O destaque no Início, Filmes, Séries e Anime passou a ser um slideshow que vai rodando entre vários títulos (com bolinhas para navegar).",
      "Novo botão \"Procurar atualização\" no menu da conta.",
    ],
  },
  {
    version: "0.6.7",
    items: [
      "O botão das novidades passou a ser um botão isolado no canto superior direito.",
      "Nas páginas de detalhe, a imagem de fundo deixa de ficar sobreposta ao teu wallpaper — fica limpa, a fundir-se no fundo da página.",
      "Novo ícone de câmara de cinema para os Filmes.",
    ],
  },
  {
    version: "0.6.6",
    items: [
      "Na janela das novidades há agora uma lista de versões à esquerda — podes ver também as atualizações antigas (abre na mais recente).",
    ],
  },
  {
    version: "0.6.5",
    items: [
      "A janela das novidades volta a aparecer centrada no ecrã (estava a ficar cortada no topo).",
    ],
  },
  {
    version: "0.6.4",
    items: [
      "Novo botão de avançar (→) ao lado do voltar atrás.",
      "As novidades passam a ter um botão no topo (📢) para as veres quando quiseres — com um aviso quando há algo novo.",
      "O fundo das páginas de detalhe funde-se agora com o teu wallpaper, seja qual for a cor (deixa de ficar aquele tom azul estranho).",
      "Detalhes de anime: o fundo passa a ser a imagem widescreen do AniList, em vez do cartaz repetido.",
    ],
  },
  {
    version: "0.6.3",
    items: [
      "Watch Party: o reproduzir/pausa/avançar passa a sincronizar de verdade — se um dá play, pausa ou salta à frente, o outro acompanha (nos separadores Sem anúncios e Torrents).",
      "Watch Party: quem entra a meio começa logo no ponto e no estado (a tocar ou em pausa) em que a sala está.",
      "Watch Party: aviso claro de que nas fontes externas o play/pausa não dá para sincronizar.",
    ],
  },
  {
    version: "0.6.2",
    items: [
      "Watch Party: quem entra agora vai parar ao mesmo sítio onde está o anfitrião (antes, se já tinhas aberto o episódio, o convidado ficava na página inicial).",
      "Watch Party: a fonte que o anfitrião escolhe passa a ser a mesma para todos — já não ficas numa fonte partida a ver um ecrã vazio.",
      "Watch Party: o teu nome fica guardado e é mesmo o teu nome a aparecer ao entrares numa sala.",
    ],
  },
  {
    version: "0.6.1",
    items: [
      "Datas do diário (MyAnimeList): quando o MAL não tem o dia exato, deixamos de inventar o dia 1 (que dava casos de \"acabei antes de começar\"). Os terminados sem data mostram \"data não disponível\". Reimporta a lista do MAL para corrigir as antigas.",
    ],
  },
  {
    version: "0.6.0",
    items: [
      "Já podes usar uma imagem do teu computador como fundo da app (Definições → Estilo de fundo → Imagem → \"Escolher do PC\"), sem precisares de um URL.",
      "Os géneros e temas (incluindo os de anime) passam a aparecer todos no teu idioma, sem misturar inglês.",
      "Quando os títulos estão em português, os cartazes deixam de aparecer com texto em português do Brasil — preferem uma versão sem texto.",
      "Nos detalhes de um anime, o fundo passa a ser uma imagem própria (em vez do cartaz repetido) e fica menos desfocado.",
      "No início, a imagem da recomendação funde-se suavemente na tua cor de fundo ao fazer scroll — sem aquela linha de corte.",
    ],
  },
  {
    version: "0.5.1",
    items: [
      "Nos torrents de anime, o filtro \"Legendado\" passa a tirar mesmo tudo o que tem dobragem (incluindo as versões com áudio duplo). Cada torrent mostra agora um selo DUB/DUAL.",
    ],
  },
  {
    version: "0.5.0",
    items: [
      "Só conta como \"a ver\" depois de 5 minutos com algo aberto — abrir e fechar logo já não vai para o \"Continua a ver\".",
    ],
  },
  {
    version: "0.4.9",
    items: [
      "No início, a recomendação ocupa o ecrã todo; ao fazer scroll, o \"Continua a ver\" e o resto aparecem com uma transição suave.",
    ],
  },
  {
    version: "0.4.8",
    items: [
      "Sempre que atualizares a app, passas a ver um resumo das novidades (como este).",
    ],
  },
  {
    version: "0.4.7",
    items: [
      "Torrents de anime: podes escolher entre Legendado e Dobrado.",
      "Os torrents passam a descarregar só o episódio que escolheste, e não a série toda.",
    ],
  },
  {
    version: "0.4.6",
    items: [
      "Na tua lista, o filtro de género está agora separado por Filmes, Séries e Anime.",
    ],
  },
  {
    version: "0.4.5",
    items: [
      "Podes mudar o fundo da app nas Definições: padrões à escolha ou uma imagem tua (como o wallpaper do WhatsApp).",
    ],
  },
  {
    version: "0.4.4",
    items: ["Os cartazes no início aparecem agora no idioma que escolheste."],
  },
  {
    version: "0.4.3",
    items: [
      "Os cartazes da tua lista e watchlist deixam de ficar em inglês e seguem o teu idioma.",
    ],
  },
  {
    version: "0.4.2",
    items: [
      "Voltou a opção de Torrents nos animes.",
      "As páginas de detalhe ficaram mais bonitas (fundo tipo wallpaper) e o cartaz muda com o idioma.",
      "O diário passa a importar as datas em que viste anime (MyAnimeList) e filmes (Letterboxd).",
    ],
  },
  {
    version: "0.4.0",
    items: [
      "O filtro de géneros na tua lista deixou de ser só para anime — funciona também com filmes e séries.",
      "Títulos e géneros aparecem no teu idioma.",
    ],
  },
];

// Versao atual: a instalada (Electron) ou, em dev/web, a injetada no build.
export async function getAppVersion() {
  try {
    if (typeof window !== "undefined" && window.electronAPI?.appVersion) {
      const v = await window.electronAPI.appVersion();
      if (v) return v;
    }
  } catch {
    /* segue para o fallback */
  }
  try {
    return __APP_VERSION__;
  } catch {
    return null;
  }
}

// Compara versoes "a.b.c": >0 se a > b, <0 se a < b, 0 se iguais.
export function cmpVersion(a, b) {
  const pa = String(a || "0").split(".").map(Number);
  const pb = String(b || "0").split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}
