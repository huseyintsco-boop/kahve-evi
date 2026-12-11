/* Fener kalkanı: açılan içerik buzlu cam arkasında durur; yalnız imleç/parmak çevresindeki daire nettir.
 * İnsan feneri gezdirerek her yeri okur; tek ekran görüntüsünde yalnız o küçük daire net çıkar.
 * Pencere odağı kaybedilince (ekran alıntısı aracı vb.) daire de kapanır.
 * Kullanım: window.kalkanFener({ yaricap: 85, bulaniklik: 18 }) — kalkan-sifre.js içerik açılınca çağırır. */
(function () {
  "use strict";

  function katman(bulaniklik) {
    var d = document.createElement("div");
    d.setAttribute("aria-hidden", "true");
    d.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483646;" +
      "backdrop-filter:blur(" + bulaniklik + "px);-webkit-backdrop-filter:blur(" + bulaniklik + "px);" +
      "background:rgba(250,247,242,.08)";
    document.body.appendChild(d);
    return d;
  }

  function maskele(d, x, y, r) {
    var m = r > 0
      ? "radial-gradient(circle at " + x + "px " + y + "px, transparent 0, transparent " + r * 0.82 + "px, #000 " + r + "px)"
      : "linear-gradient(#000,#000)";
    d.style.maskImage = m;
    d.style.webkitMaskImage = m;
  }

  // Açılan yazı seçilip kopyalanarak yapay zekâya yapıştırılmasın.
  function kopyaKapat() {
    var s = document.createElement("style");
    s.textContent = "body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}img,video{-webkit-user-drag:none}";
    document.head.appendChild(s);
    ["copy", "cut", "contextmenu", "dragstart", "selectstart"].forEach(function (o) {
      document.addEventListener(o, function (e) { e.preventDefault(); }, true);
    });
  }

  function kalkanFener(ayar) {
    ayar = ayar || {};
    var r = ayar.yaricap || 85, d = katman(ayar.bulaniklik || 18), x = -999, y = -999, acik = true;
    var bekleme = ayar.bekleme || 3000, zaman = 0;
    function ciz() { maskele(d, x, y, acik ? r : 0); }
    function konum(e) {
      var t = e.touches && e.touches[0] ? e.touches[0] : e;
      x = t.clientX; y = t.clientY; acik = document.hasFocus(); ciz();
      clearTimeout(zaman); // imleç durursa (ekran görüntüsü anı) fener kapanır
      zaman = setTimeout(function () { acik = false; ciz(); }, bekleme);
    }
    kopyaKapat();
    ["pointermove", "pointerdown"].forEach(function (o) { window.addEventListener(o, konum, { passive: true }); });
    window.addEventListener("touchmove", konum, { passive: true });
    window.addEventListener("blur", function () { acik = false; ciz(); });
    window.addEventListener("focus", function () { acik = true; ciz(); });
    document.addEventListener("visibilitychange", function () { acik = !document.hidden && document.hasFocus(); ciz(); });
    window.addEventListener("keydown", function (e) { // PrintScreen / Win+Shift+S öncesi kapan
      if (e.key === "PrintScreen" || e.key === "Meta" || e.key === "OS") { acik = false; ciz(); }
    });
    ciz();
    return d;
  }

  window.kalkanFener = kalkanFener;
})();
