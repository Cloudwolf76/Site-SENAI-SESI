/**
 * Galeria de eventos em formato de stories
 *
 * Um círculo por evento; clicar num deles abre o visualizador, que passa as
 * fotos do evento uma a uma, com as barrinhas de progresso no topo, e ao fim
 * segue para o evento seguinte — como nos stories do Instagram.
 *
 * Os eventos não estão aqui: nome, data e fotos de cada um estão no HTML, na
 * barra presa à base da tela, em <button class="story" data-data="..."
 * data-fotos="a.jpg, b.jpg">. O script só lê a lista. No celular a barra some
 * e os mesmos círculos aparecem em toda lista .eventos-galeria — no topo da
 * home e na visão Eventos —, copiados daqui.
 *
 * O tempo de cada foto é uma animação CSS da barrinha, e não um timer: o
 * fim da animação é o que avança. Assim pausar é só pausar a animação, e a
 * barra e o avanço nunca se desencontram.
 */
(function () {
  "use strict";

  var barra = document.querySelector(".stories-bar");
  var viewer = document.querySelector(".story-viewer");
  if (!barra || !viewer) return;

  var lista = barra.querySelector(".stories-lista");
  var rolarAnterior = barra.querySelector(".stories-rolar.anterior");
  var rolarProximo = barra.querySelector(".stories-rolar.proximo");
  var recolher = barra.querySelector(".stories-recolher");

  var foto = viewer.querySelector(".story-foto");
  var desfoque = viewer.querySelector(".story-desfoque");
  var progresso = viewer.querySelector(".story-progresso");
  var titulo = viewer.querySelector("#storyTitulo");
  var dataEvento = viewer.querySelector(".story-data");
  var capa = viewer.querySelector(".story-capa");
  var contador = viewer.querySelector(".story-contador");
  var pausar = viewer.querySelector(".story-pausar");

  var CHAVE_VISTOS = "sesi-educacao-stories-vistos";

  var eventos = Array.prototype.map.call(barra.querySelectorAll(".story"), function (botao) {
    return {
      // O círculo da barra e as cópias dele nas outras galerias.
      botoes: [botao],
      nome: botao.querySelector(".story-nome").textContent.trim(),
      data: botao.getAttribute("data-data") || "",
      fotos: (botao.getAttribute("data-fotos") || "")
        .split(",")
        .map(function (s) { return s.trim(); })
        .filter(Boolean)
    };
  });

  /* --------------------------------------------------------------------
     Outras galerias
     Os círculos das listas .eventos-galeria são cópias dos da barra, feitas
     aqui para os eventos continuarem cadastrados num lugar só; eles abrem o
     mesmo visualizador e ficam vistos junto com o original.
     -------------------------------------------------------------------- */
  Array.prototype.forEach.call(document.querySelectorAll(".eventos-galeria"), function (galeria) {
    eventos.forEach(function (ev) {
      var item = document.createElement("li");
      item.appendChild(ev.botoes[0].cloneNode(true));
      galeria.appendChild(item);
      ev.botoes.push(item.firstChild);
    });
  });

  var atual = -1;      // índice do evento aberto
  var fotoAtual = 0;   // índice da foto dentro dele
  var pausado = false;
  var origem = null;   // quem abriu, para devolver o foco ao fechar

  /* --------------------------------------------------------------------
     Vistos
     Como no Instagram, o anel de quem já foi visto perde a cor. Guardado
     na sessão, e não para sempre: numa visita nova a galeria volta a
     chamar atenção.
     -------------------------------------------------------------------- */
  function lerVistos() {
    try { return JSON.parse(sessionStorage.getItem(CHAVE_VISTOS)) || []; }
    catch (e) { return []; }
  }

  function marcarVisto(ev) {
    ev.botoes.forEach(function (b) { b.classList.add("visto"); });
    var vistos = lerVistos();
    if (vistos.indexOf(ev.nome) === -1) {
      vistos.push(ev.nome);
      try { sessionStorage.setItem(CHAVE_VISTOS, JSON.stringify(vistos)); } catch (e) {}
    }
  }

  var vistosDaSessao = lerVistos();
  eventos.forEach(function (ev) {
    if (vistosDaSessao.indexOf(ev.nome) !== -1) {
      ev.botoes.forEach(function (b) { b.classList.add("visto"); });
    }
  });

  /* --------------------------------------------------------------------
     Barra: rolagem lateral e recolher
     -------------------------------------------------------------------- */
  function atualizarSetas() {
    var fim = lista.scrollWidth - lista.clientWidth;
    rolarAnterior.disabled = lista.scrollLeft <= 1;
    rolarProximo.disabled = lista.scrollLeft >= fim - 1;
    // Sem nada para rolar, as setas nem aparecem.
    barra.classList.toggle("sem-rolagem", fim <= 1);
  }

  function rolar(sentido) {
    lista.scrollBy({ left: sentido * lista.clientWidth * 0.8, behavior: "smooth" });
  }

  rolarAnterior.addEventListener("click", function () { rolar(-1); });
  rolarProximo.addEventListener("click", function () { rolar(1); });
  lista.addEventListener("scroll", atualizarSetas, { passive: true });
  window.addEventListener("resize", atualizarSetas);

  /* Recolher e abrir são animados: o cartão muda de largura em direção ao
     canto direito, onde fica a cabeça "Galeria", e de altura (recolhida
     ela é só a cabeça), e os círculos esmaecem junto. A largura de chegada é medida trocando a classe e destrocando
     na mesma volta, antes de o navegador pintar; durante a animação o
     cartão tem largura fixa e o trilho continua lá, encolhendo, e só no
     fim a classe .recolhida entra (ou já saiu, ao abrir). */
  var cartao = barra.querySelector(".stories-cartao");
  var trilho = barra.querySelector(".stories-trilho");
  var whatsapp = barra.querySelector(".whatsapp-flutuante");
  var DURACAO = 750;
  var semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fimDaAnimacao = null;
  var meioDaAnimacao = null;
  /* O estado pedido, e não a classe: durante a animação de recolher a
     classe ainda não entrou, e cada evento de rolagem achava a galeria
     aberta e recomeçava a animação — era isso que a fazia tremer. */
  var estaRecolhida = barra.classList.contains("recolhida");
  /* Recolhida, a galeria e o WhatsApp se empilham no canto direito, na
     margem vazia da página, em vez de ficarem por cima do conteúdo: o
     WhatsApp sobe e ganha a largura da galeria recolhida, que fica embaixo
     (assim ela recolhe para o mesmo canto de onde abre). A classe
     .empilhada troca esse arranjo; ela muda no começo da animação, e
     cartão e WhatsApp deslizam da posição antiga para a nova (FLIP). A
     largura da galeria recolhida vai para o CSS em --largura-galeria. */
  function medirGaleriaRecolhida(largura) {
    if (largura) barra.style.setProperty("--largura-galeria", largura + "px");
  }
  barra.classList.toggle("empilhada", estaRecolhida);
  if (estaRecolhida) medirGaleriaRecolhida(cartao.offsetWidth);

  /* A seta do botão gira na metade da animação, nas duas direções: a
     classe .recolhida só entra no fim do recolher (e sai no começo do
     abrir), e a seta presa a ela trocava tarde num sentido e cedo no
     outro. */
  function virarSeta(recolhida) {
    barra.classList.toggle("seta-abrir", recolhida);
  }

  function limparAnimacao() {
    clearTimeout(fimDaAnimacao);
    cartao.style.cssText = "";
    trilho.style.cssText = "";
    if (whatsapp) whatsapp.style.cssText = "";
  }

  function definirRecolhida(recolhida) {
    if (recolhida === estaRecolhida) return;
    estaRecolhida = recolhida;
    if (recolher) {
      recolher.setAttribute("aria-expanded", recolhida ? "false" : "true");
      recolher.setAttribute("aria-label", recolhida ? "Mostrar galeria" : "Recolher galeria");
    }
    // O tamanho de partida é o de agora — se a animação anterior ainda
    // corre, a nova sai do meio dela, sem pular para a ponta.
    var de = cartao.getBoundingClientRect();
    var whatsDe = whatsapp ? whatsapp.getBoundingClientRect() : null;
    // Recolhida de todo, o trilho nem existe: parte do invisível.
    var trilhoOpacidade = barra.classList.contains("recolhida") ? "0" : getComputedStyle(trilho).opacity;
    limparAnimacao();

    // Barra escondida (celular) ou sem movimento: troca direto.
    if (!cartao.offsetWidth || semMovimento.matches) {
      barra.classList.toggle("recolhida", recolhida);
      barra.classList.toggle("empilhada", recolhida);
      if (recolhida) medirGaleriaRecolhida(cartao.offsetWidth);
      virarSeta(recolhida);
      if (!recolhida) atualizarSetas();
      return;
    }

    barra.classList.toggle("empilhada", recolhida);
    barra.classList.toggle("recolhida", recolhida);
    var para = cartao.getBoundingClientRect();
    if (recolhida) medirGaleriaRecolhida(para.width);
    // Ao recolher, o trilho fica à vista até o fim: a classe volta a sair.
    if (recolhida) barra.classList.remove("recolhida");
    else atualizarSetas();

    cartao.style.flex = "0 0 auto";
    cartao.style.marginLeft = "auto";
    cartao.style.overflow = "hidden";
    // Alinhado à direita: no fim do recolher o trilho já tem largura zero,
    // mas o vão dele até a cabeça continua, e a sobra empurrava o botão
    // para fora pela direita. Assim ela sai pela esquerda, onde o trilho
    // já está invisível.
    cartao.style.justifyContent = "flex-end";
    cartao.style.width = de.width + "px";
    cartao.style.height = de.height + "px";
    trilho.style.opacity = trilhoOpacidade;
    // Já no arranjo novo e ainda com o tamanho antigo: o deslocamento põe
    // o cartão (e o WhatsApp) de volta onde estavam, e a transição o tira.
    var agora = cartao.getBoundingClientRect();
    cartao.style.transform = "translate(" + (de.right - agora.right) + "px," + (de.bottom - agora.bottom) + "px)";
    if (whatsapp) {
      // Ele também muda de largura (quadrado na linha, largo na pilha), e
      // cresce ou encolhe a partir da direita, como a galeria.
      var whatsAgora = whatsapp.getBoundingClientRect();
      whatsapp.style.width = whatsDe.width + "px";
      whatsAgora = { right: whatsAgora.right, bottom: whatsAgora.bottom, width: whatsAgora.width };
      var whatsMeio = whatsapp.getBoundingClientRect();
      whatsapp.style.transform = "translate(" + (whatsDe.right - whatsMeio.right) + "px," + (whatsDe.bottom - whatsMeio.bottom) + "px)";
    }
    void cartao.offsetWidth;

    var curva = DURACAO + "ms cubic-bezier(0.22, 1, 0.36, 1)";
    cartao.style.transition = "width " + curva + ", height " + curva + ", padding " + curva + ", transform " + curva;
    if (whatsapp) {
      whatsapp.style.transition = "transform " + curva + ", width " + curva;
      whatsapp.style.transform = "none";
      whatsapp.style.width = whatsAgora.width + "px";
    }
    cartao.style.transform = "none";
    trilho.style.transition = "opacity " + (recolhida ? DURACAO * 0.6 : DURACAO) + "ms ease";
    cartao.style.width = para.width + "px";
    cartao.style.height = para.height + "px";
    trilho.style.opacity = recolhida ? "0" : "1";

    clearTimeout(meioDaAnimacao);
    meioDaAnimacao = setTimeout(function () { virarSeta(recolhida); }, DURACAO * 0.2);

    fimDaAnimacao = setTimeout(function () {
      if (recolhida) barra.classList.add("recolhida");
      limparAnimacao();
    }, DURACAO + 30);
  }

  /* A galeria começa aberta e se recolhe sozinha quando a pessoa rola a
     página para baixo, para não ficar no caminho do conteúdo. Voltar ao
     topo não a abre de novo: recolhida, ela só abre pelo botão. Aberta à
     mão, só se recolhe de novo depois de mais um bom trecho de rolagem —
     senão fecharia no mesmo instante em que a pessoa a abriu. */
  var TOPO = 40;          // px: daqui para cima a página conta como no topo
  var FOLGA_MANUAL = 300; // px de rolagem depois de aberta à mão
  var ultimaRolagem = window.scrollY;
  var abertaEm = null;    // posição em que foi aberta à mão

  if (recolher) {
    recolher.addEventListener("click", function () {
      var recolhida = !estaRecolhida;
      definirRecolhida(recolhida);
      abertaEm = recolhida ? null : window.scrollY;
    });
  }

  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    var descendo = y > ultimaRolagem;
    ultimaRolagem = y;

    if (!estaRecolhida && descendo && y > TOPO) {
      if (abertaEm !== null && y - abertaEm < FOLGA_MANUAL) return;
      abertaEm = null;
      definirRecolhida(true);
    }
  }, { passive: true });

  /* --------------------------------------------------------------------
     Visualizador
     -------------------------------------------------------------------- */
  function montarProgresso(total) {
    progresso.innerHTML = "";
    for (var i = 0; i < total; i++) {
      var seg = document.createElement("span");
      seg.className = "story-segmento";
      seg.appendChild(document.createElement("span"));
      progresso.appendChild(seg);
    }
  }

  function mostrarFoto(indice) {
    var ev = eventos[atual];
    fotoAtual = indice;
    var src = ev.fotos[indice];

    foto.src = src;
    foto.alt = ev.nome + " — foto " + (indice + 1) + " de " + ev.fotos.length;
    // O fundo desfocado é a mesma foto: as horizontais ficam inteiras no
    // quadro vertical, sem faixas pretas em volta.
    desfoque.style.backgroundImage = 'url("' + src + '")';
    contador.textContent = "Foto " + (indice + 1) + " de " + ev.fotos.length;

    Array.prototype.forEach.call(progresso.children, function (seg, i) {
      seg.classList.toggle("feito", i < indice);
      seg.classList.remove("atual");
    });
    // Tirar e repor a classe na mesma volta não reinicia a animação: a
    // leitura do offsetWidth força o navegador a registrar a retirada.
    var seg = progresso.children[indice];
    void seg.offsetWidth;
    seg.classList.add("atual");

    // A próxima foto já vem carregando enquanto esta passa.
    var proxima = ev.fotos[indice + 1] || (eventos[atual + 1] && eventos[atual + 1].fotos[0]);
    if (proxima) new Image().src = proxima;
  }

  function abrirEvento(indice, ultimaFoto) {
    var ev = eventos[indice];
    if (!ev || !ev.fotos.length) return;
    atual = indice;
    titulo.textContent = ev.nome;
    dataEvento.textContent = ev.data;
    capa.src = ev.fotos[0];
    montarProgresso(ev.fotos.length);
    marcarVisto(ev);
    mostrarFoto(ultimaFoto ? ev.fotos.length - 1 : 0);
  }

  function avancar() {
    var ev = eventos[atual];
    if (fotoAtual < ev.fotos.length - 1) mostrarFoto(fotoAtual + 1);
    else if (atual < eventos.length - 1) abrirEvento(atual + 1);
    else fechar();
  }

  function voltar() {
    if (fotoAtual > 0) mostrarFoto(fotoAtual - 1);
    else if (atual > 0) abrirEvento(atual - 1, true);
    else mostrarFoto(0); // no primeiro de todos, recomeça a foto
  }

  function definirPausa(valor) {
    pausado = valor;
    viewer.classList.toggle("pausado", pausado);
    pausar.setAttribute("aria-label", pausado ? "Continuar" : "Pausar");
    pausar.querySelector("i").className = "fa-solid " + (pausado ? "fa-play" : "fa-pause");
  }

  function abrir(indice, botao) {
    origem = botao || null;
    viewer.hidden = false;
    document.documentElement.classList.add("story-aberto");
    // Quem pediu menos movimento não recebe fotos passando sozinhas: abre
    // pausado e avança quando quiser.
    definirPausa(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    abrirEvento(indice);
    viewer.querySelector(".story-fechar").focus();
  }

  function fechar() {
    viewer.hidden = true;
    document.documentElement.classList.remove("story-aberto");
    atual = -1;
    foto.src = "";
    if (origem) origem.focus();
  }

  // O fim da animação da barrinha atual é o que passa para a próxima foto.
  progresso.addEventListener("animationend", function (e) {
    if (e.target.parentNode.classList.contains("atual")) avancar();
  });

  eventos.forEach(function (ev, i) {
    ev.botoes.forEach(function (botao) {
      // O rótulo embaixo do círculo corta os nomes longos; o nome inteiro
      // fica no hover.
      botao.title = ev.nome;
      botao.addEventListener("click", function () { abrir(i, botao); });
    });
  });

  viewer.querySelector(".story-fundo").addEventListener("click", fechar);
  viewer.querySelector(".story-fechar").addEventListener("click", fechar);
  viewer.querySelector(".story-seta.anterior").addEventListener("click", voltar);
  viewer.querySelector(".story-seta.proximo").addEventListener("click", avancar);
  viewer.querySelector(".story-toque.anterior").addEventListener("click", voltar);
  viewer.querySelector(".story-toque.proximo").addEventListener("click", avancar);
  pausar.addEventListener("click", function () { definirPausa(!pausado); });

  // Com a aba em segundo plano a foto não passa sem ninguém ver.
  document.addEventListener("visibilitychange", function () {
    viewer.classList.toggle("oculto", document.hidden);
  });

  document.addEventListener("keydown", function (e) {
    if (viewer.hidden) return;
    if (e.key === "Escape") { fechar(); return; }
    if (e.key === "ArrowRight") { e.preventDefault(); avancar(); return; }
    if (e.key === "ArrowLeft") { e.preventDefault(); voltar(); return; }
    // Espaço pausa — menos quando o foco está num botão, que ele aciona.
    if (e.key === " " && !e.target.closest("button")) {
      e.preventDefault();
      definirPausa(!pausado);
      return;
    }
    // O foco não sai do diálogo: Tab dá a volta entre os botões dele que
    // estão à vista — no celular as setas laterais somem.
    if (e.key === "Tab") {
      var focaveis = Array.prototype.filter.call(viewer.querySelectorAll("button"), function (el) {
        return el.offsetParent !== null;
      });
      var primeiro = focaveis[0];
      var ultimo = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    }
  });

  atualizarSetas();
})();
