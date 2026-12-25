// Переключатель языка RU | ҚАЗ. Выбор хранится в localStorage («kezek-lang»).
(function () {
  var root = document.documentElement;
  var KEY = "kezek-lang";
  var meta = {
    ru: { title: root.getAttribute("data-title-ru"), desc: root.getAttribute("data-desc-ru") },
    kk: { title: root.getAttribute("data-title-kk"), desc: root.getAttribute("data-desc-kk") }
  };

  // кнопкам языка — понятные имена для экранных чтецов (на экране остаются RU / ҚАЗ)
  var names = { ru: "RU — Русский", kk: "ҚАЗ — Қазақша" };
  document.querySelectorAll("[data-set-lang]").forEach(function (b) {
    if (!b.hasAttribute("aria-label")) b.setAttribute("aria-label", names[b.getAttribute("data-set-lang")] || b.textContent);
  });

  function apply(lang) {
    if (lang !== "kk") lang = "ru";
    root.lang = lang;
    if (meta[lang].title) document.title = meta[lang].title;
    var d = document.querySelector('meta[name="description"]');
    if (d && meta[lang].desc) d.setAttribute("content", meta[lang].desc);
    document.querySelectorAll("[data-set-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-set-lang") === lang ? "true" : "false");
    });
    document.querySelectorAll("[data-href-kk]").forEach(function (a) {
      if (!a.hasAttribute("data-href-ru")) a.setAttribute("data-href-ru", a.getAttribute("href"));
      a.setAttribute("href", a.getAttribute(lang === "kk" ? "data-href-kk" : "data-href-ru"));
    });
    document.querySelectorAll("[data-aria-kk]").forEach(function (el) {
      if (!el.hasAttribute("data-aria-ru")) el.setAttribute("data-aria-ru", el.getAttribute("aria-label"));
      el.setAttribute("aria-label", el.getAttribute(lang === "kk" ? "data-aria-kk" : "data-aria-ru"));
    });
    // сообщаем анимациям (assets/motion.js), что язык сменился
    document.dispatchEvent(new CustomEvent("kezek:lang", { detail: lang }));
  }

  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  apply(saved || "ru");

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-set-lang]");
    if (!b) return;
    var lang = b.getAttribute("data-set-lang");
    try { localStorage.setItem(KEY, lang); } catch (err) {}
    apply(lang);
  });
})();
