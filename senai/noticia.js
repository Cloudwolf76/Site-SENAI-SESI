/**
 * Notícia — botões de compartilhar
 *
 * Cada link [data-rede] ganha o endereço de compartilhamento da rede com
 * o endereço e o título desta página. "Copiar link" copia o endereço e
 * avisa por um instante. O mesmo arquivo existe nos três sites.
 */
(function () {
  "use strict";

  var url = encodeURIComponent(location.href);
  var titulo = encodeURIComponent(document.title);
  var REDES = {
    whatsapp: "https://wa.me/?text=" + titulo + "%20" + url,
    facebook: "https://www.facebook.com/sharer/sharer.php?u=" + url,
    x: "https://twitter.com/intent/tweet?url=" + url + "&text=" + titulo,
    linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + url
  };

  document.querySelectorAll(".noticia-compartilhar a[data-rede]").forEach(function (a) {
    var destino = REDES[a.dataset.rede];
    if (!destino) return;
    a.href = destino;
    a.target = "_blank";
    a.rel = "noopener";
  });

  var copiar = document.querySelector(".noticia-compartilhar [data-copiar]");
  if (copiar && navigator.clipboard) {
    var rotulo = copiar.getAttribute("aria-label");
    copiar.addEventListener("click", function () {
      navigator.clipboard.writeText(location.href).then(function () {
        copiar.classList.add("copiado");
        copiar.setAttribute("aria-label", "Link copiado");
        setTimeout(function () {
          copiar.classList.remove("copiado");
          copiar.setAttribute("aria-label", rotulo);
        }, 2000);
      });
    });
  }
})();
