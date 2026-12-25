/* Kezek AI — анимации сайта (GSAP 3 + ScrollTrigger, локально в assets/vendor).
   Принцип: одна главная сцена в первом экране, остальное — только там, где движение объясняет смысл.
   При prefers-reduced-motion: reduce ничего не двигается — страница показывает итоговые состояния. */
(function () {
  "use strict";
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var lang = function () { return root.lang === "kk" ? "kk" : "ru"; };
  var money = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + "\u00a0₸"; };
  var motionOn = false;

  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove("motion"); initStatic(); return; }
  gsap.registerPlugin(ScrollTrigger);

  initStatic();

  /* ───────── Сцена первого экрана ───────── */
  var hero = $(".hero"), stage = $(".stage"), pauseBtn = $(".pause");
  var S = stage && {
    q: $(".b-q", stage), a: $(".b-a", stage), ok: $(".b-ok", stage), typing: $(".typing", stage),
    online: $(".st-online", stage), typingSt: $(".st-typing", stage),
    note: $(".note", stage), btns: $(".note-btns", stage), done: $(".note-done", stage),
    nbOk: $(".nb-ok", stage), ripple: $(".ripple", stage), tap: $(".tap", stage),
    cal: $(".cal", stage), fill: $(".slot-fill", stage), free: $(".slot-free", stage), name: $(".slot-name", stage)
  };
  var scene = null, sceneLang = null, userPaused = false, offscreen = false;

  function buildScene(l) {
    sceneLang = l;
    stage.setAttribute("data-chat", l);
    // точка касания — центр кнопки «Подтвердить» внутри карточки (offset* не зависят от transform)
    var tx = S.nbOk.offsetLeft + S.nbOk.offsetWidth * 0.62;
    var ty = S.nbOk.offsetTop + S.nbOk.offsetHeight / 2;
    var bubbles = [S.q, S.a, S.ok];

    var tl = gsap.timeline({
      defaults: { duration: 0.5, ease: "power3.out" },
      paused: userPaused || offscreen,
      onComplete: function () { scene = buildScene(l === "ru" ? "kk" : "ru"); }
    });
    // scale у календаря и кнопки сбрасываем: прошлый круг мог остановиться посреди «пульса» (смена языка)
    tl.set([S.cal, S.nbOk], { scale: 1 })
      .set(bubbles, { autoAlpha: 0, y: 14, scale: 0.94, transformOrigin: function (i, el) { return el.classList.contains("me") ? "100% 100%" : "0% 100%"; } })
      .set(S.typing, { autoAlpha: 0 })
      .set(S.typingSt, { autoAlpha: 0 }).set(S.online, { autoAlpha: 1 })
      .set(S.note, { autoAlpha: 0, x: -80, y: 24, scale: 0.82, rotation: -6, transformOrigin: "0% 50%" })
      .set(S.btns, { autoAlpha: 1, y: 0 }).set(S.done, { autoAlpha: 0 })
      .set(S.tap, { autoAlpha: 0 }).set(S.ripple, { autoAlpha: 0 })
      .set(S.fill, { scaleX: 0, transformOrigin: "0% 50%" }).set(S.free, { autoAlpha: 1 }).set(S.name, { autoAlpha: 0 })

      // 23:47 — клиент пишет
      .addLabel("q", 0.45)
      .to(S.q, { autoAlpha: 1, y: 0, scale: 1, ease: "back.out(1.6)" }, "q")
      // ассистент «печатает…»
      .addLabel("type", "q+=1.1")
      .to(S.typing, { autoAlpha: 1, duration: 0.25 }, "type")
      .to(S.online, { autoAlpha: 0, duration: 0.2 }, "type")
      .to(S.typingSt, { autoAlpha: 1, duration: 0.2 }, "type")
      // ответ: цена, время, запись
      .addLabel("a", "type+=1.5")
      .to(S.typing, { autoAlpha: 0, duration: 0.15 }, "a")
      .to(S.typingSt, { autoAlpha: 0, duration: 0.2 }, "a")
      .to(S.online, { autoAlpha: 1, duration: 0.2 }, "a")
      .to(S.a, { autoAlpha: 1, y: 0, scale: 1, ease: "back.out(1.4)" }, "a")
      // заявка вылетает из телефона владельцу
      .addLabel("note", "a+=1.1")
      .to(S.note, { autoAlpha: 1, x: 0, y: 0, scale: 1, rotation: 0, duration: 0.9, ease: "back.out(1.2)" }, "note")
      // касание ✅
      .addLabel("tap", "note+=1.2")
      .fromTo(S.tap, { autoAlpha: 0, x: tx + 70, y: ty + 80, scale: 1.4 }, { autoAlpha: 1, x: tx, y: ty, scale: 1, duration: 0.8, ease: "power2.inOut" }, "tap")
      .addLabel("press")
      .to(S.tap, { scale: 0.72, duration: 0.12, ease: "power2.in" }, "press")
      .to(S.nbOk, { scale: 0.94, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.out" }, "press")
      .fromTo(S.ripple, { autoAlpha: 0.85, scale: 0 }, { autoAlpha: 0, scale: 6, duration: 0.6, ease: "power2.out" }, "press")
      .to(S.tap, { scale: 1.25, autoAlpha: 0, duration: 0.35 }, "press+=0.14")
      .to(S.btns, { autoAlpha: 0, y: -6, duration: 0.22, ease: "power2.in" }, "press+=0.28")
      .fromTo(S.done, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "back.out(2)" }, "press+=0.45")
      // слот в календаре занят
      .addLabel("slot", "press+=0.75")
      .to(S.fill, { scaleX: 1, duration: 0.7, ease: "expo.out" }, "slot")
      .to(S.free, { autoAlpha: 0, duration: 0.15 }, "slot")
      .fromTo(S.name, { autoAlpha: 0, x: -6 }, { autoAlpha: 1, x: 0, duration: 0.35 }, "slot+=0.2")
      .to(S.cal, { scale: 1.035, duration: 0.2, yoyo: true, repeat: 1, ease: "power1.inOut" }, "slot")
      // клиент получает подтверждение
      .addLabel("ok", "slot+=0.9")
      .to(S.ok, { autoAlpha: 1, y: 0, scale: 1, ease: "back.out(1.4)" }, "ok")
      // «итоговый кадр»: всё показано — совпадает с тем, что видно без анимации
      .addLabel("hold", "ok+=0.6")
      // пауза на чтение и уход (уход быстрее появления)
      .addLabel("out", "ok+=3.4")
      .to([S.ok, S.a, S.q, S.note], { autoAlpha: 0, y: -10, duration: 0.32, stagger: 0.04, ease: "power2.in" }, "out")
      .to(S.fill, { scaleX: 0, transformOrigin: "100% 50%", duration: 0.35, ease: "power2.in" }, "out")
      .to(S.name, { autoAlpha: 0, duration: 0.2 }, "out")
      .to(S.free, { autoAlpha: 1, duration: 0.2 }, "out+=0.2");
    return tl;
  }
  // fromHold: начать с итогового кадра (он уже на экране) — без мигания
  function startScene(l, fromHold) {
    if (!stage) return;
    if (scene) scene.kill();
    gsap.set([S.cal, S.nbOk], { scale: 1 });
    scene = buildScene(l || lang());
    // на паузе (или за экраном) показываем итоговый кадр нового круга, а не застывший кадр старого
    if (fromHold || userPaused || offscreen) scene.seek("hold");
    if (pauseBtn) pauseBtn.hidden = false;
  }
  function stopScene() {
    if (scene) { scene.kill(); scene = null; }
    if (!stage) return;
    stage.removeAttribute("data-chat");
    gsap.set([S.q, S.a, S.ok, S.typing, S.online, S.typingSt, S.note, S.btns, S.done, S.nbOk, S.ripple, S.tap, S.cal, S.fill, S.free, S.name], { clearProps: "all" });
    if (pauseBtn) pauseBtn.hidden = true;
  }
  function syncPlay() { if (scene) { (userPaused || offscreen) ? scene.pause() : scene.play(); } }
  // имя кнопки = видимый текст («Пауза» / «Продолжить»), без aria-pressed, чтобы состояние не объявлялось дважды
  if (pauseBtn) pauseBtn.addEventListener("click", function () {
    userPaused = !userPaused;
    pauseBtn.classList.toggle("is-paused", userPaused);
    syncPlay();
  });

  /* ───────── Появление сцены ─────────
     Текст первого экрана появляется на CSS сразу (site.css, hero-in) и скриптов не ждёт.
     Сцена скрыта, только пока стоит класс .motion (страховка в index.html снимает его через 1,2 с). */
  var introDone = false, introTl = null;
  function intro() {
    introDone = true;
    if (!root.classList.contains("motion")) {
      // скрипты пришли поздно: сцена уже видна в итоговом кадре — продолжаем с него, без повторного появления
      startScene(null, true);
      return;
    }
    introTl = gsap.timeline({ defaults: { ease: "expo.out" } })
      .from(".scene", { autoAlpha: 0, y: 36, duration: 1.1 }, 0)
      .add(function () { startScene(); }, 0.35);
    // начальное состояние уже выставлено — снимаем скрытие без мигания
    root.classList.remove("motion");
  }

  /* ───────── Сутки салона: циферблат идёт за прокруткой ───────── */
  function dialSetup(desktop) {
    var dial = $(".dial"); if (!dial) return;
    var hand = $(".d-hand", dial), timeEl = $(".d-time", dial), sent = $(".d-sent", dial);
    var dots = $$(".d-dot", dial), moments = $$(".moment");
    var st = { min: 1300 }, active = -1;
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function render() {
      var m = ((Math.round(st.min) % 1440) + 1440) % 1440, h = Math.floor(m / 60);
      timeEl.textContent = pad(h) + ":" + pad(m % 60);
      gsap.set(hand, { rotation: st.min / 4, svgOrigin: "120 120" });
      dial.setAttribute("data-phase", (h >= 20 || h < 7) ? "night" : "day");
    }
    function go(i) {
      if (i === active) return; active = i;
      moments.forEach(function (li, k) { li.classList.toggle("is-on", k === i); });
      dots.forEach(function (d, k) { d.classList.toggle("is-on", k <= i && i >= 0); });
      gsap.killTweensOf(sent);
      if (i < 0) { gsap.to(st, { min: 1300, duration: 0.8, ease: "power2.inOut", onUpdate: render, overwrite: true }); gsap.to(sent, { autoAlpha: 0, duration: 0.2 }); return; }
      gsap.set(sent, { autoAlpha: 0, y: 6 });
      gsap.to(st, { min: +moments[i].getAttribute("data-min"), duration: 1.3, ease: "power2.inOut", onUpdate: render, overwrite: true,
        onComplete: function () { gsap.to(sent, { autoAlpha: 1, y: 0, duration: 0.4, ease: "back.out(2)" }); } });
    }
    gsap.set(sent, { autoAlpha: 0 }); render();
    // Активный момент — последний, чей верх уже прошёл линию. Считаем заново при каждом событии,
    // а не по порядку колбэков: при быстрой прокрутке вверх они приходят вперемешку.
    var trig = [];
    function sync() {
      if (trig.length < moments.length) return;
      var y = trig[0].scroll(), idx = -1;
      trig.forEach(function (t, k) { if (y >= t.start) idx = k; });
      go(idx);
    }
    moments.forEach(function (li) {
      trig.push(ScrollTrigger.create({
        trigger: li, start: desktop ? "top 62%" : "top 78%", end: "max",
        onToggle: sync, onRefresh: sync
      }));
    });
    sync();
    return function () {
      gsap.killTweensOf(st); gsap.set([hand, sent], { clearProps: "all" });
      moments.forEach(function (li) { li.classList.remove("is-on"); });
      dots.forEach(function (d) { d.classList.remove("is-on"); });
      timeEl.textContent = "21:40"; dial.setAttribute("data-phase", "night");
    };
  }

  /* ───────── Три шага: линия прорисовывается по мере прокрутки ───────── */
  function stepsSetup(desktop) {
    var fill = $(".track-fill"), steps = $$(".step"); if (!fill) return;
    function mark(p) { steps.forEach(function (s, i) { s.classList.toggle("is-on", p >= i / (steps.length - 1) - 0.02); }); }
    var prop = desktop ? "scaleX" : "scaleY";
    var from = {}, to = { ease: "none" }; from[prop] = 0; to[prop] = 1;
    to.scrollTrigger = { trigger: ".steps", start: desktop ? "top 72%" : "top 70%", end: desktop ? "top 28%" : "bottom 62%", scrub: 0.6,
      onUpdate: function (self) { mark(self.progress); }, onRefresh: function (self) { mark(self.progress); } };
    gsap.fromTo(fill, from, to);
    return function () { steps.forEach(function (s) { s.classList.remove("is-on"); }); };
  }

  /* ───────── Магнитные главные кнопки (только мышь) ───────── */
  function magnetSetup() {
    var off = [];
    $$(".magnet").forEach(function (el) {
      var xTo = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3" }), yTo = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });
      // сдвиг ограничен, чтобы кнопка не наезжала на соседнюю (зазор в .btn-row — 12px)
      var cx = gsap.utils.clamp(-6, 6), cy = gsap.utils.clamp(-5, 5);
      function mv(e) { var r = el.getBoundingClientRect(); xTo(cx((e.clientX - r.left - r.width / 2) * 0.12)); yTo(cy((e.clientY - r.top - r.height / 2) * 0.25)); }
      function lv() { xTo(0); yTo(0); }
      el.addEventListener("pointermove", mv); el.addEventListener("pointerleave", lv);
      off.push(function () { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerleave", lv); gsap.set(el, { clearProps: "transform" }); });
    });
    return function () { off.forEach(function (f) { f(); }); };
  }

  var mm = gsap.matchMedia();
  mm.add({ motion: "(prefers-reduced-motion: no-preference)", desktop: "(min-width: 960px)", fine: "(hover: hover) and (pointer: fine)" }, function (ctx) {
    var c = ctx.conditions;
    if (!c.motion) { root.classList.remove("motion"); return; }
    motionOn = true;
    root.classList.add("motion-ready");
    if (!introDone) intro(); else { root.classList.remove("motion"); startScene(); }

    // сцена спит, пока первый экран не виден
    if (hero) ScrollTrigger.create({ trigger: hero, start: "top top", end: "bottom 10%",
      onLeave: function () { offscreen = true; syncPlay(); }, onEnterBack: function () { offscreen = false; syncPlay(); } });

    var undo = [dialSetup(c.desktop), stepsSetup(c.desktop), c.fine ? magnetSetup() : null];
    return function () {
      motionOn = false; offscreen = false;
      if (introTl) introTl.progress(1);
      stopScene();
      undo.forEach(function (f) { if (f) f(); });
      root.classList.remove("motion-ready");
    };
  });

  document.addEventListener("kezek:lang", function () {
    if (!motionOn) return;
    if (introTl && introTl.isActive()) introTl.progress(1);
    startScene(lang());
    ScrollTrigger.refresh();
  });

  /* ───────── То, что работает и без анимации ───────── */
  function initStatic() {
    calcSetup();
    faqSetup();
  }

  function calcSetup() {
    var range = $("#msgs"); if (!range || range.dataset.ready) return; range.dataset.ready = "1";
    var out = $(".calc-n"), plans = $$(".plan[data-fee]");
    var names = $$(".r-plan"), sums = $$(".r-sum"), whyRu = $(".r-why-ru"), whyKk = $(".r-why-kk");
    var shown = { v: 21000 }, live = $(".calc-live"), liveT = null;
    // Чтецу экрана — только итоговая фраза, через 0,4 с после последнего движения ползунка
    // (бегущее число в .r-sum в живую область не входит)
    function announce(name, cost) {
      if (!live) return;
      clearTimeout(liveT);
      liveT = setTimeout(function () {
        live.textContent = lang() === "kk" ? "Ең тиімдісі: «" + name + "» — айына " + money(cost)
          : "Выгоднее всего: «" + name + "» — " + money(cost) + " в месяц";
      }, 400);
    }
    function update(e) {
      var n = +range.value, best = null;
      plans.forEach(function (p) {
        var fee = +p.dataset.fee, lim = +p.dataset.limit, over = Math.max(0, n - lim);
        var cost = fee + Math.ceil(over / 100) * 2000;
        if (!best || cost <= best.cost) best = { el: p, cost: cost, fee: fee, over: over, lim: lim };
      });
      out.textContent = n.toLocaleString("ru-RU").replace(/\s/g, "\u00a0");
      range.style.setProperty("--p", ((n - range.min) / (range.max - range.min) * 100) + "%");
      plans.forEach(function (p) { p.classList.toggle("is-fit", p === best.el); });
      var name = best.el.querySelector("h3").textContent;
      names.forEach(function (b) { b.textContent = name; });
      if (best.over > 0) {
        var oc = money(Math.ceil(best.over / 100) * 2000);
        whyRu.textContent = "Тариф " + money(best.fee) + " + " + oc + " за " + best.over.toLocaleString("ru-RU").replace(/\s/g, "\u00a0") + " сообщений сверх лимита";
        whyKk.textContent = "Тариф " + money(best.fee) + " + лимиттен тыс " + best.over.toLocaleString("ru-RU").replace(/\s/g, "\u00a0") + " хабарлама үшін " + oc;
      } else {
        whyRu.textContent = "Укладываетесь в лимит тарифа — до " + best.lim.toLocaleString("ru-RU").replace(/\s/g, "\u00a0") + " сообщений";
        whyKk.textContent = "Тариф лимитіне сыясыз — " + best.lim.toLocaleString("ru-RU").replace(/\s/g, "\u00a0") + " хабарламаға дейін";
      }
      if (e) announce(name, best.cost);
      var draw = function () { sums.forEach(function (b) { b.textContent = money(shown.v); }); };
      if (motionOn && window.gsap) gsap.to(shown, { v: best.cost, duration: 0.5, ease: "power2.out", onUpdate: draw, overwrite: true });
      else { shown.v = best.cost; draw(); }
    }
    range.addEventListener("input", update);
    update();
  }

  function faqSetup() {
    $$(".faq details").forEach(function (d) {
      var s = $("summary", d), a = $(".faq-a", d);
      if (!s || !a || s.dataset.ready) return; s.dataset.ready = "1";
      s.addEventListener("click", function (e) {
        if (!motionOn) return;
        e.preventDefault();
        gsap.killTweensOf([a, a.firstElementChild]);
        if (d.open && !d.classList.contains("closing")) {
          d.classList.add("closing");
          gsap.fromTo(a, { height: a.offsetHeight }, { height: 0, duration: 0.3, ease: "power2.in",
            onComplete: function () { d.open = false; d.classList.remove("closing"); gsap.set(a, { clearProps: "height" }); } });
        } else {
          d.classList.remove("closing");
          d.open = true;
          gsap.fromTo(a, { height: 0 }, { height: "auto", duration: 0.45, ease: "power3.out", clearProps: "height" });
          gsap.fromTo(a.firstElementChild, { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: 0.4, delay: 0.06, clearProps: "all" });
        }
      });
    });
  }
})();
