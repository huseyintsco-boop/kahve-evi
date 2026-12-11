/* İçerik Kalkanı — parolalı çözücü (AES-256-GCM, WebCrypto).
   <script src="kalkan-sifre.js" data-tuz="HEX"></script>
   <img   data-kalkan-sifreli="x.bin" data-tur="image/jpeg" src="kahve.jpg" width height alt="...">
   <video data-kalkan-sifreli="y.bin" data-tur="video/mp4" poster="kahve.jpg" width height controls playsinline></video>
   Parola sayfada/kodda yoktur. Parolasız herkes (bot, YZ, dosyaları indiren) sahte içeriği görür.
   Doğru parola bir kez girilir; türetilen anahtar bu tarayıcıda saklanır (sessionStorage). */
(function () {
  "use strict";
  var betik = document.currentScript;
  var TUZ = betik.getAttribute("data-tuz");
  var TUR = parseInt(betik.getAttribute("data-tur-sayisi") || "1000000", 10), ANAHTAR_YERI = "kalkan-anahtar";

  // Titreşim kalkanı yüklüyse açılan görseli ekran görüntüsüne kapalı canvas'a çevirir.
  function hexBayt(h) { var b = new Uint8Array(h.length / 2); for (var i = 0; i < b.length; i++) b[i] = parseInt(h.substr(i * 2, 2), 16); return b; }
  function baytHex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }

  function turet(parola) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey("raw", enc.encode(parola), "PBKDF2", false, ["deriveBits"]).then(function (k) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", salt: hexBayt(TUZ), iterations: TUR, hash: "SHA-256" }, k, 256);
    });
  }
  function aesAnahtar(ham) { return crypto.subtle.importKey("raw", ham, "AES-GCM", false, ["decrypt"]); }

  function coz(anahtar, url) {
    return fetch(url).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
      var u = new Uint8Array(b);
      if (u[0] !== 75 || u[1] !== 83 || u[2] !== 49) throw new Error("bicim");
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(3, 15) }, anahtar, u.slice(15));
    });
  }

  function fenerAc() { if (window.kalkanFener && !window.__kalkanFenerAcik) { window.__kalkanFenerAcik = 1; window.kalkanFener(); } }

  function hepsiniAc(anahtar) {
    var l = document.querySelectorAll("[data-kalkan-sifreli]");
    return Promise.all(Array.prototype.map.call(l, function (el) {
      return coz(anahtar, el.getAttribute("data-kalkan-sifreli")).then(function (duz) {
        var url = URL.createObjectURL(new Blob([duz], { type: el.getAttribute("data-tur") || "" }));
        el.removeAttribute("data-kalkan-sifreli");
        if (el.tagName === "VIDEO") { el.removeAttribute("poster"); el.src = url; el.play && el.play().catch(function () {}); }
        else { el.removeAttribute("srcset"); el.src = url; }
        if (el.hasAttribute("data-alt")) el.alt = el.getAttribute("data-alt");
      });
    })).then(fenerAc);
  }

  function form() {
    var f = document.createElement("form");
    f.className = "kalkan-giris";
    f.innerHTML = '<a href="#" style="color:#555;text-decoration:none">Üye girişi</a>' +
      '<input type="password" autocomplete="current-password" placeholder="Şifre" aria-label="Şifre" style="display:none">' +
      '<button type="submit" style="display:none">Giriş</button><span></span>';
    f.querySelector("a").addEventListener("click", function (e) {
      e.preventDefault(); this.style.display = "none";
      f.querySelector("input").style.display = ""; f.querySelector("button").style.display = ""; f.querySelector("input").focus();
    });
    f.style.cssText = "position:fixed;right:14px;bottom:14px;display:flex;gap:6px;align-items:center;background:#fff;" +
      "padding:8px;border-radius:10px;box-shadow:0 2px 10px #0002;font:14px system-ui;z-index:9999";
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var durum = f.querySelector("span");
      durum.textContent = "…";
      turet(f.querySelector("input").value).then(function (ham) {
        return aesAnahtar(ham).then(function (k) {
          return hepsiniAc(k).then(function () {
            try { sessionStorage.setItem(ANAHTAR_YERI, baytHex(ham)); } catch (x) {}
            f.remove();
          });
        });
      }).catch(function () { durum.textContent = "Hatalı şifre"; });
    });
    document.body.appendChild(f);
  }

  /* Sunucu modu (parolasız, herkese açık site): anahtar sayfada da tarayıcıda da YOK; /api/oturum yalnız insan
     doğrulamasını (Turnstile) geçen tarayıcıya kısa oturum verir; /api/icerik sunucuda çözüp gönderir. */
  function otomasyonMu() {
    return navigator.webdriver || /Headless|bot|crawl|spider|slurp|facebookexternalhit/i.test(navigator.userAgent) ||
      window.outerWidth === 0 || window.outerHeight === 0;
  }
  var ACILIS = Date.now();
  // Gerçek insan: en az 5 güvenilir (isTrusted) imleç/dokunma/kaydırma olayı. Başsız bot çoğu zaman hiç üretmez.
  function insanBekle(sonra) {
    var olaylar = ["pointermove", "pointerdown", "touchstart", "touchmove", "wheel", "keydown"], sayi = 0, bitti = false;
    function tetik(e) {
      if (!e.isTrusted || bitti) return;
      if (++sayi < 5) return;
      bitti = true;
      olaylar.forEach(function (o) { window.removeEventListener(o, tetik, true); });
      // Sayfa yüklenirken fareyi oynatan insan "çok hızlı" sayılmasın: açılıştan en az 800 ms sonra gönder.
      setTimeout(function () { sonra(sayi); }, Math.max(0, 800 - (Date.now() - ACILIS)));
    }
    olaylar.forEach(function (o) { window.addEventListener(o, tetik, { capture: true, passive: true }); });
  }
  function gpuAdi() {
    try {
      var gl = document.createElement("canvas").getContext("webgl");
      var u = gl && gl.getExtension("WEBGL_debug_renderer_info");
      return u ? String(gl.getParameter(u.UNMASKED_RENDERER_WEBGL)) : (gl ? String(gl.getParameter(gl.RENDERER)) : "");
    } catch (e) { return ""; }
  }
  // DevTools protokolü (Playwright/Puppeteer/Selenium-CDP) açıksa konsola giden nesne serileştirilir; getter tetiklenir.
  function cdpAcik() {
    var acik = false;
    try {
      var e = new Error();
      Object.defineProperty(e, "stack", { configurable: true, get: function () { acik = true; return ""; } });
      console.debug(e);
    } catch (x) {}
    return acik;
  }
  function iz(hareket) {
    return { webdriver: !!navigator.webdriver, gpu: gpuAdi(), diller: (navigator.languages || []).length,
      ekranG: screen.width, ekranY: screen.height, hareket: hareket, sure: Date.now() - ACILIS,
      cerceve: window.outerHeight - window.innerHeight, cdp: cdpAcik(),
      mobil: /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) };
  }
  function turnstileJetonu() {
    var kutu = document.getElementById("kalkan-ts");
    if (!kutu) return Promise.resolve("");
    return new Promise(function (tamam, hata) {
      (function dene(n) {
        if (window.turnstile) {
          window.turnstile.render(kutu, { sitekey: kutu.getAttribute("data-sitekey"), size: "flexible",
            appearance: "interaction-only", callback: tamam, "error-callback": hata });
        } else if (n > 0) setTimeout(function () { dene(n - 1); }, 200);
        else hata(new Error("turnstile"));
      })(50);
    });
  }
  function sunucuModu(url) {
    if (otomasyonMu()) return;
    // Her zaman gerçek hareket beklenir; ardından tarayıcı izi + (varsa) Turnstile jetonu sunucuya gider.
    insanBekle(function (hareket) {
      turnstileJetonu().then(function (jeton) {
        return fetch(url, { method: "POST", credentials: "same-origin", cache: "no-store",
          headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jeton: jeton, iz: iz(hareket) }) });
      }).then(function (r) {
        if (!r.ok) throw new Error("ret");
        fenerAc(); // açılan içerik fener arkasında
        // Anahtar tarayıcıya hiç gelmez: sunucu çözer, oturumlu ziyaretçiye yalnız içeriği verir.
        Array.prototype.forEach.call(document.querySelectorAll("[data-kalkan-sifreli]"), function (el) {
          var kaynak = "/api/icerik/" + el.getAttribute("data-kalkan-sifreli").split("/").pop();
          el.removeAttribute("data-kalkan-sifreli");
          if (el.tagName === "VIDEO") { el.removeAttribute("poster"); el.src = kaynak; }
          else { el.removeAttribute("srcset"); el.src = kaynak; }
        });
      }).catch(function () {});
    });
  }

  function basla() {
    var anahtarUrl = betik.getAttribute("data-anahtar-url");
    if (anahtarUrl) return sunucuModu(anahtarUrl);
    var kayitli = null;
    try { kayitli = sessionStorage.getItem(ANAHTAR_YERI); } catch (x) {}
    if (kayitli) {
      aesAnahtar(hexBayt(kayitli)).then(hepsiniAc).catch(function () {
        try { sessionStorage.removeItem(ANAHTAR_YERI); } catch (x) {}
        form();
      });
    } else form();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", basla); else basla();
})();
