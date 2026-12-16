/**
 * Editais de Cursos — filtros da listagem
 *
 * Situação e tipo (um de cada vez, "Todos" desliga) e a busca por texto,
 * que procura no número, no título, no resumo e nos cursos de cada edital.
 * Cada card diz o que é em data-situacao e data-tipo. O endereço guarda a
 * escolha (?situacao=aberto&tipo=gratuitos), para dar para mandar o link.
 */
(function () {
  "use strict";

  var lista = document.querySelector(".editais-lista");
  if (!lista) return;

  var itens = Array.prototype.slice.call(lista.children);
  var busca = document.getElementById("editaisBusca");
  var total = document.getElementById("editaisTotal");
  var vazio = document.getElementById("editaisVazio");
  var filtro = { situacao: "todos", tipo: "todos" };

  function semAcento(texto) {
    return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }

  // O texto de cada card, sem acento, para a busca.
  itens.forEach(function (li) {
    li.dataset.texto = semAcento(li.textContent);
  });

  function aplicar() {
    var termo = semAcento(busca ? busca.value.trim() : "");
    var visiveis = 0;
    itens.forEach(function (li) {
      var card = li.querySelector(".edital");
      var ok = (filtro.situacao === "todos" || card.dataset.situacao === filtro.situacao) &&
               (filtro.tipo === "todos" || card.dataset.tipo === filtro.tipo) &&
               (!termo || li.dataset.texto.indexOf(termo) !== -1);
      li.hidden = !ok;
      if (ok) visiveis++;
    });
    if (total) total.textContent = visiveis === 1 ? "1 edital encontrado" : visiveis + " editais encontrados";
    if (vazio) vazio.hidden = visiveis !== 0;

    var params = new URLSearchParams();
    if (filtro.situacao !== "todos") params.set("situacao", filtro.situacao);
    if (filtro.tipo !== "todos") params.set("tipo", filtro.tipo);
    var qs = params.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
  }

  function marcar(grupo) {
    document.querySelectorAll('[data-filtro="' + grupo + '"] button').forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.valor === filtro[grupo] ? "true" : "false");
    });
  }

  document.querySelectorAll("[data-filtro]").forEach(function (grupoEl) {
    var grupo = grupoEl.dataset.filtro;
    grupoEl.addEventListener("click", function (e) {
      var botao = e.target.closest("button[data-valor]");
      if (!botao) return;
      filtro[grupo] = botao.dataset.valor;
      marcar(grupo);
      aplicar();
    });
  });

  if (busca) busca.addEventListener("input", aplicar);

  // Abre já filtrado, se o endereço pedir (ex.: o CTA, nas inscrições abertas).
  var pedido = new URLSearchParams(location.search);
  ["situacao", "tipo"].forEach(function (grupo) {
    var valor = pedido.get(grupo);
    if (valor && document.querySelector('[data-filtro="' + grupo + '"] button[data-valor="' + valor + '"]')) {
      filtro[grupo] = valor;
    }
    marcar(grupo);
  });
  aplicar();
})();
