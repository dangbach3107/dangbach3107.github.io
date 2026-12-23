document.querySelector(".mode-toggle").addEventListener("click", function () {
  var root = document.documentElement;
  var current = root.dataset.mode ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  var next = current === "dark" ? "light" : "dark";
  root.dataset.mode = next;
  try { localStorage.setItem("mode", next); } catch (e) {}
});

// Language: English is in the HTML; Vietnamese sits in each element's data-vi.
(function () {
  var button = document.querySelector(".lang-toggle");
  var items = document.querySelectorAll("[data-vi]");
  items.forEach(function (el) { el.dataset.en = el.innerHTML; });

  function show(lang) {
    items.forEach(function (el) { el.innerHTML = el.dataset[lang]; });
    document.documentElement.lang = lang;
    button.title = lang === "vi" ? "English" : "Tiếng Việt";
    button.setAttribute("aria-label", button.title);
    button.lang = lang === "vi" ? "en" : "vi";
  }

  // ?lang=vi or ?lang=en in the address wins over the remembered choice
  var saved = new URLSearchParams(location.search).get("lang");
  try { saved = saved || localStorage.getItem("lang"); } catch (e) {}
  if (saved === "vi") {
    show("vi");
    try { localStorage.setItem("lang", "vi"); } catch (e) {}
  }

  button.addEventListener("click", function () {
    var next = document.documentElement.lang === "vi" ? "en" : "vi";
    show(next);
    try { localStorage.setItem("lang", next); } catch (e) {}
  });
})();

// CV: opens over the page instead of leaving it. Without JS, or on error, the link still leads to the PDF.
(function () {
  var links = document.querySelectorAll('a[href$="cv.pdf"]');
  if (!links.length || !window.HTMLDialogElement) return;
  var pdf = links[0].getAttribute("href");
  var folder = pdf.replace("cv.pdf", "cv-pages/");
  var dialog, opened = false;   // opened: true when this visit pushed #cv, so Back closes the CV

  function words() {
    return document.documentElement.lang === "vi"
      ? { title: "Sơ yếu lý lịch", save: "Tải PDF", close: "Đóng", page: "CV, trang " }
      : { title: "Curriculum Vitae", save: "Download PDF", close: "Close", page: "CV, page " };
  }

  function build(pages) {
    dialog = document.createElement("dialog");
    dialog.className = "cv";
    dialog.tabIndex = -1;
    dialog.innerHTML =
      '<header><a class="cv-save" download="Bach-Dang-Ngoc_AI-Engineer_CV.pdf"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5v11.2M7.4 10.4l4.6 4.6 4.6-4.6M4.5 17.5v1.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1.5"/></svg></a>' +
      '<h2 id="cv-title"></h2>' +
      '<button type="button" class="cv-close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg></button></header>' +
      '<div class="cv-sheets"></div>';
    dialog.setAttribute("aria-labelledby", "cv-title");
    dialog.querySelector(".cv-save").href = pdf;
    var sheets = dialog.querySelector(".cv-sheets");
    pages.forEach(function (p) {
      var sheet = document.createElement("div");
      sheet.className = "cv-sheet";
      var img = new Image(p.width, p.height);
      img.src = folder + p.src;
      sheet.append(img);
      p.links.forEach(function (l) {
        var a = document.createElement("a");
        a.href = l.href;
        a.setAttribute("aria-label", l.href.replace(/^(mailto:|https?:\/\/)/, ""));
        if (!/^mailto:/.test(l.href)) { a.target = "_blank"; a.rel = "noopener"; }
        a.style.cssText = "left:" + l.box[0] + "%;top:" + l.box[1] + "%;width:" + l.box[2] + "%;height:" + l.box[3] + "%";
        sheet.append(a);
      });
      sheets.append(sheet);
    });
    dialog.querySelector(".cv-close").addEventListener("click", function () { dialog.close(); });
    // A click on the background, outside the sheets and the bar, closes it too
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog || e.target === sheets) dialog.close();
    });
    dialog.addEventListener("close", function () {
      if (location.hash !== "#cv") return;
      if (opened) { opened = false; history.back(); }
      else history.replaceState(null, "", location.pathname + location.search);
    });
    document.body.append(dialog);
  }

  function show() {
    var w = words();
    dialog.querySelector("h2").textContent = w.title;
    [[".cv-save", w.save], [".cv-close", w.close]].forEach(function (x) {
      var el = dialog.querySelector(x[0]);
      el.title = x[1];
      el.setAttribute("aria-label", x[1]);
    });
    dialog.querySelectorAll("img").forEach(function (img, i) { img.alt = w.page + (i + 1); });
    if (!dialog.open) dialog.showModal();
    dialog.focus();   // focus the viewer itself, so arrow keys and Space scroll it
    dialog.scrollTop = 0;
  }

  function open() {
    if (dialog) { show(); return Promise.resolve(); }
    return fetch(folder + "pages.json")
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (pages) { if (!dialog) build(pages); show(); });
  }

  function click(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // let people open the PDF in a tab on purpose
    e.preventDefault();
    open().then(function () {
      if (location.hash !== "#cv") { history.pushState(null, "", "#cv"); opened = true; }
    }).catch(function () { location.href = pdf; });
  }
  links.forEach(function (link) { link.addEventListener("click", click); });

  window.addEventListener("popstate", function () {
    if (location.hash === "#cv") open().catch(function () {});
    else if (dialog && dialog.open) { opened = false; dialog.close(); }
  });
  if (location.hash === "#cv") open().catch(function () {});
})();
