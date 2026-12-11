(function () {
  "use strict";

  var STORE = "https://littium.com";
  var MAIL = "Ventas@littium.com";
  var D1 = "https://josekb-arch.github.io/disenador-anillos/";
  var D2 = "https://josekb-arch.github.io/ai-anillos/";
  var catalog = null;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasG = !!(window.gsap && window.ScrollTrigger);
  var motion = hasG && !reduce;
  var lenis = null;
  if (!motion) document.documentElement.classList.remove("motion");
  if (hasG) gsap.registerPlugin(ScrollTrigger);

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function money(n) {
    return "$" + Number(n).toLocaleString("es-MX", { maximumFractionDigits: 0 }) + " MXN";
  }

  function sized(url, w) {
    if (!url) return "";
    return url + (url.indexOf("?") >= 0 ? "&" : "?") + "width=" + w;
  }

  function srcset(u, ws) {
    return ws.map(function (w) { return sized(u, w) + " " + w + "w"; }).join(", ");
  }

  function priceLabel(p) {
    if (p.priceMax > p.priceMin) return "Desde " + money(p.priceMin);
    return money(p.priceMin);
  }

  function colByHandle(h) {
    return catalog.collections.filter(function (c) { return c.handle === h; })[0] || null;
  }

  function prodByHandle(h) {
    return catalog.products.filter(function (p) { return p.handle === h; })[0] || null;
  }

  function inCollection(handle) {
    return catalog.products.filter(function (p) {
      return p.collections && p.collections.indexOf(handle) !== -1;
    });
  }

  function colLink(handle) { return "collection.html?c=" + encodeURIComponent(handle); }
  function prodLink(handle) { return "product.html?p=" + encodeURIComponent(handle); }

  function card(p) {
    var img0 = p.images && p.images[0];
    var img1 = p.images && p.images[1];
    var sz = "(max-width:1100px) 50vw, 30vw";
    return (
      '<a class="pcard rv" href="' + prodLink(p.handle) + '">' +
        '<div class="im">' +
          (img0 ? '<img class="a" loading="lazy" decoding="async" width="600" height="600" alt="' + esc(p.title) + '" src="' + sized(img0, 640) + '" srcset="' + srcset(img0, [480, 720, 1000]) + '" sizes="' + sz + '">' : "") +
          (img1 ? '<img class="b" loading="lazy" decoding="async" width="600" height="600" alt="" src="' + sized(img1, 640) + '" srcset="' + srcset(img1, [480, 720, 1000]) + '" sizes="' + sz + '">' : "") +
        "</div>" +
        '<div class="meta">' +
          "<h3>" + esc(p.title) + "</h3>" +
          (p.subtitle ? '<div class="sub">' + esc(p.subtitle) + "</div>" : "") +
          '<div class="pr">' + priceLabel(p) + "</div>" +
        "</div>" +
      "</a>"
    );
  }

  function renderChrome() {
    var page = document.body.getAttribute("data-page");
    var cur = new URLSearchParams(location.search).get("c");
    var cols = catalog.collections;
    var groups = [
      { title: "Anillos de compromiso", handle: "anillos-de-compromiso-arma-tu-anillo", kids: ["anillos-de-compromiso-arma-tu-anillo", "churumbelas-de-diamante"] },
      { title: "Argollas", handle: "argollas-el-y-ella", kids: ["argollas-el-y-ella", "argollas-clasicas", "argollas-de-tungsteno", "argollas-de-titanio"] },
      { title: "Arras", handle: "arras", kids: [] }
    ];
    groups = groups.map(function (g) {
      g.kids = (g.kids || []).map(colByHandle).filter(Boolean);
      return g;
    }).filter(function (g) { return colByHandle(g.handle) || g.kids.length; });
    var navItems = groups.map(function (g) {
      var on = page === "collection" && (cur === g.handle || g.kids.some(function (k) { return k.handle === cur; })) ? " on" : "";
      if (!g.kids.length) {
        return '<div class="it"><a class="top' + on + '" href="' + colLink(g.handle) + '">' + esc(g.title) + "</a></div>";
      }
      return '<div class="it"><button class="top' + on + '" type="button" aria-haspopup="true">' + esc(g.title) + "</button>" +
        '<div class="drop">' + g.kids.map(function (k) {
          return '<a href="' + colLink(k.handle) + '">' + esc(k.title) + "<span>" + k.count + "</span></a>";
        }).join("") + "</div></div>";
    }).join("");
    var design = '<div class="it"><button class="top" type="button" aria-haspopup="true">Diseña tu anillo</button>' +
      '<div class="drop"><a href="' + D1 + '">Diseñador 3D</a><a href="' + D2 + '">Diseño con IA</a></div></div>';

    var n = 0;
    function st(html) { return html.replace("<", '<').replace(/^<(\w+)/, function (m, tag) { return "<" + tag + ' style="--i:' + (n++) + '"'; }); }
    var drawer =
      cols.map(function (c) { return st('<a class="st" href="' + colLink(c.handle) + '">' + esc(c.title) + "</a>"); }).join("") +
      st('<div class="g st">Diseña tu anillo</div>') +
      st('<a class="st sm" href="' + D1 + '">Diseñador 3D</a>') +
      st('<a class="st sm" href="' + D2 + '">Diseño con IA</a>') +
      st('<a class="st mail" href="mailto:' + MAIL + '">' + MAIL + "</a>");

    var header = document.getElementById("chrome-header");
    header.innerHTML =
      '<header class="site">' +
        '<div class="wrap bar">' +
          '<button class="hamb" type="button" aria-label="Menú" aria-expanded="false"><i></i><i></i><i></i></button>' +
          '<nav class="main" aria-label="Principal">' + navItems + design + "</nav>" +
          '<a class="logo" href="index.html" aria-label="Littium Joyería"><img src="img/logo.png" alt="Littium Joyeros" width="180" height="66"></a>' +
          '<div class="nav-r"><a class="cta-nav" href="mailto:' + MAIL + '">Cotizar</a></div>' +
        "</div>" +
      "</header>" +
      '<div class="drawer" aria-hidden="true">' + drawer + "</div>";

    var footer = document.getElementById("chrome-footer");
    footer.innerHTML =
      '<footer class="site"><div class="wrap">' +
        '<div class="cols">' +
          '<div><a class="logo" href="index.html" aria-label="Littium Joyería"><img src="img/logo-light.png" alt="Littium Joyeros" width="180" height="66"></a>' +
            '<p class="blurb">Joyería de bodas hecha a mano en Ciudad de México: anillos de compromiso, argollas, churumbelas y arras.</p></div>' +
          "<div><h4>Colecciones</h4><ul>" +
            cols.map(function (c) { return "<li><a href=\"" + colLink(c.handle) + "\">" + esc(c.title) + "</a></li>"; }).join("") +
          "</ul></div>" +
          "<div><h4>Ayuda</h4><ul>" +
            '<li><a href="' + STORE + '/pages/faqs">Preguntas frecuentes</a></li>' +
            '<li><a href="' + STORE + '/pages/formas-de-pago">Formas de pago</a></li>' +
            '<li><a href="' + STORE + '/pages/medidor-de-argollas">Medidor de argollas</a></li>' +
            '<li><a href="' + STORE + '/pages/cambios-y-devoluciones">Cambios y devoluciones</a></li>' +
            '<li><a href="' + STORE + '/pages/sobre-littium">Sobre Littium</a></li>' +
          "</ul></div>" +
          "<div><h4>Contacto</h4><ul>" +
            '<li><a href="mailto:' + MAIL + '">' + MAIL + "</a></li>" +
            "<li>Lunes a viernes<br>10:30 a 19:00 h</li>" +
            "<li>Showroom previa cita</li>" +
            '<li><a href="product.html?p=tarjeta-de-regalo">Tarjeta de regalo</a></li>' +
            '<li><a href="' + D1 + '">Diseña tu anillo</a></li>' +
          "</ul></div>" +
        "</div>" +
        '<div class="bt"><span>© Littium Joyería</span><span>Página de prueba de rediseño · Las compras se realizan en littium.com</span></div>' +
      "</div></footer>";

    var hb = $(".hamb");
    var drawerEl = $(".drawer");
    function setMenu(open) {
      document.body.classList.toggle("menu", open);
      hb.setAttribute("aria-expanded", open ? "true" : "false");
      if (drawerEl) drawerEl.setAttribute("aria-hidden", open ? "false" : "true");
      if (lenis) { if (open) lenis.stop(); else lenis.start(); }
      if (!lenis) document.documentElement.style.overflow = open ? "hidden" : "";
    }
    hb.addEventListener("click", function () { setMenu(!document.body.classList.contains("menu")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
    $$(".drawer a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    var h = $("header.site");
    function onScroll() { h.classList.toggle("scrolled", window.scrollY > 20); }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function reveal() {
    var els = $$(".rv:not([data-rv])");
    els.forEach(function (e) { e.setAttribute("data-rv", "1"); });
    if (!motion || !els.length) return;
    gsap.set(els, { y: 36 });
    ScrollTrigger.batch(els, {
      start: "top 94%",
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, duration: 1.5, ease: "power3.out", stagger: 0.16, overwrite: true });
      }
    });
  }

  function initLenis() {
    if (!motion || !window.Lenis) return;
    lenis = new Lenis({ duration: 1.4, easing: function (x) { return Math.min(1, 1.001 - Math.pow(2, -10 * x)); }, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  function home() {
    var cols = catalog.collections;
    $("#cols").innerHTML = cols.map(function (c, i) {
      var img = c.image ? '<img loading="lazy" decoding="async" alt="' + esc(c.title) + '" src="' + sized(c.image, 640) + '">' : "";
      return (
        '<a class="ccard rv d' + (i % 3) + '" href="' + colLink(c.handle) + '">' +
          '<div class="im">' + img + "</div>" +
          '<div class="tx"><h3>' + esc(c.title) + '</h3><span class="n">' + c.count + " piezas</span></div>" +
        "</a>"
      );
    }).join("");

    var featured = (catalog.featured || []).map(prodByHandle).filter(Boolean).slice(0, 6);
    $("#featured").innerHTML = featured.map(card).join("");

    var hero = prodByHandle(catalog.hero) || featured[0];
    if (hero) {
      var himg = $("#hero-img");
      himg.src = sized(hero.images[0], 900);
      himg.alt = hero.title;
      $("#hero-tag").innerHTML = "<b>" + esc(hero.title) + "</b><span>" + priceLabel(hero) + "</span>";
      $("#hero-link").href = prodLink(hero.handle);
      if (motion) gsap.fromTo(himg, { scale: 1.1 }, { scale: 1, duration: 2.6, ease: "power2.out" });
    }
  }

  function collectionPage() {
    var handle = new URLSearchParams(location.search).get("c");
    var c = colByHandle(handle);
    if (!c) {
      $("#ctitle").textContent = "Colección no encontrada";
      $("#cdesc").textContent = "Esa colección no está en este catálogo. El menú solo incluye las que tienen productos.";
      $("#more").style.display = "none";
      $("#chips").innerHTML = catalog.collections.map(function (x) {
        return '<a href="' + colLink(x.handle) + '">' + esc(x.title) + "</a>";
      }).join("");
      return;
    }
    document.title = c.title + " · Littium Joyería";
    $("#ctitle").textContent = c.title;
    $("#cdesc").textContent = c.description || "";
    $("#chips").innerHTML = catalog.collections.map(function (x) {
      return '<a href="' + colLink(x.handle) + '" class="' + (x.handle === c.handle ? "on" : "") + '">' + esc(x.title) + "</a>";
    }).join("");

    var list = inCollection(c.handle);
    var sort = "rel";
    var shown = 24;
    var more = $("#more");
    var grid = $("#grid");
    var cnt = $("#cnt");

    function render() {
      var a = list.slice();
      if (sort === "asc") a.sort(function (x, y) { return x.priceMin - y.priceMin; });
      if (sort === "desc") a.sort(function (x, y) { return y.priceMin - x.priceMin; });
      grid.innerHTML = a.slice(0, shown).map(card).join("");
      cnt.textContent = Math.min(shown, a.length) + " de " + a.length + " piezas";
      more.style.display = shown >= a.length ? "none" : "";
      reveal();
    }

    $("#sort").addEventListener("change", function (e) {
      sort = e.target.value;
      shown = 24;
      render();
    });
    more.addEventListener("click", function () {
      shown += 24;
      render();
    });
    render();
  }

  function productPage() {
    var handle = new URLSearchParams(location.search).get("p");
    var p = prodByHandle(handle);
    var root = document.getElementById("prod-root");
    if (!p) {
      root.innerHTML = '<div class="missing"><h1>No encontramos esta pieza</h1><p>Puede que se haya retirado del catálogo de esta prueba.</p><a class="btn solid" href="index.html">Volver al inicio</a></div>';
      return;
    }
    document.title = p.title + " · Littium Joyería";
    var col = p.collections && p.collections[0] ? colByHandle(p.collections[0]) : null;
    var crumb = '<a href="index.html">Inicio</a>';
    if (col) crumb += "<span>/</span><a href=\"" + colLink(col.handle) + "\">" + esc(col.title) + "</a>";
    crumb += "<span>/</span><span>" + esc(p.title) + "</span>";
    $("#pcrumb").innerHTML = crumb;

    var thumbs = (p.images || []).map(function (u, i) {
      return '<button type="button" class="' + (i ? "" : "on") + '" data-i="' + i + '" aria-label="Foto ' + (i + 1) + '"><img alt="" loading="lazy" src="' + sized(u, 160) + '"></button>';
    }).join("");

    var optsHtml = (p.options || []).map(function (o, oi) {
      var many = o.values.length > 6;
      var start = o.values[0];
      if (many) {
        return '<div class="opt"><label>' + esc(o.name) + '<span id="ov' + oi + '">' + esc(start) + "</span></label>" +
          '<select class="sel" data-o="' + oi + '">' + o.values.map(function (v) { return "<option>" + esc(v) + "</option>"; }).join("") + "</select></div>";
      }
      return '<div class="opt"><label>' + esc(o.name) + '<span id="ov' + oi + '">' + esc(start) + "</span></label>" +
        '<div class="vals">' + o.values.map(function (v, vi) {
          return '<button type="button" data-o="' + oi + '" class="' + (vi ? "" : "on") + '">' + esc(v) + "</button>";
        }).join("") + "</div></div>";
    }).join("");

    var designHint = "";
    if (col && (col.handle === "anillos-de-compromiso-arma-tu-anillo" || col.handle === "churumbelas-de-diamante")) {
      designHint = '<p class="hint">¿Quieres otro diseño? <a class="tlink" href="' + D1 + '">Diseña tu anillo</a> o <a class="tlink" href="' + D2 + '">prueba el diseño con IA</a>.</p>';
    }

    root.innerHTML =
      '<div class="prod rv">' +
        '<div class="gal" id="gal"><div class="th">' + thumbs + '</div><div class="main"><img id="mainimg" alt="' + esc(p.title) + '" width="1000" height="1000" src="' + sized(p.images[0], 1000) + '" srcset="' + srcset(p.images[0], [640, 1000, 1400]) + '" sizes="(max-width:900px) 100vw, 55vw"></div></div>' +
        '<div class="info">' +
          (col ? '<span class="eyebrow">' + esc(col.title) + "</span>" : "") +
          "<h1>" + esc(p.title) + "</h1>" +
          (p.subtitle ? '<div class="sub">' + esc(p.subtitle) + "</div>" : "") +
          '<div class="price" id="pprice"></div>' +
          '<div id="popts">' + optsHtml + "</div>" +
          '<div class="acts">' +
            '<a class="btn solid" id="quote" href="#">Solicitar cotización</a>' +
            '<a class="tlink" id="buy" href="' + STORE + "/products/" + encodeURIComponent(p.handle) + '">Comprar en littium.com</a>' +
          "</div>" +
          '<div class="desc">' + (p.description || []).map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") + "</div>" +
          designHint +
          "<details><summary>Envío y pago</summary><p>Todos los envíos van asegurados. Aceptamos tarjetas, transferencia electrónica o depósito bancario. Puedes apartar con el 20% del valor mientras se fabrica.</p></details>" +
          "<details><summary>Garantía y cambios</summary><p>Todas las piezas incluyen certificado de autenticidad. Cambios y devoluciones solo por defecto de fábrica.</p></details>" +
          "<details><summary>Dudas</summary><p>Escríbenos a <a href=\"mailto:" + MAIL + "\" class=\"tlink\">" + MAIL + "</a>. Atendemos de lunes a viernes, de 10:30 a 19:00 h.</p></details>" +
        "</div>" +
      "</div>";

    $$("#gal .th button").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("#gal .th button").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        var m = $("#mainimg");
        m.style.opacity = "0";
        setTimeout(function () {
          var u = p.images[+b.getAttribute("data-i")]; m.removeAttribute("srcset"); m.src = sized(u, 1000);
          m.onload = function () { m.style.opacity = "1"; };
        }, 160);
      });
    });

    var sel = (p.options || []).map(function (o) { return o.values[0]; });

    function currentVariant() {
      if (!p.variants || !p.variants.length) return null;
      if (!sel.length) return p.variants[0];
      for (var i = 0; i < p.variants.length; i++) {
        var v = p.variants[i];
        var ok = true;
        if (sel[0] != null && v.o1 !== sel[0]) ok = false;
        if (sel[1] != null && v.o2 !== sel[1]) ok = false;
        if (sel[2] != null && v.o3 !== sel[2]) ok = false;
        if (ok) return v;
      }
      return null;
    }

    function upd() {
      var v = currentVariant();
      $("#pprice").innerHTML = v ? money(v.price) : priceLabel(p);
      (p.options || []).forEach(function (o, i) {
        var el = $("#ov" + i);
        if (el) el.textContent = sel[i];
      });
      var lines = ["Hola, me interesa: " + p.title];
      (p.options || []).forEach(function (o, i) { lines.push(o.name + ": " + sel[i]); });
      if (v) lines.push("Precio: " + money(v.price));
      lines.push("Enlace: " + STORE + "/products/" + p.handle);
      $("#quote").href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Cotización: " + p.title) + "&body=" + encodeURIComponent(lines.join("\n"));
    }

    $$("#popts button").forEach(function (b) {
      b.addEventListener("click", function () {
        var oi = +b.getAttribute("data-o");
        sel[oi] = b.textContent;
        $$('#popts button[data-o="' + oi + '"]').forEach(function (x) { x.classList.toggle("on", x === b); });
        upd();
      });
    });
    $$("#popts select").forEach(function (s) {
      s.addEventListener("change", function () {
        sel[+s.getAttribute("data-o")] = s.value;
        upd();
      });
    });
    upd();

    if (col) {
      var rel = inCollection(col.handle).filter(function (x) { return x.handle !== p.handle; }).slice(0, 4);
      if (rel.length) {
        $("#related-sec").hidden = false;
        $("#relh").textContent = "Más de " + col.title.toLowerCase();
        $("#related").innerHTML = rel.map(card).join("");
      }
    }
  }

  function start() {
    renderChrome();
    initLenis();
    var page = document.body.getAttribute("data-page");
    if (page === "home") home();
    else if (page === "collection") collectionPage();
    else if (page === "product") productPage();
    reveal();
    if (hasG) window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  }

  fetch("data/catalog.json")
    .then(function (r) {
      if (!r.ok) throw new Error("No se pudo cargar el catálogo");
      return r.json();
    })
    .then(function (data) {
      catalog = data;
      start();
    })
    .catch(function (err) {
      var main = document.querySelector("main") || document.body;
      var msg = document.createElement("p");
      msg.className = "noscript";
      msg.textContent = "No se pudo cargar el catálogo. " + (err && err.message ? err.message : "");
      main.insertBefore(msg, main.firstChild);
      console.error(err);
    });
})();
