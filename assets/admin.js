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
    formImg: emptyImg(),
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
      var thumb = '<span class="admin-thumb' + (p.img ? " has-img" : "") + '">' +
        (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy">' : "") +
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
    setFormImg(p.img || "");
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
    setFormImg("");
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

    var fields = {
      name: name,
      desc: $("fDesc").value.trim(),
      cat: cat,
      url: url,
      icon: chosenIcon,
      placeholder: $("fPlaceholder").checked,
      img: resolveImageValue(pid)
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
  function setFormImg(val) {
    var v = String(val || "").trim();
    state.formImg = v
      ? { mode: "url", url: v, dataUrl: "", base64: "", ext: "jpg" }
      : emptyImg();
    if ($("fImgUrl")) $("fImgUrl").value = v;
    renderImgPreview();
  }

  function renderImgPreview() {
    var box = $("imgPreview");
    if (!box) return;
    var src = state.formImg.mode === "pending" ? state.formImg.dataUrl
      : state.formImg.mode === "url" ? state.formImg.url : "";
    if (!src) { box.innerHTML = "<span>مفيش صورة</span>"; return; }
    box.innerHTML = '<img src="' + esc(src) + '" alt="">';
    box.querySelector("img").addEventListener("error", function () {
      box.innerHTML = "<span>الصورة مش ظاهرة — اتأكد من الرابط</span>";
    });
  }

  function resolveImageValue(pid) {
    var f = state.formImg;
    if (f.mode === "pending" && f.base64) {
      var path = "images/" + pid + "-" + Date.now().toString(36) + "." + f.ext;
      state.pendingImages[path] = f.base64;
      return path;
    }
    if (f.mode === "url" && f.url) return f.url;
    return "";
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

  function onImgFile() {
    var input = $("fImgFile");
    var f = input.files && input.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) { alert("الملف ده مش صورة. اختار صورة JPG أو PNG."); return; }
    if (f.size > 15 * 1024 * 1024) { alert("الصورة كبيرة أوي (أكبر من 15 ميجا). اختار صورة أصغر."); return; }
    setStatus("بنصغّر الصورة…");
    compressImage(f, function (dataUrl) {
      input.value = "";
      state.formImg = {
        mode: "pending", url: "", dataUrl: dataUrl,
        base64: dataUrl.split(",")[1], ext: "jpg"
      };
      $("fImgUrl").value = "";
      renderImgPreview();
      markDirty();
    });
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

    $("fImgFile").addEventListener("change", onImgFile);

    $("fImgUrl").addEventListener("input", function () {
      var v = this.value.trim();
      if (!v) {
        if (state.formImg.mode === "url") { state.formImg = emptyImg(); renderImgPreview(); }
        return;
      }
      state.formImg = { mode: "url", url: v, dataUrl: "", base64: "", ext: "jpg" };
      renderImgPreview();
      markDirty();
    });

    $("clearImgBtn").addEventListener("click", function () {
      state.formImg = emptyImg();
      $("fImgUrl").value = "";
      renderImgPreview();
      markDirty();
    });

    $("tagInput").addEventListener("input", markDirty);
  }

  /* ---------- تشغيل ---------- */
  hydrateIcons(document);
  bind();
  renderImgPreview();
  if (state.token) {
    loadData();
  } else {
    showTokenPanel();
  }
})();
