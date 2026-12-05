/* لوحة تحكم متجر طالب تالتة
   المنتجات متخزنة في data/products.json على GitHub.
   التعديل بيتم بكوميت مباشر عبر GitHub API باستخدام توكن
   صاحب المنصة، والتوكن متخزن في متصفحه بس. */
(function () {
  "use strict";

  var REPO = "taleb-talta/store";
  var FILE_PATH = "data/products.json";
  var API = "https://api.github.com/repos/" + REPO + "/contents/" + FILE_PATH;
  var TOKEN_KEY = "tt_store_gh_token";

  function emptyImg() { return { mode: "none", url: "", dataUrl: "", base64: "", ext: "jpg" }; }

  var state = {
    token: localStorage.getItem(TOKEN_KEY) || "",
    sha: null,
    data: { settings: { affiliateTag: "" }, categories: [], products: [] },
    dirty: false,
    editingId: null,
    formImages: [],
    pendingImages: {}
  };

  var TILE_VARIANTS = ["tile-royal", "tile-sky", "tile-yellow", "tile-navy"];

  /* ---------- أدوات مساعدة ---------- */
  function $(id) { return document.getElementById(id); }

  function b64encode(str) { return btoa(unescape(encodeURIComponent(str))); }
  function b64decode(b64) {
    return decodeURIComponent(escape(atob(String(b64).replace(/\n/g, ""))));
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function setStatus(text, kind) {
    var el = $("saveStatus");
    el.textContent = text;
    el.className = "save-status" + (kind ? " " + kind : "");
  }

  function markDirty() {
    state.dirty = true;
    setStatus("عندك تعديلات لسه متنشرتش", "dirty");
  }

  function contentApi(path) {
    return "https://api.github.com/repos/" + REPO + "/contents/" + path;
  }

  function headers() {
    return {
      "Authorization": "Bearer " + state.token,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json"
    };
  }

  /* ---------- التوكن ---------- */
  function showTokenPanel(msg, isErr) {
    $("tokenPanel").classList.remove("hidden");
    $("workspace").classList.add("hidden");
    $("saveBar").classList.add("hidden");
    if (msg) {
      var e = $("tokenError");
      e.classList.remove("hidden");
      e.className = "notice " + (isErr ? "notice-err" : "notice-ok");
      e.textContent = msg;
    }
  }

  function showWorkspace() {
    $("tokenPanel").classList.add("hidden");
    $("workspace").classList.remove("hidden");
    $("saveBar").classList.remove("hidden");
  }

  /* ---------- تحميل البيانات من GitHub ---------- */
  function loadData() {
    setStatus("بنحمّل المنتجات من GitHub…");
    fetch(API + "?ref=main&t=" + Date.now(), { headers: headers() })
      .then(function (r) {
        if (r.status === 401) throw { code: 401 };
        if (!r.ok) throw { code: r.status };
        return r.json();
      })
      .then(function (file) {
        state.sha = file.sha;
        state.data = JSON.parse(b64decode(file.content));
        state.data.settings = state.data.settings || {};
        state.data.products = state.data.products || [];
        state.data.categories = state.data.categories || [];
        state.dirty = false;
        setStatus("كل التعديلات منشورة");
        renderAll();
        showWorkspace();
      })
      .catch(function (err) {
        if (err && err.code === 401) {
          localStorage.removeItem(TOKEN_KEY);
          state.token = "";
          showTokenPanel("التوكن مش شغال (مش صح أو صلاحيته خلصت). اعمل واحد جديد والصقه تحت.", true);
        } else {
          setStatus("حصلت مشكلة في التحميل — اتأكد من النت وحدّث الصفحة", "err");
          showWorkspace();
        }
      });
  }

  /* ---------- النشر ---------- */
  function publish(retried) {
    $("publishBtn").disabled = true;
    syncFormlessData();
    var pending = Object.keys(state.pendingImages);
    if (pending.length) {
      uploadImages(pending, 0, function (err) {
        if (err) { handlePublishError(err); return; }
        commitData(retried);
      });
      return;
    }
    commitData(retried);
  }

  /* رفع صور المنتجات ملف ملف على الريبو */
  function uploadImages(paths, i, done) {
    if (i >= paths.length) { done(null); return; }
    var path = paths[i];
    setStatus("بنرفع الصور… (" + (i + 1) + " من " + paths.length + ")", "dirty");
    fetch(contentApi(path), {
      method: "PUT",
      headers: headers(),
      body: JSON.stringify({
        message: "إضافة صورة منتج من لوحة التحكم",
        content: state.pendingImages[path],
        branch: "main"
      })
    })
      .then(function (r) {
        if (r.status === 401) throw { code: 401 };
        if (!r.ok) throw { code: r.status };
        uploadImages(paths, i + 1, done);
      })
      .catch(function (err) { done(err || { code: 0 }); });
  }

  function handlePublishError(err) {
    $("publishBtn").disabled = false;
    if (err && err.code === 401) {
      localStorage.removeItem(TOKEN_KEY);
      state.token = "";
      showTokenPanel("التوكن رفضه GitHub وقت الحفظ. اعمل واحد جديد والصقه تحت.", true);
    } else if (err && err.code === 409) {
      setStatus("فيه نسخة أجدد على GitHub — بنحدّث وبنحاول تاني…", "dirty");
      refreshShaThenPublish();
    } else {
      setStatus("النشر ما تمش — جرّب تاني. لو تكررت كلم إنستنكت.", "err");
    }
  }

  function commitData(retried) {
    setStatus("بننشر التعديلات…");
    fetch(API, {
      method: "PUT",
      headers: headers(),
      body: JSON.stringify({
        message: "تحديث منتجات المتجر من لوحة التحكم",
        content: b64encode(JSON.stringify(state.data, null, 2) + "\n"),
        sha: state.sha,
        branch: "main"
      })
    })
      .then(function (r) {
        if (r.status === 401) throw { code: 401 };
        if (r.status === 409 && !retried) throw { code: 409 };
        if (!r.ok) throw { code: r.status };
        return r.json();
      })
      .then(function (res) {
        state.sha = res.content.sha;
        state.dirty = false;
        state.pendingImages = {};
        setStatus("اتنشرت بنجاح — التعديل هيظهر على الموقع خلال دقيقة لدقيقتين", "ok");
      })
      .catch(function (err) {
        handlePublishError(err);
      })
      .finally(function () {
        $("publishBtn").disabled = false;
      });
  }

  function refreshShaThenPublish() {
    fetch(API + "?ref=main&t=" + Date.now(), { headers: headers() })
      .then(function (r) { return r.json(); })
      .then(function (file) {
        state.sha = file.sha;
        publish(true);
      })
      .catch(function () {
        setStatus("النشر ما تمش — جرّب تاني", "err");
      });
  }

  /* ---------- مزامنة الحقول اللي بره الفورم ---------- */
  function syncFormlessData() {
    state.data.settings.affiliateTag = $("tagInput").value.trim();
  }

  /* ---------- رسم الواجهة ---------- */
  function renderAll() {
    $("tagInput").value = state.data.settings.affiliateTag || "";
    renderCatList();
    renderIconPicker();
    renderList();
  }

  function renderCatList() {
    var cats = {};
    state.data.categories.forEach(function (c) { cats[c] = true; });
    state.data.products.forEach(function (p) { if (p.cat) cats[p.cat] = true; });
    $("catList").innerHTML = Object.keys(cats).map(function (c) {
      return '<option value="' + esc(c) + '">';
    }).join("");
  }

  var chosenIcon = "tag";
  function renderIconPicker() {
    var names = Object.keys(ICONS);
    $("iconPicker").innerHTML = names.map(function (n) {
      return '<button type="button" class="icon-opt' + (n === chosenIcon ? " is-active" : "") + '" data-icon-name="' + n + '" title="' + n + '">' + iconSVG(n) + "</button>";
    }).join("");
    $("iconPicker").querySelectorAll(".icon-opt").forEach(function (b) {
      b.addEventListener("click", function () {
        chosenIcon = b.getAttribute("data-icon-name");
        renderIconPicker();
      });
    });
  }

  function renderList() {
    var list = $("adminList");
    var products = state.data.products;
    $("adminEmpty").hidden = products.length > 0;

    var hasDemo = products.some(function (p) { return p.placeholder; });
    $("demoNotice").classList.toggle("hidden", !hasDemo);

    list.innerHTML = products.map(function (p, i) {
      var tile = TILE_VARIANTS[i % TILE_VARIANTS.length];
      var iconTile = '<span class="card-tile ' + tile + '">' + iconSVG(p.icon || "tag") + "</span>";
      var firstImg = (Array.isArray(p.images) && p.images.length ? p.images[0] : p.img) || "";
      var thumb = '<span class="admin-thumb' + (firstImg ? " has-img" : "") + '">' +
        (firstImg ? '<img src="' + esc(firstImg) + '" alt="" loading="lazy">' : "") +
        iconTile + "</span>";
      return (
        '<div class="admin-item" data-id="' + esc(p.id) + '">' +
          thumb +
          '<div class="admin-item-info">' +
            "<b>" + esc(p.name) + (p.placeholder ? '<span class="demo-flag">تجريبي</span>' : "") + "</b>" +
            "<small>" + esc(p.cat) + " · <a class=\"admin-url\" href=\"" + esc(p.url) + "\" target=\"_blank\" rel=\"sponsored noopener\">رابط أمازون</a></small>" +
          "</div>" +
          '<div class="admin-item-actions">' +
            '<button class="icon-btn" data-act="up" title="طلّع" ' + (i === 0 ? "disabled" : "") + ">" + iconSVG("up") + "</button>" +
            '<button class="icon-btn" data-act="down" title="نزّل" ' + (i === products.length - 1 ? "disabled" : "") + ">" + iconSVG("down") + "</button>" +
            '<button class="icon-btn" data-act="edit" title="عدّل">' + iconSVG("edit") + "</button>" +
            '<button class="icon-btn danger" data-act="del" title="امسح">' + iconSVG("trash") + "</button>" +
          "</div>" +
        "</div>"
      );
    }).join("");

    list.querySelectorAll(".admin-thumb img").forEach(function (img) {
      img.addEventListener("error", function () {
        var th = img.closest(".admin-thumb");
        if (th) th.classList.remove("has-img");
        img.remove();
      });
    });

    list.querySelectorAll(".admin-item").forEach(function (row) {
      var id = row.getAttribute("data-id");
      row.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () { itemAction(id, b.getAttribute("data-act")); });
      });
    });
  }

  function findIdx(id) {
    for (var i = 0; i < state.data.products.length; i++) {
      if (state.data.products[i].id === id) return i;
    }
    return -1;
  }

  function itemAction(id, act) {
    var i = findIdx(id);
    if (i < 0) return;
    var arr = state.data.products;
    if (act === "up" && i > 0) {
      var t = arr[i - 1]; arr[i - 1] = arr[i]; arr[i] = t;
    } else if (act === "down" && i < arr.length - 1) {
      var t2 = arr[i + 1]; arr[i + 1] = arr[i]; arr[i] = t2;
    } else if (act === "edit") {
      fillForm(arr[i]);
      return;
    } else if (act === "del") {
      if (!confirm("متأكد إنك عايز تمسح «" + arr[i].name + "»؟")) return;
      arr.splice(i, 1);
      if (state.editingId === id) resetForm();
    }
    markDirty();
    renderList();
    renderCatList();
  }

  /* ---------- الفورم ---------- */
  function fillForm(p) {
    state.editingId = p.id;
    $("formTitle").textContent = "عدّل المنتج";
    $("submitProductBtn").textContent = "احفظ التعديل";
    $("cancelEditBtn").classList.remove("hidden");
    $("fName").value = p.name || "";
    $("fDesc").value = p.desc || "";
    $("fCat").value = p.cat || "";
    $("fUrl").value = p.url || "";
    $("fPlaceholder").checked = !!p.placeholder;
    setFormImages(Array.isArray(p.images) && p.images.length ? p.images : (p.img ? [p.img] : []));
    chosenIcon = p.icon || "tag";
    renderIconPicker();
    $("fName").focus();
  }

  function resetForm() {
    state.editingId = null;
    $("formTitle").textContent = "ضيف منتج جديد";
    $("submitProductBtn").textContent = "ضيف المنتج";
    $("cancelEditBtn").classList.add("hidden");
    $("fName").value = "";
    $("fDesc").value = "";
    $("fCat").value = "";
    $("fUrl").value = "";
    $("fPlaceholder").checked = false;
    setFormImages([]);
    chosenIcon = "tag";
    renderIconPicker();
  }

  function submitForm() {
    var name = $("fName").value.trim();
    var url = $("fUrl").value.trim();
    var cat = $("fCat").value.trim();
    if (!name) { alert("اكتب اسم المنتج الأول"); return; }
    if (!url) { alert("حط رابط المنتج على أمازون"); return; }
    if (!/^https?:\/\//i.test(url)) { alert("الرابط لازم يبدأ بـ https://"); return; }
    if (!cat) cat = "عام";

    var pid = state.editingId || ("p-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e4).toString(36));

    var images = resolveImages(pid);
    var fields = {
      name: name,
      desc: $("fDesc").value.trim(),
      cat: cat,
      url: url,
      icon: chosenIcon,
      placeholder: $("fPlaceholder").checked,
      images: images,
      img: images[0] || ""
    };

    if (state.editingId) {
      var i = findIdx(state.editingId);
      if (i >= 0) {
        var old = state.data.products[i];
        state.data.products[i] = Object.assign({}, old, fields);
      }
    } else {
      fields.id = pid;
      state.data.products.push(fields);
    }
    if (state.data.categories.indexOf(cat) === -1) state.data.categories.push(cat);
    markDirty();
    resetForm();
    renderList();
    renderCatList();
  }

  /* ---------- الصور ---------- */
  function imgEntry(src) {
    return { mode: "url", url: String(src || ""), dataUrl: "", base64: "", ext: "jpg" };
  }

  function setFormImages(list) {
    state.formImages = (Array.isArray(list) ? list : []).filter(Boolean).map(imgEntry);
    renderImgList();
  }

  function renderImgList() {
    var box = $("imgList");
    if (!box) return;
    var list = state.formImages;
    if (!list.length) {
      box.innerHTML = '<p class="img-empty">مفيش صور لسه — ارفع صورة أو الصق رابط.</p>';
      return;
    }
    box.innerHTML = list.map(function (im, i) {
      var src = im.mode === "pending" ? im.dataUrl : im.url;
      return '<div class="img-item' + (i === 0 ? " is-main" : "") + '" data-i="' + i + '">' +
        (src ? '<img src="' + esc(src) + '" alt="">' : "") +
        (i === 0 ? '<span class="img-badge">رئيسية</span>' : "") +
        '<div class="img-item-actions">' +
          '<button type="button" data-act="prev" title="قدّمها" ' + (i === 0 ? "disabled" : "") + ">" + iconSVG("up") + "</button>" +
          '<button type="button" data-act="next" title="أخّرها" ' + (i === list.length - 1 ? "disabled" : "") + ">" + iconSVG("down") + "</button>" +
          '<button type="button" data-act="main" title="خليها الرئيسية" ' + (i === 0 ? "disabled" : "") + ">" + iconSVG("star") + "</button>" +
          '<button type="button" data-act="del" title="امسحها">' + iconSVG("trash") + "</button>" +
        "</div></div>";
    }).join("");
    box.querySelectorAll(".img-item").forEach(function (row) {
      var i = parseInt(row.getAttribute("data-i"), 10);
      row.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () { imgAction(i, b.getAttribute("data-act")); });
      });
    });
  }

  function imgAction(i, act) {
    var arr = state.formImages;
    if (!arr[i]) return;
    if (act === "prev" && i > 0) {
      var t = arr[i - 1]; arr[i - 1] = arr[i]; arr[i] = t;
    } else if (act === "next" && i < arr.length - 1) {
      var t2 = arr[i + 1]; arr[i + 1] = arr[i]; arr[i] = t2;
    } else if (act === "main" && i > 0) {
      var m = arr.splice(i, 1)[0]; arr.unshift(m);
    } else if (act === "del") {
      arr.splice(i, 1);
    }
    markDirty();
    renderImgList();
  }

  /* قايمة الصور النهائية: مسارات للصور المرفوعة وروابط للباقي */
  function resolveImages(pid) {
    var out = [];
    state.formImages.forEach(function (f, i) {
      if (f.mode === "pending" && f.base64) {
        var path = "images/" + pid + "-" + Date.now().toString(36) + "-" + i + "." + f.ext;
        state.pendingImages[path] = f.base64;
        out.push(path);
      } else if (f.mode === "url" && f.url) {
        out.push(f.url);
      }
    });
    return out;
  }

  function addImgUrl() {
    var v = $("fImgUrl").value.trim();
    if (!v) return;
    if (!/^https?:\/\//i.test(v) && !/^images\//.test(v)) {
      alert("الرابط لازم يبدأ بـ https:// أو يكون مسار صورة جوه الموقع");
      return;
    }
    state.formImages.push(imgEntry(v));
    $("fImgUrl").value = "";
    markDirty();
    renderImgList();
  }

  function onImgFiles() {
    var input = $("fImgFiles");
    var files = Array.prototype.slice.call(input.files || []);
    if (!files.length) return;
    var good = files.filter(function (f) { return /^image\//.test(f.type); });
    if (good.length !== files.length) alert("فيه ملفات مش صور — اترمت.");
    if (!good.length) { input.value = ""; return; }
    setStatus("بنصغّر الصور…");
    var left = good.length;
    good.forEach(function (f) {
      if (f.size > 15 * 1024 * 1024) {
        left--;
        alert("فيه صورة أكبر من 15 ميجا — اترمت.");
        if (!left) { input.value = ""; markDirty(); renderImgList(); }
        return;
      }
      compressImage(f, function (dataUrl) {
        state.formImages.push({
          mode: "pending", url: "", dataUrl: dataUrl,
          base64: dataUrl.split(",")[1], ext: "jpg"
        });
        left--;
        if (!left) { input.value = ""; markDirty(); renderImgList(); }
      });
    });
  }

  /* بنصغّر الصورة على الجهاز قبل الرفع عشان الريبو والموقع يفضلوا خفاف */
  function compressImage(file, cb, attempt) {
    attempt = attempt || 0;
    var url;
    try {
      url = URL.createObjectURL(file);
    } catch (err) {
      url = null;
    }
    if (!url) {
      alert("مش عارفين نفتح الصورة دي. جرّب صورة JPG أو PNG تانية.");
      return;
    }
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      var max = 900;
      var scale = Math.min(1, max / Math.max(img.width, img.height));
      var cw = Math.max(1, Math.round(img.width * scale));
      var ch = Math.max(1, Math.round(img.height * scale));
      var c = document.createElement("canvas");
      c.width = cw;
      c.height = ch;
      var ctx = c.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);
      cb(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      if (attempt < 1) {
        setTimeout(function () { compressImage(file, cb, attempt + 1); }, 250);
        return;
      }
      alert("مش عارفين نفتح الصورة دي. جرّب صورة JPG أو PNG تانية.");
    };
    img.src = url;
  }

  /* ---------- ربط الأحداث ---------- */
  function bind() {
    $("saveTokenBtn").addEventListener("click", function () {
      var t = $("tokenInput").value.trim();
      if (!t) { alert("الصق التوكن الأول"); return; }
      state.token = t;
      localStorage.setItem(TOKEN_KEY, t);
      loadData();
    });

    $("publishBtn").addEventListener("click", function () { publish(false); });

    $("discardBtn").addEventListener("click", function () {
      if (!state.dirty || confirm("هتلغي كل التعديلات اللي لسه متنشرتش. متأكد؟")) {
        resetForm();
        loadData();
      }
    });

    $("forgetTokenBtn").addEventListener("click", function () {
      if (state.dirty && !confirm("عندك تعديلات متنشرتش وهتضيع. متأكد؟")) return;
      localStorage.removeItem(TOKEN_KEY);
      state.token = "";
      showTokenPanel();
    });

    $("submitProductBtn").addEventListener("click", submitForm);
    $("cancelEditBtn").addEventListener("click", resetForm);

    $("clearDemoBtn").addEventListener("click", function () {
      if (!confirm("هتمسح كل المنتجات التجريبية. متأكد؟")) return;
      state.data.products = state.data.products.filter(function (p) { return !p.placeholder; });
      markDirty();
      renderList();
    });

    $("fImgFiles").addEventListener("change", onImgFiles);
    $("addImgUrlBtn").addEventListener("click", addImgUrl);
    $("fImgUrl").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); addImgUrl(); }
    });

    $("tagInput").addEventListener("input", markDirty);
  }

  /* ---------- تشغيل ---------- */
  hydrateIcons(document);
  bind();
  renderImgList();
  if (state.token) {
    loadData();
  } else {
    showTokenPanel();
  }
})();
