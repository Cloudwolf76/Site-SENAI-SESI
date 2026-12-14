/**
 * Cursos Disponíveis — o que esta página tem a mais que o main.js
 *
 * O catálogo é uma página própria, fora da home do SENAI, então o
 * site.js não roda aqui. O topo e a barra de abas são os da home, só com
 * links para ela.
 *
 * Os filtros do catálogo são do assets/js/main.js. Com ?inscricoes=abertas
 * no endereço — o CTA "Cursos Disponíveis" da home —, a página abre com o
 * filtro "Inscrições abertas" ligado.
 */
(function () {
  "use strict";

  /* O filtro é ligado pelo próprio chip, com um clique, para o main.js
     fazer o que faz com o clique de quem usa a página: marcar o chip e
     filtrar os cards. O main.js monta os filtros no DOMContentLoaded e vem
     antes deste arquivo, então quando este ouvinte roda eles já existem. */
  if (/[?&]inscricoes=abertas(&|$)/.test(location.search)) {
    document.addEventListener("DOMContentLoaded", function () {
      var chip = document.querySelector('[data-facet-group="status"][data-facet="aberto"]');
      if (chip && !chip.classList.contains("is-active")) chip.click();
    });
  }

})();
