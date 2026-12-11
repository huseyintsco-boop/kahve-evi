/* Fener kalkanı: açılan içerik, sürekli değişen keskin sahte harf dokusunun arkasında durur;
 * yalnız imleç/parmak çevresindeki daire gerçek içeriği gösterir.
 * Bulanık dış alan, kayıttaki karelerden "her pikselde en keskin kareyi seç" birleştirmesine yol gösteriyordu.
 * Sahte doku da keskin; yatay bantlar hâlinde 40–100 ms aralıkla yenilenir ve bantların çoğu gerçek sayfa düzeninde
 * (aynı yazı tipi/boyut/renk) sahte metindir: ne keskinlik, ne sabitlik, ne biçim gerçek içeriği ele verir.
 * Pencere odağı kaybedilince ya da imleç durunca daire kapanır; imleç gizlidir.
 * Kullanım: window.kalkanFener({ yaricap: 85, zemin: "#faf7f2", yazi: "#2b2118" }) — kalkan-sifre.js çağırır. */
(function () {
  "use strict";

  var HARF = "abcçdefgğhıijklmnoöprsştuüvyzABCÇDEGHİKLMNOÖPRSŞTUÜYZ0123456789";

  function kelime() {
    var s = "";
    for (var k = 2 + Math.floor(Math.random() * 8); k > 0; k--) s += HARF[Math.floor(Math.random() * HARF.length)];
    return s;
  }

  function satir(g, y, w) {
    var boy = 13 + Math.floor(Math.random() * 20);
    g.font = (Math.random() < 0.3 ? "700 " : "") + boy + "px system-ui,sans-serif";
    for (var x = Math.random() * 40; x < w;) {
      var k = kelime();
      g.fillText(k, x, y);
      x += g.measureText(k + " ").width + Math.random() * 30;
    }
  }

  // Hayalet fenerlerin gösterdiği temiz, gerçekçi sahte metin (sayfaya sabit; gerçek açılım gibi görünür).
  var SOZ = ("taze kavrulmuş çekirdek kahve orta kavrum Türk kahvesi espresso makinesi fincan köpük aroma " +
    "Brezilya Kolombiya Etiyopya öğütülmüş 250 g 500 g 189 TL 249 TL kapıda ödeme ücretsiz kargo filtre " +
    "kahve demleme cezve bakır ocak sütlü latte kahve evi günlük taze paketlenir sipariş iade garanti " +
    "yumuşak içim çikolata notası fındık karamel hafif asidite kahvaltı sonrası lokum ile servis").split(" ");
  // Sahte sayfa, gerçek sayfanın düzeninden çizilir: her yazı satırı aynı yerde, aynı yazı tipi/boyut/kalınlık/renkle,
  // ama sahte kelimelerle. Böylece kayıtta gerçek ve sahte açılım biçimden ayırt edilemez, yalnız anlamı farklıdır.
  function sahteKelime(buyuk) {
    var k = SOZ[Math.floor(Math.random() * SOZ.length)];
    return buyuk ? k.charAt(0).toLocaleUpperCase("tr") + k.slice(1) : k;
  }
  function metinSatirlari(g, dugum) {
    var el = dugum.parentElement, st = getComputedStyle(el);
    if (st.visibility === "hidden" || st.display === "none" || +st.opacity === 0) return;
    var rg = document.createRange(); rg.selectNodeContents(dugum);
    var kutular = rg.getClientRects(), buyuk = /^[A-ZÇĞİÖŞÜ]/.test(dugum.nodeValue.trim());
    g.font = st.fontStyle + " " + st.fontWeight + " " + st.fontSize + " " + st.fontFamily;
    g.fillStyle = st.color; g.textBaseline = "top";
    for (var i = 0; i < kutular.length; i++) {
      var k = kutular[i]; if (k.width < 4 || k.bottom < 0 || k.top > innerHeight) continue;
      g.save(); g.beginPath(); g.rect(k.left, k.top, k.width, k.height); g.clip();
      for (var x = k.left, ilk = true; x < k.right; ilk = false) {
        var s = sahteKelime(ilk && buyuk); g.fillText(s, x, k.top + (k.height - parseFloat(st.fontSize)) / 2);
        x += g.measureText(s + " ").width;
      }
      g.restore();
    }
  }
  function sahteSayfa(w, h, renk) {
    var c = document.createElement("canvas"), g = c.getContext("2d"), oran = window.devicePixelRatio || 1;
    c.width = Math.round(w * oran); c.height = Math.round(h * oran); g.setTransform(oran, 0, 0, oran, 0, 0);
    g.fillStyle = getComputedStyle(document.body).backgroundColor || renk.zemin;
    if (/rgba\(0, 0, 0, 0\)|transparent/.test(g.fillStyle)) g.fillStyle = renk.zemin;
    g.fillRect(0, 0, w, h);
    document.querySelectorAll("img,video,canvas:not([aria-hidden])").forEach(function (m) {
      var r = m.getBoundingClientRect(); if (r.width < 8 || r.bottom < 0 || r.top > h) return;
      var gr = g.createLinearGradient(r.left, r.top, r.right, r.bottom);
      gr.addColorStop(0, "#6b4a32"); gr.addColorStop(1, "#c9a27c"); g.fillStyle = gr; g.fillRect(r.left, r.top, r.width, r.height);
    });
    var yuru = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return n.nodeValue.trim() && n.parentElement && !/SCRIPT|STYLE/.test(n.parentElement.tagName) ? 1 : 2; }
    });
    for (var n = yuru.nextNode(); n; n = yuru.nextNode()) metinSatirlari(g, n);
    return c;
  }

  function katman(renk) {
    var c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646";
    document.body.appendChild(c);
    var g = c.getContext("2d"), oran = window.devicePixelRatio || 1;
    function boya() {
      var w = innerWidth, h = innerHeight;
      if (c.width !== Math.round(w * oran) || c.height !== Math.round(h * oran)) {
        c.width = Math.round(w * oran); c.height = Math.round(h * oran);
      }
      g.setTransform(oran, 0, 0, oran, 0, 0);
      g.fillStyle = renk.zemin; g.fillRect(0, 0, w, h);
      g.fillStyle = renk.yazi; g.textBaseline = "top";
      for (var y = 4; y < h; y += 14 + Math.random() * 30) satir(g, y, w);
    }
    // Doku hızlı değişirse kayıtta "sabit kalan piksel = gerçek içerik" diye ayrılıyordu.
    // Bu yüzden doku yavaş ve parça parça değişir: her bant rastgele 0,6–2 sn sabit kalır, gerçek içerikten uzun.
    function bant() {
      var w = innerWidth, h = innerHeight, y0 = Math.random() * h, y1 = y0 + 40 + Math.random() * 160;
      g.save(); g.beginPath(); g.rect(0, y0, w, y1 - y0); g.clip();
      if (havuz.length && Math.random() < 0.6) { // bantların çoğu gerçek düzende sahte metin: biçimden ayırt edilmesin
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(havuz[Math.floor(Math.random() * havuz.length)], 0, 0); g.setTransform(oran, 0, 0, oran, 0, 0);
      } else {
        g.fillStyle = renk.zemin; g.fillRect(0, y0, w, y1 - y0); g.fillStyle = renk.yazi; g.textBaseline = "top";
        for (var y = y0 - 30; y < y1; y += 14 + Math.random() * 30) satir(g, y, w);
      }
      g.restore();
      // Pikseldeki doku, gerçek açılım kadar kısa sürede değişir; "kısa ömürlü = gerçek" ayrımı çalışmasın.
      setTimeout(bant, 40 + Math.random() * 60);
    }
    var havuz = [];
    function havuzKur() { havuz = []; for (var i = 0; i < 6; i++) havuz.push(sahteSayfa(innerWidth, innerHeight, renk)); }
    boya(); havuzKur(); bant();
    window.addEventListener("resize", function () { boya(); havuzKur(); });
    var kz = 0; window.addEventListener("scroll", function () { clearTimeout(kz); kz = setTimeout(havuzKur, 80); }, { passive: true });
    return c;
  }

  function maskele(d, x, y, r) {
    var m = r > 0
      ? "radial-gradient(circle at " + x + "px " + y + "px, transparent 0, transparent " + (r - 2) + "px, #000 " + r + "px)"
      : "linear-gradient(#000,#000)";
    d.style.maskImage = m;
    d.style.webkitMaskImage = m;
  }

  // Açılan yazı seçilip kopyalanarak yapay zekâya yapıştırılmasın; imleç gizli (fener konumu kayıtta belli olmasın).
  function kopyaKapat() {
    var s = document.createElement("style");
    s.textContent = "html,body,*{cursor:none!important}body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}img,video{-webkit-user-drag:none}";
    document.head.appendChild(s);
    ["copy", "cut", "contextmenu", "dragstart", "selectstart"].forEach(function (o) {
      document.addEventListener(o, function (e) { e.preventDefault(); }, true);
    });
  }

  function kalkanFener(ayar) {
    ayar = ayar || {};
    var r = ayar.yaricap || 85, x = -999, y = -999, acik = true;
    var d = katman({ zemin: ayar.zemin || "#faf7f2", yazi: ayar.yazi || "#2b2118" });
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
