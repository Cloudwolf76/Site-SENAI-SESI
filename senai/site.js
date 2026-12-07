/**
 * Site — navegação em dois níveis, com o topo reorganizado
 *
 * O estado é um par (menu, atalho) dentro de um público. O nível 1 — as abas
 * do navbar — troca o conjunto de atalhos da barra de baixo; o nível 2 é o
 * atalho escolhido dentro daquele conjunto; e o público, na aba do topbar,
 * troca a superfície do navbar e o CTA.
 *
 * No celular há ainda a visão: a página é um app de cinco telas, uma por aba
 * da barra de baixo, e só a tela da aba atual aparece. A visão quase sempre
 * é a do menu — a exceção é o Institucional, que vive dentro de Início, e o
 * CTA central, que é uma visão sem menu próprio. O botão flutuante abre, de
 * baixo para cima, o nível 2 da visão em que se está.
 *
 * Os rótulos não estão aqui: quantos atalhos cada menu tem e como se chamam
 * está no HTML, em <ul class="submenu" data-de="...">. Acrescentar um menu é
 * acrescentar um <li> no nível 1 e um <ul> no nível 2 — o script lê os dois.
 *
 * A URL guarda o estado inteiro como #publico/menu/atalho, então recarregar,
 * voltar no histórico ou compartilhar o link cai no mesmo lugar. A visão do
 * CTA de "Para empresa", que não tem menu, aparece no lugar dele como
 * "agende-uma-consulta". O CTA de "Para você" é link para o catálogo.
 *
 * O resto do comportamento da página — busca, acessibilidade, links
 * institucionais e o banner em accordion — continua vindo de
 * assets/js/main.js, que é o mesmo do site.
 */
(function () {
  "use strict";

  /* --------------------------------------------------------------------
     Público — "Para você" / "Para empresa"
     As duas opções ficam à vista no toggle; o script só marca qual está
     apertada. Não há mais rótulo nem ícone a reescrever.
     -------------------------------------------------------------------- */
  var PUBLICOS = {
    voce: {
      nome: "Para você",
      // O catálogo é uma página própria: o CTA leva direto a ele, já com o
      // filtro das inscrições abertas ligado (cursos/cursos.js).
      cta: { rotulo: "Cursos Disponíveis", href: "cursos/index.html?inscricoes=abertas", icone: "fa-book-open" }
    },
    empresa: {
      nome: "Para empresa",
      // Este abre a visão "destaque", dentro da página.
      cta: { rotulo: "Agende uma consulta", href: "#empresa/agende-uma-consulta", icone: "fa-calendar-check", visao: "destaque" }
    }
  };

  /* --------------------------------------------------------------------
     Visões do celular
     Qual tela cada menu mostra, qual menu cada tela ativa e quais conjuntos
     de atalhos o botão de opções de cada tela abre. O Institucional não tem
     aba: é um grupo dentro das opções de Início.
     -------------------------------------------------------------------- */
  /* Cada público tem a sua árvore de menus, e cada menu é uma página
     (visão) com o mesmo nome. Início e Eventos são dos dois públicos.
     Os menus que não cabem na barra do celular dividem a última aba, que
     abre um menu para cima (tabbar.js): Programas e Eventos em "Para
     você"; Hub de Inovação, Observatório, Programas e Eventos em "Para
     empresa". */
  var MENUS = [
    "inicio",
    // Para você
    "educacao-profissional", "espaco-do-estudante", "programas",
    // Para empresa
    "educacao-corporativa", "solucoes-para-industria", "hub-de-inovacao",
    "observatorio-da-industria", "programas-industria",
    // Os dois
    "eventos"
  ];
  var VISAO_DO_MENU = { institucional: "inicio" };
  var MENU_DA_VISAO = { destaque: "inicio" };
  var OPCOES_DA_VISAO = {
    inicio: ["inicio", "institucional", "mais"],
    destaque: []
  };
  MENUS.forEach(function (id) {
    VISAO_DO_MENU[id] = id;
    MENU_DA_VISAO[id] = id;
    if (!OPCOES_DA_VISAO[id]) OPCOES_DA_VISAO[id] = [id];
  });
  // O Institucional não tem aba, nem no celular nem no desktop: é um grupo
  // de Início, e quem está nele vê a aba de Início marcada.
  var MENU_PAI = { institucional: "inicio" };
  function abaDe(id) { return MENU_PAI[id] || id; }
  // Endereços de antes da árvore nova, para links antigos não caírem no
  // Início: o menu Cursos virou Educação Profissional.
  var MENU_ANTIGO = { cursos: "educacao-profissional" };
  // O nome da visão do CTA no endereço, onde as outras levam o do menu. Só
  // "Para empresa" tem essa visão; o antigo "cursos-disponiveis", de quando
  // "Para você" também tinha, ainda é aceito (daUrl).
  var HASH_DESTAQUE = "agende-uma-consulta";
  var HASH_DESTAQUE_ANTIGO = "cursos-disponiveis";

  var toggle = document.querySelector(".publico-toggle");
  var opcoesPublico = toggle ? toggle.querySelectorAll("[data-publico]") : [];
  var cta = document.getElementById("navCta");
  var tabCta = document.getElementById("tabCta");
  var publicoMenu = document.querySelector(".publico-menu");
  var publicoBotao = publicoMenu ? publicoMenu.querySelector(".publico-menu-toggle") : null;
  var publicoAtual = publicoMenu ? publicoMenu.querySelector(".publico-menu-atual") : null;
  var nivel1 = document.getElementById("menuNivel1");
  var subbar = document.querySelector(".subbar");
  var navbar = document.querySelector(".mainnav");
  var marca = document.querySelector(".mainnav-brand");
  var crumbRaiz = document.querySelector(".breadcrumb-modern a[data-menu]");
  var crumbMenu = document.getElementById("navCrumbMenu");
  var crumbSub = document.getElementById("navCrumbSub");

  if (!nivel1 || !subbar) return;

  var conjuntos = subbar.querySelectorAll(".submenu[data-de]");
  // As abas do navbar são o nível 1; as da barra de baixo, as visões.
  var abas = document.querySelectorAll("#menuNivel1 a[data-menu]");
  var abasVisao = document.querySelectorAll(".mobile-tabbar a[data-visao]");
  var visoes = document.querySelectorAll(".visao[data-visao]");
  var MENU_RAIZ = "inicio";
  var celular = window.matchMedia("(max-width: 991.98px)");
  var menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");

  var publico = document.body.getAttribute("data-publico") || "voce";
  var menu = MENU_RAIZ;
  var atalho = null;
  var visao = "inicio";
  // Onde cada visão estava, para a aba voltar ao mesmo ponto, como nos apps.
  var rolagem = {};

  var tituloFolha = document.getElementById("nivel2Titulo");
  var fecharFolha = subbar.querySelector(".nivel2-voltar");
  var fundoFolha = document.querySelector(".folha-fundo");
  var botaoOpcoes = document.querySelector(".fab-opcoes");
  var folhaAberta = false;

  // Um menu existe no público atual se uma das abas dele não é exclusiva
  // do outro público. O Institucional, sem aba, vale o que vale Início.
  function menuNoPublico(id) {
    var abasDoMenu = nivel1.querySelectorAll('a[data-menu="' + abaDe(id) + '"]');
    return Array.prototype.some.call(abasDoMenu, function (a) {
      var dono = a.closest("[data-so-publico]");
      return !dono || dono.getAttribute("data-so-publico") === publico;
    });
  }

  function conjuntoDe(id) {
    return subbar.querySelector('.submenu[data-de="' + id + '"]');
  }

  function rotuloMenu(id) {
    var aba = nivel1.querySelector('a[data-menu="' + id + '"]');
    if (aba) return aba.textContent.trim();
    // Um grupo sem aba (o Institucional) tem o nome no próprio conjunto.
    var conjunto = conjuntoDe(id);
    return conjunto ? (conjunto.getAttribute("aria-label") || "") : "";
  }

  // O nome da visão é o do menu dela, por extenso — as abas de baixo usam
  // rótulos curtos ("Educação", "Estudante"). No CTA, o do público.
  function rotuloVisao(id) {
    if (id !== "destaque" && MENU_DA_VISAO[id]) {
      var nome = rotuloMenu(MENU_DA_VISAO[id]);
      if (nome) return nome;
    }
    var aba = document.querySelector('.mobile-tabbar a[data-visao="' + id + '"]');
    var rotulo = aba && aba.querySelector(".tab-cta-label, span:last-child");
    return rotulo ? rotulo.textContent.trim() : "";
  }

  function marcar(links, valor, attr) {
    Array.prototype.forEach.call(links, function (link) {
      // aria-current em vez de uma classe: o estado é informação, não
      // decoração, e o CSS pinta a partir do próprio atributo.
      link.setAttribute("aria-current", link.getAttribute(attr) === valor ? "true" : "false");
    });
  }

  function escreverHash() {
    var partes = [publico, visao === "destaque" ? HASH_DESTAQUE : menu];
    if (atalho) partes.push(atalho);
    history.replaceState(null, "", "#" + partes.join("/"));
  }

  /* --------------------------------------------------------------------
     Público
     -------------------------------------------------------------------- */
  function trocarPublico(id, gravarHash) {
    if (!PUBLICOS[id]) id = "voce";
    publico = id;
    document.body.setAttribute("data-publico", id);

    var def = PUBLICOS[id];
    // aria-pressed, e não uma classe: num par de botões que se excluem, é o
    // atributo que diz ao leitor de tela qual está acionado — e é dele que
    // o CSS tira a cor da opção escolhida.
    Array.prototype.forEach.call(opcoesPublico, function (op) {
      op.setAttribute("aria-pressed", op.getAttribute("data-publico") === id ? "true" : "false");
    });
    if (cta) {
      cta.textContent = def.cta.rotulo;
      cta.setAttribute("href", def.cta.href);
    }
    // O botão central da barra de baixo é o mesmo CTA, com ícone.
    if (tabCta) {
      tabCta.setAttribute("href", def.cta.href);
      // Só o CTA que abre visão é tratado como aba; o outro é link comum.
      if (def.cta.visao) tabCta.setAttribute("data-visao", def.cta.visao);
      else tabCta.removeAttribute("data-visao");
      var rotuloTab = tabCta.querySelector(".tab-cta-label");
      var iconeTab = tabCta.querySelector(".tab-cta-circle i");
      if (rotuloTab) rotuloTab.textContent = def.cta.rotulo;
      if (iconeTab) iconeTab.className = "fa-solid " + def.cta.icone;
    }
    if (crumbRaiz) crumbRaiz.textContent = def.nome;
    if (publicoAtual) publicoAtual.textContent = def.nome;
    rotularBotaoOpcoes();

    if (gravarHash !== false) escreverHash();
  }

  if (toggle) {
    toggle.addEventListener("click", function (e) {
      var opcao = e.target.closest("[data-publico]");
      if (!opcao) return;
      trocarPublico(opcao.getAttribute("data-publico"));
      // Cada público tem os seus menus: se a página atual não existe no
      // outro, a troca leva ao Início dele.
      // A visão do CTA só existe em "Para empresa".
      if (visao === "destaque" ? !PUBLICOS[publico].cta.visao : !menuNoPublico(menu)) {
        irPara("inicio", MENU_RAIZ, null);
      }
      // No celular o toggle é o painel do dropdown: escolher fecha.
      abrirPublicoMenu(false);
    });
  }

  /* --------------------------------------------------------------------
     Dropdown do público (só no celular)
     No desktop o botão não aparece e a classe não muda nada; no celular
     ela é o que mostra o toggle, como painel sob o botão.
     -------------------------------------------------------------------- */
  function abrirPublicoMenu(abrir) {
    if (!publicoMenu || !publicoBotao) return;
    publicoMenu.classList.toggle("aberto", abrir);
    publicoBotao.setAttribute("aria-expanded", abrir ? "true" : "false");
  }

  if (publicoBotao) {
    publicoBotao.addEventListener("click", function () {
      abrirPublicoMenu(!publicoMenu.classList.contains("aberto"));
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".publico-menu")) abrirPublicoMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && publicoMenu.classList.contains("aberto")) {
        abrirPublicoMenu(false);
        publicoBotao.focus();
      }
    });
  }

  /* --------------------------------------------------------------------
     Níveis 1 e 2
     -------------------------------------------------------------------- */
  function sincronizarCaminho() {
    if (!crumbMenu || !crumbSub) return;
    // Na raiz o degrau do menu seria "Início > Início": some.
    crumbMenu.hidden = menu === MENU_RAIZ;
    if (!crumbMenu.hidden) crumbMenu.textContent = rotuloMenu(menu);

    var conjunto = conjuntoDe(menu);
    var link = conjunto && conjunto.querySelector('a[data-sub="' + atalho + '"]');
    crumbSub.hidden = !link;
    if (link) crumbSub.textContent = link.textContent.trim();
  }

  function ativar(idMenu, idAtalho) {
    var conjunto = conjuntoDe(idMenu);
    if (!conjunto) return;

    // Nenhum atalho vem marcado por padrão. Eles são acesso rápido, não
    // seções da página: destacar o primeiro só porque é o primeiro diria
    // que o visitante está nele, o que não é verdade.
    var opcoes = conjunto.querySelectorAll("a[data-sub]");
    var escolhido = null;
    Array.prototype.forEach.call(opcoes, function (op) {
      if (op.getAttribute("data-sub") === idAtalho) escolhido = idAtalho;
    });

    menu = idMenu;
    atalho = escolhido;
    document.body.setAttribute("data-menu", menu);

    // A aba marcada é a do menu ou, num grupo, a do menu a que ele pertence.
    marcar(abas, abaDe(menu), "data-menu");
    if (marca) marca.setAttribute("aria-current", menu === MENU_RAIZ ? "true" : "false");

    Array.prototype.forEach.call(conjuntos, function (c) {
      c.classList.toggle("ativo", c.getAttribute("data-de") === menu);
      // Um atalho só fica marcado no conjunto do menu atual: o Validador,
      // por exemplo, existe em Início e em Institucional.
      if (c !== conjunto) marcar(c.querySelectorAll("a[data-sub]"), null, "data-sub");
    });
    marcar(opcoes, atalho, "data-sub");

    var ativo = atalho && conjunto.querySelector('a[aria-current="true"]');
    if (ativo && !folhaAberta) {
      // A barra rola na horizontal e o atalho ativo pode nascer fora da
      // vista. A conta é feita em rects, e não com scrollIntoView, porque
      // este último também mexe na rolagem vertical da página.
      var caixa = conjunto.getBoundingClientRect();
      var item = ativo.getBoundingClientRect();
      conjunto.scrollLeft += (item.left - caixa.left) - (caixa.width - item.width) / 2;
    }

    sincronizarCaminho();
  }

  /* --------------------------------------------------------------------
     Visões
     Só a .visao da aba atual aparece, no celular e no desktop; o CSS
     esconde as outras a partir da classe. No desktop a faixa de atalhos
     só fica aberta em Início.
     -------------------------------------------------------------------- */
  function rotularBotaoOpcoes() {
    if (botaoOpcoes) botaoOpcoes.setAttribute("aria-label", "Opções de " + rotuloVisao(visao));
  }

  /* A troca de página não é seca: a página atual some em fade e a nova
     entra — no celular, a tela inteira em fade, como num app; no desktop,
     os blocos dela sobem um a um. O desenho do movimento é do CSS
     (.saindo e .entrando); aqui só a ordem e o tempo. Na carga da página,
     e para quem pediu menos movimento, a troca é direta. */
  var SAIDA_MS = 160;
  var ENTRADA_MS = 700;
  var pronto = false;
  var timerSaida = null;
  var timerEntrada = null;

  function mostrarVisao(id) {
    if (!MENU_DA_VISAO[id]) id = "inicio";
    var trocou = id !== visao;
    if (trocou) rolagem[visao] = window.scrollY;
    var anterior = visao;
    visao = id;

    document.body.setAttribute("data-visao", id);
    marcar(abasVisao, id, "data-visao");
    rotularBotaoOpcoes();

    // No celular cada aba volta ao ponto em que foi deixada, como nos apps;
    // a primeira visita começa no topo. No desktop trocar de página é
    // sempre começar do topo, como num site.
    function rolar() {
      window.scrollTo({ top: celular.matches ? rolagem[id] || 0 : 0, behavior: "instant" });
    }
    // Celular e desktop: cada aba é uma página nas duas versões.
    var animar = true;

    function trocar() {
      Array.prototype.forEach.call(visoes, function (v) {
        var e = v.getAttribute("data-visao") === id;
        v.classList.toggle("ativa", e);
        v.classList.remove("saindo");
        v.classList.toggle("entrando", e && trocou && animar && pronto);
      });
      if (trocou) rolar();
      clearTimeout(timerEntrada);
      timerEntrada = setTimeout(function () {
        Array.prototype.forEach.call(visoes, function (v) { v.classList.remove("entrando"); });
      }, ENTRADA_MS);
    }

    clearTimeout(timerSaida);
    var velha = document.querySelector('.visao.ativa[data-visao="' + anterior + '"]');
    if (trocou && animar && pronto && velha && !menosMovimento.matches) {
      velha.classList.add("saindo");
      timerSaida = setTimeout(trocar, SAIDA_MS);
    } else {
      trocar();
    }
  }

  function irPara(idVisao, idMenu, idAtalho, gravarHash) {
    ativar(idMenu, idAtalho);
    mostrarVisao(idVisao);
    if (gravarHash !== false) escreverHash();
  }

  /* --------------------------------------------------------------------
     Folha de opções (celular)
     O botão flutuante abre o nível 2 da visão atual como uma folha que sobe
     da barra de abas. A folha é a própria .subbar, restilizada pelo CSS a
     partir da classe no body; dentro dela aparecem só os conjuntos da
     visão — em Início, o acesso rápido, o institucional e o "Mais", em grupos.
     Escolher uma opção conclui o passo e fecha a folha.
     -------------------------------------------------------------------- */
  function abrirFolha(abrir) {
    if (folhaAberta === abrir) return;
    folhaAberta = abrir;

    if (abrir) {
      var daVisao = OPCOES_DA_VISAO[visao] || [];
      Array.prototype.forEach.call(conjuntos, function (c) {
        c.classList.toggle("na-folha", daVisao.indexOf(c.getAttribute("data-de")) !== -1);
      });
      if (tituloFolha) tituloFolha.textContent = rotuloVisao(visao);
    }

    document.body.classList.toggle("nivel2-aberto", abrir);
    if (botaoOpcoes) botaoOpcoes.setAttribute("aria-expanded", abrir ? "true" : "false");

    if (abrir) {
      // A folha reaproveita a rolagem da lista: abrir sempre no topo dela.
      var lista = subbar.querySelector(".container-xl");
      if (lista) lista.scrollTop = 0;
      if (fecharFolha) fecharFolha.focus({ preventScroll: true });
    } else if (botaoOpcoes && subbar.contains(document.activeElement)) {
      // Quem fechou pelo teclado continua de onde abriu.
      botaoOpcoes.focus({ preventScroll: true });
    }
  }

  if (botaoOpcoes) {
    botaoOpcoes.addEventListener("click", function () { abrirFolha(!folhaAberta); });
  }
  if (fecharFolha) {
    fecharFolha.addEventListener("click", function () { abrirFolha(false); });
  }
  if (fundoFolha) {
    fundoFolha.addEventListener("click", function () { abrirFolha(false); });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && folhaAberta) abrirFolha(false);
  });
  // Girar o aparelho para a horizontal larga leva ao desktop, onde a folha
  // não existe: ela não pode ficar aberta e travando a rolagem.
  celular.addEventListener("change", function () { if (!celular.matches) abrirFolha(false); });

  document.addEventListener("click", function (e) {
    var alvo = e.target.closest("a[data-visao], a[data-menu], a[data-sub]");
    if (!alvo) return;

    // Aba da barra de baixo: troca de visão. Tocar de novo na aba atual
    // volta ao topo dela, como nos apps.
    var destinoVisao = alvo.getAttribute("data-visao");
    if (destinoVisao) {
      e.preventDefault();
      abrirFolha(false);
      if (destinoVisao === visao) {
        window.scrollTo({ top: 0, behavior: menosMovimento.matches ? "auto" : "smooth" });
        return;
      }
      irPara(destinoVisao, MENU_DA_VISAO[destinoVisao], null);
      return;
    }

    // Menu do navbar, marca ou migalha.
    var destinoMenu = alvo.getAttribute("data-menu");
    if (destinoMenu) {
      if (!conjuntoDe(destinoMenu)) return;
      e.preventDefault();
      irPara(VISAO_DO_MENU[destinoMenu] || "inicio", destinoMenu, null);
      return;
    }

    // Atalho: o menu é o do conjunto em que ele está; fora de um conjunto —
    // num card da visão —, é o menu atual. A visão só muda se o atalho for
    // de outra: no CTA, as opções são as de Cursos, e escolher uma delas
    // não deve tirar o visitante dali.
    var barra = alvo.closest(".submenu[data-de]");
    var idMenu = barra ? barra.getAttribute("data-de") : menu;
    e.preventDefault();
    var idVisao = MENU_DA_VISAO[visao] === idMenu ? visao : (VISAO_DO_MENU[idMenu] || visao);
    irPara(idVisao, idMenu, alvo.getAttribute("data-sub"));
    abrirFolha(false);
  });

  /* --------------------------------------------------------------------
     As três barras são fixas e param empilhadas: o topbar em 0, o navbar
     logo abaixo dele e a faixa de atalhos abaixo dos dois. As alturas mudam
     com a largura da tela — no celular o topbar quebra em duas linhas e o
     navbar também —, então elas são medidas em vez de escritas à mão.
     -------------------------------------------------------------------- */
  var topbar = document.querySelector(".topbar");

  // function encaixarBarras() {
  //   var alturaTopo = topbar ? topbar.offsetHeight : 0;
  //   if (navbar) navbar.style.top = alturaTopo + "px";
  //   subbar.style.top = alturaTopo + (navbar ? navbar.offsetHeight : 0) + "px";
  // }
  /* O banner da home cabe entre as barras de cima e a galeria em stories,
     presa à base da tela: o CSS tira da altura da tela onde o banner começa
     e a altura da galeria, que mudam com a largura (a faixa de atalhos pode
     ter uma ou duas linhas). Só se mede o que está à vista: o banner fora
     do Início e a galeria recolhida guardariam valores errados. */
  var banner = document.querySelector(".hero-accordion");
  var galeria = document.querySelector(".stories-bar");

  function medirBanner() {
    var raiz = document.documentElement.style;
    if (banner && banner.offsetParent) {
      raiz.setProperty("--banner-topo", Math.round(banner.getBoundingClientRect().top + window.scrollY) + "px");
    }
    // O topo fixo (barra azul e navbar): o <main> tem no mínimo a altura
    // da tela menos ele, para a galeria começar na base da tela mesmo nas
    // páginas curtas (site.css).
    raiz.setProperty("--cabeca-altura", ((topbar ? topbar.offsetHeight : 0) + (navbar ? navbar.offsetHeight : 0)) + "px");
    if (galeria && galeria.offsetHeight && !galeria.classList.contains("recolhida")) {
      raiz.setProperty("--galeria-altura", galeria.offsetHeight + "px");
    }
  }

  function encaixarBarras() {
    if (navbar) navbar.style.top = "0px";
    if (subbar) subbar.style.top = (navbar ? navbar.offsetHeight : 0) + "px";
    medirBanner();
  }
  window.addEventListener("resize", encaixarBarras);
  // As fontes mudam a altura das barras quando terminam de carregar.
  window.addEventListener("load", encaixarBarras);

  /* --------------------------------------------------------------------
     Posts
     Na home as notícias e os grupos de serviço viram posts do Instagram,
     no celular e no desktop. O que o post tem a mais que o card — o
     avatar, a categoria, os pontos, o contador e as setas do carrossel —
     é posto aqui; o visual e a disposição são do CSS.
     -------------------------------------------------------------------- */
  var AVATAR = "../assets/img/logos%20SENAI/senai_cor.png";

  function criarAvatar() {
    var avatar = document.createElement("span");
    avatar.className = "post-avatar";
    var img = document.createElement("img");
    img.src = AVATAR;
    img.alt = "";
    avatar.appendChild(img);
    return avatar;
  }

  // Notícias: o post ganha o avatar, a categoria — que estava no selo sobre
  // a foto e vai para baixo do título, no lugar da localização — e o "Ler
  // notícia completa". Onde cada um fica é a grade do CSS; o título é o
  // próprio da notícia, que sobe para o cabeçalho.
  Array.prototype.forEach.call(document.querySelectorAll(".secao-noticias .news-card"), function (card) {
    var selo = card.querySelector(".news-badge");
    card.insertBefore(criarAvatar(), card.firstChild);
    if (selo) {
      var categoria = document.createElement("span");
      categoria.className = "post-categoria";
      categoria.textContent = selo.textContent.trim();
      card.appendChild(categoria);
    }
    var ler = document.createElement("span");
    ler.className = "post-ler";
    ler.textContent = "Ler notícia completa";
    var seta = document.createElement("i");
    seta.className = "fa-solid fa-arrow-right";
    seta.setAttribute("aria-hidden", "true");
    ler.appendChild(seta);
    card.appendChild(ler);
  });

  /* --------------------------------------------------------------------
     Banner (celular)
     No celular os cards do accordion ficam lado a lado e se passam com o
     dedo (CSS). Aqui só as bolinhas embaixo, que dizem em qual se está.
     O CSS as esconde no desktop, onde o accordion segue como sempre.
     -------------------------------------------------------------------- */
  var banner = document.querySelector(".hero-accordion");
  var cardsBanner = banner ? banner.querySelectorAll(".accordion-card") : [];

  if (cardsBanner.length > 1) {
    var pontosBanner = document.createElement("div");
    pontosBanner.className = "carrossel-pontos hero-pontos";
    pontosBanner.setAttribute("aria-hidden", "true");
    Array.prototype.forEach.call(cardsBanner, function () {
      pontosBanner.appendChild(document.createElement("span"));
    });
    banner.parentNode.insertBefore(pontosBanner, banner.nextSibling);

    var marcarBanner = function () {
      // O passo é a distância entre dois cards, que inclui o vão entre eles.
      var passo = cardsBanner[1].offsetLeft - cardsBanner[0].offsetLeft || 1;
      var n = Math.max(0, Math.min(cardsBanner.length - 1, Math.round(banner.scrollLeft / passo)));
      Array.prototype.forEach.call(pontosBanner.children, function (p, j) {
        p.classList.toggle("ativo", j === n);
      });
    };
    banner.addEventListener("scroll", marcarBanner, { passive: true });
    window.addEventListener("resize", marcarBanner);
    marcarBanner();

    /* Passagem automática, como num carrossel: a cada 8 segundos o banner
       vai ao card seguinte — no desktop o accordion abre o próximo (o
       clique é o mesmo que o main.js já trata), no celular a fileira rola
       até ele —, e do último volta ao primeiro. Para enquanto o mouse, o
       dedo ou o foco do teclado estão nele, quando ele está fora da tela
       (ou em outra página) e com a aba em segundo plano; quem pediu menos
       movimento recebe o banner parado. Mexer nele à mão recomeça a
       contagem. */
    var INTERVALO_BANNER = 8000;
    var desktopBanner = window.matchMedia("(min-width: 992px)");
    var bannerVisivel = false;
    var bannerSobMouse = false;
    var bannerFocado = false;
    var bannerTocando = false;
    var timerBanner = null;

    var indiceBanner = function () {
      if (desktopBanner.matches) {
        for (var i = 0; i < cardsBanner.length; i++) {
          if (cardsBanner[i].classList.contains("active")) return i;
        }
        return 0;
      }
      var passo = cardsBanner[1].offsetLeft - cardsBanner[0].offsetLeft || 1;
      return Math.round(banner.scrollLeft / passo);
    };

    var avancarBanner = function () {
      var n = (indiceBanner() + 1) % cardsBanner.length;
      if (desktopBanner.matches) {
        cardsBanner[n].click();
      } else {
        banner.scrollTo({ left: cardsBanner[n].offsetLeft - cardsBanner[0].offsetLeft, behavior: "smooth" });
      }
    };

    var agendarBanner = function () {
      clearTimeout(timerBanner);
      if (menosMovimento.matches || !bannerVisivel || bannerSobMouse ||
          bannerFocado || bannerTocando || document.hidden) return;
      timerBanner = setTimeout(function () {
        avancarBanner();
        agendarBanner();
      }, INTERVALO_BANNER);
    };

    banner.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      bannerSobMouse = true;
      agendarBanner();
    });
    banner.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      bannerSobMouse = false;
      agendarBanner();
    });
    banner.addEventListener("pointerdown", function () { bannerTocando = true; agendarBanner(); });
    window.addEventListener("pointerup", function () {
      if (!bannerTocando) return;
      bannerTocando = false;
      agendarBanner();
    });
    window.addEventListener("pointercancel", function () {
      if (!bannerTocando) return;
      bannerTocando = false;
      agendarBanner();
    });
    banner.addEventListener("focusin", function () { bannerFocado = true; agendarBanner(); });
    banner.addEventListener("focusout", function () { bannerFocado = false; agendarBanner(); });
    document.addEventListener("visibilitychange", agendarBanner);
    desktopBanner.addEventListener("change", agendarBanner);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        bannerVisivel = entradas[0].isIntersecting;
        agendarBanner();
      }, { threshold: 0.4 }).observe(banner);
    } else {
      bannerVisivel = true;
      agendarBanner();
    }
  }

  /* --------------------------------------------------------------------
     Posts em carrossel
     Cada grupo .post-carrossel vira um post de várias fotos que se arrasta
     com o dedo; no desktop há as setas. Os posts passam juntos, num relógio
     só: todos trocam de foto no mesmo instante, e a barra de progresso
     embaixo de cada um enche ao mesmo tempo.

     O relógio é a animação CSS das barras, e não um timer — como nos
     stories: o fim da animação é o que troca as fotos, então pausar é só
     pausar a animação, e a barra e a troca nunca se desencontram. Todos
     param enquanto o dedo, o mouse ou o foco do teclado estão em qualquer
     um deles, quando nenhum está na tela e com a aba em segundo plano;
     quem pediu menos movimento recebe os carrosséis parados. O botão no
     canto de cada post pausa e retoma todos — conteúdo que se move sozinho
     precisa de um jeito de parar.
     -------------------------------------------------------------------- */
  var carrosseis = [];
  var relogio = {
    pausado: menosMovimento.matches,
    visiveis: [],   // os posts na tela
    sobMouse: [],   // os posts debaixo do mouse
    focados: [],    // os posts com o foco do teclado
    tocando: false
  };

  // Não é o marcar() do menu, lá em cima: o nome repetido substituiria aquele.
  function marcarNaLista(lista, item, dentro) {
    var i = lista.indexOf(item);
    if (dentro && i === -1) lista.push(item);
    if (!dentro && i !== -1) lista.splice(i, 1);
  }

  function relogioCorre() {
    return !relogio.pausado && relogio.visiveis.length > 0 && !relogio.sobMouse.length &&
      !relogio.focados.length && !relogio.tocando && !document.hidden;
  }

  // Parar e seguir só trocam o estado da animação: a barra para onde está
  // e continua dali.
  function atualizarRelogio() {
    document.body.classList.toggle("carrosseis-parados", !relogioCorre());
  }

  // Recomeça as barras do zero, todas juntas. Tirar e repor a classe na
  // mesma volta não reinicia a animação: a leitura do offsetWidth força o
  // navegador a registrar a retirada.
  function reiniciarRelogio() {
    carrosseis.forEach(function (c) { c.barra.classList.remove("correndo"); });
    if (carrosseis.length) void carrosseis[0].barra.offsetWidth;
    carrosseis.forEach(function (c) { c.barra.classList.add("correndo"); });
    atualizarRelogio();
  }

  function rotularPausas() {
    carrosseis.forEach(function (c) {
      c.pausa.setAttribute("aria-label", (relogio.pausado ? "Continuar" : "Pausar") + " carrosséis");
      c.pausa.firstChild.className = "fa-solid " + (relogio.pausado ? "fa-play" : "fa-pause");
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll(".post-carrossel"), function (post) {
    var cabeca = post.querySelector(".service-group-heading");
    var trilho = post.querySelector(".row");
    if (!cabeca || !trilho || !trilho.children.length) return;
    var total = trilho.children.length;
    var tituloGrupo = cabeca.querySelector("h3");

    // Cabeçalho: o avatar antes do título do grupo, que é a única linha —
    // como nas notícias, o nome do perfil repetido em todo post não diz
    // nada. O "Ver todos" ocupa o lugar do "Seguir".
    cabeca.insertBefore(criarAvatar(), cabeca.firstChild);

    // O trilho ganha um quadro, que é onde o contador e a pausa se apoiam.
    var quadro = document.createElement("div");
    quadro.className = "carrossel-quadro";
    trilho.parentNode.insertBefore(quadro, trilho);
    quadro.appendChild(trilho);
    trilho.classList.add("carrossel-trilho");
    trilho.setAttribute("role", "group");
    trilho.setAttribute("aria-roledescription", "carrossel");
    if (tituloGrupo) trilho.setAttribute("aria-label", tituloGrupo.textContent.trim());

    var contadorSlide = document.createElement("span");
    contadorSlide.className = "carrossel-contador";
    contadorSlide.setAttribute("aria-hidden", "true");
    quadro.appendChild(contadorSlide);

    var pausa = document.createElement("button");
    pausa.type = "button";
    pausa.className = "carrossel-pausa";
    pausa.appendChild(document.createElement("i"));
    quadro.appendChild(pausa);

    // As setas do desktop (o CSS as esconde no celular). Do último a seta
    // volta ao primeiro, como a passagem sozinha. Trocar à mão recomeça o
    // relógio de todos, para a próxima troca não vir logo em seguida.
    function criarSeta(classe, rotulo, icone, sentido) {
      var seta = document.createElement("button");
      seta.type = "button";
      seta.className = "carrossel-seta " + classe;
      seta.setAttribute("aria-label", rotulo);
      var i = document.createElement("i");
      i.className = "fa-solid " + icone;
      i.setAttribute("aria-hidden", "true");
      seta.appendChild(i);
      seta.addEventListener("click", function () {
        irParaSlide((slide + sentido + total) % total, sentido);
        reiniciarRelogio();
      });
      quadro.appendChild(seta);
    }
    criarSeta("anterior", "Foto anterior", "fa-chevron-left", -1);
    criarSeta("proximo", "Próxima foto", "fa-chevron-right", 1);

    // A barra de progresso, logo abaixo da foto: enche no tempo de uma
    // foto, e quando chega ao fim todos os posts trocam.
    var progresso = document.createElement("div");
    progresso.className = "carrossel-progresso";
    progresso.setAttribute("aria-hidden", "true");
    var barra = document.createElement("span");
    progresso.appendChild(barra);
    post.insertBefore(progresso, quadro.nextSibling);

    // Os pontos só mostram onde se está; quem troca de foto é o dedo, e o
    // teclado percorre os links das fotos.
    var pontos = document.createElement("div");
    pontos.className = "carrossel-pontos";
    pontos.setAttribute("aria-hidden", "true");
    for (var i = 0; i < total; i++) pontos.appendChild(document.createElement("span"));
    post.insertBefore(pontos, progresso.nextSibling);

    var slide = 0;

    /* A volta ao início é igual a qualquer troca. Rolar da última foto de
       volta à primeira passava por todas — e cada post, com um número de
       fotos diferente, rebobinava uma distância diferente. Uma cópia da
       primeira foto fica depois da última: a passagem desliza uma posição
       até ela, como sempre, e no fim da rolagem salta, sem animação, para
       a primeira de verdade, que é idêntica. A cópia não existe para o
       leitor de tela nem para o teclado. */
    var copia = trilho.children[0].cloneNode(true);
    copia.setAttribute("aria-hidden", "true");
    copia.classList.add("carrossel-copia");
    Array.prototype.forEach.call(copia.querySelectorAll("a, button"), function (el) {
      el.setAttribute("tabindex", "-1");
    });
    trilho.appendChild(copia);

    function saltar(n) {
      trilho.scrollTo({ left: n * trilho.clientWidth, behavior: "instant" });
    }

    // Na cópia, a rolagem terminou: vai para a primeira de verdade.
    var fimDaRolagem = null;
    function acertarCopia() {
      clearTimeout(fimDaRolagem);
      if (trilho.scrollLeft >= total * trilho.clientWidth - 1) saltar(0);
    }
    trilho.addEventListener("scrollend", acertarCopia);

    // O contador e as bolinhas mudam já no toque da seta ou do tempo, sem
    // esperar a rolagem acabar; o arrasto com o dedo os acerta pela rolagem.
    // `sentido` diz de onde vem a troca, para a volta pelas pontas ser
    // sempre de uma posição.
    function irParaSlide(n, sentido) {
      var suave = !menosMovimento.matches;
      var alvo = n;
      if (suave && sentido === 1 && n === 0 && slide === total - 1) {
        alvo = total; // da última, para a cópia da primeira
      } else if (suave && sentido === -1 && n === total - 1 && slide === 0) {
        saltar(total); // da primeira, a cópia dela; dali, um passo atrás
      }
      marcarSlide(n);
      trilho.scrollTo({ left: alvo * trilho.clientWidth, behavior: suave ? "smooth" : "auto" });
      // Reserva para quem não tem o evento scrollend.
      if (alvo === total && !("onscrollend" in window)) {
        clearTimeout(fimDaRolagem);
        fimDaRolagem = setTimeout(acertarCopia, 700);
      }
    }

    function marcarSlide(n) {
      slide = n;
      contadorSlide.textContent = (n + 1) + "/" + total;
      Array.prototype.forEach.call(pontos.children, function (p, j) {
        p.classList.toggle("ativo", j === n);
      });
    }

    trilho.addEventListener("scroll", function () {
      // Na cópia da primeira, conta como a primeira.
      var n = Math.round(trilho.scrollLeft / trilho.clientWidth) % total;
      n = Math.max(0, Math.min(total - 1, n));
      if (n !== slide) marcarSlide(n);
    }, { passive: true });

    // Enquanto o dedo arrasta, todos param; ao soltar, o relógio recomeça
    // do zero, e a próxima troca vem um tempo inteiro depois.
    trilho.addEventListener("pointerdown", function () {
      relogio.tocando = true;
      atualizarRelogio();
    });
    // Com o mouse sobre qualquer um dos posts, todos param.
    post.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      marcarNaLista(relogio.sobMouse, post, true);
      atualizarRelogio();
    });
    post.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      marcarNaLista(relogio.sobMouse, post, false);
      atualizarRelogio();
    });
    // As setas e a pausa são os controles do carrossel: o foco nelas não
    // segura a passagem.
    post.addEventListener("focusin", function (e) {
      var controle = e.target === pausa || e.target.classList.contains("carrossel-seta");
      marcarNaLista(relogio.focados, post, !controle);
      atualizarRelogio();
    });
    post.addEventListener("focusout", function () {
      marcarNaLista(relogio.focados, post, false);
      atualizarRelogio();
    });

    pausa.addEventListener("click", function () {
      relogio.pausado = !relogio.pausado;
      rotularPausas();
      atualizarRelogio();
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        marcarNaLista(relogio.visiveis, post, entradas[0].isIntersecting);
        atualizarRelogio();
      }, { threshold: 0.6 }).observe(quadro);
    } else {
      relogio.visiveis.push(post);
    }

    marcarSlide(0);
    carrosseis.push({
      barra: barra,
      pausa: pausa,
      avancar: function () { irParaSlide((slide + 1) % total, 1); }
    });
  });

  if (carrosseis.length) {
    function soltar() {
      if (!relogio.tocando) return;
      relogio.tocando = false;
      reiniciarRelogio();
    }
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    document.addEventListener("visibilitychange", atualizarRelogio);

    // A barra do primeiro post é o relógio: quando ela enche, todos
    // trocam de foto — do último, cada um volta ao primeiro — e as barras
    // recomeçam juntas.
    carrosseis[0].barra.addEventListener("animationend", function () {
      carrosseis.forEach(function (c) { c.avancar(); });
      reiniciarRelogio();
    });

    rotularPausas();
    reiniciarRelogio();
  }

  /* --------------------------------------------------------------------
     Acesso rápido no celular: o botão "Mais"
     No celular a faixa de atalhos do Início vira uma grade de quatro
     colunas que, fechada, é uma linha só: os três primeiros atalhos e este
     botão, que abre e fecha os outros (site.css). No desktop ele não
     aparece.

     Abrir e fechar são animados: a grade muda de altura suavemente, e os
     atalhos de fora entram um a um, subindo e aparecendo — ou saem juntos,
     ao fechar, antes de a grade encolher. A altura de chegada é medida
     trocando a classe; durante a animação a grade fica com a altura fixa
     e o que passa dela é cortado.
     -------------------------------------------------------------------- */
  var acessoRapido = document.querySelector('.submenu[data-de="inicio"]');
  if (acessoRapido && acessoRapido.children.length > 4) {
    var itemMais = document.createElement("li");
    itemMais.className = "atalhos-mais";
    var botaoMais = document.createElement("button");
    botaoMais.type = "button";
    botaoMais.setAttribute("aria-expanded", "false");
    var iconeMais = document.createElement("i");
    iconeMais.setAttribute("aria-hidden", "true");
    var rotuloMais = document.createElement("span");
    botaoMais.appendChild(iconeMais);
    botaoMais.appendChild(rotuloMais);
    itemMais.appendChild(botaoMais);
    acessoRapido.appendChild(itemMais);

    var DURACAO_MAIS = 320;
    var CURVA_MAIS = "cubic-bezier(0.22, 1, 0.36, 1)";
    var animandoMais = null;

    // Os atalhos que só aparecem com a grade aberta.
    var extras = function () {
      return Array.prototype.slice.call(acessoRapido.children, 3).filter(function (li) {
        return li !== itemMais;
      });
    };

    var rotularMais = function (aberto) {
      botaoMais.setAttribute("aria-expanded", aberto ? "true" : "false");
      iconeMais.className = "fa-solid " + (aberto ? "fa-chevron-up" : "fa-ellipsis");
      rotuloMais.textContent = aberto ? "Menos" : "Mais";
    };

    var trocarMais = function (aberto) {
      if (animandoMais) animandoMais.forEach(function (a) { a.cancel(); });
      animandoMais = null;
      rotularMais(aberto);

      if (menosMovimento.matches || !acessoRapido.animate) {
        acessoRapido.classList.toggle("expandido", aberto);
        return;
      }

      var de = acessoRapido.offsetHeight;
      acessoRapido.classList.add("expandido");
      var aberta = acessoRapido.offsetHeight;
      acessoRapido.classList.remove("expandido");
      var fechada = acessoRapido.offsetHeight;
      var para = aberto ? aberta : fechada;

      // Durante a animação todos os atalhos existem; quem some é cortado
      // pela altura e esmaece.
      acessoRapido.classList.add("expandido");
      var anims = [acessoRapido.animate(
        [{ height: de + "px" }, { height: para + "px" }],
        { duration: DURACAO_MAIS, easing: CURVA_MAIS }
      )];
      extras().forEach(function (li, i) {
        anims.push(li.animate(
          aberto
            ? [{ opacity: 0, transform: "translateY(-8px) scale(0.92)" }, { opacity: 1, transform: "none" }]
            : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-8px) scale(0.92)" }],
          {
            duration: aberto ? 260 : 160,
            delay: aberto ? 40 + i * 35 : 0,
            easing: "ease-out",
            fill: "both"
          }
        ));
      });
      animandoMais = anims;
      anims[0].onfinish = function () {
        acessoRapido.classList.toggle("expandido", aberto);
        anims.forEach(function (a) { a.cancel(); });
        animandoMais = null;
      };
    };

    rotularMais(false);
    botaoMais.addEventListener("click", function () {
      trocarMais(botaoMais.getAttribute("aria-expanded") !== "true");
    });
  }

  /* --------------------------------------------------------------------
     Agenda dos próximos eventos (visão Eventos)
     Só os dias que têm evento, em ordem, agrupados por mês — o nome do mês
     em cima de cada grupo. Cada dia mostra o dia da semana, o número e o
     nome do evento, e leva à página dele. Os eventos vêm da lista
     .agenda-eventos, que a agenda substitui; a data é data-data
     (AAAA-MM-DD) ou, enquanto não há agenda real, data-em-dias (dias a
     partir de hoje). Eventos que já passaram não entram. Toda data com
     data-em-dias fora da lista — a do evento em destaque — é escrita por
     extenso.
     -------------------------------------------------------------------- */
  var listaAgenda = document.querySelector(".agenda-eventos");

  function hojeMeiaNoite() {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function dataDo(el) {
    var fixa = el.getAttribute("data-data");
    if (fixa) {
      var p = fixa.split("-");
      return new Date(+p[0], +p[1] - 1, +p[2]);
    }
    var d = hojeMeiaNoite();
    d.setDate(d.getDate() + parseInt(el.getAttribute("data-em-dias") || "0", 10));
    return d;
  }

  var fmtSemana = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });
  var fmtMes = new Intl.DateTimeFormat("pt-BR", { month: "long" });
  var fmtExtenso = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  // A data do destaque, por extenso: "quarta-feira, 10 de dezembro".
  Array.prototype.forEach.call(document.querySelectorAll("time[data-em-dias], time[data-data]"), function (t) {
    var d = dataDo(t);
    t.textContent = fmtExtenso.format(d);
    t.setAttribute("datetime", d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"));
  });

  if (listaAgenda) {
    var hoje = hojeMeiaNoite();

    // Os dias com evento, em ordem; dois eventos no mesmo dia dividem o dia.
    var dias = [];
    Array.prototype.forEach.call(listaAgenda.querySelectorAll("a"), function (a) {
      var d = dataDo(a);
      if (d < hoje) return;
      var dia = dias.filter(function (x) { return x.data.getTime() === d.getTime(); })[0];
      if (!dia) dias.push(dia = { data: d, eventos: [] });
      dia.eventos.push(a);
    });
    dias.sort(function (x, y) { return x.data - y.data; });

    var agenda = document.createElement("ol");
    agenda.className = "agenda-faixa";
    var diasDoMes = null;   // a lista de dias do grupo do mês atual
    var mesAtual = null;

    dias.forEach(function (dia) {
      var d = dia.data;
      var chaveMes = d.getFullYear() + "-" + d.getMonth();

      // Um grupo por mês: o nome em cima, os dias embaixo.
      if (chaveMes !== mesAtual) {
        mesAtual = chaveMes;
        var grupo = document.createElement("li");
        grupo.className = "agenda-grupo";
        var rotulo = document.createElement("span");
        rotulo.className = "agenda-grupo-mes";
        rotulo.textContent = fmtMes.format(d) +
          (d.getFullYear() !== hoje.getFullYear() ? " " + d.getFullYear() : "");
        diasDoMes = document.createElement("ol");
        diasDoMes.className = "agenda-dias";
        grupo.appendChild(rotulo);
        grupo.appendChild(diasDoMes);
        agenda.appendChild(grupo);
      }

      var nomes = dia.eventos.map(function (a) { return a.textContent.trim(); });
      var celula = document.createElement("a");
      celula.className = "agenda-dia" + (d.getTime() === hoje.getTime() ? " hoje" : "");
      celula.href = dia.eventos[0].getAttribute("href");
      var sub = dia.eventos[0].getAttribute("data-sub");
      if (sub) celula.setAttribute("data-sub", sub);
      // Para o leitor de tela, a data por extenso e o evento numa frase só.
      celula.setAttribute("aria-label", fmtExtenso.format(d) + ": " + nomes.join(", "));

      var semana = document.createElement("span");
      semana.className = "agenda-semana";
      semana.textContent = d.getTime() === hoje.getTime() ? "Hoje" : fmtSemana.format(d).replace(".", "");
      var numero = document.createElement("strong");
      numero.className = "agenda-numero";
      numero.textContent = d.getDate();
      var nome = document.createElement("span");
      nome.className = "agenda-evento";
      nome.textContent = nomes.join(" · ");
      celula.appendChild(semana);
      celula.appendChild(numero);
      celula.appendChild(nome);

      var item = document.createElement("li");
      item.appendChild(celula);
      diasDoMes.appendChild(item);
    });

    listaAgenda.parentNode.replaceChild(agenda, listaAgenda);
  }

  /* --------------------------------------------------------------------
     Estado inicial e histórico
     -------------------------------------------------------------------- */
  function daUrl(gravarHash) {
    var m = location.hash.match(/^#(?:(voce|empresa)\/)?([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/) || [];
    // O público entra antes do menu: quem ativa o menu já grava o hash
    // inteiro, e gravaria o público errado se viesse depois.
    trocarPublico(m[1] || publico, false);
    if (m[2] === HASH_DESTAQUE || m[2] === HASH_DESTAQUE_ANTIGO) {
      // Em "Para você" a visão do CTA saiu: o endereço antigo leva ao
      // catálogo, como o próprio CTA.
      if (!PUBLICOS[publico].cta.visao) {
        location.replace(PUBLICOS[publico].cta.href);
        return;
      }
      irPara("destaque", MENU_DA_VISAO.destaque, m[3] || null, gravarHash);
      return;
    }
    // Só menus de verdade: o conjunto "mais" é um grupo da folha, não menu.
    var pedido = MENU_ANTIGO[m[2]] || m[2];
    var idMenu = VISAO_DO_MENU[pedido] && conjuntoDe(pedido) && menuNoPublico(pedido) ? pedido : MENU_RAIZ;
    irPara(VISAO_DO_MENU[idMenu] || "inicio", idMenu, m[3] || null, gravarHash);
  }

  window.addEventListener("popstate", function () { abrirFolha(false); daUrl(false); });
  window.addEventListener("hashchange", function () { abrirFolha(false); daUrl(false); });

  encaixarBarras();
  daUrl(false);
  pronto = true;
  // As transições de troca de página valem a partir daqui: no primeiro
  // quadro a página já está no estado do endereço.
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { document.body.classList.add("transicoes"); });
  });
})();
