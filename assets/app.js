/* متجر طالب تالتة — منطق واجهة الزائر */
(function () {
  "use strict";

  var DATA_URL = "data/products.json";
  var state = { products: [], settings: {}, activeCat: "الكل", query: "" };

  /* تدرّجات لونية للأيقونات بالتناوب */
  var TILE_VARIANTS = ["tile-royal", "tile-sky", "tile-yellow", "tile-navy"];

  function buildAffiliateUrl(rawUrl, tag) {
    try {
      var u = new URL(rawUrl);
      if (tag && /amazon\./i.test(u.hostname) && !u.searchParams.get("tag")) {
        u.searchParams.set("tag", tag);
      }
      return u.toString();
    } catch (e) {
      return rawUrl;
    }
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* صور المنتج: images أولًا، وبعدها img القديمة (ترحيل) */
  function productImages(p) {
    var arr = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
    if (!arr.length && p.img) arr = [p.img];
    return arr;
  }

  /* لينك صفحة المنتج — بالـ slug لو موجود، وإلا بالمعرّف */
  function pdpUrl(p) {
    return "product.html?p=" + encodeURIComponent(p.slug || p.id);
  }

  function categories() {
    var seen = [];
    state.products.forEach(function (p) {
      if (p.cat && seen.indexOf(p.cat) === -1) seen.push(p.cat);
    });
    return seen;
  }

  function renderChips() {
    var wrap = document.getElementById("categoryChips");
    var cats = ["الكل"].concat(categories());
    wrap.innerHTML = cats.map(function (c) {
      var active = c === state.activeCat ? " is-active" : "";
      return '<button class="chip' + active + '" role="tab" aria-selected="' + (c === state.activeCat) + '" data-cat="' + esc(c) + '">' + esc(c) + "</button>";
    }).join("");
    wrap.querySelectorAll(".chip").forEach(function (b) {
      b.addEventListener("click", function () {
        state.activeCat = b.getAttribute("data-cat");
        renderChips();
        renderGrid();
      });
    });

    var fc = document.getElementById("footerCats");
    if (fc) {
      fc.innerHTML = categories().map(function (c) {
        return '<li><a href="#products" data-cat="' + esc(c) + '">' + esc(c) + "</a></li>";
      }).join("");
      fc.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", function () {
          state.activeCat = a.getAttribute("data-cat");
          renderChips();
          renderGrid();
        });
      });
    }
  }

  function filtered() {
    var q = state.query.trim();
    return state.products.filter(function (p) {
      if (state.activeCat !== "الكل" && p.cat !== state.activeCat) return false;
      if (!q) return true;
      var hay = (p.name + " " + p.desc + " " + p.cat);
      return hay.indexOf(q) !== -1;
    });
  }

  function cardHtml(p, i) {
      var tile = TILE_VARIANTS[i % TILE_VARIANTS.length];
      var href = pdpUrl(p);
      var first = productImages(p)[0] || "";
      var badge = p.placeholder
        ? '<span class="badge badge-demo">منتج تجريبي</span>'
        : "";
      var media = first
        ? '<a class="card-media-link" href="' + esc(href) + '" tabindex="-1" aria-hidden="true">' +
            '<div class="card-media"><img src="' + esc(first) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async"></div>' +
          "</a>"
        : "";
      return (
        '<article class="card reveal" style="--rv-delay:' + Math.min(i, 6) * 45 + 'ms">' +
          '<div class="card-top' + (first ? " has-img" : "") + '">' +
            media +
            '<span class="card-tile ' + tile + '">' + iconSVG(p.icon || "tag") + "</span>" +
            badge +
          "</div>" +
          '<span class="card-cat">' + esc(p.cat) + "</span>" +
          '<h3><a href="' + esc(href) + '">' + esc(p.name) + "</a></h3>" +
          "<p>" + esc(p.desc) + "</p>" +
          '<div class="card-foot">' +
            '<span class="price-note">السعر والتقييم في صفحة المنتج</span>' +
            '<a class="btn btn-card" href="' + esc(href) + '">' +
              "اشتري دلوقتي " + iconSVG("external", "ic-btn") +
            "</a>" +
          "</div>" +
        "</article>"
      );
    }

  function renderGrid() {
    var grid = document.getElementById("productGrid");
    var list = filtered();
    document.getElementById("emptyState").hidden = list.length > 0;

    var grouped = state.activeCat === "الكل" && !state.query.trim() && list.length > 0;
    var jump = document.getElementById("catJump");
    grid.classList.toggle("is-grouped", grouped);
    if (grouped) {
      var cats = categories(), n = 0, html = "", links = "";
      cats.forEach(function (c, ci) {
        var items = list.filter(function (p) { return p.cat === c; });
        if (!items.length) return;
        html += '<section class="cat-group" id="cat-' + ci + '"><h3 class="cat-head">' + esc(c) +
          ' <small>' + items.length + '</small></h3><div class="grid">' +
          items.map(function (p) { return cardHtml(p, n++); }).join("") + "</div></section>";
        links += '<a href="#cat-' + ci + '">' + esc(c) + "</a>";
      });
      var rest = list.filter(function (p) { return !p.cat; });
      if (rest.length) {
        html += '<section class="cat-group" id="cat-other"><h3 class="cat-head">أخرى</h3><div class="grid">' +
          rest.map(function (p) { return cardHtml(p, n++); }).join("") + "</div></section>";
        links += '<a href="#cat-other">أخرى</a>';
      }
      grid.innerHTML = html;
      if (jump) { jump.innerHTML = links; jump.hidden = false; }
    } else {
      grid.innerHTML = list.map(cardHtml).join("");
      if (jump) { jump.hidden = true; jump.innerHTML = ""; }
    }

    grid.querySelectorAll(".card-media img").forEach(function (img) {
      img.addEventListener("error", function () {
        var top = img.closest(".card-top");
        if (top) top.classList.remove("has-img");
        var link = img.closest(".card-media-link");
        if (link) link.remove(); else img.remove();
      });
      img.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        openLightbox(img.getAttribute("src"), img.getAttribute("alt"));
      });
    });

    observeReveals();
  }

  /* حركة الظهور عند السكرول */
  var io;
  function observeReveals() {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
      return;
    }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.12 });
    }
    document.querySelectorAll(".reveal:not(.in)").forEach(function (el) { io.observe(el); });
  }

  /* عارض الصورة الكبيرة */
  var lb = null, lbImg = null;

  function openLightbox(src, alt) {
    if (!lb || !src) return;
    lbImg.src = src;
    lbImg.alt = alt || "";
    lb.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lb) return;
    lb.classList.add("hidden");
    lbImg.removeAttribute("src");
    document.body.style.overflow = "";
  }

  function bindLightbox() {
    lb = document.getElementById("lightbox");
    lbImg = document.getElementById("lightboxImg");
    if (!lb || !lbImg) return;
    document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLightbox(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLightbox(); });
  }

  function bindSearch() {
    var input = document.getElementById("searchInput");
    input.addEventListener("input", function () {
      state.query = input.value;
      renderGrid();
    });
  }

  function load() {
    fetch(DATA_URL, { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        state.products = Array.isArray(data.products) ? data.products : [];
        state.settings = data.settings || {};
        renderChips();
        renderGrid();
      })
      .catch(function () {
        document.getElementById("emptyState").hidden = false;
        document.getElementById("emptyState").textContent = "حصلت مشكلة في تحميل المنتجات — حدّث الصفحة كمان شوية.";
      });
  }

  /* ارتفاع الهيدر الفعلي — الفلاتر الثابتة بتقعد تحته بالظبط */
  function syncHeaderHeight() {
    var hd = document.querySelector('.site-header');
    if (!hd) return;
    document.documentElement.style.setProperty('--header-h', Math.round(hd.getBoundingClientRect().height) + 'px');
  }
  syncHeaderHeight();
  window.addEventListener('resize', syncHeaderHeight);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncHeaderHeight);

  hydrateIcons(document);
  bindLightbox();
  bindSearch();
  load();
  observeReveals();
})();
