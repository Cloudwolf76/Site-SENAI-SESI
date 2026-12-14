/**
 * SESI Saúde e Esportes — navegação em dois níveis
 *
 * A base é a de sesi-educacao/site.js. O estado é um par (menu, atalho):
 * o nível 1 — Início, Saúde, Esportes e Para empresas — troca a página e o
 * conjunto de atalhos da faixa logo abaixo; o nível 2 é o atalho escolhido.
 *
 * O que este site tem de diferente, como campo de teste do UX:
 * - não há seletor de público: "Para empresas" é um menu como os outros
 *   (o body fica sempre em data-publico="voce", de onde o CSS tira as
 *   cores);
 * - o menu não troca a página abaixo dele: troca só a faixa de atalhos
 *   (uma página por menu repetiria, no corpo, as opções que já estão na
 *   faixa). A página é sempre a do Início, e cada atalho leva a uma página
 *   da área;
 * - no celular, as abas da barra de baixo fazem o mesmo: trocam a grade de
 *   ícones redondos do topo, com o "Mais" quando o conjunto passa de
 *   quatro.
 *
 * Os rótulos estão no HTML, em <ul class="submenu" data-de="...">. A URL
 * guarda o estado como #menu/atalho. O resto do comportamento — busca,
 * acessibilidade e o banner em accordion — vem de assets/js/main.js.
 */
(function () {
  "use strict";

  /* --------------------------------------------------------------------
     Visões do celular
     Qual tela cada menu mostra, qual menu cada tela ativa e quais conjuntos
     de atalhos o botão de opções de cada tela abre. O Institucional não tem
     aba, nem no celular nem no desktop: é um grupo de Início (MENU_PAI) —
     na folha de opções de Início e, no desktop, na faixa de atalhos dele.
     -------------------------------------------------------------------- */
  // Todos os menus ficam na mesma página, a do Início: o menu troca a
  // faixa de atalhos, e não a página.
  var MENUS = ["inicio", "saude", "esportes", "empresas"];
  var VISAO_DO_MENU = {};
  var MENU_DA_VISAO = { inicio: "inicio" };
  var OPCOES_DA_VISAO = { inicio: ["inicio"] };
  MENUS.forEach(function (id) { VISAO_DO_MENU[id] = "inicio"; });
  var MENU_PAI = {};
  function abaDe(id) { return MENU_PAI[id] || id; }

  var nivel1 = document.getElementById("menuNivel1");
  var subbar = document.querySelector(".subbar");
  var navbar = document.querySelector(".mainnav");
  var marca = document.querySelector(".mainnav-brand");
  var crumbMenu = document.getElementById("navCrumbMenu");
  var crumbSub = document.getElementById("navCrumbSub");

  /* Os posts de notícias valem também nas páginas sem a faixa de atalhos
     (noticias.html), então são montados antes de o script parar nelas. */
  var AVATAR = "../assets/img/logos%20SESI/sesi_color.png";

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

  if (!nivel1 || !subbar) return;

  var conjuntos = subbar.querySelectorAll(".submenu[data-de]");
  // As abas do navbar são o nível 1; as da barra de baixo, as visões.
  var abas = document.querySelectorAll("#menuNivel1 a[data-menu]");
  var abasVisao = document.querySelectorAll(".mobile-tabbar a[data-visao]");
  // No celular as abas são os menus, como o navbar no desktop.
  var abasMenuCelular = document.querySelectorAll(".mobile-tabbar a[data-menu]");
  var visoes = document.querySelectorAll(".visao[data-visao]");
  var MENU_RAIZ = "inicio";
  var celular = window.matchMedia("(max-width: 991.98px)");
  var menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");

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

  function conjuntoDe(id) {
    return subbar.querySelector('.submenu[data-de="' + id + '"]');
  }

  // Um grupo sem aba própria, como o Institucional, tem o nome no rótulo
  // do conjunto.
  function rotuloMenu(id) {
    var aba = nivel1.querySelector('a[data-menu="' + id + '"]');
    var conjunto = conjuntoDe(id);
    if (aba) return aba.textContent.trim();
    return conjunto ? conjunto.getAttribute("aria-label") || "" : "";
  }

  // O nome da visão é o rótulo da própria aba — no CTA, o do público.
  function rotuloVisao(id) {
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
    var partes = [menu];
    if (atalho) partes.push(atalho);
    history.replaceState(null, "", "#" + partes.join("/"));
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
    marcar(abasMenuCelular, abaDe(menu), "data-menu");
    if (marca) marca.setAttribute("aria-current", menu === MENU_RAIZ ? "true" : "false");

    Array.prototype.forEach.call(conjuntos, function (c) {
      // O conjunto do menu e os dos seus grupos: Início traz junto o
      // Institucional, e o Institucional traz junto o acesso rápido.
      c.classList.toggle("ativo", abaDe(c.getAttribute("data-de")) === abaDe(menu));
      // Um atalho só fica marcado no conjunto do menu atual: as Unidades,
      // por exemplo, existem em Institucional e em Informações.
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
    } else if (!ativo) {
      // Trocou de menu sem atalho escolhido: a faixa nova começa do início.
      conjunto.scrollLeft = 0;
    }

    sincronizarCaminho();
  }

  /* --------------------------------------------------------------------
     Visões
     Só a .visao da aba atual aparece; o CSS esconde as outras a partir da
     classe. Vale para o celular e para o desktop: cada aba é uma página.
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
      // No celular cada aba é uma página lateral (veja trocarPagina).
      if (celular.matches) {
        trocarPagina(destinoMenu);
      } else {
        irPara(VISAO_DO_MENU[destinoMenu] || "inicio", destinoMenu, null);
      }
      return;
    }

    // Atalho: o menu é o do conjunto em que ele está; fora de um conjunto —
    // num card da visão —, é o menu atual. A visão só muda se o atalho for
    // de outra.
    // Fora de uma faixa — num post ou no banner do Início —, o menu é o do
    // próprio endereço (#menu/atalho) ou, sem ele, o atual.
    var barra = alvo.closest(".submenu[data-de]");
    var doHref = (alvo.getAttribute("href") || "").match(/^#([a-z0-9-]+)\//);
    var idMenu = barra ? barra.getAttribute("data-de") :
      (doHref && conjuntoDe(doHref[1]) ? doHref[1] : menu);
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
     Celular: páginas laterais
     No celular cada aba é uma página, como no Instagram: o CSS mostra só
     os blocos da aba atual (data-pagina). Trocar de aba — tocando nela ou
     deslizando o dedo para o lado — faz a página nova entrar pelo lado da
     aba, e cada página guarda onde a rolagem parou. Tocar na aba atual
     volta ao topo dela.
     -------------------------------------------------------------------- */
  var principal = document.getElementById("main");
  var rolagemDaPagina = {};

  function trocarPagina(novo) {
    if (novo === menu) {
      window.scrollTo({ top: 0, behavior: menosMovimento.matches ? "auto" : "smooth" });
      return;
    }
    var sentido = MENUS.indexOf(novo) > MENUS.indexOf(menu) ? 1 : -1;
    rolagemDaPagina[menu] = window.scrollY;
    irPara(VISAO_DO_MENU[novo] || "inicio", novo, null);
    window.scrollTo({ top: rolagemDaPagina[novo] || 0, behavior: "instant" });
    if (principal && principal.animate && !menosMovimento.matches) {
      principal.animate(
        [{ transform: "translateX(" + (sentido * 28) + "%)", opacity: 0 },
         { transform: "none", opacity: 1 }],
        { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
    }
  }

  /* O deslizar: um arrasto mais lateral que vertical, de pelo menos 70px,
     leva à aba vizinha. Não vale começando em algo que já rola ou passa
     para o lado (carrosséis, galeria, banner). */
  var toque = null;
  function rolaDeLado(el) {
    for (; el && el !== document.body; el = el.parentElement) {
      if (el.matches && el.matches(".hero-accordion, .stories-lista, [data-bs-ride], .carousel")) return true;
      var ox = getComputedStyle(el).overflowX;
      if ((ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth) return true;
    }
    return false;
  }
  if (principal) {
    principal.addEventListener("touchstart", function (e) {
      toque = null;
      if (!celular.matches || e.touches.length !== 1 || rolaDeLado(e.target)) return;
      toque = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    principal.addEventListener("touchend", function (e) {
      if (!toque) return;
      var dx = e.changedTouches[0].clientX - toque.x;
      var dy = e.changedTouches[0].clientY - toque.y;
      toque = null;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      var vizinho = MENUS[MENUS.indexOf(menu) + (dx < 0 ? 1 : -1)];
      if (vizinho) trocarPagina(vizinho);
    }, { passive: true });
  }

  /* --------------------------------------------------------------------
     Posts
     Na home as notícias e os grupos de serviço viram posts do Instagram,
     no celular e no desktop. O que o post tem a mais que o card — o
     avatar, a categoria, os pontos, o contador e as setas do carrossel —
     é posto aqui; o visual e a disposição são do CSS.
     -------------------------------------------------------------------- */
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

    /* Passagem automática, como num carrossel: a cada 6 segundos o banner
       vai ao card seguinte — no desktop o accordion abre o próximo (o
       clique é o mesmo que o main.js já trata), no celular a fileira rola
       até ele —, e do último volta ao primeiro. Segue com o mouse em cima
       (o banner é grande e o mouse costuma descansar nele); para enquanto o
       dedo arrasta, com o foco do teclado num card, quando ele está fora
       da tela (ou em outra página) e com a aba em segundo plano; quem pediu
       menos movimento recebe o banner parado. Mexer nele à mão recomeça a
       contagem. */
    var INTERVALO_BANNER = 6000;
    var desktopBanner = window.matchMedia("(min-width: 992px)");
    var bannerVisivel = false;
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
      if (menosMovimento.matches || !bannerVisivel ||
          bannerFocado || bannerTocando || document.hidden) return;
      timerBanner = setTimeout(function () {
        avancarBanner();
        agendarBanner();
      }, INTERVALO_BANNER);
    };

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
    // Só o foco do teclado segura: o clique também deixa o card com o foco,
    // e aí o banner nunca mais passaria.
    banner.addEventListener("focusin", function (e) {
      bannerFocado = e.target.matches(":focus-visible");
      agendarBanner();
    });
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
     Estado inicial e histórico
     -------------------------------------------------------------------- */
  function daUrl(gravarHash) {
    // Os endereços antigos traziam o site antes do menu
    // (#educacao/programas): o prefixo ainda é aceito, e ignorado.
    var m = location.hash.match(/^#([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/) || [];
    var idMenu = VISAO_DO_MENU[m[1]] && conjuntoDe(m[1]) ? m[1] : MENU_RAIZ;
    irPara(VISAO_DO_MENU[idMenu] || "inicio", idMenu, m[2] || null, gravarHash);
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
