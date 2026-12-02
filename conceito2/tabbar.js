/**
 * Barra de abas do celular — a aba que abre um menu para cima
 *
 * A barra só cabe quatro abas mais o CTA central, então os menus que
 * sobram dividem a última aba: tocar nela abre, logo acima, um menu com
 * eles, e escolher um leva até ele. Em "Para você" são Programas e
 * Eventos ("Participe"); em "Para empresa", Hub de Inovação, Observatório
 * da Indústria, Programas e Eventos ("Outros"). No desktop todos os menus
 * ficam à vista no navbar.
 *
 * Aqui só o abrir e fechar. Para onde cada opção leva é o próprio link: na
 * home, o conceito.js troca de visão; nas outras páginas, o link navega. A
 * aba fica marcada pelo CSS, quando uma das opções é a página atual
 * (aria-current, que o conceito.js põe).
 *
 * Usado pela home (conceito2/index.html) e pelas páginas de cursos.
 */
(function () {
  "use strict";

  var grupos = document.querySelectorAll(".tab-grupo");

  Array.prototype.forEach.call(grupos, function (grupo) {
    var botao = grupo.querySelector(".tab-grupo-botao");
    var menu = grupo.querySelector(".tab-grupo-menu");
    if (!botao || !menu) return;

    function abrir(sim) {
      grupo.classList.toggle("aberto", sim);
      botao.setAttribute("aria-expanded", sim ? "true" : "false");
    }

    botao.addEventListener("click", function () {
      abrir(!grupo.classList.contains("aberto"));
      if (grupo.classList.contains("aberto")) {
        var primeiro = menu.querySelector("a");
        // Pelo teclado o foco entra no menu; pelo toque, não marca nada.
        if (primeiro && botao.matches(":focus-visible")) primeiro.focus();
      }
    });

    // Escolher uma opção conclui o passo e fecha o menu.
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) abrir(false);
    });

    // Tocar fora fecha, como em qualquer menu suspenso.
    document.addEventListener("click", function (e) {
      if (!grupo.contains(e.target)) abrir(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !grupo.classList.contains("aberto")) return;
      abrir(false);
      botao.focus();
    });

    // Saindo do foco (Tab para fora), o menu não fica aberto sozinho.
    grupo.addEventListener("focusout", function (e) {
      if (e.relatedTarget && !grupo.contains(e.relatedTarget)) abrir(false);
    });
  });
})();
