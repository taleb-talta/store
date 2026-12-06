/* صفحة المنتج الواحدة — بتاخد المنتج بالمعرّف أو الـ slug من اللينك */
(function () {
  "use strict";

  var DATA_URL = "data/products.json";
  var state = { product: null, images: [], index: 0, all: [] };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function $(id) { return document.getElementById(id); }

  function productImages(p) {
    var arr = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
    if (!arr.length && p.img) arr = [p.img];
    return arr;
  }

  function pdpUrl(p) {
    return "product.html?p=" + encodeURIComponent(p.slug || p.id);
  }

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

  function key() {
    var q = new URLSearchParams(location.search);
    return (q.get("p") || q.get("id") || q.get("slug") || "").trim();
  }

  function findProduct(list, k) {
    if (!k) return null;
    var want = k.toLowerCase();
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (String(p.id || "").toLowerCase() === want) return p;
      if (p.slug && String(p.slug).toLowerCase() === want) return p;
    }
    return null;
  }

  /* ---------- الجاليري ---------- */
  function renderGallery() {
    var stage = $("galleryStage");
    var thumbs = $("galleryThumbs");
    var prev = $("galleryPrev");
    var next = $("galleryNext");
    var count = $("galleryCount");
    var imgs = state.images;

    if (!imgs.length) {
      stage.innerHTML = '<span class="gallery-empty">مفيش صورة للمنتج ده</span>';
      thumbs.innerHTML = "";
      prev.hidden = next.hidden = count.hidden = true;
      return;
    }

    stage.innerHTML = "";
    var big = document.createElement("img");
    big.className = "gallery-img";
    big.alt = state.product ? state.product.name : "";
    big.decoding = "async";
    big.fetchPriority = "high";
    big.addEventListener("click", function () {
      openLightbox(imgs[state.index], big.alt);
    });
    big.addEventListener("error", function () {
      stage.innerHTML = '<span class="gallery-empty">الصورة مش ظاهرة</span>';
    });
    stage.appendChild(big);

    thumbs.innerHTML = imgs.map(function (src, i) {
      return '<button class="thumb' + (i === 0 ? " is-active" : "") + '" type="button" role="tab" ' +
        'aria-selected="' + (i === 0) + '" aria-label="صورة ' + (i + 1) + '" data-i="' + i + '">' +
        '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async"></button>';
    }).join("");

    thumbs.querySelectorAll(".thumb").forEach(function (b) {
      b.addEventListener("click", function () {
        show(parseInt(b.getAttribute("data-i"), 10));
      });
    });

    var multi = imgs.length > 1;
    prev.hidden = next.hidden = count.hidden = thumbs.hidden = !multi;
    count.textContent = "1 / " + imgs.length;

    show(0);

    prev.addEventListener("click", function () { show(state.index - 1); });
    next.addEventListener("click", function () { show(state.index + 1); });

    document.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") show(state.index - 1);
      if (e.key === "ArrowLeft") show(state.index + 1);
    });

    /* سحب على الموبايل */
    var startX = null, startY = null;
    stage.addEventListener("touchstart", function (e) {
      if (!e.touches.length) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (startX == null) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - startX;
      var dy = t.clientY - startY;
      startX = startY = null;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
      show(state.index + (dx > 0 ? -1 : 1));
    }, { passive: true });
  }

  function show(i) {
    var imgs = state.images;
    if (!imgs.length) return;
    var n = imgs.length;
    state.index = ((i % n) + n) % n;
    var big = $("galleryStage").querySelector(".gallery-img");
    if (big) big.src = imgs[state.index];
    var thumbs = $("galleryThumbs").querySelectorAll(".thumb");
    thumbs.forEach(function (b, k) {
      var on = k === state.index;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
    var count = $("galleryCount");
    if (!count.hidden) count.textContent = (state.index + 1) + " / " + n;
    /* تحميل مسبق للصور اللي جنبه */
    [state.index + 1, state.index - 1].forEach(function (k) {
      var src = imgs[((k % n) + n) % n];
      if (src) { var im = new Image(); im.src = src; }
    });
  }

  /* ---------- المنتجات المشابهة ---------- */
  function renderRelated() {
    var p = state.product;
    if (!p) return;
    var list = state.all.filter(function (x) {
      return x.id !== p.id && x.cat === p.cat;
    }).slice(0, 4);
    var tag = $("relatedTag");
    if (list.length < 4) {
      /* نكمّل الصف لـ٤ من أقسام تانية، كل قسم يدّي واحد الأول للتنويع */
      var seen = {}; seen[p.cat] = true;
      var others = state.all.filter(function (x) { return x.id !== p.id && x.cat !== p.cat; });
      var pool = [];
      others.forEach(function (x) { if (!seen[x.cat]) { seen[x.cat] = true; pool.push(x); } });
      others.forEach(function (x) { if (pool.indexOf(x) === -1) pool.push(x); });
      list = list.concat(pool.slice(0, 4 - list.length));
      if (tag) tag.textContent = "مختارات ليك";
    }
    if (!list.length) return;

    $("relatedSection").hidden = false;
    $("relatedGrid").innerHTML = list.map(function (x, i) {
      var first = productImages(x)[0] || "";
      var href = pdpUrl(x);
      var media = first
        ? '<a class="card-media-link" href="' + esc(href) + '" tabindex="-1" aria-hidden="true">' +
            '<div class="card-media"><img src="' + esc(first) + '" alt="' + esc(x.name) + '" loading="lazy" decoding="async"></div>' +
          "</a>"
        : '<span class="card-tile tile-sky">' + iconSVG(x.icon || "tag") + "</span>";
      return (
        '<article class="card reveal" style="--rv-delay:' + Math.min(i, 4) * 45 + 'ms">' +
          '<div class="card-top' + (first ? " has-img" : "") + '">' +
            media +
            (x.placeholder ? '<span class="badge badge-demo">منتج تجريبي</span>' : "") +
          "</div>" +
          '<span class="card-cat">' + esc(x.cat) + "</span>" +
          '<h3><a href="' + esc(href) + '">' + esc(x.name) + "</a></h3>" +
          "<p>" + esc(x.desc) + "</p>" +
          '<div class="card-foot">' +
            '<a class="btn btn-card" href="' + esc(href) + '">شوف المنتج</a>' +
          "</div>" +
        "</article>"
      );
    }).join("");

    observeReveals();
  }

  /* ---------- رسم الصفحة ---------- */
  function render(p, settings) {
    state.product = p;
    state.images = productImages(p);

    document.title = p.name + " | متجر طالب تالتة";
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", (p.desc || "").slice(0, 155));
    var ogt = document.querySelector('meta[property="og:title"]');
    if (ogt) ogt.setAttribute("content", p.name);

    $("pdpCrumbCat").textContent = p.cat || "منتجات";
    $("pdpCatTag").textContent = p.cat || "منتج";
    $("pdpName").textContent = p.name;
    $("pdpDesc").textContent = p.desc || "";
    $("pdpBuy").href = buildAffiliateUrl(p.url, settings.affiliateTag || "");

    renderGallery();
    renderRelated();
    observeReveals();
  }

  function notFound() {
    $("pdpMain").querySelector(".pdp-grid").classList.add("hidden");
    $("pdpMissing").classList.remove("hidden");
    document.title = "المنتج مش موجود | متجر طالب تالتة";
  }

  /* ---------- عارض الصورة ---------- */
  var lb, lbImg;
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
    lb = $("lightbox");
    lbImg = $("lightboxImg");
    if (!lb || !lbImg) return;
    $("lightboxClose").addEventListener("click", closeLightbox);
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLightbox(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLightbox(); });
  }

  /* ---------- الظهور ---------- */
  var io;
  function observeReveals() {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
      return;
    }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
        });
      }, { threshold: 0.12 });
    }
    document.querySelectorAll(".reveal:not(.in)").forEach(function (el) { io.observe(el); });
  }

  function renderFooterCats(list) {
    var seen = [];
    list.forEach(function (p) { if (p.cat && seen.indexOf(p.cat) === -1) seen.push(p.cat); });
    var fc = $("footerCats");
    if (fc) fc.innerHTML = seen.map(function (c) {
      return '<li><a href="index.html#products">' + esc(c) + "</a></li>";
    }).join("");
  }

  function load() {
    fetch(DATA_URL, { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        state.all = Array.isArray(data.products) ? data.products : [];
        renderFooterCats(state.all);
        var p = findProduct(state.all, key());
        if (!p) { notFound(); return; }
        render(p, data.settings || {});
      })
      .catch(function () {
        notFound();
      });
  }

  hydrateIcons(document);
  bindLightbox();
  load();
})();
