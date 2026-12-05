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

  function renderGrid() {
    var grid = document.getElementById("productGrid");
    var list = filtered();
    document.getElementById("emptyState").hidden = list.length > 0;
    var tag = state.settings.affiliateTag || "";

    grid.innerHTML = list.map(function (p, i) {
      var tile = TILE_VARIANTS[i % TILE_VARIANTS.length];
      var url = buildAffiliateUrl(p.url, tag);
      var badge = p.placeholder
        ? '<span class="badge badge-demo">منتج تجريبي</span>'
        : "";
      var media = p.img
        ? '<div class="card-media"><img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async"></div>'
        : "";
      return (
        '<article class="card reveal" style="--rv-delay:" + Math.min(i, 6) * 45 + "ms">' +
          '<div class="card-top' + (p.img ? " has-img" : "") + '">' +
            media +
            '<span class="card-tile ' + tile + '">' + iconSVG(p.icon || "tag") + "</span>" +
            badge +
          "</div>" +
          '<span class="card-cat">' + esc(p.cat) + "</span>" +
          "<h3>" + esc(p.name) + "</h3>" +
          "<p>" + esc(p.desc) + "</p>" +
          '<div class="card-foot">' +
            '<span class="price-note">السعر والتقييم في صفحة المنتج</span>' +
            '<a class="btn btn-card" href="' + esc(url) + '" target="_blank" rel="sponsored noopener">' +
              "اشتري دلوقتي " + iconSVG("external", "ic-btn") +
            "</a>" +
          "</div>" +
        "</article>"
      );
    }).join("");

    grid.querySelectorAll(".card-media img").forEach(function (img) {
      img.addEventListener("error", function () {
        var top = img.closest(".card-top");
        if (top) top.classList.remove("has-img");
        img.remove();
      });
      img.addEventListener("click", function () {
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
