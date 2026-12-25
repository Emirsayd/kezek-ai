/* Kezek AI — интерактивное демо: чат клиента и экран владельца.
   Работает полностью без ИИ (сценарий по прайсу). Если страница открыта там, где есть window.claude,
   свободные вопросы может отвечать модель — это необязательно.
   Язык: переключатель RU | ҚАЗ (assets/site.js, событие kezek:lang). Ассистент отвечает на языке
   переключателя, а если клиент пишет по-казахски — по-казахски.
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

  var ICON = {
    check: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
    cross: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
    dbl: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 12.5l4 4L15 8"/><path d="M11 16.5l.5.5L20 8"/></svg>',
    tg: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.5 4.5L3.5 11.2l5.6 2.1 2.1 6.2 3.1-4.1 4.6 3.4z"/><path d="M9.1 13.3l11.4-8.8"/></svg>',
    bell: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>'
  };

  /* ───────── тексты интерфейса ───────── */
  var UI = {
    ru: {
      online: "онлайн · ИИ-ассистент", typing: "печатает…", ph: "Сообщение", send: "Отправить",
      addBiz: "+ Свой бизнес", sent: "Заявка ушла владельцу", openOwner: "Открыть экран владельца",
      empty: "Пока пусто. Запишитесь в чате как клиент — заявка появится здесь.",
      lead: "Новая заявка", question: "Вопрос клиента", fSvc: "Услуга", fTime: "Время", fName: "Имя", fPhone: "Телефон",
      accept: "Принять", decline: "Отклонить",
      stOk: "Подтверждено — клиент получил ответ", stNo: "Отклонено — клиенту предложено другое время",
      stQ: "Ответите клиенту сами в этом чате", ownerAria: "Экран телефона владельца",
      lost: function (n) { return "Это около " + n + " клиентов в месяц, которые написали и не дождались ответа. Расчёт примерный."; },
      days: ["сегодня", "завтра", "послезавтра"],
      wd: ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"],
      mon: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
      yes: ["Да, записаться", "Нет, спасибо"], names: ["Айгерим", "Данияр"], phone: "+7 701 555 12 34"
    },
    kk: {
      online: "желіде · ЖИ-ассистент", typing: "жазып жатыр…", ph: "Хабарлама", send: "Жіберу",
      addBiz: "+ Өз бизнесіңіз", sent: "Өтінім бизнес иесіне кетті", openOwner: "Бизнес иесінің экранын ашу",
      empty: "Әзірге бос. Чатта клиент ретінде жазылыңыз — өтінім осында пайда болады.",
      lead: "Жаңа өтінім", question: "Клиенттің сұрағы", fSvc: "Қызмет", fTime: "Уақыты", fName: "Аты", fPhone: "Телефон",
      accept: "Қабылдау", decline: "Бас тарту",
      stOk: "Расталды — клиент жауап алды", stNo: "Қабылданбады — клиентке басқа уақыт ұсынылды",
      stQ: "Клиентке осы чатта өзіңіз жауап бересіз", ownerAria: "Бизнес иесінің телефон экраны",
      lost: function (n) { return "Бұл — айына жазып, жауап күтпей кеткен шамамен " + n + " клиент. Есеп шамамен алынған."; },
      days: ["бүгін", "ертең", "бүрсігүні"],
      wd: ["жексенбі", "дүйсенбі", "сейсенбі", "сәрсенбі", "бейсенбі", "жұма", "сенбі"],
      mon: ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"],
      yes: ["Иә, жазылам", "Жоқ, рахмет"], names: ["Айгерім", "Данияр"], phone: "+7 701 555 12 34"
    }
  };

  /* ───────── вымышленные бизнесы ───────── */
  var BIZ = {
    salon: { tab: { ru: "Салон красоты", kk: "Сұлулық салоны" }, name: "Beauty Room", ava: "BR",
      staff: { ru: "мастер", kk: "шебер" },
      hours: { ru: "Работаем ежедневно с 10:00 до 21:00.", kk: "Күн сайын 10:00-ден 21:00-ге дейін жұмыс істейміз." },
      addr: { ru: "ул. Примерная, 10, 2 этаж", kk: "Примерная көшесі, 10, 2-қабат" },
      services: [
        { ru: "Женская стрижка", kk: "Әйелдер шаш қиюы", p: 8000, who: { ru: "Айгерим", kk: "Айгерім" }, kw: /стриж|подстри|шаш қи|қию|қиғы/ },
        { ru: "Окрашивание", kk: "Шаш бояу", p: { from: 15000 }, who: { ru: "Айгерим", kk: "Айгерім" }, kw: /окраш|покрас|бояу|бояй|боят|бояу/ },
        { ru: "Маникюр", kk: "Маникюр", p: 6000, who: { ru: "Дана", kk: "Дана" }, kw: /маникюр|ноготь|ногти|тырнақ/ },
        { ru: "Маникюр + гель-лак", kk: "Маникюр + гель-лак", p: 9000, who: { ru: "Дана", kk: "Дана" }, kw: /маникюр.{0,12}(гель|лак|покрыт)|гель-?лак|покрыти|жабын/ },
        { ru: "Педикюр", kk: "Педикюр", p: 10000, who: { ru: "Дана", kk: "Дана" }, kw: /педикюр/ },
        { ru: "Брови", kk: "Қас түзеу", p: 4000, who: { ru: "Мадина", kk: "Мадина" }, kw: /бров|қас/ }
      ],
      slots: [[0, "15:00"], [0, "18:30"], [1, "11:00"], [1, "14:00"], [1, "17:30"]],
      chips: { ru: ["Сколько стоит маникюр?", "Хочу записаться", "Есть парковка?", "Во сколько работаете?"],
               kk: ["Маникюр қанша тұрады?", "Жазылғым келеді", "Тұрақ бар ма?", "Сағат нешеде ашыласыздар?"] } },
    barber: { tab: { ru: "Барбершоп", kk: "Барбершоп" }, name: "Brothers Barber", ava: "BB",
      staff: { ru: "мастер", kk: "шебер" },
      hours: { ru: "Работаем ежедневно с 10:00 до 22:00.", kk: "Күн сайын 10:00-ден 22:00-ге дейін жұмыс істейміз." },
      addr: { ru: "пр. Образцовый, 25", kk: "Образцовый даңғылы, 25" },
      services: [
        { ru: "Мужская стрижка", kk: "Ерлер шаш қиюы", p: 6000, who: { ru: "Ерлан", kk: "Ерлан" }, kw: /стриж|подстри|шаш қи|қию|қиғы/ },
        { ru: "Стрижка + борода", kk: "Шаш қию + сақал", p: 9000, who: { ru: "Ерлан", kk: "Ерлан" }, kw: /стриж.{0,14}бород|бород.{0,14}стриж|шаш.{0,14}сақал|қию.{0,10}сақал|сақал.{0,10}шаш/ },
        { ru: "Оформление бороды", kk: "Сақал түзеу", p: 4000, who: { ru: "Тимур", kk: "Тимур" }, kw: /бород|сақал/ },
        { ru: "Детская стрижка", kk: "Балалар шаш қиюы", p: 4500, who: { ru: "Тимур", kk: "Тимур" }, kw: /дет|ребён|ребен|сын|бала/ },
        { ru: "Камуфляж седины", kk: "Ақ шашты бояу", p: 5000, who: { ru: "Ерлан", kk: "Ерлан" }, kw: /седин|камуфл|ақ шаш/ }
      ],
      slots: [[0, "19:00"], [0, "20:30"], [1, "12:00"], [1, "16:00"]],
      chips: { ru: ["Сколько стрижка с бородой?", "Хочу записаться", "Стрижёте детей?", "До скольки работаете?"],
               kk: ["Шаш қию мен сақал қанша?", "Жазылғым келеді", "Балаларды қиясыздар ма?", "Сағат нешеге дейін жұмыс істейсіздер?"] } },
    dental: { tab: { ru: "Стоматология", kk: "Стоматология" }, name: "Smile Dent", ava: "SD",
      staff: { ru: "врач", kk: "дәрігер" },
      hours: { ru: "Работаем пн–сб с 9:00 до 20:00, в воскресенье выходной.", kk: "Дүйсенбі–сенбі күндері 9:00-ден 20:00-ге дейін жұмыс істейміз, жексенбі — демалыс." },
      addr: { ru: "ул. Тестовая, 3, 1 этаж", kk: "Тестовая көшесі, 3, 1-қабат" },
      services: [
        { ru: "Консультация и осмотр", kk: "Кеңес және тексеру", p: "free", who: { ru: "Ахметова", kk: "Ахметова" }, kw: /консульт|осмотр|кеңес|тексер|қаратқ/ },
        { ru: "Профессиональная чистка", kk: "Кәсіби тіс тазалау", p: 18000, who: { ru: "Ахметова", kk: "Ахметова" }, kw: /чистк|почист|тазала/ },
        { ru: "Лечение кариеса", kk: "Тісжегіні емдеу", p: { from: 15000 }, who: { ru: "Сериков", kk: "Сериков" }, kw: /кариес|пломб|лечен|тісжегі|емде/ },
        { ru: "Отбеливание", kk: "Тіс ағарту", p: 45000, who: { ru: "Сериков", kk: "Сериков" }, kw: /отбел|ағарт/ }
      ],
      symptom: { kw: /болит|боль|ноет|опух|ауыр|сыздап|ісіп/, svc: 0 },
      slots: [[0, "17:00"], [1, "10:00"], [1, "13:30"], [2, "9:00"]],
      chips: { ru: ["Сколько стоит чистка?", "Хочу на консультацию", "Болит зуб, что делать?", "Работаете в воскресенье?"],
               kk: ["Тіс тазалау қанша тұрады?", "Кеңеске жазылғым келеді", "Тісім ауырып тұр, не істеймін?", "Жексенбіде жұмыс істейсіздер ме?"] } },
    auto: { tab: { ru: "Автосервис", kk: "Автосервис" }, name: "Garage Pro", ava: "GP",
      staff: null,
      hours: { ru: "Работаем ежедневно с 9:00 до 20:00.", kk: "Күн сайын 9:00-ден 20:00-ге дейін жұмыс істейміз." },
      addr: { ru: "ул. Промышленная, 7", kk: "Промышленная көшесі, 7" },
      services: [
        { ru: "Замена масла (работа)", kk: "Май ауыстыру (жұмысы)", p: 5000, kw: /масл|май ауыс|майын/ },
        { ru: "Диагностика ходовой", kk: "Жүріс бөлігін тексеру", p: 8000, kw: /ходов|подвес|жүріс|аспа/ },
        { ru: "Компьютерная диагностика", kk: "Компьютерлік диагностика", p: 7000, kw: /компьют|ошибк|чек|қате/ },
        { ru: "Шиномонтаж (4 колеса)", kk: "Шиномонтаж (4 дөңгелек)", p: 12000, kw: /шин|колес|резин|переобу|дөңгелек ауыс|доңғалақ/ },
        { ru: "Развал-схождение", kk: "Развал-схождение", p: 10000, kw: /развал|схожд|руль|рөл/ }
      ],
      symptom: { kw: /стуч|скрип|гремит|гудит|шум|тарсыл|сықыр|дыбыс/, svc: 1 },
      slots: [[0, "16:00"], [1, "9:30"], [1, "13:00"], [1, "18:00"]],
      chips: { ru: ["Сколько стоит шиномонтаж?", "Хочу записаться", "Стучит подвеска", "Где вы находитесь?"],
               kk: ["Шиномонтаж қанша тұрады?", "Жазылғым келеді", "Аспа тарсылдайды", "Қай жердесіздер?"] } }
  };

  /* ───────── сценарные ответы ───────── */
  var T = {
    ru: {
      greet: function (b) { return "Здравствуйте! Я ассистент " + b.name + ". Подскажу цены, свободное время или сразу запишу вас. Можно писать на русском или казахском."; },
      hello: function (b) { return "Здравствуйте! Я ассистент " + b.name + ". Подскажу цены и свободное время или сразу запишу. Что вас интересует?"; },
      list: function (lines) { return "Наши цены:\n" + lines + "\n\nЗаписать вас?"; },
      one: function (s, p, who) { return s + " — " + p + (who ? ", " + who : "") + ". Записать вас?"; },
      symptom: function (s, p) { return "По переписке причину не определить — лучше посмотреть вживую. " + s + " — " + p + ". Записать вас?"; },
      hours: function (h) { return h; },
      addr: function (a) { return "Наш адрес: " + a + "."; },
      askSvc: "С радостью запишу! На какую услугу?",
      askTime: function (s, slots) { return s + " — хорошо. Свободное время:\n" + slots + "\nКогда вам удобно?"; },
      askName: "Отлично! Как вас зовут?",
      askPhone: function (n) { return "Приятно познакомиться, " + n + "! Оставьте номер телефона для подтверждения."; },
      badPhone: "Кажется, в номере не хватает цифр. Напишите полностью, например +7 701 555 12 34.",
      booked: function (n, s, t) { return "Готово, " + n + "! Заявка у администратора: " + s + ", " + t + ". Как только подтвердят, сразу напишу."; },
      ok: function (s, t, a) { return "Запись подтверждена: " + s + ", " + t + "." + (a ? " Ждём вас по адресу: " + a + "." : " Ждём вас!"); },
      no: function (t, slots) { return "Извините, " + t + " уже заняли. Могу предложить другое время:\n" + slots; },
      fwd: "Хороший вопрос. Передал его администратору — он ответит здесь в течение 15 минут. А пока могу подсказать цены или записать вас.",
      thanks: "Пожалуйста! Если появятся вопросы — пишите.",
      noThanks: "Хорошо! Если появятся вопросы — пишите, отвечу в любое время.",
      free: "бесплатно", from: function (n) { return "от " + n; }
    },
    kk: {
      greet: function (b) { return "Сәлеметсіз бе! Мен " + b.name + " ассистентімін. Бағасын, бос уақытты айтамын немесе бірден жазып қоямын. Қазақша да, орысша да жаза беріңіз."; },
      hello: function (b) { return "Сәлеметсіз бе! Мен " + b.name + " ассистентімін. Бағасын, бос уақытты айтамын немесе бірден жазып қоямын. Сізді не қызықтырады?"; },
      list: function (lines) { return "Біздің бағалар:\n" + lines + "\n\nЖазып қояйын ба?"; },
      one: function (s, p, who) { return s + " — " + p + (who ? ", " + who : "") + ". Жазып қояйын ба?"; },
      symptom: function (s, p) { return "Хат арқылы себебін анықтау қиын, көзбен көрген дұрыс. " + s + " — " + p + ". Жазып қояйын ба?"; },
      hours: function (h) { return h; },
      addr: function (a) { return "Мекенжайымыз: " + a + "."; },
      askSvc: "Қуана жазып қоямын! Қай қызметке?",
      askTime: function (s, slots) { return s + " — жақсы. Бос уақыт:\n" + slots + "\nСізге қашан ыңғайлы?"; },
      askName: "Керемет! Атыңыз кім?",
      askPhone: function (n) { return "Танысқаныма қуаныштымын, " + n + "! Растау үшін телефон нөміріңізді жазыңыз."; },
      badPhone: "Нөмірде сан жетпейтін сияқты. Толық жазыңызшы, мысалы: +7 701 555 12 34.",
      booked: function (n, s, t) { return "Дайын, " + n + "! Өтінім әкімшіге жіберілді: " + s + ", " + t + ". Растаған бойда бірден жазамын."; },
      ok: function (s, t, a) { return "Жазылуыңыз расталды: " + s + ", " + t + "." + (a ? " Сізді мына мекенжайда күтеміз: " + a + "." : " Сізді күтеміз!"); },
      no: function (t, slots) { return "Кешіріңіз, " + t + " уақыты бос емес болып қалды. Басқа уақыт ұсына аламын:\n" + slots; },
      fwd: "Жақсы сұрақ. Оны әкімшіге жібердім, ол осы чатта 15 минут ішінде жауап береді. Әзірге бағасын айтып не жазып қоя аламын.",
      thanks: "Оқасы жоқ! Сұрақ туындаса, жаза беріңіз.",
      noThanks: "Жақсы! Сұрақ туындаса, кез келген уақытта жаза беріңіз.",
      free: "тегін", from: function (n) { return n + "-ден бастап"; }
    }
  };

  /* ───────── состояние ───────── */
  var SKINS = { wa: "WhatsApp", ig: "Instagram", tg: "Telegram" };
  var key = "salon", skin = "wa", custom = null, calc = { k1: 5, k2: 8000, k3: 40 };
  var view = "client", unseen = { client: 0, owner: 0 };
  var sample = null, busy = false, chatId = 1;
  var state = newState();

  function newState() { return { id: ++chatId, msgs: [], leads: (state && state.leads) || [], flow: null, offer: null, lang: siteLang() }; }
  var B = function () { return BIZ[key]; };
  var log = $("log"), chipsEl = $("chips"), leadsEl = $("leads"), tabs = $("tabs"), skinsEl = $("skins"), chatEl = $("chat"), cform = $("custom");

  /* ───────── форматирование ───────── */
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); }
  function price(p, L) {
    if (typeof p === "number") return num(p) + "\u00a0₸";
    if (p === "free") return T[L].free;
    if (p === "ask") return L === "kk" ? "бағасын нақтылаймыз" : "цену уточним";
    if (p && p.from) return T[L].from(num(p.from) + "\u00a0₸");
    return String(p);
  }
  function tr(v, L) { return v && typeof v === "object" ? (v[L] || v.ru) : v; }
  function svcName(i, L, b) { b = b || B(); return tr(b.services[i], L); }
  function slotText(s, L) { return Array.isArray(s) ? UI[L].days[s[0]] + " " + s[1] : String(s); }
  function slotsList(L, b, skip) { b = b || B(); return b.slots.filter(function (s, i) { return i !== skip; }).map(function (s) { return "• " + slotText(s, L); }).join("\n"); }
  function priceLines(L) { return B().services.map(function (s) { return "• " + tr(s, L) + ": " + price(s.p, L); }).join("\n"); }
  function whoText(s, L, b) { if (!s.who || !b.staff) return ""; return b.staff[L] + (L === "kk" ? " — " : " ") + tr(s.who, L); }
  function nowT() { var d = new Date(); return (d.getHours() < 10 ? "0" : "") + d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes(); }
  // значение из заявки (индекс услуги/слота или свободный текст) → текст на языке L
  function vSvc(v, L, b) { return typeof v === "number" ? svcName(v, L, b) : String(v); }
  function vSlot(v, b, L) { return typeof v === "number" ? slotText(b.slots[v], L) : String(v); }

  /* ───────── язык сообщения клиента ───────── */
  function detect(t) {
    var s = t.toLowerCase();
    if (/[әғқңөұүһі]/.test(s)) return "kk";
    if (/(сәлем|салем|салам|канша|жазыл|жазып|рахмет|рахмат|кайда|жумыс|бар ма|ма\?|ме\?)|^(иа|ия|жок)([^а-я]|$)/.test(s)) return "kk";
    if (/[ыэъё]|здравств|привет|сколько|запис|хочу|можно|где|когда|спасибо|(^|[^а-я])(да|нет)([^а-я]|$)/.test(s)) return "ru";
    return null;
  }

  /* ───────── поиск услуги / времени в тексте ───────── */
  function findSvc(t, b) {
    var s = t.toLowerCase(), best = -1, len = 0;
    b.services.forEach(function (x, i) {
      var m = x.kw ? s.match(x.kw) : null;
      if (!m && !x.kw) { var stem = x.ru.toLowerCase().split(/\s+/)[0].slice(0, 5); if (stem.length >= 3 && s.indexOf(stem) >= 0) m = [stem]; }
      if (!m) { if (s.indexOf(x.ru.toLowerCase()) >= 0) m = [x.ru]; else if (s.indexOf(x.kk.toLowerCase()) >= 0) m = [x.kk]; }
      if (m && m[0].length > len) { best = i; len = m[0].length; }
    });
    return best;
  }
  function findSlot(t, b) {
    var s = t.toLowerCase();
    for (var L of ["ru", "kk"]) for (var i = 0; i < b.slots.length; i++) if (s === slotText(b.slots[i], L).toLowerCase()) return i;
    var tm = s.match(/(\d{1,2})[:.](\d{2})/), hh = tm ? tm[1].replace(/^0/, "") + ":" + tm[2] : null;
    if (hh) {
      var day = /послезавтра|бүрсігүні/.test(s) ? 2 : /завтра|ертең/.test(s) ? 1 : /сегодня|бүгін/.test(s) ? 0 : null;
      for (var j = 0; j < b.slots.length; j++) { var x = b.slots[j]; if (Array.isArray(x) && x[1] === hh && (day === null || x[0] === day)) return j; }
    }
    for (var k = 0; k < b.slots.length; k++) if (!Array.isArray(b.slots[k]) && s.indexOf(String(b.slots[k]).toLowerCase()) >= 0) return k;
    return -1;
  }

  /* ───────── сценарий ───────── */
  // возвращает { text, chips?, lead? } на языке L
  function ruleReply(t, L) {
    var b = B(), s = t.toLowerCase().trim(), f = state.flow, X = T[L], U = UI[L];
    if (f) {
      if (f.step === "service") {
        var si = findSvc(t, b); f.svc = si >= 0 ? si : t; f.step = "time";
        return { text: X.askTime(vSvc(f.svc, L), slotsList(L)), chips: "slots" };
      }
      if (f.step === "time") {
        var ti = findSlot(t, b);
        if (ti < 0 && !/\d/.test(t)) return { text: X.askTime(vSvc(f.svc, L), slotsList(L)), chips: "slots" }; // не время — спрашиваем ещё раз
        f.slot = ti >= 0 ? ti : t;
        if (f.rebook) { state.flow = null; return booked(f, L); }
        f.step = "name"; return { text: X.askName, chips: "names" };
      }
      if (f.step === "name") { f.name = t.trim().slice(0, 40); f.step = "phone"; return { text: X.askPhone(f.name), chips: "phone" }; }
      if (f.step === "phone") {
        if (t.replace(/\D/g, "").length < 10) return { text: X.badPhone, chips: "phone" };
        f.phone = t.trim().slice(0, 24); state.flow = null; return booked(f, L);
      }
    }
    if (state.offer !== null) {
      var off = state.offer; state.offer = null;
      if (/^(да|ага|ок|окей|хорошо|давайте|конечно|запиш|иә|ия|иа|йә|жарайды|болады|әрине|жаз)/.test(s)) return startBooking(off === "any" ? -1 : off, L);
      if (/^(нет|не надо|потом|жоқ|жок|кейін|керек емес)/.test(s)) return { text: X.noThanks, chips: "main" };
    }
    if (b.symptom && b.symptom.kw.test(s)) { state.offer = b.symptom.svc; var sv = b.services[b.symptom.svc]; return { text: X.symptom(tr(sv, L), price(sv.p, L)), chips: "yes" }; }
    var svc = findSvc(t, b);
    if (/запис|запиш|свобод|окно|окошк|приём|прием|на консультац|жазыл|жазып|жазуға|бос уақыт|бос орын/.test(s)) return startBooking(svc, L);
    if (/во скольк|до скольк|когда работ|когда открыв|режим|график|сағат неше|қашан жұмыс|қашан ашыл|ашыласыз/.test(s)) return { text: X.hours(tr(b.hours, L)), chips: "main" };
    if (svc >= 0) { state.offer = svc; var x = b.services[svc]; return { text: X.one(tr(x, L), price(x.p, L), whoText(x, L, b)), chips: "yes" }; }
    if (/сколько|цен|стоим|прайс|почём|почем|баға|бағас|қанша|канша|тұрады/.test(s)) { state.offer = "any"; return { text: X.list(priceLines(L)), chips: "yes" }; }
    if (/работа|открыт|воскрес|выходн|суббот|жұмыс|жумыс|жексенбі|демалыс|сенбі/.test(s)) return { text: X.hours(tr(b.hours, L)), chips: "main" };
    if (/адрес|где вы|где наход|наход|доехат|мекенжай|қай жер|кай жер|қайда|кайда/.test(s)) return b.addr ? { text: X.addr(tr(b.addr, L)), chips: "main" } : { text: X.fwd, chips: "main", lead: { kind: "q", q: t } };
    if (/спасибо|благодар|рахмет|рақмет|рахмат/.test(s)) return { text: X.thanks, chips: "main" };
    if (/^(привет|здравств|добр|салем|сәлем|салам|hello|hi\b|ассалау)/.test(s)) return { text: X.hello(b), chips: "main" };
    return { text: X.fwd, chips: "main", lead: { kind: "q", q: t } };
  }
  function startBooking(svc, L) {
    state.flow = { step: "service" };
    if (svc >= 0) { state.flow.svc = svc; state.flow.step = "time"; return { text: T[L].askTime(svcName(svc, L), slotsList(L)), chips: "slots" }; }
    return { text: T[L].askSvc, chips: "services" };
  }
  function booked(f, L) {
    var lead = { kind: "b", svc: f.svc, slot: f.slot, name: f.name, phone: f.phone };
    return { text: T[L].booked(f.name, vSvc(f.svc, L), vSlot(f.slot, B(), L)), chips: "main", lead: lead };
  }
  function chipList(kind, L) {
    var b = B(), U = UI[L];
    if (kind === "slots") return b.slots.filter(function (s, i) { return !state.flow || i !== state.flow.skip; }).map(function (s) { return slotText(s, L); });
    if (kind === "services") return b.services.map(function (s) { return tr(s, L); });
    if (kind === "names") return U.names;
    if (kind === "phone") return [U.phone];
    if (kind === "yes") return U.yes;
    return tr(b.chips, L);
  }

  /* ───────── отрисовка чата ───────── */
  function bubble(m, animate) {
    var d;
    if (m.role === "sys") {
      d = el("div", "dm-sys");
      d.innerHTML = '<span class="tick">' + ICON.check + "</span>";
      d.appendChild(el("span", null, UI[siteLang()].sent));
      var btn = el("button", null, UI[siteLang()].openOwner); btn.type = "button";
      btn.addEventListener("click", function () { setView("owner"); });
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
      G.from(d, { autoAlpha: 0, y: 14, scale: 0.94, duration: 0.45, ease: "back.out(1.6)", transformOrigin: me ? "100% 100%" : "0% 100%", clearProps: "transform,opacity,visibility" });
    }
    log.scrollTop = log.scrollHeight;
    return d;
  }
  function drawChat() {
    log.innerHTML = "";
    state.msgs.forEach(function (m) { bubble(m, false); });
  }
  function setChips(kind) {
    state.chips = kind;
    chipsEl.innerHTML = "";
    chipList(kind, state.lang).forEach(function (t) {
      var b = el("button", null, t); b.type = "button";
      b.addEventListener("click", function () { send(t); });
      chipsEl.appendChild(b);
    });
    chipsEl.scrollLeft = 0;
  }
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
      t = el("div", "dm-typing"); t.innerHTML = "<i></i><i></i><i></i>"; t.setAttribute("aria-hidden", "true");
      log.appendChild(t); log.scrollTop = log.scrollHeight;
      if (motionOK) G.from(t, { autoAlpha: 0, y: 8, duration: 0.25, ease: "power2.out" });
    } else if (!on && t) t.remove();
  }
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  /* ───────── отправка сообщения ───────── */
  async function send(text) {
    text = String(text || "").trim(); if (!text || busy) return;
    busy = true; $("send").disabled = true;
    var L = detect(text) || state.lang; state.lang = L;
    addMsg("user", text, { lang: L });
    chipsEl.innerHTML = "";
    var myChat = state.id;
    await wait(350);
    typing(true);
    var r = null;
    if (sample && !state.flow && state.offer === null && key !== "custom") r = await aiReply(L);
    if (!r) { await wait(650 + Math.min(900, text.length * 12)); r = ruleReply(text, L); }
    if (myChat !== state.id) { busy = false; $("send").disabled = false; return; }
    typing(false);
    var bEl = addMsg("bot", r.text, { lang: L });
    setChips(r.chips || "main");
    if (r.lead) await addLead(r.lead, bEl);
    busy = false; $("send").disabled = false;
  }

  /* необязательный режим с ИИ (window.claude): только свободные вопросы вне записи */
  async function aiReply(L) {
    var b = B();
    var sys = "Ты администратор \"" + b.name + "\" в мессенджере. Отвечай коротко (1–3 предложения), тепло, без эмодзи. Язык ответа: " + (L === "kk" ? "казахский" : "русский") + ", если клиент явно пишет на другом — на его языке.\n" +
      tr(b.hours, "ru") + " Адрес: " + (tr(b.addr, "ru") || "неизвестен") + ".\nУслуги и цены:\n" + priceLines("ru") + "\nСвободное время: " + b.slots.map(function (s) { return slotText(s, "ru"); }).join(", ") + ".\n" +
      "Правила: не выдумывай услуги, цены, время, скидки, парковку и другие факты, которых нет выше. Не ставь диагнозы. Если не знаешь ответа, скажи, что передал вопрос администратору, и в конце добавь строку: [ВОПРОС] суть вопроса. Если клиент хочет записаться, ответь ровно: [ЗАПИСЬ]";
    try {
      var hist = state.msgs.filter(function (m) { return m.role !== "sys"; }).slice(-12).map(function (m) { return { role: m.role === "user" ? "user" : "assistant", content: m.text }; });
      var res = await sample([{ role: "user", content: sys + "\n\nДальше переписка с клиентом. Отвечай на его последнее сообщение." }, { role: "assistant", content: "Понял, жду сообщений клиента." }].concat(hist), { cache: false });
      var txt = (res && res.text || "").trim();
      if (!txt || /\[ЗАПИСЬ\]/.test(txt)) return null;
      var q = txt.match(/\[ВОПРОС\]\s*(.+)/);
      txt = txt.replace(/\[ВОПРОС\][\s\S]*$/, "").trim();
      return { text: txt, chips: "main", lead: q ? { kind: "q", q: q[1].trim() } : null };
    } catch (e) {
      if (e && e.code === "not_granted") sample = null;
      return null;
    }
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
    d.appendChild(el("h3", null, l.kind === "q" ? U.question : U.lead));
    if (l.kind === "q") {
      d.appendChild(el("blockquote", null, "«" + l.q + "»"));
      var sq = el("p", "dm-status dm-status-q", U.stQ); d.appendChild(sq);
      return d;
    }
    var dl = el("dl");
    [[U.fSvc, vSvc(l.svc, L, b)], [U.fTime, vSlot(l.slot, b, L)], [U.fName, l.name], [U.fPhone, l.phone]].forEach(function (r) {
      dl.appendChild(el("dt", null, r[0])); dl.appendChild(el("dd", null, r[1]));
    });
    d.appendChild(dl);
    if (l.st) d.appendChild(statusEl(l.st, L));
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
  function statusEl(st, L) {
    var s = el("p", "dm-status");
    s.innerHTML = st === "ok" ? '<span class="tick">' + ICON.check + "</span>" : '<span class="dm-x-ico">' + ICON.cross + "</span>";
    s.appendChild(el("span", null, st === "ok" ? UI[L].stOk : UI[L].stNo));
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
    if (l.kind === "b") l.lang = state.lang;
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
    else if (!desk) { flyDot(fromEl, document.querySelector('.dm-switch [data-view="owner"]')); G.from(card, { autoAlpha: 0, y: -16, duration: 0.45, ease: "back.out(1.4)", clearProps: "all" }); }
    else G.from(card, { autoAlpha: 0, y: -16, duration: 0.45, ease: "back.out(1.4)", clearProps: "all" });
  }

  // заявка вылетает из чата клиента и ложится карточкой на экран владельца
  function flyCard(fromEl, card) {
    return new Promise(function (done) {
      var a = fromEl.getBoundingClientRect(), t = card.getBoundingClientRect();
      var ghost = card.cloneNode(true); ghost.classList.add("dm-ghost"); ghost.removeAttribute("data-id");
      ghost.setAttribute("aria-hidden", "true"); ghost.querySelectorAll("button").forEach(function (x) { x.tabIndex = -1; });
      ghost.style.width = t.width + "px";
      document.body.appendChild(ghost);
      G.set(card, { autoAlpha: 0 });
      var sx = a.left + a.width * 0.2, sy = a.top + a.height / 2 - t.height * 0.3;
      var pulse = $("pulse");
      var tl = G.timeline({ onComplete: function () { ghost.remove(); G.set(card, { clearProps: "all" }); done(); } });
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

  // владелец нажал ✅ или ❌
  async function decide(l, st, card, btn) {
    if (l.st) return;
    l.st = st; save();
    var L = siteLang();
    var acts = card.querySelector(".dm-acts"), status = statusEl(st, L);
    if (motionOK) {
      var rip = btn.querySelector(".dm-ripple");
      await new Promise(function (done) {
        G.timeline({ onComplete: done })
          .to(btn, { scale: 0.94, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.out" }, 0)
          .fromTo(rip, { autoAlpha: 0.85, scale: 0 }, { autoAlpha: 0, scale: 6, duration: 0.55, ease: "power2.out" }, 0)
          .to(acts, { autoAlpha: 0, y: -6, duration: 0.22, ease: "power2.in" }, 0.25);
      });
      acts.replaceWith(status);
      card.classList.toggle("is-ok", st === "ok"); card.classList.toggle("is-no", st === "no");
      G.fromTo(status, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "back.out(2)", clearProps: "all" });
      if (st === "ok") G.fromTo(status.querySelector(".tick"), { scale: 0.3, rotation: -30 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(3)" });
    } else {
      acts.replaceWith(status);
      card.classList.toggle("is-ok", st === "ok"); card.classList.toggle("is-no", st === "no");
    }
    status.setAttribute("tabindex", "-1"); status.focus({ preventScroll: true });
    // ответ уходит клиенту — только если это тот же разговор
    if (l.chat !== state.id || l.biz !== key) return;
    var CL = l.lang || state.lang, b = BIZ[l.biz];
    if (motionOK && mqDesk.matches) {
      var pulse = $("pulse"), w = pulse.parentNode.offsetWidth - 16;
      G.fromTo(pulse, { x: w, autoAlpha: 1 }, { x: 0, autoAlpha: 0, duration: 0.7, ease: "power2.inOut" });
    }
    while (busy) await wait(150);
    busy = true;
    await wait(500); typing(true); await wait(900);
    if (l.chat !== state.id) { busy = false; return; }
    typing(false);
    if (st === "ok") {
      addMsg("bot", T[CL].ok(vSvc(l.svc, CL, b), vSlot(l.slot, b, CL), tr(b.addr, CL)), { lang: CL, good: true });
      setChips("main");
    } else {
      addMsg("bot", T[CL].no(vSlot(l.slot, b, CL), slotsList(CL, b, l.slot)), { lang: CL });
      state.flow = { step: "time", svc: l.svc, name: l.name, phone: l.phone, rebook: true, skip: l.slot };
      state.lang = CL; setChips("slots");
    }
    if (!mqDesk.matches && view !== "client") bump("client");
    busy = false;
  }

  /* ───────── вид на телефоне: клиент / владелец ───────── */
  function setView(v) {
    view = v;
    $("stage").dataset.view = v;
    document.querySelectorAll(".dm-switch button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.view === v ? "true" : "false"); });
    unseen[v] = 0; var bd = document.querySelector('[data-badge="' + v + '"]'); bd.hidden = true;
    if (!mqDesk.matches) {
      var p = document.querySelector(v === "owner" ? ".dm-panel-owner" : ".dm-panel-client");
      if (motionOK) G.from(p, { autoAlpha: 0, x: v === "owner" ? 24 : -24, duration: 0.35, ease: "power3.out", clearProps: "all" });
      var sw = document.querySelector(".dm-switch"), r = sw.getBoundingClientRect();
      if (r.top < 60 || r.top > innerHeight * 0.5) window.scrollTo({ top: scrollY + r.top - 80, behavior: motionOK ? "smooth" : "auto" });
      if (v === "client") log.scrollTop = log.scrollHeight;
    }
  }
  document.querySelectorAll(".dm-switch button").forEach(function (b) { b.addEventListener("click", function () { setView(b.dataset.view); }); });

  /* ───────── шапка чата, вкладки, скины ───────── */
  function drawHead() {
    var b = B(), L = siteLang();
    $("bname").textContent = b.name; $("ava").textContent = b.ava;
    $("st-on").textContent = UI[L].online; $("st-typing").textContent = UI[L].typing;
    $("q").placeholder = UI[L].ph; $("q").setAttribute("aria-label", UI[L].ph); $("send").setAttribute("aria-label", UI[L].send);
    $("owner").setAttribute("aria-label", UI[L].ownerAria);
    chatEl.dataset.skin = skin;
  }
  function makeTabs() {
    var L = siteLang();
    tabs.innerHTML = "";
    Object.keys(BIZ).forEach(function (k) {
      var t = el("button", null, tr(BIZ[k].tab, L)); t.type = "button"; t.dataset.k = k;
      t.setAttribute("aria-pressed", k === key ? "true" : "false");
      t.addEventListener("click", function () { if (busy) return; cform.hidden = true; markAdd(); switchTo(k); });
      tabs.appendChild(t);
    });
    var c = el("button", "dm-add", UI[L].addBiz); c.type = "button"; c.id = "addbiz";
    c.setAttribute("aria-expanded", cform.hidden ? "false" : "true"); c.setAttribute("aria-controls", "custom");
    c.addEventListener("click", function () {
      cform.hidden = !cform.hidden; markAdd();
      if (!cform.hidden) { if (motionOK) G.from(cform, { autoAlpha: 0, y: -8, duration: 0.35, ease: "power3.out", clearProps: "all" }); $("c_name").focus(); }
    });
    tabs.appendChild(c);
  }
  function markAdd() { var a = $("addbiz"); if (a) a.setAttribute("aria-expanded", cform.hidden ? "false" : "true"); }
  function makeSkins() {
    skinsEl.innerHTML = "";
    Object.keys(SKINS).forEach(function (k) {
      var t = el("button", null, SKINS[k]); t.type = "button"; t.dataset.s = k;
      t.setAttribute("aria-pressed", k === skin ? "true" : "false");
      t.addEventListener("click", function () {
        skin = k; save();
        skinsEl.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x.dataset.s === skin ? "true" : "false"); });
        drawHead(); drawChat();
        if (motionOK) G.fromTo(chatEl.querySelector(".dm-head"), { autoAlpha: 0.4 }, { autoAlpha: 1, duration: 0.35, clearProps: "all" });
      });
      skinsEl.appendChild(t);
    });
  }
  function greet() {
    state.msgs = [{ role: "bot", text: T[state.lang].greet(B()), time: nowT(), lang: state.lang, greet: true }];
  }
  function switchTo(k) {
    key = k; state = newState(); state.lang = siteLang(); greet();
    tabs.querySelectorAll("button[data-k]").forEach(function (t) { t.setAttribute("aria-pressed", t.dataset.k === key ? "true" : "false"); });
    drawHead(); drawChat(); setChips("main"); save();
    if (motionOK) G.from(log.firstChild, { autoAlpha: 0, y: 12, duration: 0.4, ease: "back.out(1.6)", clearProps: "all" });
  }

  /* ───────── свой бизнес ───────── */
  function buildCustom(c) {
    var services = c.srv.split("\n").map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 15).map(function (l) {
      var m = l.match(/^(.+?)\s*[—–:-]\s*(.+)$/), name = m ? m[1].trim() : l, p = m ? m[2].trim() : "";
      var clean = p.replace(/₸|тг|тенге|теңге/gi, "").trim(), n = Number(clean.replace(/\s/g, ""));
      return { ru: name, kk: name, p: /^\d[\d\s]*$/.test(clean) && n ? n : (p || "ask") };
    });
    var name = c.name.trim() || "Ваш бизнес", h = c.hours.trim(), a = c.addr.trim();
    var slots = c.slots.split(",").map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 8);
    if (!services.length) services = [{ ru: "Консультация", kk: "Кеңес", p: "free" }];
    var s0 = services[0];
    return { tab: { ru: name, kk: name }, name: name, ava: name.replace(/[^A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі0-9]/g, "").slice(0, 2).toUpperCase() || "AI",
      staff: null,
      hours: { ru: h ? "Мы работаем: " + h + "." : "Работаем ежедневно с 10:00 до 20:00.", kk: h ? "Жұмыс уақытымыз: " + h + "." : "Күн сайын 10:00-ден 20:00-ге дейін жұмыс істейміз." },
      addr: a ? { ru: a, kk: a } : null,
      services: services,
      slots: slots.length ? slots : [[0, "16:00"], [1, "11:00"], [1, "15:00"]],
      chips: { ru: ["Сколько стоит " + s0.ru.toLowerCase() + "?", "Хочу записаться", "Во сколько работаете?", "Где вы находитесь?"],
               kk: [s0.kk + " қанша тұрады?", "Жазылғым келеді", "Сағат нешеде ашыласыздар?", "Қай жердесіздер?"] } };
  }
  function applyCustom(c) {
    custom = c; BIZ.custom = buildCustom(c); makeTabs();
    try { localStorage.setItem("demo-custom", JSON.stringify(c)); } catch (e) {}
  }
  cform.addEventListener("submit", function (e) {
    e.preventDefault(); if (busy) return;
    applyCustom({ name: $("c_name").value, hours: $("c_hours").value, addr: $("c_addr").value, srv: $("c_srv").value, slots: $("c_slots").value });
    cform.hidden = true; markAdd(); switchTo("custom");
    setView("client");
    chatEl.scrollIntoView({ behavior: motionOK ? "smooth" : "auto", block: "center" });
  });
  function fillForm(c) { if (!c) return; $("c_name").value = c.name || ""; $("c_hours").value = c.hours || ""; $("c_addr").value = c.addr || ""; $("c_srv").value = c.srv || ""; $("c_slots").value = c.slots || ""; }
  function placeholders() { var L = siteLang(); document.querySelectorAll("[data-ph-ru]").forEach(function (i) { i.placeholder = i.getAttribute("data-ph-" + L); }); }

  /* ───────── часы на экране владельца ───────── */
  function tick() {
    var d = new Date(), U = UI[siteLang()];
    $("clock").textContent = nowT();
    $("day").textContent = siteLang() === "kk" ? d.getDate() + " " + U.mon[d.getMonth()] + ", " + U.wd[d.getDay()] : U.wd[d.getDay()] + ", " + d.getDate() + " " + U.mon[d.getMonth()];
  }

  /* ───────── калькулятор потерь ───────── */
  var shown = { v: 0 };
  function calcDraw() {
    var v = function (id) { return Math.max(0, Number($(id).value) || 0); };
    calc = { k1: Math.min(1000, v("k1")), k2: v("k2"), k3: Math.min(100, v("k3")) };
    var lost = Math.round(calc.k1 * 30 * calc.k3 / 100), money = lost * calc.k2;
    $("kres2").textContent = UI[siteLang()].lost(lost);
    var draw = function () { $("kres").textContent = num(Math.round(shown.v)) + "\u00a0₸"; };
    if (motionOK) G.to(shown, { v: money, duration: 0.5, ease: "power2.out", onUpdate: draw, overwrite: true });
    else { shown.v = money; draw(); }
  }
  ["k1", "k2", "k3"].forEach(function (id) { $(id).addEventListener("input", function () { calcDraw(); save(); }); });

  /* ───────── ввод ───────── */
  $("f").addEventListener("submit", function (e) { e.preventDefault(); var q = $("q"); var v = q.value; q.value = ""; send(v); });
  $("reset").addEventListener("click", function () {
    if (busy) return;
    state.leads = []; state = newState(); state.lang = siteLang(); greet();
    unseen = { client: 0, owner: 0 }; document.querySelectorAll(".dm-badge").forEach(function (b) { b.hidden = true; });
    drawChat(); setChips("main"); renderLeads(); save();
  });

  /* ───────── смена языка сайта ───────── */
  function onLang() {
    var L = siteLang();
    state.lang = L;
    if (state.msgs.length === 1 && state.msgs[0].greet) greet();
    makeTabs(); drawHead(); drawChat(); renderLeads(); tick(); placeholders();
    setChips(state.flow ? ({ service: "services", time: "slots", name: "names", phone: "phone" })[state.flow.step] : state.offer !== null ? "yes" : (state.chips || "main"));
    calcDraw();
  }
  document.addEventListener("kezek:lang", onLang);

  /* ───────── сохранение (только в среде Claude) ───────── */
  function save() { try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(function () { return { key: key, state: state, skin: skin, custom: custom, calc: calc }; }); } catch (e) {} }

  /* ───────── запуск ───────── */
  function start(d) {
    d = d || {};
    var c = d.custom;
    if (!c) { try { c = JSON.parse(localStorage.getItem("demo-custom") || "null"); } catch (e) {} }
    if (c && typeof c.srv === "string") { applyCustom(c); fillForm(c); } else makeTabs();
    if (d.skin && SKINS[d.skin]) skin = d.skin;
    if (d.calc) { $("k1").value = d.calc.k1; $("k2").value = d.calc.k2; $("k3").value = d.calc.k3; }
    if (d.state && Array.isArray(d.state.msgs) && BIZ[d.key]) { key = d.key; state = d.state; chatId = Math.max(chatId, state.id || 1); }
    if (!state.msgs.length) greet();
    makeTabs(); makeSkins(); drawHead(); drawChat(); renderLeads(); placeholders(); tick();
    setChips(state.chips || "main");
    calcDraw();
    setInterval(tick, 20000);
  }

  var hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
  // движение: только если пользователь не просил его уменьшить
  if (G) {
    if (window.SplitText) G.registerPlugin(SplitText);
    var mm = G.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", function () {
      motionOK = true;
      intro();
      return function () { motionOK = false; };
    });
  }
  function intro() {
    if (!root.classList.contains("dm-pre")) return;
    var h1 = document.getElementById("demo-title");
    var span = Array.prototype.filter.call(h1.querySelectorAll("[data-l]"), function (s) { return s.offsetParent !== null; })[0] || h1;
    var split = window.SplitText ? SplitText.create(span, { type: "lines", mask: "lines", linesClass: "h-line" }) : null;
    var tl = G.timeline({ defaults: { ease: "expo.out" }, onComplete: function () { if (split) split.revert(); } });
    if (split) tl.from(split.lines, { yPercent: 110, duration: 1.1, stagger: 0.08 }, 0.05);
    tl.from(".dm-how li", { autoAlpha: 0, y: 14, duration: 0.8, stagger: 0.08 }, 0.3)
      .from(".dm-controls", { autoAlpha: 0, y: 14, duration: 0.8 }, 0.4)
      .from(".dm-panel", { autoAlpha: 0, y: 34, duration: 1, stagger: 0.12 }, 0.45)
      .from(".dm-wire", { autoAlpha: 0, duration: 0.6 }, 0.9)
      .from(log.firstChild, { autoAlpha: 0, y: 12, scale: 0.95, duration: 0.5, ease: "back.out(1.6)", transformOrigin: "0% 100%" }, 1.05);
    root.classList.remove("dm-pre");
  }

  if (!G || !motionOK) root.classList.remove("dm-pre");
  try { var u = window.claude && window.claude.use && window.claude.use("sample"); if (u && u.then) u.then(function (s) { sample = s; }).catch(function () {}); } catch (e) {}
})();
