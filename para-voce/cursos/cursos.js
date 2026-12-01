/**
 * Cursos Disponíveis — o que esta página tem a mais que o main.js
 *
 * O catálogo é uma página própria, fora da home do conceito2, então o
 * conceito.js não roda aqui: ele vive das visões e dos níveis da home. O
 * topo é o mesmo, e só o seletor de público precisa de comportamento —
 * aqui escolher "Para empresa" leva à home já nesse público, e no celular
 * o seletor é o painel do botão "Para você", que abre e fecha.
 *
 * Os filtros do catálogo são do assets/js/main.js.
 */
(function () {
  "use strict";

  var HOME = "../../conceito2/index.html";
  var menu = document.querySelector(".publico-menu");
  if (!menu) return;
  var botao = menu.querySelector(".publico-menu-toggle");
  var seletor = menu.querySelector(".publico-toggle");

  function abrir(sim) {
    menu.classList.toggle("aberto", sim);
    if (botao) botao.setAttribute("aria-expanded", sim ? "true" : "false");
  }

  if (seletor) {
    seletor.addEventListener("click", function (e) {
      var opcao = e.target.closest("[data-publico]");
      if (!opcao) return;
      var publico = opcao.getAttribute("data-publico");
      abrir(false);
      // O catálogo é de "Para você": o outro público é a home dele.
      if (publico !== document.body.getAttribute("data-publico")) {
        location.href = HOME + "#" + publico + "/inicio";
      }
    });
  }

  if (botao) {
    botao.addEventListener("click", function () { abrir(!menu.classList.contains("aberto")); });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".publico-menu")) abrir(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("aberto")) {
        abrir(false);
        botao.focus();
      }
    });
  }
})();
