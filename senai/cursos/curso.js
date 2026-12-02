/**
 * Página de curso — o índice flutuante
 *
 * O índice aparece depois que o cabeçalho do curso sai da tela, some
 * quando o rodapé chega, e marca
 * (aria-current) a seção que ocupa o meio da tela. Sem JavaScript ele não
 * aparece, e as seções continuam ao alcance pela rolagem.
 */
(function () {
  "use strict";

  var indice = document.querySelector(".curso-indice");
  var hero = document.querySelector(".curso-hero");
  if (!indice || !("IntersectionObserver" in window)) return;

  var links = Array.prototype.slice.call(indice.querySelectorAll('a[href^="#"]'));
  var secoes = links.map(function (a) { return document.querySelector(a.getAttribute("href")); });

  // Visível entre o cabeçalho do curso e o rodapé: com o cabeçalho na tela
  // ele seria repetição dos atalhos, e sobre o rodapé cobriria o conteúdo
  // dele, que não reserva a faixa da direita.
  var rodape = document.querySelector(".site-footer");
  var heroNaTela = !!hero, rodapeNaTela = false;
  function atualizar() { indice.classList.toggle("visivel", !heroNaTela && !rodapeNaTela); }
  if (hero) {
    new IntersectionObserver(function (e) { heroNaTela = e[0].isIntersecting; atualizar(); },
      { threshold: 0.15 }).observe(hero);
  }
  if (rodape) {
    new IntersectionObserver(function (e) { rodapeNaTela = e[0].isIntersecting; atualizar(); })
      .observe(rodape);
  }
  atualizar();

  // A faixa do meio da tela: a seção que a cruza é a atual.
  var atual = null;
  function marcar(secao) {
    if (secao === atual) return;
    atual = secao;
    links.forEach(function (a, i) {
      a.setAttribute("aria-current", secoes[i] === secao ? "true" : "false");
    });
  }
  var observador = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) { if (e.isIntersecting) marcar(e.target); });
  }, { rootMargin: "-45% 0px -50% 0px" });
  secoes.forEach(function (s) { if (s) observador.observe(s); });
})();

/**
 * Fique por dentro — o pedido de aviso de turma nova
 *
 * Ainda não há sistema que guarde os e-mails: o formulário confere os
 * campos e mostra a confirmação. Quando houver, é aqui que o envio entra.
 */
(function () {
  "use strict";

  var form = document.querySelector(".curso-aviso-form");
  if (!form) return;
  var email = form.querySelector('input[type="email"]');
  var consentimento = form.querySelector('input[name="consentimento"]');
  var retorno = form.querySelector(".curso-aviso-retorno");

  function avisar(texto, tipo) {
    retorno.textContent = texto;
    retorno.className = "curso-aviso-retorno " + tipo;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var emailOk = email.value.trim() !== "" && email.checkValidity();
    email.setAttribute("aria-invalid", emailOk ? "false" : "true");
    if (!emailOk) {
      avisar("Confira o e-mail: ele precisa estar no formato nome@exemplo.com.", "erro");
      email.focus();
      return;
    }
    if (!consentimento.checked) {
      avisar("Para receber o aviso, marque a concordância com o envio de e-mails.", "erro");
      consentimento.focus();
      return;
    }
    // [Provisório] o envio de verdade entra aqui.
    avisar("Pronto! Vamos avisar " + email.value.trim() + " quando abrirem novas turmas.", "ok");
    form.reset();
    email.removeAttribute("aria-invalid");
  });
})();
