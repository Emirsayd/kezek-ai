/* Kezek AI — интерактивное демо: чат клиента и экран владельца.
   Работает полностью без ИИ: ассистент отвечает по сценарию и прайсу вымышленного бизнеса.
   Язык: переключатель RU | ҚАЗ (assets/site.js, событие kezek:lang). Ассистент отвечает на языке
   переключателя, а если клиент пишет по-казахски — по-казахски (и наоборот). Имя и телефон язык не меняют.
   Состояние чата хранится в sessionStorage (до закрытия вкладки), свой бизнес — в localStorage.
   Движение: GSAP (assets/vendor), только при prefers-reduced-motion: no-preference. */
(function () {
  "use strict";
  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var siteLang = function () { return root.lang === "kk" ? "kk" : "ru"; };
  var G = window.gsap || null;
  var motionOK = false;
  var mqDesk = matchMedia("(min-width: 960px)");
  var STORE = "demo-state-v2";

  var ICON = {
    check: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
    cross: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
    dbl: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 12.5l4 4L15 8"/><path d="M11 16.5l.5.5L20 8"/></svg>',
    tg: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.5 4.5L3.5 11.2l5.6 2.1 2.1 6.2 3.1-4.1 4.6 3.4z"/><path d="M9.1 13.3l11.4-8.8"/></svg>',
    bell: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>'
  };

  // склонение: 1 клиент, 2 клиента, 5 клиентов
  function plural(n, a, b, c) { n = Math.abs(Math.round(n)) % 100; var d = n % 10; if (n > 10 && n < 20) return c; if (d === 1) return a; if (d >= 2 && d <= 4) return b; return c; }

  /* ───────── тексты интерфейса ───────── */
  var UI = {
    ru: {
      online: "онлайн · ИИ-ассистент", typing: "печатает…", ph: "Сообщение", send: "Отправить",
      addBiz: "+ Свой бизнес", sent: "Заявка ушла владельцу", openOwner: "Открыть экран владельца",
      empty: "Пока пусто. Запишитесь в чате как клиент — заявка появится здесь.",
      lead: "Новая заявка", question: "Вопрос клиента", fSvc: "Услуга", fTime: "Время", fName: "Имя", fPhone: "Телефон",
      accept: "Подтвердить", decline: "Отклонить",
      stOk: "Подтверждено — клиент получил ответ", stNo: "Отклонено — клиенту предложено другое время",
      stOk2: "Подтверждено", stNo2: "Отклонено",
      stQ: "Ответите клиенту сами в этом чате", ownerAria: "Экран телефона владельца",
      lost: function (inq, cl) {
        if (cl < 0.5) return "Это около " + num(inq) + " " + plural(inq, "обращения", "обращений", "обращений") + " за месяц (30 дней). При таких данных без ответа уходит меньше одного клиента. Расчёт примерный.";
        var c = Math.round(cl);
        return "Это около " + num(inq) + " " + plural(inq, "обращения", "обращений", "обращений") + " за месяц (30 дней). Из них без ответа уходят около " + num(c) + " " + plural(c, "клиента", "клиентов", "клиентов") + ". Расчёт примерный.";
      },
      live: function (m, c) { return "Вы теряете примерно " + m + " в месяц, это около " + num(c) + " " + plural(c, "клиента", "клиентов", "клиентов") + "."; },
      days: ["сегодня", "завтра", "послезавтра"],
      wd: ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"],
      mon: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
      yes: ["Да, записаться", "Нет, спасибо"], names: ["Айгерим", "Данияр"], phone: "+7 701 555 12 34",
      bizFallback: "Ваш бизнес"
    },
    kk: {
      online: "желіде · ЖИ-ассистент", typing: "жазып жатыр…", ph: "Хабарлама", send: "Жіберу",
      addBiz: "+ Өз бизнесіңіз", sent: "Өтінім бизнес иесіне жіберілді", openOwner: "Бизнес иесінің экранын ашу",
      empty: "Әзірге бос. Чатта клиент ретінде жазылыңыз — өтінім осында пайда болады.",
      lead: "Жаңа өтінім", question: "Клиенттің сұрағы", fSvc: "Қызмет", fTime: "Уақыт", fName: "Аты", fPhone: "Телефон",
      accept: "Растау", decline: "Бас тарту",
      stOk: "Расталды — клиент жауап алды", stNo: "Қабылданбады — клиентке басқа уақыт ұсынылды",
      stOk2: "Расталды", stNo2: "Қабылданбады",
      stQ: "Клиентке осы чатта өзіңіз жауап бересіз", ownerAria: "Бизнес иесінің телефон экраны",
      lost: function (inq, cl) {
        if (cl < 0.5) return "Бұл — айына (30 күн) шамамен " + num(inq) + " өтініш. Мұндай деректермен жауап алмай кететін клиент біреуге де жетпейді. Есеп болжалды.";
        return "Бұл — айына (30 күн) шамамен " + num(inq) + " өтініш. Солардың ішінен шамамен " + num(Math.round(cl)) + " клиент жауап алмай кетеді. Есеп болжалды.";
      },
      live: function (m, c) { return "Айына шамамен " + m + " жоғалтасыз, бұл шамамен " + num(c) + " клиент."; },
      days: ["бүгін", "ертең", "бүрсігүні"],
      wd: ["жексенбі", "дүйсенбі", "сейсенбі", "сәрсенбі", "бейсенбі", "жұма", "сенбі"],
      mon: ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"],
      yes: ["Иә, жазылайын", "Жоқ, рахмет"], names: ["Айгерім", "Данияр"], phone: "+7 701 555 12 34",
      bizFallback: "Сіздің бизнесіңіз"
    }
  };

  /* ───────── вымышленные бизнесы ─────────
     kw — начала слов (совпадение только с начала слова: «будет» не «дет», «машина» не «шин»).
     slots — [день от сегодня, "ЧЧ:ММ"]; closed — выходные дни недели (0 = воскресенье). */
  var BIZ = {
    salon: { tab: { ru: "Салон красоты", kk: "Сұлулық салоны" }, name: "Beauty Room", ava: "BR",
      staff: { ru: "мастер", kk: "шебері" },
      hours: { ru: "Работаем ежедневно с 10:00 до 21:00.", kk: "Күн сайын 10:00-ден 21:00-ге дейін жұмыс істейміз." },
      addr: { ru: "ул. Примерная, 10, 2 этаж", kk: "Примерная көшесі, 10, 2-қабат" },
      services: [
        { ru: "Женская стрижка", kk: "Әйелдер шаш қиюы", p: 8000, who: { ru: "Айгерим", kk: "Айгерім" }, kw: "стриж|подстри|шаш қи|қию|қиғы" },
        { ru: "Окрашивание", kk: "Шаш бояу", p: { from: 15000 }, who: { ru: "Айгерим", kk: "Айгерім" }, kw: "окраш|покрас|бояу|бояй|боят" },
        { ru: "Маникюр", kk: "Маникюр", p: 6000, who: { ru: "Дана", kk: "Дана" }, kw: "маник|ногот|ногт|тырнақ" },
        { ru: "Маникюр + гель-лак", kk: "Маникюр + гель-лак", p: 9000, who: { ru: "Дана", kk: "Дана" }, kw: "маник\\S*.{0,12}(гель|лак|покрыт)|гель-?лак|покрыти|жабын" },
        { ru: "Педикюр", kk: "Педикюр", p: 10000, who: { ru: "Дана", kk: "Дана" }, kw: "педик" },
        { ru: "Брови", kk: "Қас түзеу", p: 4000, who: { ru: "Мадина", kk: "Мадина" }, kw: "бров|қас(?![а-яәғқңөұүһі])|қасты|қасым|қас түз" }
      ],
      slots: [[0, "15:00"], [0, "18:30"], [1, "11:00"], [1, "14:00"], [1, "17:30"]],
      chips: { ru: ["Сколько стоит маникюр?", "Хочу записаться", "Есть парковка?", "Во сколько работаете?"],
               kk: ["Маникюр қанша тұрады?", "Жазылғым келеді", "Тұрақ бар ма?", "Сағат нешеде ашыласыздар?"] } },
    barber: { tab: { ru: "Барбершоп", kk: "Барбершоп" }, name: "Brothers Barber", ava: "BB",
      staff: { ru: "мастер", kk: "шебері" },
      hours: { ru: "Работаем ежедневно с 10:00 до 22:00.", kk: "Күн сайын 10:00-ден 22:00-ге дейін жұмыс істейміз." },
      addr: { ru: "пр. Образцовый, 25", kk: "Образцовый даңғылы, 25" },
      services: [
        { ru: "Мужская стрижка", kk: "Ерлер шаш қиюы", p: 6000, who: { ru: "Ерлан", kk: "Ерлан" }, kw: "стриж|подстри|шаш қи|қию|қиғы" },
        { ru: "Стрижка + борода", kk: "Шаш қию + сақал", p: 9000, who: { ru: "Ерлан", kk: "Ерлан" }, kw: "стриж\\S*.{0,14}бород|бород\\S*.{0,14}стриж|шаш.{0,14}сақал|қию.{0,10}сақал|сақал.{0,10}шаш" },
        { ru: "Оформление бороды", kk: "Сақал түзеу", p: 4000, who: { ru: "Тимур", kk: "Тимур" }, kw: "бород|сақал" },
        { ru: "Детская стрижка", kk: "Балалар шаш қиюы", p: 4500, who: { ru: "Тимур", kk: "Тимур" }, kw: "(дет|ребён|ребен|сын|малыш)\\S*.{0,12}(стриж|подстри)|(стриж|подстри)\\S*.{0,12}(дет|ребён|ребен|сын|малыш)|бала\\S*.{0,12}(шаш|қи)|дет|ребён|ребен|сын|малыш|бала" },
        { ru: "Камуфляж седины", kk: "Ақ шашты бояу", p: 5000, who: { ru: "Ерлан", kk: "Ерлан" }, kw: "седин|камуфл|ақ шаш" }
      ],
      slots: [[0, "19:00"], [0, "20:30"], [1, "12:00"], [1, "16:00"]],
      chips: { ru: ["Сколько стрижка с бородой?", "Хочу записаться", "Стрижёте детей?", "До скольки работаете?"],
               kk: ["Шаш қию мен сақал түзеу қанша тұрады?", "Жазылғым келеді", "Балалардың шашын қиясыздар ма?", "Сағат нешеге дейін жұмыс істейсіздер?"] } },
    dental: { tab: { ru: "Стоматология", kk: "Стоматология" }, name: "Smile Dent", ava: "SD",
      staff: { ru: "врач", kk: "дәрігері" },
      hours: { ru: "Работаем пн–сб с 9:00 до 20:00, в воскресенье выходной.", kk: "Дүйсенбі–сенбі күндері 9:00-ден 20:00-ге дейін жұмыс істейміз, жексенбі — демалыс." },
      addr: { ru: "ул. Тестовая, 3, 1 этаж", kk: "Тестовая көшесі, 3, 1-қабат" },
      closed: [0],
      services: [
        { ru: "Консультация и осмотр", kk: "Кеңес беру және тексеру", p: "free", who: { ru: "Ахметова", kk: "Ахметова" }, kw: "консульт|осмотр|кеңес|тексер|қаратқ" },
        { ru: "Профессиональная чистка", kk: "Кәсіби тіс тазалау", p: 18000, who: { ru: "Ахметова", kk: "Ахметова" }, kw: "чистк|почист|тазала" },
        { ru: "Лечение кариеса", kk: "Тісжегіні емдеу", p: { from: 15000 }, who: { ru: "Сериков", kk: "Сериков" }, kw: "кариес|пломб|лечен|вылеч|тісжегі|емде" },
        { ru: "Отбеливание", kk: "Тіс ағарту", p: 45000, who: { ru: "Сериков", kk: "Сериков" }, kw: "отбел|ағарт" }
      ],
      symptom: { kw: "болит|боль|ноет|опух|ауыр|сыздап|ісіп", svc: 0 },
      slots: [[0, "17:00"], [1, "10:00"], [1, "13:30"], [2, "9:00"]],
      chips: { ru: ["Сколько стоит чистка?", "Хочу на консультацию", "Болит зуб, что делать?", "Работаете в воскресенье?"],
               kk: ["Тіс тазалау қанша тұрады?", "Кеңеске жазылғым келеді", "Тісім ауырып тұр, не істеймін?", "Жексенбіде жұмыс істейсіздер ме?"] } },
    auto: { tab: { ru: "Автосервис", kk: "Автосервис" }, name: "Garage Pro", ava: "GP",
      staff: null,
      hours: { ru: "Работаем ежедневно с 9:00 до 20:00.", kk: "Күн сайын 9:00-ден 20:00-ге дейін жұмыс істейміз." },
      addr: { ru: "ул. Промышленная, 7", kk: "Промышленная көшесі, 7" },
      services: [
        { ru: "Замена масла (работа)", kk: "Май ауыстыру (тек жұмыс)", p: 5000, kw: "масл|май ауыс|майын" },
        { ru: "Диагностика ходовой", kk: "Жүріс бөлігін тексеру", p: 8000, kw: "ходов|подвес|жүріс|аспа" },
        { ru: "Компьютерная диагностика", kk: "Компьютерлік диагностика", p: 7000, kw: "компьют|ошибк|чек(?![а-я])|check|қате" },
        { ru: "Шиномонтаж (4 колеса)", kk: "Шиномонтаж (4 дөңгелек)", p: 12000, kw: "шин|колес|резин|переобу|дөңгелек ауыс|доңғалақ" },
        { ru: "Развал-схождение", kk: "Дөңгелек бұрышын реттеу (развал-схождение)", p: 10000, kw: "развал|схожд|руль|рөл|дөңгелек бұрыш" }
      ],
      symptom: { kw: "стуч|скрип|гремит|гудит|шум|тарсыл|сықыр|дыбыс", svc: 1 },
      slots: [[0, "16:00"], [1, "9:30"], [1, "13:00"], [1, "18:00"]],
      chips: { ru: ["Сколько стоит шиномонтаж?", "Хочу записаться", "Стучит подвеска", "Где вы находитесь?"],
               kk: ["Шиномонтаж қанша тұрады?", "Жазылғым келеді", "Аспа тарсылдап тұр", "Қай жердесіздер?"] } }
  };

  /* ───────── сценарные ответы ───────── */
  function lowFirst(s) { s = String(s); return s.length > 1 && s[1] === s[1].toLowerCase() ? s[0].toLowerCase() + s.slice(1) : s; }
  var T = {
    ru: {
      greet: function (b) { return "Здравствуйте! Я ассистент " + b.name + ". Подскажу цены, свободное время или сразу запишу вас. Можно писать на русском или казахском."; },
      hello: function (b) { return "Здравствуйте! Я ассистент " + b.name + ". Подскажу цены и свободное время или сразу запишу. Что вас интересует?"; },
      list: function (lines) { return "Наши цены:\n" + lines + "\n\nЗаписать вас?"; },
      prices: function (lines) { return "Наши цены:\n" + lines; },
      one: function (s, p, who) { return s + " — " + p + (who ? ", " + who : "") + ". Записать вас?"; },
      oneShort: function (s, p) { return s + " — " + p + "."; },
      symptom: function (s, p) { return "По переписке причину не определить — лучше посмотреть вживую. " + s + " — " + p + ". Записать вас?"; },
      addr: function (a) { return "Наш адрес: " + a + "."; },
      askSvc: "С радостью запишу! На какую услугу?",
      noSvc: function (lines) { return "Такой услуги нет в прайсе. Выберите, пожалуйста, из списка:\n" + lines; },
      askTime: function (s, slots) { return s + " — хорошо. Свободное время:\n" + slots + "\nКогда вам удобно?"; },
      askTimeFree: function (s) { return s + " — хорошо. Напишите удобные день и время, например «завтра в 15:00», — администратор подтвердит."; },
      freeAgain: "Напишите, пожалуйста, день и время, например «завтра в 15:00».",
      pickTime: function (slots) { return "Выберите, пожалуйста, время из списка:\n" + slots; },
      noHit: function (w, slots) { return w + " — свободного окна нет. Есть такое время:\n" + slots; },
      taken: function (t, slots) { return "Извините, " + t + " уже занято. Свободно:\n" + slots; },
      dayList: function (lbl, slots) { return lbl + " свободно:\n" + slots + "\nКакое время удобно?"; },
      noDay: function (lbl, slots) { return lbl + " свободного времени нет. Есть такое время:\n" + slots; },
      dayLbl: function (d, p) { var a = ["На сегодня", "На завтра", "На послезавтра"], pp = { eve: "вечером", morn: "утром", day: "днём" }; return d != null ? a[d] + (p ? " " + pp[p] : "") : ({ eve: "Вечером", morn: "Утром", day: "Днём" })[p]; },
      askName: "Отлично! Как вас зовут?",
      badName: "Напишите, пожалуйста, ваше имя — например, Айгерим.",
      askPhone: function (n) { return "Приятно познакомиться, " + n + "! Оставьте номер телефона для подтверждения."; },
      badPhone: "Кажется, в номере не хватает цифр. Напишите полностью, например +7 701 555 12 34.",
      booked: function (n, s, t) { return "Готово, " + n + "! Заявка у администратора: " + s + ", " + t + ". Как только подтвердят, сразу напишу."; },
      ok: function (s, t, a) { return "Запись подтверждена: " + s + ", " + t + "." + (a ? " Ждём вас по адресу: " + a + "." : " Ждём вас!"); },
      no: function (t, slots) { return "Извините, " + t + " уже заняли. Могу предложить другое время:\n" + slots; },
      noFree: function (t) { return "Извините, " + t + " уже заняли. Свободного времени пока нет — администратор напишет вам здесь."; },
      noLater: function (t, s) { return "Извините, " + t + " уже заняли. Другое время для записи «" + s + "» предложу, как только закончим текущую запись."; },
      rebookNow: function (s, t, slots) { return "Теперь по записи «" + s + "»: " + t + " заняли. Свободно:\n" + slots + "\nКакое время удобно?"; },
      cancel: "Хорошо, запись отменил. Если передумаете — напишите, запишу в любое время.",
      fwd: "Хороший вопрос. Передал его администратору — он ответит вам здесь в рабочее время. А пока могу подсказать цены или записать вас.",
      clarify: "Подскажу цены, свободное время или запишу вас. Что вас интересует?",
      thanks: "Пожалуйста! Если появятся вопросы — пишите.",
      noThanks: "Хорошо! Если появятся вопросы — пишите, отвечу в любое время.",
      again: { service: "На какую услугу записать?", time: "Какое время вам удобно?", name: "Как вас зовут?", phone: "Оставьте номер телефона для подтверждения." },
      free: "бесплатно", from: function (n) { return "от " + n; }, ask: "цену уточним"
    },
    kk: {
      greet: function (b) { return "Сәлеметсіз бе! Мен " + b.name + " ассистентімін. Бағалар мен бос уақытты айтып беремін немесе бірден жазып қоямын. Қазақша да, орысша да жаза беріңіз."; },
      hello: function (b) { return "Сәлеметсіз бе! Мен " + b.name + " ассистентімін. Бағалар мен бос уақытты айтып беремін немесе бірден жазып қоямын. Немен көмектесе аламын?"; },
      list: function (lines) { return "Біздің бағалар:\n" + lines + "\n\nЖазып қояйын ба?"; },
      prices: function (lines) { return "Біздің бағалар:\n" + lines; },
      one: function (s, p, who) { return s + " — " + p + (who ? ", " + who : "") + ". Жазып қояйын ба?"; },
      oneShort: function (s, p) { return s + " — " + p + "."; },
      symptom: function (s, p) { return "Жазысу арқылы себебін анықтау қиын, өзіміз көріп тексергеніміз дұрыс. " + s + " — " + p + ". Жазып қояйын ба?"; },
      addr: function (a) { return "Мекенжайымыз: " + a + "."; },
      askSvc: "Әрине, жазып қоямын! Қандай қызметке?",
      noSvc: function (lines) { return "Мұндай қызмет прайста жоқ. Тізімнен таңдаңызшы:\n" + lines; },
      askTime: function (s, slots) { return "Жақсы, " + lowFirst(s) + ". Бос уақыттар:\n" + slots + "\nСізге қашан ыңғайлы?"; },
      askTimeFree: function (s) { return "Жақсы, " + lowFirst(s) + ". Ыңғайлы күн мен уақытты жазыңыз, мысалы: «ертең 15:00» — әкімші растайды."; },
      freeAgain: "Күн мен уақытты жазыңызшы, мысалы: «ертең 15:00».",
      pickTime: function (slots) { return "Тізімнен уақытты таңдаңызшы:\n" + slots; },
      noHit: function (w, slots) { return w + " — бос уақыт жоқ. Мына уақыттар бос:\n" + slots; },
      taken: function (t, slots) { return "Кешіріңіз, " + t + " бос емес. Мына уақыттар бос:\n" + slots; },
      dayList: function (lbl, slots) { return lbl + " бос уақыттар:\n" + slots + "\nСізге қай уақыт ыңғайлы?"; },
      noDay: function (lbl, slots) { return lbl + " бос уақыт жоқ. Мына уақыттар бос:\n" + slots; },
      dayLbl: function (d, p) { var a = ["Бүгін", "Ертең", "Бүрсігүні"], pp = { eve: "кешке", morn: "таңертең", day: "түсте" }; return d != null ? a[d] + (p ? " " + pp[p] : "") : ({ eve: "Кешке", morn: "Таңертең", day: "Түсте" })[p]; },
      askName: "Керемет! Атыңыз кім?",
      badName: "Атыңызды жазыңызшы, мысалы: Айгерім.",
      askPhone: function (n) { return "Танысқаныма қуаныштымын, " + n + "! Растау үшін телефон нөміріңізді жазыңыз."; },
      badPhone: "Нөмірде цифр жетпейтін сияқты. Толық жазыңызшы, мысалы: +7 701 555 12 34.",
      booked: function (n, s, t) { return "Дайын, " + n + "! Өтінім әкімшіге жіберілді: " + s + ", " + t + ". Расталған бойда бірден хабарлаймын."; },
      ok: function (s, t, a) { return "Жазылуыңыз расталды: " + s + ", " + t + "." + (a ? " Сізді мына мекенжайда күтеміз: " + a + "." : " Сізді күтеміз!"); },
      no: function (t, slots) { return "Кешіріңіз, " + t + " уақытын басқа клиент алып қойды. Басқа уақыт ұсына аламын:\n" + slots; },
      noFree: function (t) { return "Кешіріңіз, " + t + " уақытын басқа клиент алып қойды. Әзірге бос уақыт жоқ — әкімші осы чатта жазады."; },
      noLater: function (t, s) { return "Кешіріңіз, " + t + " уақытын басқа клиент алып қойды. «" + s + "» үшін басқа уақытты қазіргі жазылуды аяқтаған соң ұсынамын."; },
      rebookNow: function (s, t, slots) { return "Енді «" + s + "» жазылуы бойынша: " + t + " уақыты бос емес. Мына уақыттар бос:\n" + slots + "\nСізге қай уақыт ыңғайлы?"; },
      cancel: "Жарайды, жазылуды тоқтаттым. Ойыңыз өзгерсе, жазыңыз — кез келген уақытта жазып қоямын.",
      fwd: "Жақсы сұрақ. Оны әкімшіге жібердім, ол осы чатта жұмыс уақытында жауап береді. Әзірге бағаларды айтып бере аламын немесе жазып қоямын.",
      clarify: "Бағаларды, бос уақытты айтып беремін немесе жазып қоямын. Немен көмектесе аламын?",
      thanks: "Оқасы жоқ! Сұрақ туындаса, жаза беріңіз.",
      noThanks: "Жақсы! Сұрақ туындаса, кез келген уақытта жаза беріңіз.",
      again: { service: "Қандай қызметке жазайын?", time: "Сізге қай уақыт ыңғайлы?", name: "Атыңыз кім?", phone: "Растау үшін телефон нөміріңізді жазыңыз." },
      free: "тегін", from: function (n) { return n + "-ден бастап"; }, ask: "бағасын нақтылаймыз"
    }
  };

  /* ───────── состояние ───────── */
  var SKINS = { wa: "WhatsApp", ig: "Instagram", tg: "Telegram" };
  var CALC = { k1: [0, 500, 9], k2: [1, 20, 3], k3: [0, 100, 20], k4: [0, 1000000, 8000] }; // мин, макс, по умолчанию
  var key = "salon", skin = "wa", custom = null;
  var view = "client", unseen = { client: 0, owner: 0 };
  var chatId = 1, state = null;
  state = newState();

  function newState() { return { id: ++chatId, msgs: [], leads: (state && state.leads) || [], flow: null, queue: [], offer: null, lang: siteLang(), chips: "main" }; }
  var B = function () { return BIZ[key]; };
  var log = $("log"), chipsEl = $("chips"), leadsEl = $("leads"), tabs = $("tabs"), skinsEl = $("skins"), chatEl = $("chat"), cform = $("custom"), qEl = $("q");

  /* ───────── форматирование ───────── */
  function num(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); }
  function price(p, L) {
    if (typeof p === "number") return num(p) + "\u00a0₸";
    if (p === "free") return T[L].free;
    if (p === "ask") return T[L].ask;
    if (p && p.from) return T[L].from(num(p.from) + "\u00a0₸");
    return String(p);
  }
  function tr(v, L) { return v && typeof v === "object" ? (v[L] || v.ru) : v; }
  function svcName(i, L, b) { b = b || B(); return tr(b.services[i], L); }
  function slotText(s, L) { return Array.isArray(s) ? UI[L].days[s[0]] + " " + s[1] : String(s); }
  function priceLines(L) { return B().services.map(function (s) { return "• " + tr(s, L) + ": " + price(s.p, L); }).join("\n"); }
  function svcLines(L) { return B().services.map(function (s) { return "• " + tr(s, L); }).join("\n"); }
  function whoText(s, L, b) { if (!s.who || !b.staff) return ""; return b.staff[L] + (L === "kk" ? " — " : " ") + tr(s.who, L); }
  function nowT() { var d = new Date(); return (d.getHours() < 10 ? "0" : "") + d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes(); }
  // значение из заявки (индекс услуги/слота или свободный текст) → текст на языке L
  function vSvc(v, L, b) { return typeof v === "number" ? svcName(v, L, b) : String(v); }
  function vSlot(v, b, L) { return typeof v === "number" ? slotText(b.slots[v], L) : String(v); }

  /* ───────── разбор текста ───────── */
  var LET = "a-zа-яёәғқңөұүһі";
  // ключевые слова — только с начала слова
  function W(src) { return new RegExp("(?:^|[^" + LET + "])(?:" + src + ")"); }
  function low(t) { return String(t).toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim(); }
  function hasLetters(s) { return new RegExp("[" + LET + "]").test(s); }

  /* язык сообщения клиента. «ы» есть и в казахском, поэтому не признак русского */
  var KK_WORD = W("канша|кашан|сагат|багас|турад|кандай|неше|жазыл|жазып|жазуга|рахмет|рахмат|кайда|жумыс|жарайды|болады|керек|ашылас|жабылас|тарсыл|ауырып|шулай|калай|ертен|бугин|уакыт|кешке|тисим|салем|салам|кайырлы|иа(?![" + LET + "])|ия(?![" + LET + "])|жок(?![" + LET + "])|бар ма|бар ба|qansha|kansha|salem|rahmet|jazyl|zhazyl|bagas|baga(?![" + LET + "])|turady|qashan|kashan|qaida|kaida|erten|bugin");
  var KK_PART = /(^|\s)(ма|ме|ба|бе|па|пе)\s*\?/;
  var RU_WORD = W("здравств|привет|скольк|скока|запиш|запис|хочу|можно|где(?![" + LET + "])|когда|спасибо|стоит|цена|нужн|есть|работает|работаете|подскаж|пожалуйста|сегодня|завтра|утром|вечером|что(?![" + LET + "])|как(?![" + LET + "])|вы(?![" + LET + "])|вас(?![" + LET + "])|мне(?![" + LET + "])|да(?![" + LET + "])|нет(?![" + LET + "])|добрый|доброе|отмен|передумал|стрижк");
  function detect(t) {
    var s = String(t).toLowerCase();
    if (/[әғқңөұүһі]/.test(s)) return "kk";
    if (KK_WORD.test(s) || KK_PART.test(s)) return "kk";
    if (/[эъё]/.test(s) || RU_WORD.test(s)) return "ru";
    return null;
  }

  var RX = {
    cancel: /^(отмен|стоп(?![а-я])|хватит|не надо|не нужно|не хочу|передумал|нет(?![а-я])|жоқ|жок(?![а-я])|керек емес|кажет емес|қажет емес|бас тарт|тоқтат|токтат|болдырма|cancel)/,
    yes: new RegExp("^(?:(?:да|ага|ок|окей|хорошо|давайте|давай|конечно|можно|иә|ия|иа|йә|жарайды|болады|әрине)(?![" + LET + "])|(?:запиш|жазып|жазыл|жазың)\\S*(?: қой\\S*)?)[\\s,.!-]*"),
    no: /^(нет|не надо|не нужно|потом|жоқ|жок|кейін|керек емес|рахмет,? жоқ)(?![a-zа-яёәғқңөұүһі])[\s,.!-]*/,
    booking: W("запис|запиш|свобод|окно|окошк|при[её]м|на консультац|можно (на )?(сегодня|завтра|послезавтра)|есть (ли )?(время|место|окн|свобод)|на (сегодня|завтра|послезавтра)|жазыл|жазып|жазуға|жазуга|бос уақыт|бос уакыт|бос орын|уақыт бар|уакыт бар|қашан бос|кашан бос|бос па|бос ба|zhazyl|jazyl"),
    hours: W("во скольк|до скольк|когда работ|когда открыв|когда закрыв|режим|график|часы работ|сағат неше|сагат неше|қашан жұмыс|кашан жумыс|қашан ашыл|кашан ашыл|ашылас|жабылас|жабыл|нешеге дейін|нешеге дейин|qashan|kashan"),
    work: W("работа|открыт|воскрес|выходн|суббот|жұмыс|жумыс|жексенбі|жексенби|демалыс|сенбі"),
    duration: W("қанша уақыт|канша уакыт|сколько длит|длится|по времени|сколько времени|сколько по времени|долго ли"),
    price: W("скольк|скок|цен|стоим|стоит|прайс|поч[её]м|баға|бағас|багас|қанша|канша|тұрады|турады|неше теңге|теңге|тенге|qansha|kansha|baga|turady"),
    addr: W("адрес|где вы|где наход|наход|доехат|добрат|как найти|мекенжай|қай жер|кай жер|қайда|кайда|қалай бар|калай бар|qaida|kaida"),
    thanks: W("спасибо|благодар|рахмет|рақмет|рахмат|rahmet"),
    hello: /^(привет|здравств|добр(ый|ое|ого)|салем|сәлем|салам|салеметсіз|hello|hi(?![a-z])|ассалау|қайырлы|кайырлы)/
  };
  function isCancel(s) { var w = parseWhen(s); return RX.cancel.test(s) && w.h === null && w.day === null && !w.part; }

  /* ───────── поиск услуги в тексте ─────────
     1) полное название услуги (детская стрижка ≠ мужская); 2) ключевые слова с начала слова; побеждает самое длинное совпадение.
     Для своего бизнеса ключей нет — сравниваем начала слов названия. */
  function findSvc(t, b) {
    var s = low(t), best = -1, score = 0;
    b.services.forEach(function (x, i) {
      var sc = 0;
      [x.ru, x.kk].forEach(function (n) { n = low(n); if (n && s.indexOf(n) >= 0 && n.length + 1 > sc) sc = n.length + 1; });
      if (x.kw) {
        var m = s.match(W(x.kw));
        if (m) { var len = m[0].replace(new RegExp("^[^" + LET + "]"), "").length; if (len > sc) sc = len; }
      } else {
        var words = low(x.ru).split(new RegExp("[^" + LET + "0-9]+")).filter(function (w) { return w.length >= 3; }), got = 0;
        words.forEach(function (w) { var st = w.slice(0, 5); if (W(st.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(s)) got += st.length; });
        if (got > sc) sc = got;
      }
      if (sc > score) { score = sc; best = i; }
    });
    return best;
  }

  /* ───────── время ───────── */
  function hm(str) { var m = String(str).match(/(\d{1,2})[:.](\d{2})/); return m ? [+m[1], +m[2]] : null; }
  function parseWhen(s) {
    s = low(s);
    var day = /послезавтра|бүрсігүні|бурсигуни/.test(s) ? 2 : /завтра|ертең|ертен|erten/.test(s) ? 1 : /сегодня|бүгін|бугин|bugin/.test(s) ? 0 : null;
    var h = null, m = null, x = s.match(/(?:^|[^\d])(\d{1,2})[:.](\d{2})(?!\d)/);
    if (x) { h = +x[1]; m = +x[2]; }
    else {
      x = s.match(/(?:^|[^\d+])(\d{1,2})\s*(?:час|ч(?![а-я])|-?(?:те|де|та|да|ке|ге|ға|қа)(?![а-яәғқңөұүһі]))/) || s.match(/(?:^|\s)(?:в|к|на|сағат|сагат|saghat|at)\s+(\d{1,2})(?![\d:.])/);
      if (x) { h = +x[1]; m = 0; if (h < 9) h += 12; } // «в 3», «сағат 3-те» → 15:00
    }
    if (h !== null && (h > 23 || m > 59)) { h = null; m = null; }
    var part = /вечер|кешке|кешкі/.test(s) ? "eve" : /утр|таңертең|танертен|таңғы/.test(s) ? "morn" : /дн[её]м|в обед|түсте|тусте/.test(s) ? "day" : null;
    return { day: day, h: h, m: m, part: part };
  }
  // данные слота: день, час, минуты (для своего бизнеса — из текста слота, если удаётся)
  function slotInfo(b, i) {
    var x = b.slots[i];
    if (Array.isArray(x)) { var t = hm(x[1]); return { day: x[0], h: t[0], m: t[1] }; }
    var w = parseWhen(x); return { day: w.day, h: w.h, m: w.m };
  }
  // занятые слоты: на них уже есть заявка (ждёт решения, подтверждена или отклонена)
  function takenSet(b, bk) {
    var t = {}; state.leads.forEach(function (l) { if (l.kind === "b" && l.biz === bk && typeof l.slot === "number") t[l.slot] = 1; });
    return t;
  }
  // свободные слоты: не заняты, не в прошлом, не в выходной день
  function avail(b, bk) {
    b = b || B(); bk = bk || key;
    var tk = takenSet(b, bk), now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes(), out = [];
    for (var i = 0; i < b.slots.length; i++) {
      if (tk[i]) continue;
      var si = slotInfo(b, i);
      if (si.day != null && b.closed && b.closed.indexOf((now.getDay() + si.day) % 7) >= 0) continue;
      if (si.day === 0 && si.h != null && si.h * 60 + si.m <= nowMin + 30) continue;
      out.push(i);
    }
    return out;
  }
  function listOf(idx, L, b) { b = b || B(); return idx.map(function (i) { return "• " + slotText(b.slots[i], L); }).join("\n"); }
  function exactSlot(s, b) {
    for (var i = 0; i < b.slots.length; i++) for (var L of ["ru", "kk"]) { var st = low(slotText(b.slots[i], L)); if (s === st || (!Array.isArray(b.slots[i]) && s.indexOf(st) >= 0)) return i; }
    return -1;
  }
  function whenText(w, L) { var d = w.day != null ? UI[L].days[w.day] + " " : ""; return (d + w.h + ":" + (w.m < 10 ? "0" : "") + w.m).replace(/^./, function (c) { return c.toUpperCase(); }); }

  /* ───────── сценарий ───────── */
  // ответ на попутный вопрос (часы, адрес, цены) — во время записи
  function sideAnswer(t, s, L, b) {
    var X = T[L];
    if (RX.hours.test(s) || (RX.work.test(s) && !RX.booking.test(s))) return b.hours ? { text: tr(b.hours, L) } : { text: X.fwd, lead: { kind: "q", q: t } };
    if (RX.addr.test(s)) return b.addr ? { text: X.addr(tr(b.addr, L)) } : { text: X.fwd, lead: { kind: "q", q: t } };
    if (RX.price.test(s)) { var si = findSvc(t, b); if (si < 0 && state.flow && typeof state.flow.svc === "number") si = state.flow.svc; if (si >= 0) { var x = b.services[si]; return { text: X.oneShort(tr(x, L), price(x.p, L)) }; } return { text: X.prices(priceLines(L)) }; }
    return null;
  }
  function withAgain(r, L, step) { return { text: r.text + "\n\n" + T[L].again[step], chips: stepChips(), lead: r.lead }; }
  function stepChips() {
    var f = state.flow; if (!f) return state.offer !== null ? "yes" : "main";
    if (f.step === "service") return "services";
    if (f.step === "time") return f.free ? "none" : "slots";
    return f.step === "name" ? "names" : "phone";
  }
  function cancelFlow(L) { state.flow = null; state.offer = null; return { text: T[L].cancel, chips: "main" }; }

  function ruleReply(t, L) {
    var b = B(), s = low(t), f = state.flow, X = T[L];
    if (f) {
      if (isCancel(s)) return cancelFlow(L);
      if (f.step === "service") return stepService(t, s, L, b);
      if (f.step === "time") return stepTime(t, L);
      if (f.step === "name") return stepName(t, s, L, b);
      if (f.step === "phone") return stepPhone(t, s, L, b);
    }
    var w = parseWhen(s), hasWhen = w.h !== null || w.day !== null, off = null;
    if (state.offer !== null) {
      off = state.offer; state.offer = null;
      var y = s.match(RX.yes), n = s.match(RX.no);
      if (y && !n) { var rest = s.slice(y[0].length), s2 = rest ? findSvc(rest, b) : -1; return startBooking(s2 >= 0 ? s2 : (off === "any" ? -1 : off), L, rest || null); }
      if (n) { var r2 = s.slice(n[0].length); if (!hasLetters(r2) || r2.replace(new RegExp("[^" + LET + "]", "g"), "").length < 3 || RX.thanks.test(r2)) return { text: X.noThanks, chips: "main" }; s = r2; t = r2; w = parseWhen(s); hasWhen = w.h !== null || w.day !== null; }
      else if (hasWhen) return startBooking(off === "any" ? -1 : off, L, t);
    }
    if (!hasLetters(s) && w.h === null) return { text: X.clarify, chips: "main" };
    if (b.symptom && W(b.symptom.kw).test(s)) { state.offer = b.symptom.svc; var sv = b.services[b.symptom.svc]; return { text: X.symptom(tr(sv, L), price(sv.p, L)), chips: "yes" }; }
    var svc = findSvc(t, b);
    var timeAsk = w.h !== null && !RX.hours.test(s) && !RX.work.test(s);
    if (RX.booking.test(s) || timeAsk) return startBooking(svc >= 0 ? svc : (typeof off === "number" ? off : -1), L, hasWhen || w.part ? t : null);
    if (RX.duration.test(s)) return { text: X.fwd, chips: "main", lead: { kind: "q", q: t } };
    if (RX.hours.test(s)) return b.hours ? { text: tr(b.hours, L), chips: "main" } : { text: X.fwd, chips: "main", lead: { kind: "q", q: t } };
    if (svc >= 0) { state.offer = svc; var x = b.services[svc]; return { text: X.one(tr(x, L), price(x.p, L), whoText(x, L, b)), chips: "yes" }; }
    if (RX.price.test(s)) { state.offer = "any"; return { text: X.list(priceLines(L)), chips: "yes" }; }
    if (RX.work.test(s)) return b.hours ? { text: tr(b.hours, L), chips: "main" } : { text: X.fwd, chips: "main", lead: { kind: "q", q: t } };
    if (RX.addr.test(s)) return b.addr ? { text: X.addr(tr(b.addr, L)), chips: "main" } : { text: X.fwd, chips: "main", lead: { kind: "q", q: t } };
    if (RX.thanks.test(s)) return { text: X.thanks, chips: "main" };
    if (RX.hello.test(s)) return { text: X.hello(b), chips: "main" };
    // одиночное «да / нет / ок» вне вопроса ассистента — уточняем, а не пересылаем владельцу
    if ((RX.yes.test(s) && s.match(RX.yes)[0].length >= s.length) || (RX.no.test(s) && s.match(RX.no)[0].length >= s.length)) return { text: X.clarify, chips: "main" };
    return { text: X.fwd, chips: "main", lead: { kind: "q", q: t } };
  }

  function startBooking(svc, L, whenText0) {
    state.offer = null;
    var f = state.flow = { step: "service" };
    if (svc >= 0) { f.svc = svc; f.step = "time"; if (whenText0) return stepTime(whenText0, L, true); return askTimeReply(L); }
    if (whenText0) f.pendTime = whenText0;
    return { text: T[L].askSvc, chips: "services" };
  }
  function askTimeReply(L) {
    var f = state.flow, av = avail();
    if (!av.length) { f.free = true; return { text: T[L].askTimeFree(vSvc(f.svc, L)), chips: "none" }; }
    f.free = false;
    return { text: T[L].askTime(vSvc(f.svc, L), listOf(av, L)), chips: "slots" };
  }
  function stepService(t, s, L, b) {
    var f = state.flow, si = findSvc(t, b);
    if (si >= 0) {
      f.svc = si; f.step = "time";
      if (f.pendTime) { var pt = f.pendTime; delete f.pendTime; return stepTime(pt, L, true); }
      return askTimeReply(L);
    }
    var side = sideAnswer(t, s, L, b);
    if (side) return withAgain(side, L, "service");
    var w = parseWhen(s); if (w.h !== null || w.day !== null || w.part) { f.pendTime = t; return { text: T[L].again.service, chips: "services" }; }
    return { text: T[L].noSvc(svcLines(L)), chips: "services" };
  }
  // шаг «время». first = время пришло вместе с первой фразой («можно сегодня?»)
  function stepTime(t, L, first) {
    var f = state.flow, b = B(), s = low(t), X = T[L], av = avail();
    var svcHead = first ? vSvc(f.svc, L) + (L === "kk" ? "" : " — хорошо. ") : "";
    var pre = function (txt) { return first ? (L === "kk" ? "Жақсы, " + lowFirst(vSvc(f.svc, L)) + ". " : svcHead) + txt : txt; };
    var w = parseWhen(s);
    if (f.free || !av.length) {
      f.free = true;
      if (w.h !== null || w.day !== null) return accept(t.trim().slice(0, 40), L, first);
      var sideF = !first && sideAnswer(t, s, L, b); if (sideF) return withAgain(sideF, L, "time");
      return { text: first ? X.askTimeFree(vSvc(f.svc, L)) : X.freeAgain, chips: "none" };
    }
    var ex = exactSlot(s, b);
    if (ex >= 0) return av.indexOf(ex) >= 0 ? accept(ex, L, first) : { text: pre(X.taken(slotText(b.slots[ex], L), listOf(av, L))), chips: "slots" };
    if (w.h !== null) {
      var match = function (i) { var si = slotInfo(b, i); return si.h === w.h && si.m === w.m && (w.day === null || si.day === w.day); };
      var hits = av.filter(match);
      if (hits.length) return accept(hits[0], L, first);
      var anyHit = b.slots.map(function (x, i) { return i; }).filter(match);
      if (anyHit.length) return { text: pre(X.taken(slotText(b.slots[anyHit[0]], L), listOf(av, L))), chips: "slots" };
      return { text: pre(X.noHit(whenText(w, L), listOf(av, L))), chips: "slots" };
    }
    if (w.day !== null || w.part) {
      var sub = av.filter(function (i) { var si = slotInfo(b, i); if (w.day !== null && si.day !== w.day) return false; if (w.part === "eve" && !(si.h >= 17)) return false; if (w.part === "morn" && !(si.h < 12)) return false; if (w.part === "day" && !(si.h >= 12 && si.h < 17)) return false; return true; });
      var lbl = X.dayLbl(w.day, w.part);
      if (sub.length) return { text: pre(X.dayList(lbl, listOf(sub, L))), chips: "slots" };
      return { text: pre(X.noDay(lbl, listOf(av, L))), chips: "slots" };
    }
    if (first) return askTimeReply(L);
    var side = sideAnswer(t, s, L, b);
    if (side) return withAgain(side, L, "time");
    var si2 = findSvc(t, b);
    if (si2 >= 0 && si2 !== f.svc && !f.rebook) { f.svc = si2; return askTimeReply(L); }
    return { text: X.pickTime(listOf(av, L)), chips: "slots" };
  }
  function accept(slot, L, first) {
    var f = state.flow; f.slot = slot;
    if (f.rebook) { state.flow = null; return booked(f, L); }
    f.step = "name";
    return { text: (first ? vSvc(f.svc, L) + ", " + vSlot(slot, B(), L) + ". " : "") + T[L].askName, chips: "names" };
  }
  function cleanName(t) {
    var n = String(t).trim().replace(/^(меня зовут|мо[её] имя|зовут|я|менің атым|менің есімім|атым|есімім|мен)\s+/i, "").replace(/[.!,;]+$/, "").trim();
    n = n.replace(/\s+(деп атайды|болам|боламын|аталамын)$/i, "");
    return n.charAt(0).toUpperCase() + n.slice(1);
  }
  function stepName(t, s, L, b) {
    var n = cleanName(t), nl = low(n);
    var bad = !hasLetters(nl) || /[?\d@#/\\<>]/.test(n) || n.length < 2 || n.length > 30 || n.split(/\s+/).length > 3 ||
      RX.price.test(nl) || RX.addr.test(nl) || RX.hours.test(nl) || RX.booking.test(nl) || RX.work.test(nl) || RX.hello.test(nl);
    if (bad) {
      var side = sideAnswer(t, s, L, b);
      if (side) return withAgain(side, L, "name");
      return { text: T[L].badName, chips: "names" };
    }
    state.flow.name = n; state.flow.step = "phone";
    return { text: T[L].askPhone(n), chips: "phone" };
  }
  function stepPhone(t, s, L, b) {
    var d = t.replace(/\D/g, "");
    if (d.length < 10 || d.length > 13) {
      if (d.length < 3) { var side = sideAnswer(t, s, L, b); if (side) return withAgain(side, L, "phone"); }
      return { text: T[L].badPhone, chips: "phone" };
    }
    var f = state.flow; f.phone = t.trim().slice(0, 24); state.flow = null; return booked(f, L);
  }
  function booked(f, L) {
    var lead = { kind: "b", svc: f.svc, slot: f.slot, name: f.name, phone: f.phone };
    return { text: T[L].booked(f.name, vSvc(f.svc, L), vSlot(f.slot, B(), L)), chips: "main", lead: lead };
  }
  function chipList(kind, L) {
    var b = B(), U = UI[L];
    if (kind === "none") return [];
    if (kind === "slots") return avail().map(function (i) { return slotText(b.slots[i], L); });
    if (kind === "services") return b.services.map(function (s) { return tr(s, L); });
    if (kind === "names") return U.names;
    if (kind === "phone") return [U.phone];
    if (kind === "yes") return U.yes;
    return tr(b.chips, L);
  }

  /* ───────── отрисовка чата ───────── */
  function nearBottom() { return log.scrollHeight - log.scrollTop - log.clientHeight < 80; }
  function toBottom() { log.scrollTop = log.scrollHeight; $("jump").hidden = true; }
  function bubble(m, animate) {
    var stick = m.role === "user" || !animate || nearBottom(), d;
    if (m.role === "sys") {
      d = el("div", "dm-sys");
      d.innerHTML = '<span class="tick">' + ICON.check + "</span>";
      d.appendChild(el("span", null, UI[siteLang()].sent));
      var btn = el("button", null, UI[siteLang()].openOwner); btn.type = "button";
      btn.addEventListener("click", function () { setView("owner", true); });
      d.appendChild(btn);
    } else {
      d = el("div", "dm-m " + (m.role === "user" ? "dm-u" : "dm-b") + (m.good ? " dm-good" : ""));
      if (m.lang) d.lang = m.lang;
      d.appendChild(el("span", "dm-x", m.text));
      var meta = el("span", "dm-meta"); meta.appendChild(document.createTextNode(m.time));
      if (m.role === "user" && skin !== "ig") meta.insertAdjacentHTML("beforeend", ICON.dbl);
      d.appendChild(meta);
    }
    log.appendChild(d);
    if (animate && motionOK) {
      var me = m.role === "user";
      G.from(d, { opacity: 0, y: 14, scale: 0.94, duration: 0.45, ease: "back.out(1.6)", transformOrigin: me ? "100% 100%" : "0% 100%", clearProps: "transform,opacity" });
    }
    if (stick) toBottom(); else $("jump").hidden = false;
    return d;
  }
  // перерисовка без повторного зачитывания экранным чтецом (смена языка, скина)
  function quiet(fn) {
    log.setAttribute("aria-live", "off"); leadsEl.setAttribute("aria-live", "off");
    fn();
    setTimeout(function () { log.setAttribute("aria-live", "polite"); leadsEl.setAttribute("aria-live", "polite"); }, 300);
  }
  function drawChat() {
    var typingNow = chatEl.classList.contains("is-typing");
    log.innerHTML = "";
    state.msgs.forEach(function (m) { bubble(m, false); });
    if (typingNow) typing(true);
    toBottom();
  }
  function updMore() { chipsEl.classList.toggle("has-more", chipsEl.scrollHeight - chipsEl.scrollTop - chipsEl.clientHeight > 2); }
  function updScroll() { chipsEl.classList.remove("is-scroll"); if (chipsEl.scrollHeight > chipsEl.clientHeight + 1) chipsEl.classList.add("is-scroll"); updMore(); }
  function setChips(kind) {
    state.chips = kind;
    var hadFocus = chipsEl.contains(document.activeElement), stick = nearBottom();
    chipsEl.innerHTML = "";
    chipList(kind, state.lang).forEach(function (t) {
      var b = el("button", null, t); b.type = "button";
      b.addEventListener("mousedown", function (e) { e.preventDefault(); }); // не забираем фокус у поля ввода (клавиатура телефона не закрывается)
      b.addEventListener("click", function () { var kb = document.activeElement === b; send(t); if (kb) focusInput(); });
      chipsEl.appendChild(b);
    });
    chipsEl.scrollTop = 0; updScroll();
    // ряд чипов стал выше — лог стал ниже: держим последнее сообщение на виду
    if (stick) toBottom();
    if (hadFocus) focusInput();
  }
  function focusInput() { try { qEl.focus({ preventScroll: true }); } catch (e) { qEl.focus(); } }
  chipsEl.addEventListener("scroll", updMore, { passive: true });
  window.addEventListener("resize", function () { var st = nearBottom(); updScroll(); if (st) toBottom(); });
  function addMsg(role, text, extra) {
    var m = { role: role, text: text, time: nowT() };
    if (extra) for (var k in extra) m[k] = extra[k];
    state.msgs.push(m); save();
    return bubble(m, true);
  }
  function typing(on) {
    chatEl.classList.toggle("is-typing", on);
    var t = log.querySelector(".dm-typing");
    if (on && !t) {
      var stick = nearBottom();
      t = el("div", "dm-typing"); t.innerHTML = "<i></i><i></i><i></i>"; t.setAttribute("aria-hidden", "true");
      log.appendChild(t); if (stick) log.scrollTop = log.scrollHeight;
      if (motionOK) G.from(t, { opacity: 0, y: 8, duration: 0.25, ease: "power2.out" });
    } else if (!on && t) t.remove();
  }
  $("jump").addEventListener("click", function () { toBottom(); });
  log.addEventListener("scroll", function () { if (nearBottom()) $("jump").hidden = true; }, { passive: true });

  // паузы, которые обрываются при смене разговора (вкладка, «Заново»)
  var waiters = [];
  function wait(ms) { return new Promise(function (r) { var w = { r: r }; w.t = setTimeout(function () { waiters.splice(waiters.indexOf(w), 1); r(); }, ms); waiters.push(w); }); }
  function flushWaits() { var ws = waiters; waiters = []; ws.forEach(function (w) { clearTimeout(w.t); w.r(); }); }

  // все ответы идут по очереди: сообщение, отправленное, пока ассистент печатает, не теряется
  var chain = Promise.resolve();
  function enqueue(fn) { chain = chain.then(fn).catch(function (e) { if (window.console) console.error(e); typing(false); }); return chain; }

  /* ───────── отправка сообщения ───────── */
  function send(text) {
    text = String(text || "").replace(/\s+/g, " ").trim().slice(0, 500); if (!text) return;
    var cid = state.id;
    var personal = state.flow && /name|phone/.test(state.flow.step);
    addMsg("user", text, { lang: personal ? state.lang : (detect(text) || state.lang) });
    chipsEl.innerHTML = ""; updMore(); toBottom();
    enqueue(function () { return handle(text, cid); });
  }
  async function handle(text, cid) {
    if (cid !== state.id) return;
    await wait(350); if (cid !== state.id) return;
    typing(true);
    await wait(650 + Math.min(900, text.length * 12));
    if (cid !== state.id) return;
    // имя и телефон не меняют язык разговора
    var personal = state.flow && /name|phone/.test(state.flow.step);
    var L = personal ? state.lang : (detect(text) || state.lang); state.lang = L;
    var r = ruleReply(text, L);
    typing(false);
    var bEl = addMsg("bot", r.text, { lang: L });
    setChips(r.chips || "main");
    if (r.lead) await addLead(r.lead, bEl);
    if (cid !== state.id) return;
    // отложенный перенос отклонённой записи — после того, как закончили текущую
    if (!state.flow && state.queue.length) {
      var q = state.queue.shift(), av = avail();
      await wait(500); if (cid !== state.id) return;
      if (!av.length) { addMsg("bot", T[L].noFree(vSlot(q.skip, B(), L)), { lang: L }); setChips("main"); }
      else { state.flow = q; addMsg("bot", T[L].rebookNow(vSvc(q.svc, L), vSlot(q.skip, B(), L), listOf(av, L)), { lang: L }); setChips("slots"); }
    }
    save();
  }

  /* ───────── экран владельца ───────── */
  function leadCard(l) {
    var L = siteLang(), U = UI[L], b = BIZ[l.biz] || B();
    var d = el("article", "dm-lead" + (l.st === "ok" ? " is-ok" : l.st === "no" ? " is-no" : ""));
    d.dataset.id = l.id;
    var top = el("div", "dm-lead-top"); top.innerHTML = ICON.tg;
    top.appendChild(el("span", null, "Kezek AI · " + b.name));
    top.appendChild(el("time", null, l.time));
    d.appendChild(top);
    d.appendChild(el("h2", "dm-lead-h", l.kind === "q" ? U.question : U.lead));
    if (l.kind === "q") {
      d.appendChild(el("blockquote", null, "«" + l.q + "»"));
      d.appendChild(el("p", "dm-status dm-status-q", U.stQ));
      return d;
    }
    var dl = el("dl");
    [[U.fSvc, vSvc(l.svc, L, b)], [U.fTime, vSlot(l.slot, b, L)], [U.fName, l.name], [U.fPhone, l.phone]].forEach(function (r) {
      dl.appendChild(el("dt", null, r[0])); dl.appendChild(el("dd", null, r[1]));
    });
    d.appendChild(dl);
    if (l.st) d.appendChild(statusEl(l.st, L, l.told));
    else {
      var a = el("div", "dm-acts");
      [["ok", "dm-ok", ICON.check, U.accept], ["no", "dm-no", ICON.cross, U.decline]].forEach(function (x) {
        var bt = el("button", x[1]); bt.type = "button";
        bt.innerHTML = '<i class="dm-ripple"></i>' + x[2];
        bt.appendChild(el("span", null, x[3]));
        bt.addEventListener("click", function () { decide(l, x[0], d, bt); });
        a.appendChild(bt);
      });
      d.appendChild(a);
    }
    return d;
  }
  function statusEl(st, L, told) {
    var s = el("p", "dm-status");
    s.innerHTML = st === "ok" ? '<span class="tick">' + ICON.check + "</span>" : '<span class="dm-x-ico">' + ICON.cross + "</span>";
    s.appendChild(el("span", null, st === "ok" ? (told ? UI[L].stOk : UI[L].stOk2) : (told ? UI[L].stNo : UI[L].stNo2)));
    return s;
  }
  function renderLeads() {
    tick();
    leadsEl.innerHTML = "";
    if (!state.leads.length) {
      var e = el("div", "dm-empty"); e.innerHTML = ICON.bell; e.appendChild(el("p", null, UI[siteLang()].empty));
      leadsEl.appendChild(e); return;
    }
    state.leads.slice().reverse().forEach(function (l) { leadsEl.appendChild(leadCard(l)); });
  }

  var leadSeq = 0;
  async function addLead(data, fromEl) {
    var l = { id: "l" + Date.now() + (++leadSeq), kind: data.kind, biz: key, chat: state.id, time: nowT(), st: null };
    for (var k in data) l[k] = data[k];
    // старые карточки запоминаем, чтобы плавно сдвинуть их вниз
    leadsEl.scrollTop = 0;
    var before = {}; Array.prototype.forEach.call(leadsEl.children, function (c) { if (c.dataset.id) before[c.dataset.id] = c.getBoundingClientRect().top; });
    state.leads.push(l); save();
    if (l.kind === "b") { var sm = { role: "sys", time: nowT() }; state.msgs.push(sm); bubble(sm, true); }
    renderLeads();
    var card = leadsEl.querySelector('[data-id="' + l.id + '"]');
    if (!mqDesk.matches && view !== "owner") bump("owner");
    if (!motionOK || !card) return;
    var desk = mqDesk.matches;
    Array.prototype.forEach.call(leadsEl.children, function (c) {
      if (before[c.dataset.id] != null) { var dy = before[c.dataset.id] - c.getBoundingClientRect().top; if (dy) G.from(c, { y: dy, duration: 0.55, ease: "power3.out", clearProps: "transform" }); }
    });
    if (desk && fromEl) await flyCard(fromEl, card);
    else if (!desk) { flyDot(fromEl, document.querySelector('.dm-switch [data-view="owner"]')); G.from(card, { opacity: 0, y: -16, duration: 0.45, ease: "back.out(1.4)", clearProps: "opacity,transform" }); }
    else G.from(card, { opacity: 0, y: -16, duration: 0.45, ease: "back.out(1.4)", clearProps: "opacity,transform" });
  }

  // заявка вылетает из чата клиента и ложится карточкой на экран владельца
  function flyCard(fromEl, card) {
    return new Promise(function (done) {
      var a = fromEl.getBoundingClientRect(), t = card.getBoundingClientRect();
      var ghost = card.cloneNode(true); ghost.classList.add("dm-ghost"); ghost.removeAttribute("data-id");
      ghost.setAttribute("aria-hidden", "true"); ghost.querySelectorAll("button").forEach(function (x) { x.tabIndex = -1; });
      ghost.style.width = t.width + "px";
      document.body.appendChild(ghost);
      G.set(card, { opacity: 0 });
      var sx = a.left + a.width * 0.2, sy = a.top + a.height / 2 - t.height * 0.3;
      var pulse = $("pulse");
      var tl = G.timeline({ onComplete: function () { ghost.remove(); G.set(card, { clearProps: "opacity" }); done(); } });
      tl.set(ghost, { x: sx, y: sy, scale: 0.42, autoAlpha: 0, rotation: -6, transformOrigin: "0% 50%" })
        .to(ghost, { autoAlpha: 1, duration: 0.18 }, 0)
        .to(ghost, { x: t.left, duration: 0.95, ease: "power2.inOut" }, 0)
        .to(ghost, { y: t.top, duration: 0.95, ease: "back.out(1.1)" }, 0)
        .to(ghost, { scale: 1, rotation: 0, duration: 0.95, ease: "power3.out" }, 0)
        .fromTo(pulse, { x: 0, autoAlpha: 1 }, { x: pulse.parentNode.offsetWidth - 16, autoAlpha: 0, duration: 0.8, ease: "power2.inOut" }, 0.05);
    });
  }
  function flyDot(fromEl, toEl) {
    if (!fromEl || !toEl) return;
    var a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    var d = el("i", "dm-dot"); document.body.appendChild(d);
    G.timeline({ onComplete: function () { d.remove(); } })
      .set(d, { x: a.left + a.width / 2, y: a.top + a.height / 2, scale: 0.6 })
      .to(d, { x: b.left + b.width * 0.75, duration: 0.7, ease: "power2.inOut" }, 0)
      .to(d, { y: b.top + b.height / 2, duration: 0.7, ease: "power3.in" }, 0)
      .to(d, { scale: 1.4, autoAlpha: 0, duration: 0.25 }, 0.65);
  }
  function bump(which) {
    unseen[which]++;
    var bd = document.querySelector('[data-badge="' + which + '"]');
    bd.hidden = false; bd.textContent = unseen[which];
    if (motionOK) G.fromTo(bd, { scale: 0.4 }, { scale: 1, duration: 0.5, ease: "back.out(3)", delay: 0.55 });
  }

  // владелец нажал «Подтвердить» или «Отклонить»
  async function decide(l, st, card, btn) {
    if (l.st) return;
    var same = l.chat === state.id && l.biz === key;
    l.st = st; l.told = same; save();
    var L = siteLang();
    var acts = card.querySelector(".dm-acts"), status = statusEl(st, L, same);
    status.setAttribute("tabindex", "-1");
    if (motionOK) {
      var rip = btn.querySelector(".dm-ripple");
      await new Promise(function (done) {
        G.timeline({ onComplete: done })
          .to(btn, { scale: 0.94, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.out" }, 0)
          .fromTo(rip, { autoAlpha: 0.85, scale: 0 }, { autoAlpha: 0, scale: 6, duration: 0.55, ease: "power2.out" }, 0)
          .to(acts, { opacity: 0, y: -6, duration: 0.22, ease: "power2.in" }, 0.25);
      });
      var hadFocus = acts.contains(document.activeElement);
      acts.replaceWith(status);
      card.classList.toggle("is-ok", st === "ok"); card.classList.toggle("is-no", st === "no");
      // только opacity: элемент остаётся видимым для фокуса
      G.fromTo(status, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.45, ease: "back.out(2)", clearProps: "opacity,transform" });
      if (st === "ok") G.fromTo(status.querySelector(".tick"), { scale: 0.3, rotation: -30 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(3)" });
      if (hadFocus || document.activeElement === document.body) status.focus({ preventScroll: true });
    } else {
      acts.replaceWith(status);
      card.classList.toggle("is-ok", st === "ok"); card.classList.toggle("is-no", st === "no");
      status.focus({ preventScroll: true });
    }
    // ответ уходит клиенту — только если это тот же разговор
    if (!same) return;
    if (motionOK && mqDesk.matches) {
      var pulse = $("pulse"), w = pulse.parentNode.offsetWidth - 16;
      G.fromTo(pulse, { x: w, autoAlpha: 1 }, { x: 0, autoAlpha: 0, duration: 0.7, ease: "power2.inOut" });
    }
    var cid = l.chat;
    enqueue(async function () {
      if (cid !== state.id) return;
      await wait(500); if (cid !== state.id) return;
      typing(true); await wait(900);
      if (cid !== state.id) return;
      typing(false);
      var CL = state.lang, b = BIZ[l.biz];
      if (st === "ok") {
        addMsg("bot", T[CL].ok(vSvc(l.svc, CL, b), vSlot(l.slot, b, CL), tr(b.addr, CL)), { lang: CL, good: true });
      } else {
        var av = avail(b, l.biz), rb = { step: "time", svc: l.svc, name: l.name, phone: l.phone, rebook: true, skip: l.slot };
        if (!av.length) addMsg("bot", T[CL].noFree(vSlot(l.slot, b, CL)), { lang: CL });
        else if (state.flow) { state.queue.push(rb); addMsg("bot", T[CL].noLater(vSlot(l.slot, b, CL), vSvc(l.svc, CL, b)), { lang: CL }); }
        else { addMsg("bot", T[CL].no(vSlot(l.slot, b, CL), listOf(av, CL, b)), { lang: CL }); state.offer = null; state.flow = rb; }
      }
      // текущая запись продолжается: чипы её шага, а не главные
      setChips(stepChips());
      if (!mqDesk.matches && view !== "client") bump("client");
      save();
    });
  }

  /* ───────── вид на телефоне: клиент / владелец ───────── */
  function setView(v, moveFocus) {
    view = v;
    $("stage").dataset.view = v;
    document.querySelectorAll(".dm-switch button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.view === v ? "true" : "false"); });
    unseen[v] = 0; var bd = document.querySelector('[data-badge="' + v + '"]'); bd.hidden = true;
    if (!mqDesk.matches) {
      var p = document.querySelector(v === "owner" ? ".dm-panel-owner" : ".dm-panel-client");
      if (motionOK) G.from(p, { opacity: 0, x: v === "owner" ? 24 : -24, duration: 0.35, ease: "power3.out", clearProps: "opacity,transform" });
      var sw = document.querySelector(".dm-switch"), r = sw.getBoundingClientRect();
      if (r.top < 60 || r.top > innerHeight * 0.5) window.scrollTo({ top: scrollY + r.top - 80, behavior: motionOK ? "smooth" : "auto" });
      if (v === "client") toBottom();
    }
    if (moveFocus && v === "owner") {
      var target = leadsEl.querySelector(".dm-acts button") || leadsEl;
      target.focus({ preventScroll: true });
    }
  }
  document.querySelectorAll(".dm-switch button").forEach(function (b) { b.addEventListener("click", function () { setView(b.dataset.view); }); });

  /* ───────── шапка чата, вкладки, скины ───────── */
  function drawHead() {
    var b = B(), L = siteLang();
    $("bname").textContent = tr(b.name, L); $("ava").textContent = b.ava;
    $("st-on").textContent = UI[L].online; $("st-typing").textContent = UI[L].typing;
    qEl.placeholder = UI[L].ph; qEl.setAttribute("aria-label", UI[L].ph); $("send").setAttribute("aria-label", UI[L].send);
    $("owner").setAttribute("aria-label", UI[L].ownerAria);
    chatEl.dataset.skin = skin;
  }
  function makeTabs() {
    var L = siteLang();
    tabs.innerHTML = "";
    Object.keys(BIZ).forEach(function (k) {
      var t = el("button", null, tr(BIZ[k].tab, L)); t.type = "button"; t.dataset.k = k;
      t.setAttribute("aria-pressed", k === key ? "true" : "false");
      t.addEventListener("click", function () { closeForm(); switchTo(k); });
      tabs.appendChild(t);
    });
    var c = el("button", "dm-add", UI[L].addBiz); c.type = "button"; c.id = "addbiz";
    c.setAttribute("aria-expanded", cform.hidden ? "false" : "true"); c.setAttribute("aria-controls", "custom");
    c.addEventListener("click", function () {
      if (!cform.hidden) { closeForm(); return; }
      cform.hidden = false; markAdd(); $("c_del").hidden = !custom;
      if (motionOK) G.from(cform, { opacity: 0, y: -8, duration: 0.35, ease: "power3.out", clearProps: "opacity,transform" });
      $("c_name").focus();
    });
    tabs.appendChild(c);
  }
  function markAdd() { var a = $("addbiz"); if (a) a.setAttribute("aria-expanded", cform.hidden ? "false" : "true"); }
  function closeForm(focusBack) { if (cform.hidden) return; cform.hidden = true; markAdd(); if (focusBack && $("addbiz")) $("addbiz").focus(); }
  function makeSkins() {
    skinsEl.innerHTML = "";
    Object.keys(SKINS).forEach(function (k) {
      var t = el("button", null, SKINS[k]); t.type = "button"; t.dataset.s = k;
      t.setAttribute("aria-pressed", k === skin ? "true" : "false");
      t.addEventListener("click", function () {
        skin = k; save();
        skinsEl.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x.dataset.s === skin ? "true" : "false"); });
        drawHead(); quiet(drawChat);
        if (motionOK) G.fromTo(chatEl.querySelector(".dm-head"), { opacity: 0.4 }, { opacity: 1, duration: 0.35, clearProps: "opacity" });
      });
      skinsEl.appendChild(t);
    });
  }
  function greet() {
    state.msgs = [{ role: "bot", text: T[state.lang].greet(B()), time: nowT(), lang: state.lang, greet: true }];
  }
  function switchTo(k) {
    flushWaits(); typing(false);
    key = k; state = newState(); state.lang = siteLang(); greet();
    tabs.querySelectorAll("button[data-k]").forEach(function (t) { t.setAttribute("aria-pressed", t.dataset.k === key ? "true" : "false"); });
    drawHead(); drawChat(); setChips("main"); save();
    if (motionOK) G.from(log.firstChild, { opacity: 0, y: 12, duration: 0.4, ease: "back.out(1.6)", clearProps: "opacity,transform" });
  }

  /* ───────── свой бизнес ───────── */
  function parseService(l) {
    var m = l.match(/^(.*\S)\s*[—–:]\s*(.+)$/) || l.match(/^(.+?)\s+-\s+(.+)$/) || l.match(/^(.*[^\d\s].*?)\s+((?:от\s+)?\d[\d\s]*(?:₸|тг|тенге|теңге)?)$/i);
    var name = (m ? m[1] : l).replace(/[\s—–:-]+$/, "").trim(), p = m ? m[2].trim() : "";
    if (!hasLetters(low(name))) return null;
    var from = /^(от|from)\s+/i.test(p) || /-?ден бастап$|-?тан бастап$/i.test(p);
    var clean = p.replace(/^(от|from)\s+/i, "").replace(/(-?ден|-?тан|-?нан|-?нен)?\s*бастап$/i, "").replace(/₸|тг\.?|тенге|теңге/gi, "").trim(), n = Number(clean.replace(/\s/g, ""));
    var val = /^\d[\d\s]*$/.test(clean) && n ? (from ? { from: n } : n) : (p || "ask");
    return { ru: name, kk: name, p: val };
  }
  function buildCustom(c) {
    var services = c.srv.split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(parseService).filter(Boolean).slice(0, 15);
    var name = c.name.trim(), h = c.hours.trim().replace(/[.\s]+$/, ""), a = c.addr.trim().replace(/[.\s]+$/, "");
    var slots = c.slots.split(/[,;\n]/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 8);
    var s0 = services[0] || { ru: "услуга", kk: "қызмет" };
    var nm = name ? { ru: name, kk: name } : { ru: UI.ru.bizFallback, kk: UI.kk.bizFallback };
    return { tab: nm, name: name || UI[siteLang()].bizFallback, ava: (name || "AI").replace(/[^A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі0-9]/g, "").slice(0, 2).toUpperCase() || "AI",
      staff: null,
      hours: h ? { ru: "Мы работаем: " + h + ".", kk: "Жұмыс уақытымыз: " + h + "." } : null,
      addr: a ? { ru: a, kk: a } : null,
      services: services,
      slots: slots,
      chips: { ru: ["Сколько стоит " + lowFirst(s0.ru) + "?", "Хочу записаться", "Во сколько работаете?", "Где вы находитесь?"],
               kk: [s0.kk + " қанша тұрады?", "Жазылғым келеді", "Сағат нешеде ашыласыздар?", "Қай жердесіздер?"] } };
  }
  function applyCustom(c) {
    custom = c; BIZ.custom = buildCustom(c); makeTabs();
    try { localStorage.setItem("demo-custom", JSON.stringify(c)); } catch (e) {}
  }
  function fieldErr(id, bad) { var i = $(id), e = $(id + "_e"); if (bad) i.setAttribute("aria-invalid", "true"); else i.removeAttribute("aria-invalid"); if (e) e.hidden = !bad; return bad; }
  cform.addEventListener("submit", function (e) {
    e.preventDefault();
    var c = { name: $("c_name").value, hours: $("c_hours").value, addr: $("c_addr").value, srv: $("c_srv").value, slots: $("c_slots").value };
    var badName = fieldErr("c_name", !c.name.trim());
    var badSrv = fieldErr("c_srv", !c.srv.split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(parseService).filter(Boolean).length);
    if (badName || badSrv) { $(badName ? "c_name" : "c_srv").focus(); return; }
    applyCustom(c);
    cform.hidden = true; markAdd(); switchTo("custom");
    setView("client");
    chatEl.scrollIntoView({ behavior: motionOK ? "smooth" : "auto", block: "center" });
    focusInput();
  });
  ["c_name", "c_srv"].forEach(function (id) { $(id).addEventListener("input", function () { if ($(id).getAttribute("aria-invalid")) fieldErr(id, false); }); });
  $("c_close").addEventListener("click", function () { closeForm(true); });
  cform.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); closeForm(true); } });
  $("c_del").addEventListener("click", function () {
    try { localStorage.removeItem("demo-custom"); } catch (e) {}
    custom = null; delete BIZ.custom;
    state.leads = state.leads.filter(function (l) { return l.biz !== "custom"; });
    fillForm({ name: "", hours: "", addr: "", srv: "", slots: "" });
    cform.hidden = true; makeTabs(); renderLeads();
    if (key === "custom") switchTo("salon");
    $("addbiz").focus();
  });
  function fillForm(c) { if (!c) return; $("c_name").value = c.name || ""; $("c_hours").value = c.hours || ""; $("c_addr").value = c.addr || ""; $("c_srv").value = c.srv || ""; $("c_slots").value = c.slots || ""; }
  function placeholders() { var L = siteLang(); document.querySelectorAll("[data-ph-ru]").forEach(function (i) { i.placeholder = i.getAttribute("data-ph-" + L); }); }

  /* ───────── часы на экране владельца ───────── */
  function tick() {
    var d = new Date(), U = UI[siteLang()];
    $("clock").textContent = nowT();
    $("day").textContent = siteLang() === "kk" ? d.getDate() + " " + U.mon[d.getMonth()] + ", " + U.wd[d.getDay()] : U.wd[d.getDay()] + ", " + d.getDate() + " " + U.mon[d.getMonth()];
  }

  /* ───────── калькулятор потерь ─────────
     сообщения в день ÷ сообщений на обращение = обращения в день; × 30 дней = обращения в месяц;
     × доля ушедших без ответа = потерянные клиенты; × средний чек = деньги. */
  var shown = { v: 0 }, liveT = null;
  function calcVal(id, fix) {
    var r = CALC[id], i = $(id), raw = i.value.trim(), n = Number(raw);
    var bad = raw === "" || !isFinite(n) || n < r[0] || n > r[1];
    var v = raw === "" || !isFinite(n) ? r[0] : Math.min(r[1], Math.max(r[0], n));
    if (id !== "k4") v = Math.round(v);
    // число за пределами — сразу ограничиваем в поле; пустое поле исправляем, когда пользователь уйдёт из него
    if (raw !== "" && isFinite(n) && (n > r[1] || n < r[0])) i.value = String(v);
    if (fix && (bad || String(v) !== raw)) { i.value = String(v); bad = false; }
    if (bad) i.setAttribute("aria-invalid", "true"); else i.removeAttribute("aria-invalid");
    $(id + "e").hidden = !bad;
    return v;
  }
  function calcDraw(fix) {
    var k1 = calcVal("k1", fix), k2 = calcVal("k2", fix), k3 = calcVal("k3", fix), k4 = calcVal("k4", fix);
    var inq = k1 / k2 * 30, lost = inq * k3 / 100, money = Math.round(lost * k4), L = siteLang();
    $("kres2").textContent = UI[L].lost(Math.round(inq), lost);
    var draw = function () { $("kres").textContent = num(shown.v) + "\u00a0₸"; };
    if (motionOK) G.to(shown, { v: money, duration: 0.5, ease: "power2.out", onUpdate: draw, overwrite: true });
    else { shown.v = money; draw(); }
    // экранному чтецу — только итог, после паузы во вводе
    clearTimeout(liveT);
    liveT = setTimeout(function () { $("klive").textContent = UI[siteLang()].live(num(money) + "\u00a0₸", Math.round(lost)); }, 800);
  }
  ["k1", "k2", "k3", "k4"].forEach(function (id) {
    $(id).addEventListener("input", function () { calcDraw(false); save(); });
    $(id).addEventListener("change", function () { calcDraw(true); save(); });
  });

  /* ───────── ввод ───────── */
  $("send").addEventListener("mousedown", function (e) { e.preventDefault(); }); // фокус остаётся в поле — клавиатура не закрывается
  $("f").addEventListener("submit", function (e) {
    e.preventDefault(); var v = qEl.value; if (!v.trim()) { qEl.value = ""; return; }
    qEl.value = ""; send(v);
    if (document.activeElement !== qEl) focusInput();
  });
  $("reset").addEventListener("click", function () {
    flushWaits(); typing(false);
    state.leads = []; state = newState(); state.lang = siteLang(); greet();
    unseen = { client: 0, owner: 0 }; document.querySelectorAll(".dm-badge").forEach(function (b) { b.hidden = true; });
    drawChat(); setChips("main"); renderLeads(); save();
  });

  /* ───────── смена языка сайта ───────── */
  function onLang() {
    var L = siteLang();
    state.lang = L;
    if (state.msgs.length === 1 && state.msgs[0].greet) greet();
    if (BIZ.custom && custom && !custom.name.trim()) BIZ.custom.name = UI[L].bizFallback;
    makeTabs(); drawHead(); quiet(function () { drawChat(); renderLeads(); }); tick(); placeholders();
    setChips(stepChips() === "main" ? (state.chips || "main") : stepChips());
    calcDraw(false);
  }
  document.addEventListener("kezek:lang", onLang);

  /* ───────── сохранение: до закрытия вкладки ───────── */
  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify({ v: 2, key: key, skin: skin, state: state, calc: { k1: $("k1").value, k2: $("k2").value, k3: $("k3").value, k4: $("k4").value } })); } catch (e) {}
  }

  /* ───────── запуск ───────── */
  function start() {
    var c = null, d = null;
    try { c = JSON.parse(localStorage.getItem("demo-custom") || "null"); } catch (e) {}
    if (c && typeof c.srv === "string" && typeof c.name === "string" && c.name.trim()) { applyCustom(c); fillForm(c); if (!BIZ.custom.services.length) { delete BIZ.custom; custom = null; } }
    try { d = JSON.parse(sessionStorage.getItem(STORE) || "null"); } catch (e) {}
    if (d && d.v === 2) {
      if (SKINS[d.skin]) skin = d.skin;
      if (d.calc) ["k1", "k2", "k3", "k4"].forEach(function (k) { if (d.calc[k] != null && d.calc[k] !== "") $(k).value = d.calc[k]; });
      if (d.state && Array.isArray(d.state.msgs) && Array.isArray(d.state.leads) && BIZ[d.key]) {
        key = d.key; state = d.state; state.queue = state.queue || []; chatId = Math.max(chatId, state.id || 1);
        state.leads = state.leads.filter(function (l) { return BIZ[l.biz]; });
      }
    }
    if (!state.msgs.length) greet();
    makeTabs(); makeSkins(); drawHead(); drawChat(); renderLeads(); placeholders(); tick();
    setChips(state.flow || state.offer !== null ? stepChips() : (state.chips || "main"));
    calcDraw(false);
    setInterval(tick, 20000);
    // перезагрузка посреди ответа: последнее сообщение клиента ещё без ответа — отвечаем
    var last = state.msgs[state.msgs.length - 1];
    if (last && last.role === "user") { var cid = state.id; enqueue(function () { return handle(last.text, cid); }); }
  }
  start();

  // движение: только если пользователь не просил его уменьшить
  if (G) {
    var mm = G.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", function () {
      motionOK = true;
      intro();
      return function () { motionOK = false; };
    });
  }
  function intro() {
    if (!root.classList.contains("dm-pre")) return;
    // заголовок h1 виден сразу (быстрая первая отрисовка), появляется остальное
    var tl = G.timeline({ defaults: { ease: "expo.out" } });
    tl.from(".dm-how li", { autoAlpha: 0, y: 14, duration: 0.8, stagger: 0.08 }, 0.1)
      .from(".dm-controls", { autoAlpha: 0, y: 14, duration: 0.8 }, 0.2)
      .from(".dm-panel", { autoAlpha: 0, y: 34, duration: 1, stagger: 0.12, clearProps: "opacity,visibility,transform" }, 0.25)
      .from(".dm-wire", { autoAlpha: 0, duration: 0.6 }, 0.7)
      .from(log.firstChild, { opacity: 0, y: 12, scale: 0.95, duration: 0.5, ease: "back.out(1.6)", transformOrigin: "0% 100%", clearProps: "opacity,transform" }, 0.85);
    root.classList.remove("dm-pre");
  }

  if (!G || !motionOK) root.classList.remove("dm-pre");
})();
