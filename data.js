/* ==========================================================================
   SOREL Mediterranean Kitchen — Shared data layer
   Used by BOTH the public site (script.js) and the staff admin app (admin.js).
   Everything below is DEMO / EDITABLE content — real values, hours, prices
   and photos should be confirmed with the restaurant and edited here, or
   once the admin is open, straight from the Admin panel (/admin.html).

   ARCHITECTURE NOTE
   This project currently runs fully client-side: all "live" data (tables,
   bookings, orders, menu edits, reviews, settings) is kept in the browser's
   localStorage so the demo works with no server. That means changes made on
   one device/browser are NOT visible on another device yet — there is no
   real multi-user sync. Every place that would need a real backend to behave
   correctly in production is marked "NEEDS BACKEND" in comments. Swapping
   the localStorage calls below for fetch() calls to a real API is the
   intended upgrade path — the rest of the app (rendering, admin UI) does not
   need to change shape.
   ========================================================================== */

const SOREL_NS = 'sorel_v1_';
const LS = {
  tables: SOREL_NS + 'tables',
  bookings: SOREL_NS + 'bookings',
  orders: SOREL_NS + 'orders',
  menu: SOREL_NS + 'menu',
  gallery: SOREL_NS + 'gallery',
  reviews: SOREL_NS + 'reviews',
  settings: SOREL_NS + 'settings',
  staff: SOREL_NS + 'staff',
  favorites: SOREL_NS + 'favorites',
  lang: SOREL_NS + 'lang',
  visits: SOREL_NS + 'visits',
  requests: SOREL_NS + 'requests',
  seeded: SOREL_NS + 'seeded_v1'
};
const SESSION_ADMIN_KEY = SOREL_NS + 'admin_session';

/* ---------------- tiny storage helpers (NEEDS BACKEND to go cross-device) --- */
function dbGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) { console.error('dbGet', key, e); return fallback; }
}
function dbSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { console.error('dbSet', key, e); return false; }
}
function uid(prefix) {
  return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function todayISO(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + (offsetDays || 0));
  return d.toISOString().slice(0, 10);
}
function nowISO() { return new Date().toISOString(); }

/* ================================ SETTINGS =============================== */
const DEFAULT_SETTINGS = {
  name: 'SOREL Mediterranean Kitchen',
  city: 'Yerevan, Armenia',
  addressHy: 'Երևան, Հայաստան',
  phoneDisplay: '+374 00 000000',
  phoneHref: '+37400000000',
  whatsapp: 'https://wa.me/37400000000',
  instagram: 'https://www.instagram.com/',
  facebook: 'https://www.facebook.com/',
  hoursFrom: '12:00',
  hoursTo: '23:00',
  mapQuery: 'Yerevan, Armenia'
};


/* ================================ MENU ==================================== */
const MENU_CATEGORIES = [
  { id: 'mezze',    icon: '🫒', img: 'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&w=1200&q=82', name: { hy: 'Մեզե և նախուտեստներ', ru: 'Мезе и закуски', en: 'Mezze & Starters' } },
  { id: 'salads',   icon: '🥗', img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=82', name: { hy: 'Աղցաններ', ru: 'Салаты', en: 'Salads' } },
  { id: 'pasta',    icon: '🍝', img: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1200&q=82', name: { hy: 'Ձեռագործ պաստա', ru: 'Домашняя паста', en: 'Handmade Pasta' } },
  { id: 'seafood',  icon: '🐟', img: 'assets/grilled-octopus.jpg', name: { hy: 'Ծովամթերք', ru: 'Морепродукты', en: 'Seafood' } },
  { id: 'grill',    icon: '🔥', img: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=82', name: { hy: 'Գրիլ և հիմնական', ru: 'Гриль и основные блюда', en: 'From the Grill' } },
  { id: 'desserts', icon: '🍰', img: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1200&q=82', name: { hy: 'Աղանդեր', ru: 'Десерты', en: 'Desserts' } },
  { id: 'drinks',   icon: '🍋', img: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1200&q=82', name: { hy: 'Խմիչքներ', ru: 'Напитки', en: 'Drinks' } }
];


const TAG_LABELS = {
  hit:  { hy: 'Հիթ',   ru: 'Хит',     en: 'Hit' },
  chef: { hy: 'Շեֆի',  ru: 'От шефа', en: "Chef's" },
  new:  { hy: 'Նոր',   ru: 'Новинка', en: 'New' }
};

/* id · category · name{hy,ru,en} · desc{hy,ru,en} · priceAMD · tag? · popular? */
const DEFAULT_MENU = [
  { id:'hummus', cat:'mezze', price:2400, tag:'hit', popular:true, name:{hy:'Դասական հումուս',ru:'Классический хумус',en:'Classic Hummus'}, desc:{hy:'Սիսեռ, թահին, կիտրոն, տաք պիտա',ru:'Нут, тахини, лимон, тёплая пита',en:'Chickpeas, tahini, lemon, warm pita'} },
  { id:'whipped-feta', cat:'mezze', price:2800, name:{hy:'Հարած ֆետա',ru:'Взбитая фета',en:'Whipped Feta'}, desc:{hy:'Մեղր, ուրց, տապակած պիստակ',ru:'Мёд, тимьян, жареные фисташки',en:'Honey, thyme, toasted pistachio'} },
  { id:'burrata-tomato', cat:'mezze', price:3900, tag:'chef', name:{hy:'Բուրատա և լոլիկ',ru:'Буррата с томатами',en:'Burrata & Heirloom Tomato'}, desc:{hy:'Ռեհան, ձիթապտղի յուղ, թթխմորով հաց',ru:'Базилик, оливковое масло, хлеб на закваске',en:'Basil, olive oil, sourdough'} },
  { id:'greek-salad', cat:'salads', price:3200, tag:'hit', name:{hy:'Հունական աղցան',ru:'Греческий салат',en:'Greek Salad'}, desc:{hy:'Ֆետա, Կալամատայի ձիթապտուղ, վարունգ, օրեգանո',ru:'Фета, оливки Каламата, огурец, орегано',en:'Feta, Kalamata olives, cucumber, oregano'} },
  { id:'citrus-beet', cat:'salads', price:2900, name:{hy:'Ճակնդեղ և ցիտրուս',ru:'Свёкла и цитрус',en:'Beetroot & Citrus'}, desc:{hy:'Թխած ճակնդեղ, նարինջ, ռուկոլա, ընկույզ',ru:'Запечённая свёкла, апельсин, руккола, грецкий орех',en:'Roasted beetroot, orange, rocket, walnut'} },
  { id:'lemon-ravioli', cat:'pasta', price:4700, tag:'chef', popular:true, name:{hy:'Ռավիոլի՝ ռիկոտայով',ru:'Равиоли с рикоттой',en:'Ricotta Ravioli'}, desc:{hy:'Կիտրոնային կարագ, պարմեզան, եղեսպակ',ru:'Лимонное масло, пармезан, шалфей',en:'Lemon butter, parmesan, sage'} },
  { id:'seafood-linguine', cat:'pasta', price:5900, name:{hy:'Լինգվինի ծովամթերքով',ru:'Лингвини с морепродуктами',en:'Seafood Linguine'}, desc:{hy:'Ծովախեցգետին, միդիա, չերի լոլիկ, մաղադանոս',ru:'Креветки, мидии, томаты черри, петрушка',en:'Prawns, mussels, cherry tomato, parsley'} },
  { id:'truffle-tagliatelle', cat:'pasta', price:5200, tag:'new', name:{hy:'Տալիատելե տրյուֆելով',ru:'Тальятелле с трюфелем',en:'Truffle Tagliatelle'}, desc:{hy:'Սունկ, պարմեզան, տրյուֆելի յուղ',ru:'Грибы, пармезан, трюфельное масло',en:'Mushrooms, parmesan, truffle oil'} },
  { id:'grilled-octopus', cat:'seafood', price:6400, tag:'chef', name:{hy:'Գրիլ արված ութոտնուկ',ru:'Осьминог на гриле',en:'Grilled Octopus'}, desc:{hy:'Բուրատա, չերի լոլիկ, կանաչի',ru:'Буррата, томаты черри, зелень',en:'Burrata, cherry tomato, fresh herbs'} },
  { id:'sea-bass', cat:'seafood', price:6800, name:{hy:'Ծովային սիբաս',ru:'Сибас',en:'Mediterranean Sea Bass'}, desc:{hy:'Կիտրոն, կապերս, կանաչի, սեզոնային բանջարեղեն',ru:'Лимон, каперсы, зелень, сезонные овощи',en:'Lemon, capers, herbs, seasonal vegetables'} },
  { id:'prawn-saganaki', cat:'seafood', price:5700, name:{hy:'Ծովախեցգետին սագանակի',ru:'Креветки саганаки',en:'Prawn Saganaki'}, desc:{hy:'Լոլիկ, ֆետա, օրեգանո, տաք հաց',ru:'Томаты, фета, орегано, тёплый хлеб',en:'Tomato, feta, oregano, warm bread'} },
  { id:'herb-chicken', cat:'grill', price:4600, tag:'hit', name:{hy:'Հավ՝ խոտաբույսերով',ru:'Курица с травами',en:'Herb-Roasted Chicken'}, desc:{hy:'Կիտրոն, սխտոր, օրեգանո, կարտոֆիլ',ru:'Лимон, чеснок, орегано, картофель',en:'Lemon, garlic, oregano, potatoes'} },
  { id:'lamb-kebab', cat:'grill', price:5900, tag:'chef', name:{hy:'Գառան քյաբաբ',ru:'Кебаб из ягнёнка',en:'Lamb Kebab'}, desc:{hy:'Սումախ, սոխ, մածունի սոուս, լավաշ',ru:'Сумах, лук, соус из мацуна, лаваш',en:'Sumac, onion, yogurt sauce, lavash'} },
  { id:'ribeye', cat:'grill', price:8900, name:{hy:'Ռիբայ սթեյք',ru:'Стейк рибай',en:'Ribeye Steak'}, desc:{hy:'Խոտաբույսերով կարագ, խորոված բանջարեղեն',ru:'Сливочное масло с травами, овощи на гриле',en:'Herb butter, grilled vegetables'} },
  { id:'pistachio-tiramisu', cat:'desserts', price:2600, tag:'new', popular:true, name:{hy:'Պիստակով տիրամիսու',ru:'Тирамису с фисташкой',en:'Pistachio Tiramisu'}, desc:{hy:'Մասկարպոնե, էսպրեսո, պիստակ',ru:'Маскарпоне, эспрессо, фисташка',en:'Mascarpone, espresso, pistachio'} },
  { id:'orange-panna-cotta', cat:'desserts', price:2300, name:{hy:'Նարնջի պաննա կոտա',ru:'Апельсиновая панна-котта',en:'Orange Blossom Panna Cotta'}, desc:{hy:'Նարնջի ծաղկաջուր, հատապտուղներ',ru:'Вода цветков апельсина, ягоды',en:'Orange blossom water, seasonal berries'} },
  { id:'baklava', cat:'desserts', price:2100, name:{hy:'Փախլավա',ru:'Пахлава',en:'Baklava'}, desc:{hy:'Ընկույզ, մեղր, դարչին',ru:'Грецкий орех, мёд, корица',en:'Walnut, honey, cinnamon'} },
  { id:'blood-orange-soda', cat:'drinks', price:1500, name:{hy:'Արյունանարնջի սոդա',ru:'Содовая с красным апельсином',en:'Blood Orange Soda'}, desc:{hy:'Թարմ քամած նարինջ, ռոզմարին, սոդա',ru:'Свежий апельсин, розмарин, содовая',en:'Fresh orange, rosemary, sparkling water'} },
  { id:'lemon-mint', cat:'drinks', price:1400, name:{hy:'Կիտրոն և անանուխ',ru:'Лимон и мята',en:'Lemon & Mint Cooler'}, desc:{hy:'Կիտրոն, անանուխ, մեղր, սառույց',ru:'Лимон, мята, мёд, лёд',en:'Lemon, mint, honey, ice'} }
];


/* ================================ TABLES =================================== */
const ZONE_LABELS = {
  terrace: { hy: 'Պատշգամբ · տեսարան', ru: 'Терраса · с видом', en: 'Terrace · view' },
  hall:    { hy: 'Հիմնական դահլիճ',     ru: 'Главный зал',       en: 'Main Hall' },
  bar:     { hy: 'Բարի գոտի',           ru: 'Барная зона',       en: 'Bar Area' }
};
const STATUS_LABELS = {
  free:     { hy: 'Ազատ',                 ru: 'Свободен',            en: 'Available' },
  reserved: { hy: 'Ամրագրված',            ru: 'Забронирован',        en: 'Reserved' },
  occupied: { hy: 'Զբաղված',              ru: 'Занят',               en: 'Occupied' },
  awaiting: { hy: 'Սպասում է հյուրերի',   ru: 'Ожидает гостей',      en: 'Awaiting guests' },
  service:  { hy: 'Պահանջում է սպասարկում', ru: 'Требует обслуживания', en: 'Needs service' }
};
/* x / y are percentages inside the floor-plan canvas */
const DEFAULT_TABLES = [
  { id:1,  number:1,  capacity:2, zone:'terrace', x:10, y:20, status:'free' },
  { id:2,  number:2,  capacity:4, zone:'terrace', x:10, y:50, status:'free' },
  { id:3,  number:3,  capacity:6, zone:'terrace', x:10, y:80, status:'free' },
  { id:12, number:12, capacity:4, zone:'terrace', x:26, y:35, status:'free' },
  { id:13, number:13, capacity:2, zone:'terrace', x:26, y:65, status:'free' },
  { id:4,  number:4,  capacity:4, zone:'hall', x:48, y:14, status:'free' },
  { id:5,  number:5,  capacity:2, zone:'hall', x:48, y:40, status:'free' },
  { id:6,  number:6,  capacity:4, zone:'hall', x:48, y:66, status:'free' },
  { id:7,  number:7,  capacity:6, zone:'hall', x:48, y:92, status:'free' },
  { id:11, number:11, capacity:8, zone:'hall', x:66, y:40, status:'free' },
  { id:14, number:14, capacity:6, zone:'hall', x:66, y:76, status:'free' },
  { id:8,  number:8,  capacity:2, zone:'bar', x:88, y:20, status:'free' },
  { id:9,  number:9,  capacity:4, zone:'bar', x:88, y:46, status:'free' },
  { id:10, number:10, capacity:2, zone:'bar', x:88, y:72, status:'free' }
];

/* ================================ GALLERY ================================== */
const DEFAULT_GALLERY = [
  { id:'g1', src:'https://cdn.thespaces.com/wp-content/uploads/2019/11/Norma-Restaurant-interiors-by-Rosendale-Design-3-1487x985.jpg', cat:'interior', label:{hy:'ՏԱՔ ՄԹՆՈԼՈՐՏ',ru:'ТЁПЛАЯ АТМОСФЕРА',en:'THE ATMOSPHERE'} },
  { id:'g2', src:'https://podiumlatinoamerica.com/media/4.-Casa-Garbo-Miraflores_11zon.webp', cat:'interior', label:{hy:'ՔԱՐ ԵՎ ԼՈՒՅՍ',ru:'КАМЕНЬ И СВЕТ',en:'STONE & LIGHT'} },
  { id:'g3', src:'https://www.playstyle.tv/foto_siti_play/30832.jpg', cat:'food', label:{hy:'ՈՒԹՈՏՆՈՒԿ ԳՐԻԼԻ ՎՐԱ',ru:'ОСЬМИНОГ НА ГРИЛЕ',en:'GRILLED OCTOPUS'} },
  { id:'g4', src:'assets/seafood-platter.jpg', cat:'food', label:{hy:'ՄԻՋԵՐԿՐԱԾՈՎՅԱՆ ՀԱՄԵՐ',ru:'СРЕДИЗЕМНОМОРСКИЕ ВКУСЫ',en:'MEDITERRANEAN FLAVOURS'} },
  { id:'g5', src:'https://media.jet2.com/is/image/jet2/CTA_88615_Grand_Hotel_Timeo__A_Belmond_Hotel_1224_02?dpr=off&qlt=85&wid=3840', cat:'terrace', label:{hy:'ԸՆԹՐԻՔ ԲԱՑ ԵՐԿՆՔԻ ՏԱԿ',ru:'УЖИН ПОД ОТКРЫТЫМ НЕБОМ',en:'DINNER AL FRESCO'} },
  { id:'g6', src:'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1800&q=82', cat:'food', label:{hy:'ՁԵՌԱԳՈՐԾ ՊԱՍՏԱ',ru:'ДОМАШНЯЯ ПАСТА',en:'HANDMADE PASTA'} },
  { id:'g7', src:'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1800&q=82', cat:'food', label:{hy:'ԹԱՐՄ ԲԱՂԱԴՐԻՉՆԵՐ',ru:'СВЕЖИЕ ИНГРЕДИЕНТЫ',en:'FRESH INGREDIENTS'} },
  { id:'g8', src:'https://media.cntraveler.com/photos/5d88ebf5db6acf000833e65f/16%3A9/w_2560%2Cc_limit/Euphoria-Retreat_2019_HighRes-84.jpg', cat:'terrace', label:{hy:'ԵՐԵԿՈՅԱՆ ՊԱՀԵՐ',ru:'ВЕЧЕРНИЕ МОМЕНТЫ',en:'EVENINGS AT SOREL'} }
].map(g => ({ demo: true, ...g }));

/* Repair an older broken gallery URL already saved in visitors' localStorage. */
(function migrateBrokenGalleryImage() {
  const saved = dbGet(LS.gallery, null);
  if (!Array.isArray(saved)) return;
  const oldUrl = 'https://www.guiadasemana.com.br/contentFiles/image/opt_w720h445/2023/03/FEA/69862_mii-rooftop-massa-risoni-com-polvo-grelhado-tomate-burrata-foto-neuton-araujo-3.jpg';
  const replacement = 'assets/seafood-platter.jpg';
  let changed = false;
  const repaired = saved.map(item => {
    if (item && typeof item.src === 'string' && item.src === oldUrl) {
      changed = true;
      return { ...item, src: replacement };
    }
    return item;
  });
  if (changed) dbSet(LS.gallery, repaired);
})();

/* ================================ REVIEWS =================================== */
const DEFAULT_REVIEWS = [];


/* ================================ STAFF ===================================== */
const DEFAULT_STAFF = [
  { id:'s1', name:'Demo Manager', role:'manager' },
  { id:'s2', name:'Demo Chef', role:'chef' }
];
const ROLE_LABELS = {
  manager:{hy:'Մենեջեր',ru:'Менеджер',en:'Manager'},
  waiter:{hy:'Մատուցող',ru:'Официант',en:'Waiter'},
  chef:{hy:'Խոհարար',ru:'Повар',en:'Chef'},
  host:{hy:'Հոստես',ru:'Хостес',en:'Host'}
};

/* ================================ BOOKINGS / ORDERS labels ================= */
const BOOKING_STATUS_LABELS = {
  pending:   {hy:'Սպասում է հաստատման',ru:'Ожидает подтверждения',en:'Pending confirmation'},
  confirmed: {hy:'Հաստատված',ru:'Подтверждено',en:'Confirmed'},
  cancelled: {hy:'Չեղարկված',ru:'Отменено',en:'Cancelled'},
  completed: {hy:'Ավարտված',ru:'Завершено',en:'Completed'}
};
const ORDER_STATUS_LABELS = {
  new:        {hy:'Նոր',ru:'Новый',en:'New'},
  accepted:   {hy:'Ընդունված',ru:'Принят',en:'Accepted'},
  preparing:  {hy:'Պատրաստվում է',ru:'Готовится',en:'Preparing'},
  ready:      {hy:'Պատրաստ է',ru:'Готов',en:'Ready'},
  completed:  {hy:'Ավարտված',ru:'Завершён',en:'Completed'},
  cancelled:  {hy:'Չեղարկված',ru:'Отменён',en:'Cancelled'}
};

function seedDefaultData() {
  if (dbGet(LS.seeded, false)) return;
  dbSet(LS.tables, DEFAULT_TABLES);
  dbSet(LS.menu, DEFAULT_MENU);
  dbSet(LS.gallery, DEFAULT_GALLERY);
  dbSet(LS.reviews, DEFAULT_REVIEWS);
  dbSet(LS.staff, DEFAULT_STAFF);
  dbSet(LS.settings, DEFAULT_SETTINGS);
  dbSet(LS.requests, []);
  dbSet(LS.bookings, []);
  dbSet(LS.orders, []);
  dbSet(LS.seeded, true);
}
seedDefaultData();

/* ================================ i18n ====================================== */
/* Default language is Armenian — that text already lives directly in the HTML.
   This dictionary only needs RU/EN; the app captures the original Armenian
   markup at load time and restores it when the visitor switches back to hy. */
const STR = {
  /* hy is the default language and already lives in index.html's markup, but
     a handful of strings are built dynamically in JS (toasts, buttons drawn
     into innerHTML, validation messages) rather than sitting in tagged DOM —
     those need a real Armenian value here too, or t() would print the raw
     key. Keeping a full hy table also makes this dictionary self-consistent. */
  hy: {
    'nav.home':'Գլխավոր','nav.menu':'Մենյու','nav.tables':'Դահլիճի սխեման','nav.gallery':'Պատկերասրահ','nav.about':'Մեր մասին','nav.reservation':'Ամրագրում','nav.contact':'Կապ','nav.call':'Զանգահարել <span>↗</span>',
    'hero.eyebrow':'ԵՐԵՎԱՆ · ՀԱՅԱՍՏԱՆ','hero.title':'Միջերկրածովյան համեր՝<br>մեկ սեղանի<br><em>շուրջ։</em>','hero.copy':'Մի սեղան, որտեղ սեզոնային մթերքները, հարուստ համերն ու ջերմ հանդիպումները միավորվում են։','hero.cta1':'Բացահայտել խոհանոցը <span>↗</span>','hero.cta2':'Մեր պատմությունը <span>↓</span>','hero.sidenote':'MEDITERRANEAN TABLE <b>—</b> 12:00–23:00','hero.scroll':'ՈԼՈՐԵՔ ՆԵՐՔԵՎ',
    'intro.kicker':'SOREL EXPERIENCE','intro.title':'Ամեն ինչ սկսվում է<br>համից և <em>մթնոլորտից։</em>','intro.lead':'SOREL Mediterranean Kitchen-ում յուրաքանչյուր այց փոքրիկ դադար է առօրյայից։','intro.body':'Սեզոնային բաղադրիչներ, ձեռագործ պաստա, թարմ ծովամթերք և բաց կրակի վրա պատրաստված ուտեստներ՝ պարզ ու ազնիվ մատուցմամբ։','intro.link':'Գտնել մեզ <span>↗</span>','stat1.label':'Բացում ենք','stat2.label':'Փակում ենք','stat3.label':'Սեզոնային ընտրանի',
    'menuhome.kicker':'FROM OUR KITCHEN','menuhome.title':'Համերի փոքրիկ<br><em>ճամփորդություն։</em>','menuhome.sub':'Ավանդական մոտեցում՝ ժամանակակից մատուցմամբ։ Բացահայտեք մեր ընտրանիի գլխավոր ուղղությունները։','menuhome.note':'* Ամբողջական մենյուն և գները տես՝','menuhome.linktext':'Մենյու',
    'quote.text':'Համերը միավորում են։<br><em>Մնացեք մի փոքր երկար։</em>',
    'galleryhome.kicker':'A LITTLE LOOK INSIDE','galleryhome.title':'Մթնոլորտը՝<br><em>մանրամասների մեջ։</em>','galleryhome.cta':'Դիտել ամբողջ պատկերասրահը <span>↗</span>',
    'reviews.kicker':'WHAT GUESTS SAY','reviews.title':'Հյուրերի <em>տպավորությունները։</em>',
    'menupage.kicker':'FROM OUR KITCHEN','menupage.title':'Մեր <em>մենյուն։</em>','menupage.sub':'Ամբողջական ընտրանի՝ սկսած թեթև խորտիկներից մինչև հիմնական ուտեստներ և աղանդեր։ Գները նշված են հայկական դրամով (֏)։',
    'menu.search':'Փնտրել ուտեստ…','menu.all':'Բոլորը','menu.note':'* Լուսանկարները ցուցադրական են, գները կարող են փոփոխվել ռեստորանի կողմից։','menu.add':'Ավելացնել','menu.details':'Մանրամասն','menu.empty':'Ոչինչ չի գտնվել։ Փորձեք այլ որոնում։',
    'cart.title':'Ձեր պատվերը','cart.empty':'Առայժմ դատարկ է — ավելացրեք ուտեստներ մենյուից։','cart.total':'Ընդամենը','cart.clear':'Մաքրել','cart.checkout':'Ձևակերպել պատվերը','cart.dinein':'Սեղանի մոտ','cart.pickup':'Ինքնուրույն վերցնել','cart.name':'Անուն','cart.phone':'Հեռախոս','cart.table':'Սեղանի համարը','cart.submit':'Ուղարկել պատվերը','cart.success':'Պատվերն ուղարկված է։ Շուտով կհաստատենք։','cart.open':'Պատվեր',
    'tables.kicker':'HALL MAP','tables.title':'Դահլիճի <em>սխեման։</em>','tables.sub':'SOREL-ի ինտերակտիվ հատակագիծը․ ընտրեք սեղանը՝ մանրամասները տեսնելու համար, կամ ամրագրեք այն հենց այստեղից։','tables.filter':'Նվազագույն տեղերի քանակ','tables.book':'Ամրագրել այս սեղանը','tables.capacity':'Տեղերի քանակ','tables.zone':'Գոտի','tables.status':'Կարգավիճակ','tables.close':'Փակել','tables.reset':'Վերակայել տեսքը','tables.guests.short':'տեղ',
    'reservation.kicker':'RESERVATION','reservation.title':'Ամրագրել <em>սեղան։</em>','reservation.sub':'Լրացրեք ձևը, և մենք կկապվենք ձեզ հետ՝ հաստատելու ամրագրումը։ Կամ զանգահարեք՝',
    'form.name':'Անուն *','form.phone':'Հեռախոս *','form.date':'Ամսաթիվ *','form.time':'Ժամ *','form.guests':'Հյուրեր *','form.note':'Նշումներ','form.promo':'Պրոմոկոդ (եթե կա)','form.selectedTable':'Ընտրված սեղան','form.seeTables':'Ցուցադրել ազատ սեղանները <span>↗</span>','form.submit':'Ուղարկել ամրագրումը <span>↗</span>','form.notePh':'Հատուկ ցանկություններ, ալերգիաներ...',
    'about.kicker':'ABOUT','about.title':'Մեր <em>պատմությունը։</em>','about.lead':'SOREL-ը ստեղծվել է որպես ժամանակակից միջերկրածովյան խոհանոցի և հայկական հյուրընկալության հանդիպման վայր։','about.p1':'Մենք հավատում ենք, որ լավ խոհանոցը սկսվում է լավ բաղադրիչներից։ Մեր խոհանոցում ձիթապտղի յուղը, ցիտրուսները, թարմ խոտաբույսերն ու սեզոնային մթերքները դառնում են պարզ, հիշվող ուտեստներ։','about.p2':'Մեր մոտեցումը համադրում է Միջերկրական ծովի հարավային ափերի խոհանոցը տեղական հայկական մթերքների հետ։ Ամեն ուտեստ պատրաստվում է ուշադրությամբ՝ առանց ավելորդ բարդության։','about.cta':'Ամրագրել սեղան <span>↗</span>','value1.title':'Որակ','value1.text':'Միայն թարմ բաղադրիչներ և ուշադրություն ամեն մանրուքի նկատմամբ։','value2.title':'Մթնոլորտ','value2.text':'Ջերմ, հանգիստ և ոգեշնչող միջավայր՝ ընկերների և ընտանիքի հետ հանդիպումների համար։','value3.title':'Թարմություն','value3.text':'Թարմ խոտաբույսեր, ցիտրուսներ և սեզոնային մթերքներ՝ ամեն ափսեում։',
    'contact.kicker':'CONTACT','contact.title':'Կապ <em>մեզ հետ։</em>','contact.left.title':'Ձեր սեղանը<br><em>սպասում է։</em>','contact.left.text':'Պլանավորո՞ւմ եք հանդիպում, ընտանեկան ընթրիք կամ երկար երեկո՝ միջերկրածովյան սեղանի շուրջ։ Կապվեք մեզ հետ։','contact.call':'Զանգահարել հիմա <span>↗</span>','addr.label':'ՀԱՍՑԵ','phone.label':'ՀԵՌԱԽՈՍ','hours.label':'ԱՇԽԱՏԱՆՔԱՅԻՆ ԺԱՄԵՐ','hours.value':'Ամեն օր','social.label':'ՍՈՑԻԱԼԱԿԱՆ ԷՋԵՐ','whatsapp':'Գրել WhatsApp ↗','map.open':'Բացել քարտեզը ↗','map.find':'FIND US',
    'review.kicker':'YOUR OPINION','review.title':'Թողնել <em>կարծիք։</em>','review.name':'Ձեր անունը','review.text':'Ձեր կարծիքը','review.rating':'Գնահատական','review.submit':'Ուղարկել կարծիքը <span>↗</span>','review.thanks':'Շնորհակալություն։ Ձեր կարծիքը կհրապարակվի մոդերացիայից հետո։',
    'footer.tagline':'Միջերկրածովյան համեր և ջերմ հանդիպումներ։','footer.rights':'SOREL MEDITERRANEAN KITCHEN','footer.top':'ՎԵՐԵՎ ↑','footer.staff':'Աշխատակիցների մուտք',
    'toast.reservationSent':'Ամրագրումն ուղարկված է','toast.reviewSent':'Կարծիքն ուղարկված է մոդերացիայի','toast.orderSent':'Պատվերն ուղարկված է','toast.favAdded':'Ավելացվեց ընտրյալների մեջ','toast.favRemoved':'Հեռացվեց ընտրյալներից','toast.waiterCalled':'Մատուցողը շուտով կգա','toast.billRequested':'Հաշիվը պատրաստվում է',
    'guest.table':'Սեղան','guest.callWaiter':'Կանչել մատուցողին','guest.requestBill':'Խնդրել հաշիվը','guest.viewMenu':'Տեսնել մենյուն','guest.welcome':'Բարի գալուստ! Ի՞նչ ենք պատվիրելու։'
  },
  ru: {
    'nav.home':'Главная','nav.menu':'Меню','nav.tables':'Схема зала','nav.gallery':'Галерея','nav.about':'О нас','nav.reservation':'Бронирование','nav.contact':'Контакты','nav.call':'Позвонить',
    'hero.eyebrow':'ЕРЕВАН · АРМЕНИЯ','hero.title':'Вкусы Средиземноморья<br>в каждом<br><em>моменте.</em>','hero.copy':'Место, где сезонные продукты, средиземноморские вкусы и тёплые встречи складываются в одно целое.','hero.cta1':'Открыть меню','hero.cta2':'Наша история','hero.sidenote':'СРЕДИЗЕМНОМОРСКИЙ СТОЛ · 12:00–23:00','hero.scroll':'ЛИСТАЙТЕ ВНИЗ',
    'intro.kicker':'SOREL EXPERIENCE','intro.title':'Всё начинается<br>со вкуса и <em>атмосферы.</em>','intro.lead':'В SOREL Mediterranean Kitchen каждый визит — маленькая пауза в будничном дне.','intro.body':'Сезонные продукты, домашняя паста, свежие морепродукты и блюда с открытого огня — в простой и выразительной подаче.','intro.link':'Найти нас','stat1.label':'Открываемся','stat2.label':'Завершаем день','stat3.label':'Сезонная подборка',
    'menuhome.kicker':'FROM OUR KITCHEN','menuhome.title':'Небольшое<br>путешествие <em>по вкусам.</em>','menuhome.sub':'Традиционный подход с современной подачей. Познакомьтесь с главными направлениями нашего меню.','menuhome.note':'* Полное меню и цены — на странице','menuhome.linktext':'Меню',
    'quote.text':'Хорошие вечера не спешат.<br><em>Останьтесь подольше.</em>',
    'galleryhome.kicker':'A LITTLE LOOK INSIDE','galleryhome.title':'Атмосфера<br>в <em>деталях.</em>','galleryhome.cta':'Смотреть всю галерею',
    'reviews.kicker':'WHAT GUESTS SAY','reviews.title':'Впечатления <em>гостей.</em>',
    'menupage.kicker':'MENU · FROM OUR KITCHEN','menupage.title':'Наше <em>меню.</em>','menupage.sub':'Полный выбор — от лёгких закусок до основных блюд и десертов. Цены указаны в армянских драмах (֏).',
    'menu.search':'Поиск блюда…','menu.all':'Все','menu.note':'* Фото иллюстративные, цены могут быть изменены ресторатором.','menu.add':'В заказ','menu.details':'Подробнее','menu.empty':'Ничего не найдено. Попробуйте другой запрос.',
    'cart.title':'Ваш заказ','cart.empty':'Пока пусто — добавьте блюда из меню.','cart.total':'Итого','cart.clear':'Очистить','cart.checkout':'Оформить заказ','cart.dinein':'За столиком','cart.pickup':'С собой','cart.name':'Имя','cart.phone':'Телефон','cart.table':'Номер столика','cart.submit':'Отправить заказ','cart.success':'Заказ отправлен! Мы скоро его подтвердим.','cart.open':'Заказ',
    'tables.kicker':'HALL MAP','tables.title':'Схема <em>зала.</em>','tables.sub':'Интерактивный план SOREL — выберите столик, чтобы увидеть детали, или забронируйте его прямо отсюда.','tables.filter':'Мин. вместимость','tables.book':'Забронировать этот столик','tables.capacity':'Вместимость','tables.zone':'Зона','tables.status':'Статус','tables.close':'Закрыть','tables.reset':'Сбросить вид','tables.guests.short':'мест',
    'reservation.kicker':'RESERVATION','reservation.title':'Забронировать <em>столик.</em>','reservation.sub':'Заполните форму, и мы свяжемся с вами для подтверждения. Или позвоните:',
    'form.name':'Имя *','form.phone':'Телефон *','form.date':'Дата *','form.time':'Время *','form.guests':'Гостей *','form.note':'Комментарий','form.promo':'Промокод (если есть)','form.selectedTable':'Выбранный столик','form.seeTables':'Показать свободные столики','form.submit':'Отправить бронирование','form.notePh':'Особые пожелания, аллергии…',
    'about.kicker':'ABOUT','about.title':'Наша <em>история.</em>','about.lead':'SOREL создан как место встречи современной средиземноморской кухни и армянского гостеприимства.','about.p1':'Мы верим, что хорошая кухня начинается с хороших продуктов. Оливковое масло, цитрусы, свежие травы и сезонные ингредиенты становятся основой простых и выразительных блюд.','about.p2':'Наш подход соединяет кухни южного Средиземноморья с местными армянскими продуктами. Каждое блюдо готовится внимательно, без лишней сложности.','about.cta':'Забронировать столик','value1.title':'Качество','value1.text':'Только свежие продукты и внимание к каждой детали.','value2.title':'Атмосфера','value2.text':'Тёплая, спокойная и вдохновляющая среда для встреч с друзьями и семьёй.','value3.title':'Свежесть','value3.text':'Свежие травы, цитрусы и сезонные продукты — в каждой тарелке.',
    'contact.kicker':'CONTACT','contact.title':'Связаться <em>с нами.</em>','contact.left.title':'Ваш столик<br><em>уже ждёт.</em>','contact.left.text':'Планируете встречу, семейный ужин или долгий вечер за средиземноморским столом? Свяжитесь с нами.','contact.call':'Позвонить сейчас','addr.label':'АДРЕС','phone.label':'ТЕЛЕФОН','hours.label':'ЧАСЫ РАБОТЫ','hours.value':'Ежедневно','social.label':'СОЦСЕТИ','whatsapp':'Написать в WhatsApp','map.open':'Открыть карту','map.find':'НАС ЛЕГКО НАЙТИ',
    'review.kicker':'YOUR OPINION','review.title':'Оставить <em>отзыв.</em>','review.name':'Ваше имя','review.text':'Ваш отзыв','review.rating':'Оценка','review.submit':'Отправить отзыв','review.thanks':'Спасибо! Ваш отзыв появится после проверки модератором.',
    'footer.tagline':'Средиземноморские вкусы и тёплые встречи.','footer.rights':'SOREL MEDITERRANEAN KITCHEN','footer.top':'НАВЕРХ','footer.staff':'Вход для персонала',
    'toast.reservationSent':'Бронирование отправлено','toast.reviewSent':'Отзыв отправлен на модерацию','toast.orderSent':'Заказ отправлен','toast.favAdded':'Добавлено в избранное','toast.favRemoved':'Удалено из избранного','toast.waiterCalled':'Официант уже идёт к вам','toast.billRequested':'Счёт уже готовят',
    'guest.table':'Столик','guest.callWaiter':'Позвать официанта','guest.requestBill':'Попросить счёт','guest.viewMenu':'Смотреть меню','guest.welcome':'Добро пожаловать! Что будем заказывать?'
  },
  en: {
    'nav.home':'Home','nav.menu':'Menu','nav.tables':'Hall Map','nav.gallery':'Gallery','nav.about':'About','nav.reservation':'Reservation','nav.contact':'Contact','nav.call':'Call now',
    'hero.eyebrow':'YEREVAN · ARMENIA','hero.title':'The Mediterranean<br>on your<br><em>table.</em>','hero.copy':'A place where seasonal ingredients, Mediterranean flavours and warm gatherings come together.','hero.cta1':'Explore the kitchen','hero.cta2':'Our story','hero.sidenote':'MEDITERRANEAN TABLE · 12:00–23:00','hero.scroll':'SCROLL DOWN',
    'intro.kicker':'SOREL EXPERIENCE','intro.title':'It all starts<br>with flavour and <em>feeling.</em>','intro.lead':'At SOREL Mediterranean Kitchen, every visit is a small pause from everyday life.','intro.body':'Seasonal produce, handmade pasta, fresh seafood and open-fire cooking, served with warmth and simplicity.','intro.link':'Find us','stat1.label':'We open','stat2.label':'We close the day','stat3.label':'Seasonal selection',
    'menuhome.kicker':'FROM OUR KITCHEN','menuhome.title':'A small<br>journey of <em>flavour.</em>','menuhome.sub':'A traditional approach with modern presentation. Discover the main directions of our selection.','menuhome.note':'* See the full menu and prices on the','menuhome.linktext':'Menu',
    'quote.text':'Good moments don\'t rush.<br><em>Enjoy them here.</em>',
    'galleryhome.kicker':'A LITTLE LOOK INSIDE','galleryhome.title':'Atmosphere<br>in the <em>details.</em>','galleryhome.cta':'View the full gallery',
    'reviews.kicker':'WHAT GUESTS SAY','reviews.title':'Guest <em>impressions.</em>',
    'menupage.kicker':'MENU · FROM OUR KITCHEN','menupage.title':'Our <em>menu.</em>','menupage.sub':'The full selection — from light bites to main dishes and desserts. Prices are shown in Armenian dram (֏).',
    'menu.search':'Search a dish…','menu.all':'All','menu.note':'* Photos are illustrative; prices may be changed by the restaurant.','menu.add':'Add to order','menu.details':'Details','menu.empty':'Nothing found. Try a different search.',
    'cart.title':'Your order','cart.empty':'Still empty — add dishes from the menu.','cart.total':'Total','cart.clear':'Clear','cart.checkout':'Place order','cart.dinein':'At the table','cart.pickup':'Pickup','cart.name':'Name','cart.phone':'Phone','cart.table':'Table number','cart.submit':'Send order','cart.success':'Order sent! We will confirm it shortly.','cart.open':'Order',
    'tables.kicker':'HALL MAP','tables.title':'Hall <em>map.</em>','tables.sub':'SOREL\'s interactive floor plan — pick a table to see its details, or book it right from here.','tables.filter':'Min. capacity','tables.book':'Book this table','tables.capacity':'Capacity','tables.zone':'Zone','tables.status':'Status','tables.close':'Close','tables.reset':'Reset view','tables.guests.short':'seats',
    'reservation.kicker':'RESERVATION','reservation.title':'Book a <em>table.</em>','reservation.sub':'Fill in the form and we\'ll contact you to confirm. Or call:',
    'form.name':'Name *','form.phone':'Phone *','form.date':'Date *','form.time':'Time *','form.guests':'Guests *','form.note':'Note','form.promo':'Promo code (if any)','form.selectedTable':'Selected table','form.seeTables':'Show available tables','form.submit':'Send reservation','form.notePh':'Special requests, allergies…',
    'about.kicker':'ABOUT','about.title':'Our <em>story.</em>','about.lead':'SOREL was imagined as a meeting point for modern Mediterranean cooking and Armenian hospitality.','about.p1':'We believe good cooking starts with excellent ingredients. Olive oil, citrus, fresh herbs and seasonal produce become simple, memorable dishes.','about.p2':'Our approach brings the flavours of the southern Mediterranean together with local Armenian produce. Every plate is prepared with care and without unnecessary fuss.','about.cta':'Book a table','value1.title':'Quality','value1.text':'Only fresh ingredients and attention to every detail.','value2.title':'Atmosphere','value2.text':'A warm, calm and inspiring setting for gatherings with friends and family.','value3.title':'Freshness','value3.text':'Fresh herbs, citrus and seasonal produce in every plate.',
    'contact.kicker':'CONTACT','contact.title':'Get in <em>touch.</em>','contact.left.title':'Your table<br><em>is waiting.</em>','contact.left.text':'Planning a gathering, a family dinner or a long evening around a Mediterranean table? Get in touch.','contact.call':'Call now','addr.label':'ADDRESS','phone.label':'PHONE','hours.label':'OPENING HOURS','hours.value':'Daily','social.label':'SOCIAL','whatsapp':'Message on WhatsApp','map.open':'Open the map','map.find':'FIND US',
    'review.kicker':'YOUR OPINION','review.title':'Leave a <em>review.</em>','review.name':'Your name','review.text':'Your review','review.rating':'Rating','review.submit':'Send review','review.thanks':'Thank you! Your review will appear after moderation.',
    'footer.tagline':'Mediterranean flavours and warm gatherings.','footer.rights':'SOREL MEDITERRANEAN KITCHEN','footer.top':'BACK TO TOP','footer.staff':'Staff login',
    'toast.reservationSent':'Reservation sent','toast.reviewSent':'Review sent for moderation','toast.orderSent':'Order sent','toast.favAdded':'Added to favourites','toast.favRemoved':'Removed from favourites','toast.waiterCalled':'A waiter is on the way','toast.billRequested':'Your bill is being prepared',
    'guest.table':'Table','guest.callWaiter':'Call a waiter','guest.requestBill':'Request the bill','guest.viewMenu':'View menu','guest.welcome':'Welcome! What would you like to order?'
  }
};
/* Admin-panel-only strings (admin.html also starts in Armenian, same capture mechanism) */
const ADMIN_STR = {
  hy: {
    'a.login.title':'Աշխատակիցների մուտք','a.login.sub':'SOREL Mediterranean Kitchen կառավարման վահանակ','a.login.user':'Օգտանուն','a.login.pass':'Գաղտնաբառ','a.login.btn':'Մուտք','a.login.demo':'Դեմո մուտք','a.login.error':'Սխալ օգտանուն կամ գաղտնաբառ',
    'a.nav.dashboard':'Դաշբորդ','a.nav.tables':'Սեղաններ','a.nav.bookings':'Ամրագրումներ','a.nav.orders':'Պատվերներ','a.nav.menu':'Մենյու','a.nav.gallery':'Պատկերասրահ','a.nav.reviews':'Կարծիքներ','a.nav.settings':'Կարգավորումներ','a.nav.staff':'Աշխատակիցներ','a.nav.logout':'Ելք','a.nav.site':'Բացել կայքը',
    'a.dash.title':'Ընդհանուր պատկեր՝ այսօր','a.dash.todayBookings':'Ամրագրումներ այսօր','a.dash.ordersToday':'Պատվերներ այսօր','a.dash.revenueToday':'Եկամուտ այսօր','a.dash.revenueAll':'Ընդհանուր եկամուտ (դեմո)','a.dash.freeTables':'Ազատ սեղաններ','a.dash.occupiedTables':'Զբաղված սեղաններ','a.dash.pending':'Սպասում են հաստատման','a.dash.activeOrders':'Ակտիվ պատվերներ','a.dash.guestsToday':'Հյուրեր այսօր','a.dash.week':'Վերջին 7 օրում','a.dash.month':'Վերջին 30 օրում','a.dash.visits':'Այցելություններ կայք (դեմո հաշվիչ)','a.dash.requests':'Հյուրերի հարցումներ',
    'a.tables.title':'Սեղանների կառավարում','a.tables.add':'Ավելացնել սեղան','a.tables.edit':'Խմբագրել','a.tables.delete':'Ջնջել','a.tables.number':'Համար','a.tables.capacity':'Տեղերի քանակ','a.tables.zone':'Գոտի','a.tables.status':'Կարգավիճակ','a.tables.save':'Պահպանել','a.tables.qr':'Մենյուի QR կոդ',
    'a.bookings.title':'Ամրագրումներ','a.bookings.all':'Բոլորը','a.bookings.confirm':'Հաստատել','a.bookings.cancel':'Չեղարկել','a.bookings.complete':'Ավարտել','a.bookings.export':'Արտահանել CSV',
    'a.orders.title':'Պատվերներ','a.orders.total':'Գումար',
    'a.menu.title':'Մենյուի կառավարում','a.menu.add':'Ավելացնել ուտեստ','a.menu.hide':'Թաքցնել','a.menu.show':'Ցուցադրել','a.menu.popular':'Հայտնի',
    'a.gallery.title':'Պատկերասրահի կառավարում','a.gallery.add':'Ավելացնել լուսանկար','a.gallery.url':'Նկարի հղում',
    'a.reviews.title':'Կարծիքների մոդերացիա','a.reviews.approve':'Հրապարակել','a.reviews.reject':'Ջնջել',
    'a.settings.title':'Ռեստորանի կարգավորումներ','a.settings.save':'Պահպանել կարգավորումները','a.settings.saved':'Կարգավորումները պահպանված են',
    'a.staff.title':'Աշխատակիցներ և դերեր','a.staff.add':'Ավելացնել աշխատակից',
    'a.common.cancel':'Չեղարկել','a.common.close':'Փակել','a.common.name':'Անուն','a.common.phone':'Հեռախոս','a.common.date':'Ամսաթիվ','a.common.time':'Ժամ','a.common.guests':'Հյուրեր','a.common.table':'Սեղան','a.common.status':'Կարգավիճակ','a.common.actions':'Գործողություններ','a.common.price':'Գին','a.common.category':'Կատեգորիա',
    'addr.label':'ՀԱՍՑԵ','phone.label':'ՀԵՌԱԽՈՍ'
  },
  ru: {
    'a.login.title':'Вход для персонала','a.login.sub':'Панель управления SOREL Mediterranean Kitchen','a.login.user':'Логин','a.login.pass':'Пароль','a.login.btn':'Войти','a.login.demo':'Демо-доступ','a.login.error':'Неверный логин или пароль',
    'a.nav.dashboard':'Дашборд','a.nav.tables':'Столики','a.nav.bookings':'Бронирования','a.nav.orders':'Заказы','a.nav.menu':'Меню','a.nav.gallery':'Галерея','a.nav.reviews':'Отзывы','a.nav.settings':'Настройки','a.nav.staff':'Сотрудники','a.nav.logout':'Выйти','a.nav.site':'Открыть сайт',
    'a.dash.title':'Обзор на сегодня','a.dash.todayBookings':'Бронирований сегодня','a.dash.ordersToday':'Заказов сегодня','a.dash.revenueToday':'Выручка сегодня','a.dash.revenueAll':'Общая выручка (демо)','a.dash.freeTables':'Свободных столиков','a.dash.occupiedTables':'Занятых столиков','a.dash.pending':'Ожидают подтверждения','a.dash.activeOrders':'Активных заказов','a.dash.guestsToday':'Гостей сегодня','a.dash.week':'За 7 дней','a.dash.month':'За 30 дней','a.dash.visits':'Визиты на сайт (демо-счётчик)','a.dash.requests':'Запросы от гостей',
    'a.tables.title':'Управление столиками','a.tables.add':'Добавить столик','a.tables.edit':'Редактировать','a.tables.delete':'Удалить','a.tables.number':'Номер','a.tables.capacity':'Вместимость','a.tables.zone':'Зона','a.tables.status':'Статус','a.tables.save':'Сохранить','a.tables.qr':'QR-код меню',
    'a.bookings.title':'Бронирования','a.bookings.all':'Все','a.bookings.confirm':'Подтвердить','a.bookings.cancel':'Отменить','a.bookings.complete':'Завершить','a.bookings.export':'Экспорт в CSV',
    'a.orders.title':'Заказы','a.orders.total':'Сумма',
    'a.menu.title':'Управление меню','a.menu.add':'Добавить блюдо','a.menu.hide':'Скрыть','a.menu.show':'Показать','a.menu.popular':'Популярное',
    'a.gallery.title':'Галерея','a.gallery.add':'Добавить фото','a.gallery.url':'Ссылка на изображение',
    'a.reviews.title':'Отзывы','a.reviews.approve':'Опубликовать','a.reviews.reject':'Удалить',
    'a.settings.title':'Настройки ресторана','a.settings.save':'Сохранить настройки','a.settings.saved':'Настройки сохранены',
    'a.staff.title':'Сотрудники и роли','a.staff.add':'Добавить сотрудника',
    'a.common.cancel':'Отмена','a.common.close':'Закрыть','a.common.name':'Имя','a.common.phone':'Телефон','a.common.date':'Дата','a.common.time':'Время','a.common.guests':'Гостей','a.common.table':'Столик','a.common.status':'Статус','a.common.actions':'Действия','a.common.price':'Цена','a.common.category':'Категория',
    'addr.label':'АДРЕС','phone.label':'ТЕЛЕФОН'
  },
  en: {
    'a.login.title':'Staff Login','a.login.sub':'SOREL Mediterranean Kitchen control panel','a.login.user':'Username','a.login.pass':'Password','a.login.btn':'Sign in','a.login.demo':'Demo access','a.login.error':'Wrong username or password',
    'a.nav.dashboard':'Dashboard','a.nav.tables':'Tables','a.nav.bookings':'Bookings','a.nav.orders':'Orders','a.nav.menu':'Menu','a.nav.gallery':'Gallery','a.nav.reviews':'Reviews','a.nav.settings':'Settings','a.nav.staff':'Staff','a.nav.logout':'Log out','a.nav.site':'Open website',
    'a.dash.title':'Today at a glance','a.dash.todayBookings':'Bookings today','a.dash.ordersToday':'Orders today','a.dash.revenueToday':'Revenue today','a.dash.revenueAll':'Total revenue (demo)','a.dash.freeTables':'Free tables','a.dash.occupiedTables':'Occupied tables','a.dash.pending':'Awaiting confirmation','a.dash.activeOrders':'Active orders','a.dash.guestsToday':'Guests today','a.dash.week':'Last 7 days','a.dash.month':'Last 30 days','a.dash.visits':'Site visits (demo counter)','a.dash.requests':'Guest requests',
    'a.tables.title':'Table management','a.tables.add':'Add table','a.tables.edit':'Edit','a.tables.delete':'Delete','a.tables.number':'Number','a.tables.capacity':'Capacity','a.tables.zone':'Zone','a.tables.status':'Status','a.tables.save':'Save','a.tables.qr':'Menu QR code',
    'a.bookings.title':'Bookings','a.bookings.all':'All','a.bookings.confirm':'Confirm','a.bookings.cancel':'Cancel','a.bookings.complete':'Complete','a.bookings.export':'Export CSV',
    'a.orders.title':'Orders','a.orders.total':'Total',
    'a.menu.title':'Menu management','a.menu.add':'Add dish','a.menu.hide':'Hide','a.menu.show':'Show','a.menu.popular':'Popular',
    'a.gallery.title':'Gallery','a.gallery.add':'Add photo','a.gallery.url':'Image URL',
    'a.reviews.title':'Reviews','a.reviews.approve':'Publish','a.reviews.reject':'Delete',
    'a.settings.title':'Restaurant settings','a.settings.save':'Save settings','a.settings.saved':'Settings saved',
    'a.staff.title':'Staff & roles','a.staff.add':'Add staff member',
    'a.common.cancel':'Cancel','a.common.close':'Close','a.common.name':'Name','a.common.phone':'Phone','a.common.date':'Date','a.common.time':'Time','a.common.guests':'Guests','a.common.table':'Table','a.common.status':'Status','a.common.actions':'Actions','a.common.price':'Price','a.common.category':'Category',
    'addr.label':'ADDRESS','phone.label':'PHONE'
  }
};
