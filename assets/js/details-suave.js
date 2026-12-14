/**
 * <details> que abrem e fecham deslizando
 *
 * O navegador abre um <details> de uma vez. Aqui a altura vai da do
 * <summary> até a do conteúdo (e volta), e o conteúdo surge com um fade.
 * Vale para todo <details> da página; sem JavaScript, ou com "reduzir
 * movimento" ligado, ele segue abrindo como sempre.
 *
 * Grupos exclusivos (<details name="...">, em que abrir um fecha o outro):
 * o navegador fecharia o anterior de estalo, então o `name` vira
 * data-grupo e o script faz a exclusividade, fechando o outro deslizando.
 */
(function () {
  "use strict";

  if (!("animate" in Element.prototype)) return;

  var reduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
  var DURACAO = 320;
  var CURVA = "cubic-bezier(0.4, 0, 0.2, 1)";

  function conteudo(det) {
    return Array.prototype.filter.call(det.children, function (el) {
      return el.tagName !== "SUMMARY";
    });
  }

  function animar(det, abrir) {
    // Interrompido no meio: parte da altura em que estava.
    var inicio = det.getBoundingClientRect().height;
    if (det._animacao) det._animacao.cancel();

    // Mede a altura final no estado final e volta ao aberto, que é o
    // estado em que a animação acontece.
    det.open = abrir;
    var fim = det.getBoundingClientRect().height;
    det.open = true;

    det.style.overflow = "hidden";
    var anim = det.animate(
      { height: [inicio + "px", fim + "px"] },
      { duration: DURACAO, easing: CURVA }
    );
    conteudo(det).forEach(function (el) {
      el.animate(
        { opacity: abrir ? [0, 1] : [1, 0] },
        { duration: DURACAO, easing: CURVA, fill: "forwards" }
      ).finished.then(function (a) { a.cancel(); }, function () {});
    });

    det._animacao = anim;
    det.classList.toggle("fechando", !abrir);
    anim.onfinish = function () {
      det._animacao = null;
      det.style.overflow = "";
      det.classList.remove("fechando");
      if (!abrir) det.open = false;
    };
    anim.oncancel = function () {
      det.style.overflow = "";
      det.classList.remove("fechando");
    };
  }

  document.querySelectorAll("details").forEach(function (det) {
    var summary = det.querySelector(":scope > summary");
    if (!summary) return;

    if (det.name) {
      det.setAttribute("data-grupo", det.name);
      det.removeAttribute("name");
    }

    summary.addEventListener("click", function (e) {
      // Abre se está fechado ou no meio de uma animação de fechar.
      var abrir = !det.open || det.classList.contains("fechando");
      var grupo = det.getAttribute("data-grupo");
      var outros = !abrir || !grupo ? [] : Array.prototype.filter.call(
        document.querySelectorAll('details[data-grupo="' + grupo + '"]'),
        function (outro) { return outro !== det && outro.open && !outro.classList.contains("fechando"); }
      );

      // Movimento reduzido: o navegador abre de uma vez, como sempre; só
      // a exclusividade do grupo fica por conta daqui.
      if (reduzido.matches) {
        outros.forEach(function (outro) { outro.open = false; });
        return;
      }

      e.preventDefault();
      outros.forEach(function (outro) { animar(outro, false); });
      animar(det, abrir);
    });
  });
})();
