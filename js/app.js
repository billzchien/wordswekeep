/* Words We Keep — main experience. Plain JS, renders from data/quotes.json. */
(() => {
  const DATA_URL = 'data/quotes.json';
  // Where a visitor's thoughts under a quote go (workers/submit, /thought). On a local preview
  // nothing is sent: the thought stays in this browser (localStorage "wwk-thoughts"), as the form
  // does with an entry (js/form.js → SUBMIT_URL); ?real in the address posts to the Worker.
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/[?&]real\b/.test(location.search);
  const THOUGHT_URL = LOCAL ? '' : 'https://api.wordswekeep.org/thought';
  const FACES_URL = 'data/faces.json'; // the quote faces' tuned settings (the library's Fonts tab)
  // A local copy's tab says so, beside the live site's (Bill, 2026-10-15)
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) document.title = `Test · ${document.title}`;

  const CATEGORIES = [
    { key: 'perspective', name: 'Perspective', desc: 'The lens we bring to life. Values, time, presence, and the search for meaning.' },
    { key: 'growth',      name: 'Growth',      desc: 'The hardships, changes, and realizations that shape who we become.' },
    { key: 'drive',       name: 'Drive',       desc: 'The work, ambition, and craft we pour into building something that matters.' },
    { key: 'community',   name: 'Community',   desc: 'The family, friends, and connections that remind us we’re not alone.' },
    { key: 'romance',     name: 'Romance',     desc: 'The joy and heartbreak of loving and being loved.' },
  ];
  const ALL = {
    key: 'all', name: 'All words',
    desc: 'Words We Keep is a collection of words from every culture, time, and corner of life, shared by the people who hold them close. Words that found you at the right time, changed how you see, and stayed engraved. It hopes to revive the good spirit of the internet, where wisdom from strangers can inspire and heal. A project by Bill, a designer based in Brooklyn. Thoughts go to hello@wordswekeep.org',
    links: [ // the first of each text in desc becomes a link (js → setDesc)
      { text: 'Bill', href: 'https://www.billchien.net' },
      { text: 'hello@wordswekeep.org', href: 'mailto:hello@wordswekeep.org' },
    ],
  };
  const CAT_BY_KEY = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));
  // Titles are set in italics for a book or a film / TV work only; everything else stays upright.
  // (Form kinds: book · film · song · poem · speech · writing · personal · other.)
  const ITALIC_KINDS = new Set(['book', 'film']);
  // The language button (tuned by Bill on a temporary page, 2026-10-06): for each language not in
  // Latin letters, the short label its own sites use, in a font of its script; size in px,
  // tracking in % of the size, nudge in tenths of a px (− up, + down: scripts sit differently in
  // the box). EN — the way back — and any Latin-script language's two-letter code (ES, FR…) are
  // set alike, by `en`; "Aa" when the language is not known. Its fonts are in index.html's links.
  const LANG_BUTTON = {
    en: { label: 'EN', font: 'Inter', weight: 500, size: 10, tracking: 4, nudge: 0 },
    zh: { label: '中', font: 'Noto Sans SC', weight: 500, size: 12, tracking: 0, nudge: -3 },
    ja: { label: 'JP', font: 'Inter', weight: 500, size: 10.5, tracking: 1.5, nudge: -1 },
    ko: { label: '한', font: 'Noto Sans KR', weight: 500, size: 13, tracking: 0, nudge: -7 },
    el: { label: 'ΕΛ', font: 'Inter', weight: 500, size: 10, tracking: 4, nudge: 0 },
    ru: { label: 'РУ', font: 'Manrope', weight: 600, size: 11, tracking: 2.5, nudge: 2 },
    uk: { label: 'УКР', font: 'Inter', weight: 500, size: 9.5, tracking: 0.5, nudge: 0 },
    ar: { label: 'عربي', font: 'Noto Sans Arabic', weight: 500, size: 9.5, tracking: 0, nudge: -17 },
    fa: { label: 'فا', font: 'IBM Plex Sans Arabic', weight: 400, size: 13.5, tracking: 0, nudge: 7 },
    ur: { label: 'اردو', font: 'Noto Sans Arabic', weight: 500, size: 11.5, tracking: 0, nudge: -5 },
    he: { label: 'עב', font: 'IBM Plex Sans Hebrew', weight: 400, size: 13, tracking: 2, nudge: -8 },
    th: { label: 'ไทย', font: 'Bai Jamjuree', weight: 500, size: 11, tracking: 0, nudge: 0 },
    hi: { label: 'हिं', font: 'Poppins', weight: 400, size: 12.5, tracking: 0, nudge: 11 },
    bn: { label: 'বাং', font: 'Hind Siliguri', weight: 400, size: 13.5, tracking: 0, nudge: 6 },
    ta: { label: 'த', font: 'Noto Sans Tamil', weight: 400, size: 13, tracking: 0, nudge: 0 },
  };
  const langLabel = (code) => (LANG_BUTTON[code] ? LANG_BUTTON[code].label : /^[a-z]{2}$/i.test(code || '') ? code.toUpperCase() : 'Aa');
  // The button's face (css .lang reads these), and its label inside a span that takes the nudge.
  function langButtonInner(code) {
    const b = LANG_BUTTON[code] || { ...LANG_BUTTON.en, label: langLabel(code) };
    const style = `--lb-font: '${b.font}'; --lb-weight: ${b.weight}; --lb-size: ${b.size}px; --lb-track: ${b.tracking / 100}em; --lb-nudge: ${b.nudge / 10}px`;
    return { style, html: `<span>${esc(b.label)}</span>` };
  }

  // The quote faces (css/fonts.css; Figma: Type 310:3916). A quote names one in `font`.
  // `not`: the length tiers the face is not drawn for (Figma's boards at 20%).
  const FONTS = [
    { key: 'instrument', name: 'Instrument', not: [],
      latin: 'A1-A3 A5 A7-AB AE-B0 B4 B6-B8 BA-BB BF-107 10A-113 116-11B 11E-123 126-127 12A-12B 12E-133 136-137 139-13E 141-148 14A-14D 150-15B 15E-161 164-165 16A-17E 1CD-1CE 218-21B 237 1E80-1E85 1E9E 1EF2-1EF3 2013-2014 2018-201A 201C-201E 2022 2026 2039-203A 20AC' },
    { key: 'grotesk',    name: 'Grotesk',    not: [],
      latin: 'A1-A3 A5-B4 B6-137 139-148 14A-17E 192 1FC-1FF 218-21B 237 1E80-1E85 1EBC-1EBD 1EF2-1EF3 1EF8-1EF9 2013-2014 2018-201A 201C-201E 2020-2022 2026 2030 2039-203A 2044 20AC' },
    { key: 'round',      name: 'Round',      not: [],
      latin: 'A1-AC AE-B1 B4-B8 BA-113 116-12B 12E-13E 141-148 14A-14D 150-165 168-17E 18F 192 1A0-1A1 1AF-1B0 1E2-1E3 218-21B 237 1E0C-1E0D 1E20-1E21 1E24-1E25 1E2A-1E2B 1E34-1E3B 1E40-1E49 1E5C-1E5F 1E62-1E63 1E6C-1E6F 1E80-1E85 1E8E-1E8F 1E92-1E96 1E9E 1EA0-1EF9 2013-2014 2018-201A 201C-201E 2020 2022 2026 2032-2033 2039-203A 2044 20AC' },
    { key: 'poet',       name: 'Poet',       not: [],
      latin: 'A1-A3 A5 A7 A9-AB AD-AE B0 B2-B3 B9-BB BF-F6 F8-10F 112-121 124-125 128-131 134-137 139-13E 141-148 14C-14F 152-155 158-165 168-16F 172-17E 218-21B 237 1E9E 2013-2014 2018-201A 201C-201E 2022 2039-203A 20AC' },
    { key: 'goudy',      name: 'Goudy',      not: [],
      latin: 'A1-137 139-149 14C-17F 192 218-21B 237 2013-2014 2018-201A 201C-201E 2020 2022 2026 2039-203A 2044 20AC' },
    { key: 'sketch',     name: 'Sketch',     not: [],
      latin: 'A1-B4 B6-12B 12E-149 14C-17E 192 218-21B 237 1E80-1E85 1E9E 2013-2014 2018-201A 201C-201E 2020-2022 2026 2030 2039-203A 2044 20A3-20A4 20AC' },
    { key: 'author',     name: 'Author',     not: [],
      latin: 'A1-A9 AB AE-B1 B4 B6-B8 BB BF-107 10C-113 116-11B 122-123 12A-12B 12E-12F 131-133 136-137 139-13E 141-148 14C-14D 150-15B 15E-165 16A-16B 16E-17E 237 1E80-1E85 1E9E 1EF2-1EF3 2013-2014 2018-201A 201C-201E 2020-2022 2026 2030 2039-203A 20AC' },
    { key: 'fig',        name: 'Fig',        not: [],
      latin: 'A1-AC AE-B4 B6-127 12A-137 139-148 14A-167 16A-17E 18F 192 1FC-1FF 218-21B 237 1E80-1E85 1E9E 1EF2-1EF3 2013-2014 2018-201A 201C-201E 2020-2022 2026 2030 2039-203A 2044 20A9 20AC' },
    { key: 'stone',      name: 'Stone',      not: [],
      latin: 'A1-A9 AB AE-B1 B4 B6-B8 BB BF-EF F1-107 10A-113 116-11B 11E-123 126-127 12A-12B 12E-131 136-137 139-13E 141-148 14A-14D 150-15B 15E-167 16A-16B 16E-17E 218-21B 1E80-1E85 1EF2-1EF3 2013-2014 2018-201A 201C-201E 2020-2022 2026 2030 2039-203A 20AC' },
    { key: 'rondeau',    name: 'Rondeau',    not: [],
      latin: 'A1-AB AE-B4 B6-148 14A-17E 1E6-1E7 1FC-1FF 218-21B 232-233 237 1E80-1E85 1E9E 1EBC-1EBD 1EF2-1EF3 1EF8-1EF9 2010 2013-2014 2018-201A 201C-201E 2020-2022 2026 2030 2032-2033 2039-203A 2044 2070 2074-2079 2080-2089 20AC' },
    { key: 'curly',      name: 'Curly',     not: [],
      latin: 'A1-107 10C-113 116-11B 11E-11F 122-123 12A-12B 12E-131 136-137 139-13E 141-148 14C-14D 150-15B 15E-165 16A-16B 16E-173 178-17E 192 218-21B 2010-2027 202F-203A 2044 205F 20A9 20AC' },
    { key: 'kid',        name: 'Kid',       not: [],
      latin: 'A1-107 10C-113 116-11B 11E-11F 122-123 12A-12B 12E-131 136-137 139-13E 141-148 14C-14D 150-15B 15E-165 16A-16B 16E-173 178-17E 192 218-21B 2010-2027 202F-203A 2044 205F 20A9 20AC' },
    { key: 'king',       name: 'King',      not: [],
      latin: 'A1-A3 A5 A7-AB AD-B0 B4 B6-B8 BA-BB BF-148 14A-17E 18F 1F4-1F5 1FC-1FF 218-21B 237 1E80-1E85 1E9E 1EF2-1EF3 2011 2013-2014 2018-201A 201C-201E 2020-2022 2026 2030 2032-2033 2039-203A 20AA 20AC' },
    { key: 'auserif',    name: 'Auserif',   not: [],
      latin: 'A1-AC AE-113 116-12B 12E-132 134-137 139-148 14C-14D 150-165 168-17E 18F 192 1CD-1CE 1D1-1D2 218-21B 237 1E20-1E21 1E80-1E85 1E9E 1EBC-1EBD 1EF2-1EF3 1EF8-1EF9 2013-2014 2018-201A 201C-201E 2020-2022 2026 2030 2039-203A 2044 2070 20AC' },
    { key: 'headline',   name: 'Headline',  not: [],
      latin: 'A1-A3 A5 AB AD BB BF-CF D1-D6 D8-DD E0-EF F1-F6 F8-FD FF-101 106-107 10C-10D 110-113 12A-12B 141-144 14C-14D 152-153 15A-15B 160-161 16A-16B 178-17A 17D-17E 2010-2014 2018-2019 201C-201D 202F 205F 20AC' },
    { key: 'editorial',  name: 'Editorial', not: [],
      latin: 'A1-A9 AB-AC AE-B1 B4 B6-B8 BB-107 10A-113 116-11B 11E-123 126-127 12A-12B 12E-131 136-137 139-13E 141-148 14A-14D 150-15B 15E-167 16A-16B 16E-17E 218-21B 237 1E80-1E85 1EF2-1EF3 2013-2014 2018-201A 201C-201E 2020-2022 2026 2030 2039-203A 2044 20AC' },
  ];
  const FONT_BY_KEY = Object.fromEntries(FONTS.map((f) => [f.key, f]));
  // An original-language quote written in Latin letters (Spanish, French, Vietnamese, pinyin…)
  // is set in the quote's own face when the face has every character it needs; anything else —
  // another script, or a letter the face lacks — is set in Noto. `latin`: what a face has beyond
  // ASCII, as hex ranges (made by workers/fonts/tools/coverage.py; the same table is in
  // js/admin.js: change both). Poet's missing "…" is dealt with separately.
  const faceChars = new Map();
  function nativeInFace(text, key) {
    const face = FONT_BY_KEY[key];
    if (!face || !text) return false;
    if (!faceChars.has(key)) {
      const has = new Set();
      face.latin.split(' ').forEach((r) => { const [a, b = a] = r.split('-').map((h) => parseInt(h, 16)); for (let c = a; c <= b; c++) has.add(c); });
      faceChars.set(key, has);
    }
    const has = faceChars.get(key);
    return [...text].every((ch) => { const c = ch.codePointAt(0); return /\s/.test(ch) || (c >= 0x20 && c <= 0x7e) || has.has(c) || (ch === '…' && key === 'poet'); });
  }
  // The script an original-language quote is written in (css/fonts.css sets each in its own Noto,
  // at its own size): the one most of its letters are in. Chinese characters with any kana are
  // Japanese; with any hangul, Korean. Latin text set in Noto (a letter the face lacks) is 'latn'.
  // The same function is in js/admin.js: change both.
  const QUOTE_SCRIPTS = [['kana', /[\u3040-\u30ff]/g], ['hang', /[\uac00-\ud7af\u1100-\u11ff]/g], ['hani', /[\u3400-\u9fff]/g],
    ['cyrl', /[\u0400-\u052f]/g], ['grek', /[\u0370-\u03ff\u1f00-\u1fff]/g], ['arab', /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/g],
    ['hebr', /[\u0590-\u05ff\ufb1d-\ufb4f]/g], ['thai', /[\u0e00-\u0e7f]/g], ['deva', /[\u0900-\u097f\ua8e0-\ua8ff]/g]];
  // Traditional or simplified Chinese, told apart by characters that exist in one form only
  // (說/说, 這/这, 們/们…); a tie goes by the author's country (Taiwan, Hong Kong, Macau:
  // traditional). Set in Noto TC or SC (css/fonts.css, .n-hant).
  const HANT_ONLY = /[說這們過時會來個為與學國對開關麼見現發經長點無還將當動從實後問進間頭東車門書話認樣電種總體歲氣讓應議處覺親邊雖萬誰聽廣際隊陽燈愛歡飛龍風馬鳥魚謂緣遠漸塊積塵習樂淚夢聲憶戀讀寫語衛華葉燒紅綠線給結終錯鐘難歷戰爭張紀記許該誤調請謝識變義藝劇嗎麗歐傳價優億盡屬歸斷雙舊雜響顏顯驗滿漢灣熱爾獨環畫盤確禮離筆節糧級細網練織臉興舉藥虛蘭術補視觀計訴詩詞試誠論證讚貝負財貨貴買費賣質輕載輪農運達遲選遺郵鄉醫釋鐵錢閉陳隨險雞靜韓頁順須預領題願類飯館驚齊齒]/g;
  const HANS_ONLY = /[说这们过时会来个为与学国对开关么见现发经长点无还将当动从实后问进间头东车门书话认样电种总体岁气让应议处觉亲边虽万谁听广际队阳灯爱欢飞龙风马鸟鱼谓缘远渐块积尘习乐泪梦声忆恋读写语卫华叶烧红绿线给结终错钟难历战争张纪记许该误调请谢识变义艺剧吗丽欧传价优亿尽属归断双旧杂响颜显验满汉湾热尔独环画盘确礼离笔节粮级细网练织脸兴举药虚兰术补视观计诉诗词试诚论证赞贝负财货贵买费卖质轻载轮农运达迟选遗邮乡医释铁钱闭陈随险鸡静韩页顺须预领题愿类饭馆惊齐齿]/g;
  const isHant = (text, country, otherwise) => {
    const t = (text.match(HANT_ONLY) || []).length, s = (text.match(HANS_ONLY) || []).length;
    return t !== s ? t > s : otherwise != null ? otherwise : ['TW', 'HK', 'MO'].includes(country);
  };
  // A typed run that does not tell (目送, a name) follows the quote it belongs to: every field
  // and the original together (set as the notes are drawn).
  let quoteHant = false;
  const quoteIsHant = (q) => isHant([q.originalLanguage && q.originalLanguage.text, q.author && q.author.name, q.author && q.author.nativeName,
    q.source && q.source.title, q.context, q.reflection, q.keptBy, ...(q.annotations || []).map((a) => a.explanation)].filter(Boolean).join(' '), q.author && q.author.country);
  function quoteScript(text, country) {
    const n = Object.fromEntries(QUOTE_SCRIPTS.map(([k, re]) => [k, (text.match(re) || []).length]));
    if (n.kana) return 'jpan';
    if (n.hang) return 'kore';
    const [best, count] = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    if (best === 'hani' && count) return isHant(text, country) ? 'hant' : 'hans';
    return count ? best : 'latn';
  }
  const RTL_SCRIPTS = new Set(['arab', 'hebr']);
  const DEFAULT_FONT = 'instrument', LONG_FONT = 'goudy'; // a quote with no face of its own: Instrument, or Goudy when it is long
  const FONT_FILES = ['grotesk', 'poet', 'sketch', 'author', 'fig', 'stone', 'rondeau', 'curly', 'kid', 'king', 'auserif', 'headline', 'editorial']; // the licensed faces, by name (the Google fonts come from the same Worker, by css2)

  // A shuffled copy (Fisher–Yates). The deck is dealt once per visit / per category, so ↑ and ↓
  // stay consistent within it, but the order is never the archive's numbering.
  const shuffle = (list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // What this browser has seen (localStorage wwk-seen: quote id → when it was last on screen, in
  // minutes; Bill, 2026-10-14): a deck is dealt with the quotes never seen first, at random, then
  // the ones seen longest ago — so each visit most likely opens on something new, however large
  // the collection grows. Site data blocked: a plain shuffle.
  const SEEN_KEY = 'wwk-seen';
  let seenIds = null;
  const seen = () => {
    if (seenIds) return seenIds;
    try { seenIds = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {}; } catch (e) { seenIds = {}; }
    return seenIds;
  };
  const markSeen = (id) => {
    seen()[id] = Math.floor(Date.now() / 60000);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(seenIds)); } catch (e) {}
  };
  const deal = (list) => { const s = seen(); return spreadFaces(shuffle(list).sort((a, b) => (s[a.id] || 0) - (s[b.id] || 0))); }; // (sort keeps the shuffle within each)
  // No face twice in a row (Bill, 2026-11-17): a quote set in the face of one of the last
  // FACE_SPREAD before it swaps for the nearest later quote that is not — so ↑ and ↓ never show
  // the same face back to back, nor (when the deck allows) two apart. When no later quote will
  // do, the rule loosens to the one before, then gives up (a category all in one face). The
  // first quote stays put; the deck goes round, so the last is kept off the first's face too.
  const FACE_SPREAD = 2;
  function spreadFaces(list) {
    const a = list.slice(), face = (q) => fontOf(q, tier(q.text));
    const fits = (f, p) => face(a[p - 1]) !== f && face(a[p]) !== f; // between p - 1 and p
    for (let i = 1; i < a.length; i++) {
      for (let k = Math.min(FACE_SPREAD, i); k >= 1; k--) {
        const near = new Set(a.slice(i - k, i).map(face));
        if (!near.has(face(a[i]))) break;
        const j = a.findIndex((q, n) => n > i && !near.has(face(q)));
        if (j > 0) { a.splice(i, 0, a.splice(j, 1)[0]); break; }
        if (k > 1) continue;
        // Nothing later will do (the end of the deck, one face left): this quote goes back into
        // a gap where it fits, and the next takes its place.
        const p = a.findIndex((q, n) => n >= 1 && n < i && fits(face(a[i]), n));
        if (p > 0) { a.splice(p, 0, a.splice(i, 1)[0]); i--; }
      }
    }
    const n = a.length;
    if (n > 2 && face(a[n - 1]) === face(a[0])) { // round the end: the last moves to a gap where it fits
      const last = a[n - 1], f = face(last);
      for (let p = 1; p < n - 1; p++) {
        if (fits(f, p) && face(a[n - 2]) !== face(a[0])) { a.splice(n - 1, 1); a.splice(p, 0, last); break; }
      }
    }
    return a;
  }
  const $ = (id) => document.getElementById(id);
  const app = $('app'), deck = $('deck'), track = $('track'), notes = $('notes');
  const mqMobile = window.matchMedia('(max-width: 599px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqHoverDesktop = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
  const regionNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
  // Names the browser's list gets wrong for this site: Apple's says "China mainland".
  const REGION_FIX = { CN: 'China' };
  const regionName = (c) => REGION_FIX[c] || (regionNames ? regionNames.of(c) : c);

  const state = {
    all: [], list: [], idx: 0,
    filter: 'all', preview: 'all',
    mode: 'main',
    original: false, // showing the original-language version of the current quote
    animating: false,
  };

  /* ---------- Helpers ---------- */

  const CJK_CHAR = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef\u3000-\u303f]/;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mod = (n, m) => ((n % m) + m) % m;
  const current = () => state.list[state.idx];
  const at = (offset) => state.list[mod(state.idx + offset, state.list.length)];

  // Fewer words → bigger type.
  // The face a quote is set in: its own if it has one that is drawn for its length.
  function fontOf(q, t) {
    const own = FONT_BY_KEY[q.font];
    if (own && !own.not.includes(t)) return own.key;
    return t === 's' || t === 'xs' ? LONG_FONT : DEFAULT_FONT;
  }

  // `cjkWeight`: what a CJK character counts as — 4 for the English words and the form's limits
  // (it carries about as much as a short word); 2 when sizing the original language, where it
  // is about as wide as two letters (Bill, 2026-10-06: a short original is set bigger).
  function tier(text, cjkWeight = 4) {
    const cjk = (text.match(/[぀-ヿ㐀-鿿가-힯]/g) || []).length;
    const weight = text.length + cjk * (cjkWeight - 1);
    if (weight <= 24) return 'xl'; // XShort (Bill, 2026-10-18): 1.5× Short
    if (weight <= 64) return 'l';
    if (weight <= 160) return 'm';
    if (weight <= 260) return 's';
    return 'xs';
  }

  // Anything typed, in a script Crimson Pro does not have (it has Latin and Vietnamese only), is
  // set in that script's Noto, sized to sit with Crimson Pro, and upright (css .n-native, .n-script):
  // · Chinese/Japanese/Korean set inside running Latin text looks oversized at the same font size,
  //   so those runs get the smaller native-script style (same as the author's native name);
  // · the others (since 2026-10-05): Cyrillic and Greek in Noto Serif, Arabic, Hebrew, Thai and
  //   Devanagari in Noto Sans — at 0.78 of the text, where Noto's x-height (53.6% of the em, the
  //   same across its scripts) meets Crimson Pro's (42.0%). Arabic and Hebrew runs read right to
  //   left on their own (dir, css isolate); a paragraph whose first letter is Arabic or Hebrew
  //   reads right to left (rtlFirst → dir="rtl"), so a full stop lands where it belongs. (Not
  //   dir="auto": it looks past the letters inside the runs' isolates and finds none.)
  const CJK_RUN = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef\u3000-\u303f]+/g;
  const SCRIPTS = [ // [class, letters, right to left]
    ['cyrl', '\\u0400-\\u052f\\u1c80-\\u1c8f\\u2de0-\\u2dff\\ua640-\\ua69f'],
    ['grek', '\\u0370-\\u03ff\\u1f00-\\u1fff'],
    ['arab', '\\u0600-\\u06ff\\u0750-\\u077f\\u08a0-\\u08ff\\ufb50-\\ufdff\\ufe70-\\ufeff', true],
    ['hebr', '\\u0590-\\u05ff\\ufb1d-\\ufb4f', true],
    ['thai', '\\u0e00-\\u0e7f'],
    ['deva', '\\u0900-\\u097f\\ua8e0-\\ua8ff'],
  ].map(([cls, letters, rtl]) => [cls, rtl, new RegExp(`[${letters}]+(?:[ \\u00a0${rtl ? '\\u060c\\u061b\\u061f\\u05be\\u05f3\\u05f4"\'.,:;!?()«»\\-' : '\'\\-'}]+[${letters}]+)*${rtl ? '[.!?…\\u061f\\u06d4]*' : ''}`, 'g')]); // (a right-to-left sentence keeps its full stop)
  // In a right-to-left paragraph, a stretch of Latin (with its own full stop) is kept left to right.
  const LTR_RUN = /[A-Za-z0-9\u00c0-\u024f][^\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]*?(?=\s*(?:[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]|$))/g;
  const ltrRuns = (escapedHtml) => escapedHtml.replace(LTR_RUN, (run) => `<span class="n-ltr" dir="ltr">${run}</span>`);
  const rtlFirst = (text) => /^[^A-Za-z\u00c0-\u024f\u0370-\u052f\u0900-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(text);
  const nativeRuns = (escapedHtml) => SCRIPTS.reduce(
    (html, [cls, rtl, re]) => html.replace(re, (run) => `<span class="n-script n-${cls}"${rtl ? ' dir="rtl"' : ''}>${run}</span>`),
    escapedHtml.replace(CJK_RUN, (run) => `<span class="n-native${!/[\u3040-\u30ff\uac00-\ud7af]/.test(run) && isHant(run, null, quoteHant) ? ' n-hant' : ''}">${run}</span>`)); // (traditional Chinese in Noto Sans TC)

  function paragraphs(text) {
    return text.split(/\n\s*\n/).map((p) => p.replace(/[​\s]+$/g, '').trim()).filter(Boolean)
      .map((p) => { const rtl = rtlFirst(p), html = esc(noOrphans(p)); return `<p${rtl ? ' dir="rtl"' : ''}>${nativeRuns(rtl ? ltrRuns(html) : html).replace(/\n/g, '<br>')}</p>`; }).join(''); // (an Arabic or Hebrew paragraph reads right to left)
  }

  /* ---------- Video: a source link to YouTube, Vimeo, TikTok or Instagram ----------
     Such a link gets the video spot in notes: a thumbnail that opens the platform's own player.
     Nothing is stored. Each platform has a public lookup (oEmbed) the page asks when the quote
     comes up: it says whether the video is there, and — Vimeo, TikTok — gives a thumbnail.
     YouTube's thumbnail has a fixed address; Instagram gives none. With no thumbnail (or none
     that loads) the spot shows the platform's logo instead (Figma 421:1179). A link to any other
     site is not a video here: the source's title is underlined and links to it.
     Music (since 2026-10-05, Figma 430:2508 / 2543 / 2603): a link to Spotify or Apple Music gets
     the same spot, square — the cover, else the platform's logo — and opens the platform's own
     player in its dark look, as wide as a video's, untouched. Spotify's lookup is its oEmbed;
     Apple's is the iTunes lookup, asked in the link's own country. */
  // Where a shared link says to start, in seconds: YouTube's "start at" (?t=90, &t=1m30s,
  // &start=90) and Vimeo's (#t=1m30s). 0 when it says nothing.
  function startOf(link) {
    const m = link.match(/[?&#](?:t|start|time_continue)=([\dhms]+)/);
    if (!m) return 0;
    if (/^\d+$/.test(m[1])) return Number(m[1]);
    const part = (u) => Number((m[1].match(new RegExp(`(\\d+)${u}`)) || [0, 0])[1]);
    return part('h') * 3600 + part('m') * 60 + part('s');
  }
  const VIDEO = {
    youtube: {
      match: (l) => (l.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/) || [])[1],
      lookup: (l) => `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(l)}`,
      player: (v) => `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&playsinline=1&rel=0${startOf(v.link) ? `&start=${startOf(v.link)}` : ''}`, // the link's own starting time is kept
      thumb: (v) => `https://i.ytimg.com/vi/${v.id}/hq720.jpg`,
      vertical: (l) => /\/shorts\//.test(l),
    },
    vimeo: {
      match: (l) => (l.match(/vimeo\.com\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)/) || [])[1],
      lookup: (l) => `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(l)}`,
      player: (v) => `https://player.vimeo.com/video/${v.id}?autoplay=1&playsinline=1${startOf(v.link) ? `#t=${startOf(v.link)}s` : ''}`,
    },
    tiktok: {
      match: (l) => (/tiktok\.com\//.test(l) ? ((l.match(/\/video\/(\d+)/) || [])[1] || 'short') : null), // a short link (vm.tiktok.com/…) has no id: the lookup gives it
      lookup: (l) => `https://www.tiktok.com/oembed?url=${encodeURIComponent(l)}`,
      player: (v) => `https://www.tiktok.com/player/v1/${v.id}?autoplay=1&rel=0`,
      vertical: () => true,
    },
    instagram: {
      match: (l) => { const m = l.match(/instagram\.com\/(?:[^/]+\/)?(p|reels?|tv)\/([\w-]+)/); return m ? `${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}` : null; },
      lookup: (l) => `https://graph.facebook.com/v25.0/instagram_oembed?url=${encodeURIComponent(l)}`,
      player: (v) => `https://www.instagram.com/${v.id}/embed/`,
      vertical: () => true,
    },
    // Music: `music` marks them; `height` is the player's (the platforms' own sizes: one song is
    // the short banner, an album or playlist the tall one with its tracks); `bg` its dark grey,
    // the container's (and the morph's) colour, so the player's rounded corners melt into it.
    spotify: {
      music: true,
      match: (l) => { const m = l.match(/open\.spotify\.com\/(?:intl-[\w-]+\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/); return m ? `${m[1]}/${m[2]}` : null; },
      lookup: (l) => `https://open.spotify.com/oembed?url=${encodeURIComponent(l)}`,
      player: (v) => `https://open.spotify.com/embed/${v.id}?theme=0`,
      bg: '#1f1f1f',
      height: (v) => (/^(track|episode)\//.test(v.id) ? 152 : 352),
    },
    apple: {
      music: true,
      match: (l) => { const m = l.match(/music\.apple\.com\/[a-z]{2}\/(album|song|playlist)\/(?:[^/?#]+\/)?([\w.-]+)/); return m ? ((l.match(/[?&]i=(\d+)/) || [])[1] || m[2]) : null; }, // a song in an album: its own id (?i=)
      // (a playlist, pl.…, has no lookup: its player is simply offered, with the logo)
      lookup: (l, v) => (/^\d+$/.test(v.id) ? `https://itunes.apple.com/lookup?id=${v.id}&country=${l.match(/music\.apple\.com\/([a-z]{2})\//)[1]}` : null),
      read: (d) => (d.resultCount ? { thumb: (d.results[0].artworkUrl100 || '').replace(/100x100bb/, '400x400bb') || null } : null),
      player: (v) => { const u = new URL(v.link), i = u.searchParams.get('i'); return `https://embed.music.apple.com${u.pathname}?${i ? `i=${i}&` : ''}theme=dark`; },
      bg: '#1c1c1e',
      height: (v) => (/[?&]i=\d+/.test(v.link) || /\/song\//.test(v.link) ? 175 : 450),
    },
  };
  const videoLink = (q) => (q.source && q.source.link) || '';
  function videoOf(q) {
    const link = videoLink(q);
    for (const [platform, p] of Object.entries(VIDEO)) {
      const id = p.match(link);
      if (!id) continue;
      if (p.music) return { platform, id, link, orientation: 'music' };
      const vertical = (q.source && q.source.orientation === 'vertical') || !!(p.vertical && p.vertical(link));
      return { platform, id, link, orientation: vertical ? 'vertical' : 'horizontal', crop: cropOf(q) };
    }
    return null;
  }
  // A video's thumbnail window, picked in the library (source.crop, since 2026-10-08): the part of
  // the platform's thumbnail to show, as shares of it { x, y, w, h }. Nothing else is stored: the
  // picture is still the platform's. Without one (or one that makes no sense), the middle.
  function cropOf(q) {
    const c = q.source && q.source.crop;
    if (!c || ![c.x, c.y, c.w, c.h].every(Number.isFinite) || c.w <= 0 || c.h <= 0 || c.w > 1 || c.h > 1) return null;
    return { x: c.x, y: c.y, w: c.w, h: c.h };
  }
  // What the platform says about a video, asked once per link: state 'ok' | 'broken' (the
  // platform answered: no such video) | 'offline' (no answer in VIDEO_WAIT_MS: blocked, or no
  // connection), and what the lookup added (a thumbnail, the id of a short link, its shape).
  const VIDEO_WAIT_MS = 4000;
  const videoInfo = new Map(); // link → { state, thumb, id, vertical, done: Promise }
  function lookupVideo(video) {
    if (!video) return null;
    if (videoInfo.has(video.link)) return videoInfo.get(video.link);
    const p = VIDEO[video.platform];
    const info = { state: 'pending', thumb: p.thumb ? p.thumb(video) : null };
    videoInfo.set(video.link, info);
    const url = p.lookup(video.link, video);
    if (!url) { info.state = 'ok'; info.done = Promise.resolve(info); return info; } // nothing to ask
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), VIDEO_WAIT_MS);
    info.done = fetch(url, { signal: stop.signal })
      .then((r) => { if (!r.ok) { info.state = 'broken'; return null; } return r.json(); })
      .then((d) => {
        if (!d) return;
        if (p.read) { d = p.read(d); if (!d) { info.state = 'broken'; return; } d = { thumbnail_url: d.thumb }; } // (Apple's answer, in oEmbed's words)
        info.state = 'ok';
        if (d.thumbnail_url && !info.thumb) info.thumb = d.thumbnail_url;
        if (d.embed_product_id) info.id = String(d.embed_product_id);
        if (Number(d.height) > Number(d.width)) info.vertical = true;
        if (info.thumb) { const warm = new Image(); warm.src = info.thumb; } // so the notes thumbnail never pops in
      })
      .catch(() => { info.state = 'offline'; })
      .then(() => { clearTimeout(timer); return info; });
    return info;
  }

  /* ---------- Quote rendering ---------- */

  // No orphans — for every piece of running text on the site (quotes, notes, context, menu
  // descriptions, annotation notes): the last line (and each line of a poem) never holds a single
  // word, a new sentence never starts with a single word left at the end of a line, and no line
  // ends on "a", "an", "of" or "from" ("the" and "is" only if the lines need it: ragBreaks). Latin: the last two words are tied with a no-break space. CJK: the last four
  // characters are tied with word joiners. Applied at render time; the data stays clean.
  const NBSP = '\u00a0', WJ = '\u2060';
  const OPENERS = 'I|we|you|he|she|it|they|my|our|your|his|her|its|their|me|us|them';
  const OPENER = new RegExp(`([.!?…:;][”’)\\]]*\\s+[“‘(\\[]*(?:[^\\s\\u00a0]{1,2}|(?:${OPENERS})(?:[’'][a-z]+)?)) (?=\\S)`, 'gi');
  // "a", "an", "of" and "from" never end a line: each is tied to the word after it (Bill,
  // 2026-10-06). Run until nothing changes, so a run of them ("of a", "from a star") is tied all
  // the way through. "the" and "is" were tied too, the same day; they are looser now (ragBreaks →
  // SOFT_END: a line avoids ending on them, unless the lines would be clearly worse).
  const TIED_WORD = /(^|[\s“‘(\[—–])(a|an|of|from) (?=\S)/gi;
  const tieWords = (line) => { for (let was; was !== line;) { was = line; line = line.replace(TIED_WORD, `$1$2${NBSP}`); } return line; };
  function noOrphans(text) {
    return text.split('\n').map((line) => {
      const chars = [...line];
      const cjk = chars.filter((ch) => CJK_CHAR.test(ch)).length;
      if (cjk > chars.length / 2) {
        if (chars.length < 8) return line;
        return chars.slice(0, -4).join('') + chars.slice(-4).join(WJ);
      }
      if (line.trim().split(/\s+/).length < 4) return tieWords(line);
      const words = tieWords(line).trimEnd().split(' ');
      const last = words.pop();
      const tied = `${words.join(' ')}${NBSP}${last}`;
      // …and no sentence may leave its opener stranded at the end of a line when the opener is
      // one or two letters, or a pronoun (OPENERS, with or without ’re ’ve ’ll…):
      // "stop. They / keep going." → the opener is tied to the word after it and both go to the
      // next line. Other openers ("The", "When") are left alone: tying every one left lines
      // short whenever the pair didn't fit.
      return tied.replace(OPENER, `$1${NBSP}`);
    }).join('\n');
  }


  // Wrap annotated words (first occurrence each) in the quote as shown. An annotation belongs to the
  // English words or (in: 'original', since 2026-10-09) to the original's, and is marked in either
  // where its word is found (Bill: a word the same in both is annotated in both) — its own words
  // first. As the form checks it (js/form.js → findInQuote): case aside, whole words for a word
  // that starts and ends in a Latin letter or digit, anywhere for the rest; a line break the rag
  // put in (between two characters, or for a space) or noOrphans' tie does not stop a match.
  const annSpan = (i, text) => `<span class="ann" role="button" tabindex="0" data-ann="${i}">${esc(text)}</span>`;
  function annotate(text, annotations, orig = false) {
    const ranges = [];
    const order = annotations.map((a, i) => ({ a, i })).sort((x, y) => Number((y.a.in === 'original') === orig) - Number((x.a.in === 'original') === orig));
    order.forEach(({ a, i }) => {
      const w = (a.word || '').trim();
      if (!w) return;
      const pat = [...w].map((ch) => (/\s/.test(ch) ? '[\\s\\u00a0]+' : ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('[\\n\\u2060]*'); // (noOrphans' word joiners, the rag's breaks)
      const re = new RegExp(`${/^[\p{L}\p{N}]/u.test(w) && /[a-z0-9]$/i.test(w) ? '(^|[^\\p{L}\\p{N}])' : '()'}${pat}${/[a-z0-9]$/i.test(w) ? '(?![\\p{L}\\p{N}])' : ''}`, 'giu');
      let m;
      while ((m = re.exec(text))) {
        const start = m.index + m[1].length, end = m.index + m[0].length;
        if (end === m.index) { re.lastIndex++; continue; }
        if (ranges.some((r) => start < r.end && end > r.start)) continue;
        ranges.push({ start, end, i });
        break;
      }
    });
    ranges.sort((x, y) => x.start - y.start);
    let html = '', pos = 0;
    // A span, not a <button>: a button is an inline-block box — it cannot wrap across lines and it
    // changes the height of its line, so the notes quote would not sit like the main one.
    ranges.forEach((r) => { html += esc(text.slice(pos, r.start)) + annSpan(r.i, text.slice(r.start, r.end)); pos = r.end; });
    return html + esc(text.slice(pos));
  }

  // The notes quote keeps the main quote's line breaks. Both are set at the same measure (in em),
  // but a fresh paragraph can still wrap differently (Safari's `text-wrap: pretty` in
  // particular re-balances lines), and then a word jumps rows as the modes change. So, before
  // the change, the lines of the quote on screen are recorded, and the notes quote is rendered
  // with those breaks hard-coded (a newline; the quote is `white-space: pre-line`).
  let lockedLines = null; // { text, html-free text with '\n' at the breaks }
  function lockLines(quoteEl) {
    lockedLines = null;
    if (!quoteEl || quoteEl.querySelector('.ann')) return; // one text node expected
    const words = measureWords(quoteEl);
    if (words.length < 2) return;
    const shown = quoteEl.textContent;
    const text = quoteEl._plain != null ? quoteEl._plain : shown; // as rendered, before evenLines wrote its breaks in (same length)
    let out = shown;
    for (let i = words.length - 1; i > 0; i--) {
      if (Math.abs(words[i].top - words[i - 1].top) < 4) continue;
      const at = words[i].start;
      // Replace the whitespace before the break — a space, or a newline the text already had
      // (a poem's own line breaks) — with a newline; after a hyphen or a CJK character there is
      // none, so insert one.
      out = /[ \u00a0\n]/.test(out[at - 1] || '') ? out.slice(0, at - 1) + '\n' + out.slice(at) : out.slice(0, at) + '\n' + out.slice(at);
    }
    lockedLines = { text, broken: out, size: parseFloat(getComputedStyle(quoteEl).fontSize) }; // size: on a phone the notes quote takes the main quote's own size (Bill, 2026-10-19: it shrank — a grown short quote, or a Short one stepped down to Medium, whose notes copy is built at Short)
  }

  // A short quote is meant to sit on one or two lines. Where it takes more — a wide face, a
  // narrow window — it is set in the medium size instead (and takes the medium quote's box).
  // Measured on the rendered quote, so it follows the face, the window and the language.
  const SHORT_MAX_LINES = 2;
  function lineCount(quoteEl) {
    let lines = 0, last = null;
    measureWords(quoteEl).forEach((w) => { if (last === null || Math.abs(w.top - last) > 4) { lines++; last = w.top; } });
    return lines;
  }
  /* ---------- A short quote, grown on a phone (Bill, 2026-10-18; tuned on md/checks/short-size) ----------
     On a phone a quote of a few lines sat small in a tall empty screen. One that takes up to
     GROW.from lines at its size grows — the same factor for every line — as far as it can while
     it stays within GROW.lines lines in GROW.fill of the column, and never past GROW.maxPx. Only
     ever larger; the main page only (the notes quote takes its lines, at its own size); the rag
     rules then break it at the new size. On localhost the test page sets GROW (postMessage). */
  const GROW = { from: 3, lines: 3, fill: 0.9, maxPx: 48, words: 3, keep: 1.15 }; // Bill's values from the test page (2026-10-18)
  function growShort(quoteEl, cap = Infinity) {
    quoteEl.style.removeProperty('--q-grow'); quoteEl.style.removeProperty('--q-fill');
    if (!GROW.lines || !mqMobile.matches || !track.contains(quoteEl)) return;
    const base = lineCount(quoteEl);
    if (base > GROW.from) return;
    // Grown, it may take more lines (up to GROW.lines) only if every line but the last can have
    // GROW.words words and the last two (Bill: the last line is left to the orphan rule): fewer left a
    // word alone or a sentence in scraps ("Journey's / not / just a band.", "Nothing / grows under /
    // the big tree." — they keep their two lines, larger), while "Who looks outside / dreams; who
    // looks / inside awakes." (3, 3, 2) may. A quote at XShort or Short is already sized to its
    // lines: it keeps them.
    const words = (quoteEl.textContent.match(/\S+/g) || []).length;
    const most = quoteEl.dataset.tier === 'xl' || quoteEl.dataset.tier === 'l' ? base : Math.max(base, Math.min(GROW.lines, cap, 1 + Math.floor((words - 2) / GROW.words)));
    const top = GROW.maxPx / parseFloat(getComputedStyle(quoteEl).fontSize);
    if (top <= 1.01) return;
    // Measured in a box 1% narrower than it will be: grown to the very edge, a line would fit only to
    // the pixel, and the rag (it measures the box 1px short) would take one more line.
    quoteEl.style.setProperty('--q-fill', String(GROW.fill * 0.99));
    const largest = (lines) => { // the largest growth that keeps it within `lines` lines, to within 1% of the way
      const fits = (g) => { quoteEl.style.setProperty('--q-grow', String(g)); return lineCount(quoteEl) <= lines; };
      let lo = 1, hi = top;
      if (fits(hi)) return hi;
      for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
      return lo;
    };
    // On its own lines first (Bill, 2026-10-19: No. 18 "Let your dog take / you on a walk." grown, not
    // "Let your dog / take you / on a walk."); a line more only when those barely grow (under
    // GROW.keep) — No. 9's two lines already fill the column, so it takes three.
    let lo = largest(base);
    if (lo < GROW.keep && most > base) lo = largest(most);
    if (lo <= 1.01) { quoteEl.style.removeProperty('--q-grow'); quoteEl.style.removeProperty('--q-fill'); return; }
    quoteEl.style.setProperty('--q-grow', lo.toFixed(3));
    quoteEl.style.setProperty('--q-fill', String(GROW.fill));
  }
  if (LOCAL) window.addEventListener('message', (e) => { if (!e.data || !e.data.wwkGrow) return; Object.assign(GROW, e.data.wwkGrow); fitDeck(); }); // (fitDeck ends any words still landing first)
  function fitTier(quoteEl) {
    if (!quoteEl) return;
    evenLines.reset(quoteEl); // measured as plain text in the full box
    if (quoteEl.hasAttribute('data-short')) { // XShort → Short → Medium, the first that holds it in two lines
      const steps = quoteEl.dataset.short === 'xl' ? ['xl', 'l', 'm'] : ['l', 'm'];
      for (const t of steps) { quoteEl.dataset.tier = t; if (t === 'm' || lineCount(quoteEl) <= SHORT_MAX_LINES) break; }
    }
    growShort(quoteEl);
    evenLines(quoteEl);
    // Grown, the rag must still keep Bill's rules: no line but the last of one or two words under half
    // the box, no last line under a quarter (RAG_LONE_MIN, RAG_LAST_FLOOR). Where it cannot ("Let your
    // dog / take you / on a walk.", No. 18 at 393), the quote takes a line fewer, and at the last not
    // grown at all.
    for (let tries = 0; tries < 2 && quoteEl.style.getPropertyValue('--q-grow') && grownFlaw(quoteEl); tries++) {
      const lines = lineCount(quoteEl);
      evenLines.reset(quoteEl); growShort(quoteEl, lines - 1); evenLines(quoteEl);
    }
    if (quoteEl.style.getPropertyValue('--q-grow') && grownFlaw(quoteEl)) {
      evenLines.reset(quoteEl); quoteEl.style.removeProperty('--q-grow'); quoteEl.style.removeProperty('--q-fill'); evenLines(quoteEl);
    }
    stepDown(quoteEl);
  }
  /* ---------- A touch smaller on a phone, for a rag that reads (Bill, 2026-10-30) ----------
     No. 39 at 402 ("In a world obsessed with / doing, being is not enough. / And it turns life into a
     project / …", 82 87 97): in its fewest lines, 7, every way begins with the same growing wedge, so the
     rag rules cannot help. And on a smaller phone it took 8 lines of three or four words, hard to read.
     So on a phone a Long or XLong quote (RAG_STEP_TIERS) of RAG_FEW_FROM lines or more whose rag has a shape (ragShaped), or whose lines
     hold under RAG_FEW_WORDS words on average, is set a little smaller, a step of RAG_SIZE_STEP at a time
     down to RAG_SIZE_MIN of its size, and keeps the first size whose rag has no shape and whose lines hold
     RAG_FEW_WORDS words (in no more lines). None does: the smallest shape-free size that took fewer lines,
     else as it was. Any face: measured as drawn. Not a grown quote (growShort has sized it to its lines), nor
     one in Chinese, Japanese or Thai. On localhost ?nostep leaves it
     off; ?stepmin=, ?fewwords= and ?steptiers= (m,s,xs) set the values (md/checks/rag-step). */
  const RAG_SIZE_STEP = 0.01, RAG_FEW_FROM = 5;
  let RAG_SIZE_MIN = 0.85, RAG_FEW_WORDS = 5, RAG_STEP_TIERS = new Set(['s', 'xs']); // Bill's values (2026-10-30): down to 85%, Long and XLong only (a Medium quote, often a display face, keeps its size)
  const NO_STEP = LOCAL && /[?&]nostep\b/.test(location.search);
  if (LOCAL) { const u = new URLSearchParams(location.search); if (u.get('stepmin')) RAG_SIZE_MIN = +u.get('stepmin'); if (u.get('fewwords')) RAG_FEW_WORDS = +u.get('fewwords'); if (u.get('steptiers')) RAG_STEP_TIERS = new Set(u.get('steptiers').split(',')); }
  // A narrow tablet (600–767; Bill, 2026-11-17, No. 49 at 622: 90 97 66 75 68 59): the tablet's sizes in a
  // column not much wider than a phone's leave under three words a line, so there every tier but
  // XShort / Short steps down the same way (Medium included).
  const mqNarrowTab = window.matchMedia('(min-width: 600px) and (max-width: 767px)'), NARROW_TAB_TIERS = new Set(['m', 's', 'xs']);
  function stepDown(quoteEl) {
    const tiers = mqNarrowTab.matches ? NARROW_TAB_TIERS : RAG_STEP_TIERS;
    if (NO_STEP || !(mqMobile.matches || mqNarrowTab.matches) || !track.contains(quoteEl) || quoteEl.style.getPropertyValue('--q-grow') || NO_SPACE.test(quoteEl.textContent) || !tiers.has(quoteEl.dataset.tier)) return; // (Chinese, Japanese, Thai: no words to count, and their rag is set by other rules)
    const words = (quoteEl.textContent.match(/\S+/g) || []).length, lines = lineCount(quoteEl);
    const reads = (n) => words / n >= RAG_FEW_WORDS;
    if (lines < RAG_FEW_FROM || (!quoteEl._shaped && reads(lines))) return;
    let fallback = null;
    for (let k = 1 - RAG_SIZE_STEP; k >= RAG_SIZE_MIN - 1e-9; k -= RAG_SIZE_STEP) {
      evenLines.reset(quoteEl); quoteEl.style.setProperty('--q-grow', k.toFixed(3)); evenLines(quoteEl);
      const n = lineCount(quoteEl);
      if (quoteEl._shaped || n > lines) continue;
      if (reads(n)) return;
      if (n < lines && (!fallback || n < fallback.n)) fallback = { k, n };
    }
    evenLines.reset(quoteEl);
    if (fallback) quoteEl.style.setProperty('--q-grow', fallback.k.toFixed(3)); else quoteEl.style.removeProperty('--q-grow');
    evenLines(quoteEl);
  }
  function grownFlaw(quoteEl) {
    const box = quoteEl.getBoundingClientRect().width, lines = [];
    measureWords(quoteEl).forEach((w) => { const l = lines[lines.length - 1]; if (l && Math.abs(w.top - l.top) <= 4) { l.n++; l.left = Math.min(l.left, w.left); l.right = Math.max(l.right, w.right); } else lines.push({ top: w.top, n: 1, left: w.left, right: w.right }); });
    return lines.some((l, k) => (k < lines.length - 1 ? l.n <= 2 && l.right - l.left < RAG_LONE_MIN * box : lines.length > 1 && l.right - l.left < RAG_LAST_FLOOR * box));
  }
  const fitDeck = () => { flushLanding(); track.querySelectorAll('.quote').forEach(fitTier); };
  // After a change the page is free again before the new quote's slowest words have quite
  // finished fading in (HOME_FADE_DONE); they finish in peace. Whatever needs the quote as
  // plain text meanwhile — the next change, notes, the language, a new measuring — ends them
  // first (the words are simply there).
  let landing = null; // { finish, timer }
  // The quote in `wrap` fades in word by word, the way a new quote lands after a change
  // (random lengths, HOME_FADE_MIN_MS…HOME_FADE_MAX_MS, by colour) but with nothing scattered.
  // Returns how long until the words read as arrived (HOME_FADE_DONE), 0 if it cannot be done.
  function wordsIn(wrap) {
    flushLanding();
    const quoteEl = wrap.querySelector('.quote'), node = quoteEl && quoteEl.firstChild;
    if (!node || node.nodeType !== 3 || quoteEl.childNodes.length !== 1) return 0;
    const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease';
    const ink = getComputedStyle(quoteEl).color, range = document.createRange(), spans = [];
    const unwrap = () => { spans.forEach((sp) => { if (sp.parentNode) sp.replaceWith(...sp.childNodes); }); quoteEl.normalize(); };
    try {
      cutScraps(measureWords(quoteEl)).reverse().forEach((sc) => { // one or two words at a time, last first: earlier offsets stay valid
        range.setStart(sc.node, sc.start); range.setEnd(sc.endNode, sc.end);
        const span = document.createElement('span');
        span.className = 'q-word';
        span.style.color = 'transparent';
        range.surroundContents(span);
        spans.push(span);
      });
    } catch (e) { unwrap(); return 0; }
    let slowest = 0;
    spans.forEach((span) => {
      const ms = Math.round(HOME_FADE_MIN_MS + (HOME_FADE_MAX_MS - HOME_FADE_MIN_MS) * Math.random());
      slowest = Math.max(slowest, ms);
      span.animate([{ color: 'transparent' }, { color: ink }], { duration: ms, easing, fill: 'forwards' });
    });
    drawWhole(quoteEl, slowest + 30);
    landing = { finish: () => { quoteEl.getAnimations().forEach((a) => a.cancel()); unwrap(); }, timer: setTimeout(flushLanding, slowest + 30) };
    return Math.round(easeTimeFor(HOME_FADE_DONE, easing) * slowest);
  }
  // While single words of the quote fade in by colour, iOS Safari redraws only each word's own
  // box — and in a script face a letter's tail reaches well into the line below (or above): when
  // a word there is redrawn, the tail inside its box is wiped and not put back until the line
  // it belongs to is next drawn. It showed as the descenders of a line flickering (Poet,
  // Author; Bill's recordings, 2026-10-04). Two measures: each wrapped word's box takes in the
  // room its ink may reach (css .q-word), so a redraw of one word redraws its neighbours on the
  // lines above and below too; and for as long as words are fading, the quote's own colour
  // moves by a hair, which has the whole block redrawn every frame.
  function drawWhole(quoteEl, ms) {
    const ink = getComputedStyle(quoteEl).color, rgb = (ink.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).join(', ');
    quoteEl.animate([{ color: `rgba(${rgb}, 1)` }, { color: `rgba(${rgb}, 0.97)` }], { duration: 120, iterations: Math.ceil(ms / 120), direction: 'alternate' });
  }
  function flushLanding() {
    if (!landing) return;
    const l = landing;
    landing = null;
    clearTimeout(l.timer);
    l.finish();
  }

  // A good rag, at every width — a soft unevenness, no line much longer or shorter than the
  // others. A column filled line by line as far as each goes leaves lines of very different
  // lengths (a long word dropping to the next line, the tied last words under a short one).
  // So the breaks are chosen for the whole quote at once: the same number of lines
  // as the plain filling takes, never more, and among all the ways to break it into that
  // many, the one whose lines fall least short of the box (the squares of what each line
  // leaves are summed, so one very short line costs more than several slightly short ones).
  // noOrphans' ties and the quote's own line breaks are kept. The chosen breaks are written
  // into the text as newlines (the quote is `white-space: pre-line`); the text as it was is
  // kept on the element (`_plain`) and put back before every new measuring.
  evenLines.reset = (quoteEl) => {
    quoteEl.style.width = '';
    if (quoteEl._html != null) { quoteEl.innerHTML = quoteEl._html; quoteEl._html = null; }
    if (quoteEl._plain != null && quoteEl.firstChild && quoteEl.childNodes.length === 1) quoteEl.firstChild.data = quoteEl._plain;
    quoteEl._plain = null;
  };
  const RAG_LAST = 1;        // how much the last line's shortfall counts (0 = it may be any length, 1 = like the others; 0.5 until 2026-10-06, when a short last line left "the person" stranded on the line above)
  const RAG_LAST_MIN = 0.33; // …but a last line under this share of the box counts in full
  // Chinese, Japanese and Thai have no spaces between words (since 2026-10-08 their quotes are
  // evened too; until then a CJK quote was left as it fell, and its last line could be three
  // characters under a full one). A line may break between any two characters, a word kept
  // whole when that is about as even (Thai: only between words) — except where CJK typesetting forbids it:
  // never before a closing mark (，。、！？」…, a small kana, ー), never after an opening one
  // (「（…), never inside noOrphans' tie (word joiners). Korean has spaces: its words stay whole.
  const NO_SPACE = /[぀-ヿ㐀-鿿豈-﫿฀-๿]/; // kana, Han, Thai
  const NO_START = /^[⁠、。，．・：；！？）〕］｝〉》」』】〙〗〟’”…‥ーぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ々〻,.!?:;)\]}%]/;
  const NO_END = /[⁠（〔［｛〈《「『【〘〖〝‘“(\[{]$/;
  const PHRASE_END = /[、。，．：；！？…‥」』）】,.;:!?]$/; // a line that ends here ends a phrase
  const segmenters = new Map();
  function noSpacePieces(run, lang) {
    // Its words, from the browser's own word list (Intl.Segmenter). Thai breaks only between
    // them (without the list, the group stays whole). Chinese and Japanese may break between any
    // two characters — even lines come first (Bill, 2026-10-08) — but a word is kept whole when
    // that is about as even (世界, not 世 / 界).
    if (!segmenters.has(lang)) { let seg = null; try { seg = new Intl.Segmenter(lang, { granularity: 'word' }); } catch (e) {} segmenters.set(lang, seg); }
    const seg = segmenters.get(lang);
    const words = seg ? [...seg.segment(run)].map((x) => x.segment) : lang === 'th' ? [run] : [...run];
    // Each character a piece (a Thai word whole), with what a line starting there costs (`cost`,
    // times RAG_PHRASE's): 0 after a phrase's mark (，。、！？), 1 between words, RAG_SPLIT inside one.
    const pieces = [];
    let at = 0;
    words.forEach((w) => {
      (lang === 'th' ? [w] : [...w]).forEach((ch, k) => {
        const prev = pieces[pieces.length - 1];
        if (prev && (NO_START.test(ch) || NO_END.test(prev.text) || !/[^\s⁠]/.test(ch))) { prev.text += ch; prev.end += ch.length; }
        else pieces.push({ text: ch, start: at, end: at + ch.length, cost: k ? RAG_SPLIT : prev && PHRASE_END.test(prev.text) ? 0 : 1 });
        at += ch.length;
      });
    });
    return pieces;
  }
  // The quote's words as the rag sees them: a run of Chinese or Japanese characters, or a Thai
  // word group, becomes its pieces (noSpacePieces; each `glued`: a line may start there with no
  // space before it), each measured whole even where the browser has broken it; anything else,
  // as measured.
  function ragUnits(words, text) {
    const lang = /[぀-ヿ]/.test(text) ? 'ja' : /[฀-๿]/.test(text) ? 'th' : 'zh';
    const range = document.createRange(), out = [];
    for (let k = 0; k < words.length;) {
      const ks = k;
      let e = k + 1;
      if (words[k].cjk) while (e < words.length && words[e].cjk && words[e].node === words[k].node && words[e].start === words[e - 1].end) e++;
      const first = words[k], last = words[e - 1], run = text.slice(first.start, last.end);
      k = e;
      if (!NO_SPACE.test(run)) { // a Latin word, a Korean one, a Cyrillic or Arabic one…
        out.push({ text: run, start: first.start, end: last.end, top: first.top, left: first.left, right: last.right, width: words.slice(ks, e).reduce((n, w) => n + w.right - w.left, 0) }); // (a Korean word: its characters' widths together)
        continue;
      }
      noSpacePieces(run, lang).forEach((p, i) => {
        range.setStart(first.node, first.start + p.start); range.setEnd(first.node, first.start + p.end);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0);
        if (!rects.length) return;
        out.push({ text: p.text, start: first.start + p.start, end: first.start + p.end, top: rects[0].top, left: rects[0].left, right: rects[rects.length - 1].right, width: rects.reduce((n, r) => n + r.width, 0), glued: i > 0, cost: p.cost });
      });
    }
    return out;
  }
  // A quote with annotations (the notes quote, when it is not already locked to the main one's
  // lines): the rag is set on its words alone — the same breaks the main quote gets, so nothing
  // jumps between the modes — and the underlined words are wrapped again around the same letters.
  function evenAnnotated(quoteEl) {
    const spans = [];
    let at = 0;
    quoteEl.childNodes.forEach((n) => { const t = n.textContent; if (n.nodeType === 1 && n.classList.contains('ann')) spans.push({ start: at, end: at + t.length, i: n.dataset.ann }); at += t.length; });
    const html = quoteEl.innerHTML, plain = quoteEl.textContent;
    quoteEl.textContent = plain;
    evenLines(quoteEl);
    const out = quoteEl.textContent, map = [];
    for (let i = 0, j = 0; i <= plain.length; i++, j++) { // where each letter went: a space may have become the break, a break may have been put in before it
      while (j < out.length && out[j] === '\n' && plain[i] !== '\n' && plain[i] !== ' ') j++;
      map[i] = j;
    }
    let rebuilt = '', pos = 0;
    spans.forEach((r) => { const s0 = map[r.start], s1 = map[r.end - 1] + 1; rebuilt += esc(out.slice(pos, s0)) + annSpan(r.i, out.slice(s0, s1)); pos = s1; });
    quoteEl.innerHTML = rebuilt + esc(out.slice(pos));
    quoteEl._plain = null;
    quoteEl._html = html; // (evenLines.reset puts it back)
  }
  function evenLines(quoteEl) {
    if (!quoteEl) return;
    quoteEl._shaped = false; // (set below: the rag chosen still has a shape it could not avoid — fitTier may step the size down)
    if (quoteEl._html == null && quoteEl.querySelector('.ann')) return evenAnnotated(quoteEl);
    quoteEl.style.width = '';
    const node = quoteEl.firstChild;
    const single = node && node.nodeType === 3 && quoteEl.childNodes.length === 1;
    if (single && quoteEl._plain != null) node.data = quoteEl._plain;
    quoteEl._plain = null;
    quoteEl.style.overflowWrap = 'normal'; // (measured whole: a word the browser broke to fit — "dif / ferent." — measures wrong)
    const measured = measureWords(quoteEl);
    quoteEl.style.overflowWrap = '';
    const cjk = measured.some((w) => w.cjk);
    if (!single) return cjk ? undefined : narrowBox(quoteEl); // annotations inside: the simpler rule (a CJK quote is never narrowed: Bill, 2026-10-03)
    const text = node.data;
    if ([...text].length !== text.length) return; // astral characters: offsets would not line up
    const words = ragUnits(measured, text);
    const noSpace = words.some((w) => w.glued);
    const plain = () => (noSpace || cjk ? undefined : narrowBox(quoteEl)); // where the rag cannot be set: a quote without spaces stays as it falls
    const lines = new Set(words.map((w) => Math.round(w.top))).size;
    if (lines < 2) return;
    const full = quoteEl.getBoundingClientRect().width - 1;
    // What sits before each word: a space (a break may go there), a newline (a break is
    // there), nothing between two glued words (a break may go there too, with no space to
    // replace), or anything else — a no-break space, a word joiner — which ties it to the word before.
    const before = words.map((w, k) => (k ? text.slice(words[k - 1].end, w.start) : '\n'));
    const gapAt = words.findIndex((w, k) => k && before[k] === ' ' && Math.abs(w.top - words[k - 1].top) < 4);
    const space = gapAt > 0 ? Math.max(words[gapAt].left - words[gapAt - 1].right, words[gapAt - 1].left - words[gapAt].right) : parseFloat(getComputedStyle(quoteEl).fontSize) * 0.25; // (right to left, the word before is to the right)
    const gap = before.map((b) => (/^[  ]+$/.test(b) ? space : 0)); // (glued words, a hyphen's parts: none)
    // The browser must agree line for line. Where a line it was given does not fit after all (the
    // words' widths summed can come out a hair under the line set whole: No. 5 in Sketch at 375 wrapped
    // its first line), the rag is set again in a box RAG_REFIT narrower each time, then back to plain.
    for (const fit of RAG_REFIT) {
      const box = full * fit;
      const breaks = []; // indices of the words that start a new line
      let from = 0, shaped = false;
      for (let k = 1; k <= words.length; k++) {
        if (k < words.length && !before[k].includes('\n')) continue;
        const part = words.slice(from, k);
        const open = part.map((w, i) => i > 0 && (before[from + i] === ' ' || !!w.glued || (from + i === words.length - 1 && before[from + i] === NBSP && (w.width >= RAG_LAST_WORD * box || part[i - 1].width + space + w.width > box))));
        const keys = part.map((w) => stackKey(w.text)), mid = part.map((w, i) => (i > 0 && w.glued ? w.cost : i > 0 && !CLAUSE_END.test(part[i - 1].text) ? RAG_PHRASE_SPACED : 0)), sentence = part.map((w) => (SENTENCE_END.test(w.text) ? 1 : 0));
        let cut = ragBreaks(part.map((w) => w.width), open, gap.slice(from, k), box, keys, mid, sentence);
        // A tie that costs a line gives way (Bill, 2026-11-30, No. 68 on a phone: "Discipline is not / a lack of
        // freedom, / it is a harmonious / relationship with time.", a stair with the room for three): "a", "an",
        // "of", "from" may end a line when the tied rag has a shape (ragShaped) and breaking it takes the quote a line fewer — at a cost, so as few ties as can be
        // ("Discipline is not a lack of / freedom, it is a harmonious / relationship with time."). Not the last
        // two words (noOrphans).
        const tied = part.map((w, i) => i > 0 && !open[i] && from + i < words.length - 1 && before[from + i] === NBSP && TIE_KEYS.has(keys[i - 1]));
        if (tied.some(Boolean)) {
          const loose = ragBreaks(part.map((w) => w.width), open.map((o, i) => o || tied[i]), gap.slice(from, k), box, keys, mid, sentence, tied);
          const widths = (c) => { const e = [0, ...c, part.length]; return e.slice(0, -1).map((a, m) => part.slice(a, e[m + 1]).reduce((t, w, i) => t + w.width + (i ? gap[from + a + i] : 0), 0)); };
          if (loose && (!cut || (loose.length < cut.length && ragShaped(widths(cut), box)))) cut = loose; // (Bill: "ideally 'of' is tied", but where the rag is at its worst it may break)
        }
        if (!cut) return plain();
        const lineWidths = (c) => { const e = [0, ...c, part.length]; return e.slice(0, -1).map((a, m) => part.slice(a, e[m + 1]).reduce((t, w, i) => t + w.width + (i ? gap[from + a + i] : 0), 0)); };
        if (!mqMobile.matches && cut.length > 1 && grows(lineWidths(cut), box)) { // (a rag that grows: stepping in allowed — RAG_STAIR_IN)
          const stepped = ragBreaks(part.map((w) => w.width), open, gap.slice(from, k), box, keys, mid, sentence, [], true);
          if (stepped && stepped.length === cut.length && !grows(lineWidths(stepped), box)) cut = stepped;
        }
        cut.forEach((c) => breaks.push(from + c));
        const ends = [0, ...cut, part.length], lineW = ends.slice(0, -1).map((a, n) => part.slice(a, ends[n + 1]).reduce((t, w, i) => t + w.width + (i ? gap[from + a + i] : 0), 0));
        shaped = shaped || ragShaped(lineW, box);
        from = k;
      }
      if (!breaks.length) return;
      let out = text;
      breaks.slice().reverse().forEach((k) => { const at = words[k].start; out = before[k] === ' ' || before[k] === NBSP ? `${out.slice(0, at - 1)}\n${out.slice(at)}` : `${out.slice(0, at)}\n${out.slice(at)}`; }); // a space becomes the break; between glued words one is put in
      const paragraphs = before.filter((b) => b.includes('\n')).length;
      node.data = out;
      quoteEl._plain = text;
      if (lineCount(quoteEl) === paragraphs + breaks.length) { quoteEl._shaped = shaped; return; }
      node.data = text; quoteEl._plain = null;
    }
    plain();
  }
  // (evenLines and ragBreaks are copied in js/admin.js for the library's preview: change both.)
  // One paragraph: `width` of each word, `open[i]` whether a line may start at word i. Returns
  // the words that start lines 2…n for the fewest lines that fit and the least raggedness, or
  // null when a word group is wider than the box (left to the browser).
  // No stacks (Bill, 2026-10-06): two lines in a row should not start with the same word
  // ("you … / you …", "the person … / the person …") — the eye can lose its place, and the left
  // edge shows the repeat. Bill's order (2026-10-06): no repeats first, then even lines, then
  // "the" / "is" at a line end. A repeat costs RAG_STACK² boxes² — more than any unevenness — so
  // it happens only when nothing else fits. Words are compared without capitals or punctuation.
  const RAG_STACK = 10;
  // Last in that order: a line avoids ending on "the" or "is" — it costs as much as a line left
  // RAG_SOFT of the box short — which decides between ways that are about as even, and gives way
  // to evenness otherwise. ("a", "an", "of", "from" are tied to the next word and never end a line.)
  const SOFT_END = new Set(['the', 'is']), RAG_SOFT = 0.15;
  // A tie given way to save a line (below, evenLines) costs as a line RAG_TIE of the box short: as few as can be.
  const TIE_KEYS = new Set(['a', 'an', 'of', 'from']), RAG_TIE = 0.5;
  // No shapes (Bill, 2026-10-06): three lines in a row that each grow, or each shrink, make the
  // rag a wedge or a diamond (a phone: 57% 60% 66% 82% 74% 64%). Each such run of three costs as
  // much as a line left RAG_SHAPE of the box short, so the lines go in and out instead. A step
  // under RAG_STEP of the box is no step, and lines that shrink into the last one are not a shape:
  // that is how a paragraph ends ("is — in the end, the / world takes down everyone." kept a 58%
  // line rather than let "world" up).
  const RAG_SHAPE = 0.3, RAG_STEP = 0.05;
  // No stairs (Bill, 2026-10-13): four lines in a row that each grow, or each shrink — the last line
  // included — look more awkward than any heavy ending (No. 3 on desktop: "…twenty-first century /
  // …cannot read / …who cannot / learn, unlearn, and relearn."), so they cost RAG_STAIR, more than
  // RAG_HEAVY. Three in a row keep RAG_SHAPE (No. 22's 60 75 88 77 on a phone stays allowed).
  const RAG_STAIR = 0.5, RAG_STAIR_STEP = 0.02; // (a step of a stair: 2% of the box — No. 3's 87 75 72 61 has a 3.6% step, under RAG_STEP)
  // A rag that grows (Bill, 2026-12-06, No. 46 at 1440: "The journey changes you; / it should change you. You take /
  // something with you. Hopefully, you / leave something good behind.", 58 68 79 67 — "the reverse gentle stairs is
  // better than a shortest first line to longest last line", but "we will still prefer zigzag over the steps"): on
  // desktop and tablet, where the lines chosen have three in a row each longer by RAG_STEP (`grows`), the rag is set
  // again with a stair stepping in costing RAG_STAIR_IN, and that way is kept when nothing in it grows, in as many
  // lines: "The journey changes you; it should / change you. You take something / with you. Hopefully, you leave /
  // something good behind." (78 73 67 54). Everywhere else a stair costs RAG_STAIR either way (cheaper everywhere, it
  // turned No. 10, 47 and 65's zigzags into steps).
  const RAG_STAIR_IN = 0.05;
  const grows = (w, box) => w.some((x, t) => t >= 2 && x - w[t - 1] > RAG_STEP * box && w[t - 1] - w[t - 2] > RAG_STEP * box);
  // No heavy ending (Bill, 2026-10-13, No. 22 on a phone): a last line more than RAG_STEP longer
  // than the line above it reads heavier than a gentle wedge — "…of the motherfucker / who plays it
  // is 80 percent." (73%, 92%) against "…of the motherfucker who / plays it is 80 percent." (88%,
  // 77%) — so it costs a line left RAG_HEAVY of the box short, more than a shape.
  const RAG_HEAVY = 0.35;
  // No spike (Bill, 2026-10-18, No. 22 on his iPhone: "Anybody can play. / The note is only 20 /
  // percent. The attitude of the / motherfucker who / plays it is 80 percent.", 69 69 99 71 76): a
  // line more than RAG_SPIKE_STEP of the box longer than both lines around it (the last line not
  // counted as one of them: a short last line is how a paragraph ends) sticks out further
  // than a gentle wedge does, so it costs a line left RAG_SPIKE of the box short — more than the
  // shape it avoided (there: 69 69 76 94 76, "…20 / percent. The attitude / of the motherfucker who /
  // plays it…"). 25%, not 20%: at 20% No. 14 on a phone lost "…Contentment greets the / mind
  // that wanders past; A host / …" for a gap after "and sounds of pure" (89 between 59 and 65 counted).
  const RAG_SPIKE = 0.35, RAG_SPIKE_STEP = 0.25;
  // The last word alone (Bill, 2026-10-19): noOrphans ties the last two words, but a last word as wide
  // as RAG_LAST_WORD of the box may take the last line by itself ("…pretty soon… everything's /
  // different."): the tie is opened for the rag to choose, and becomes the break if it does. So is a tie
  // wider than the box (No. 5 at 375: Safari broke "dif / ferent." inside the word).
  const RAG_LAST_WORD = 0.4;
  // The first line full (Bill, 2026-10-19, No. 5 on his iPhone: "You know what's / weird? Day by day, /
  // nothing seems to / change, but pretty soon… / everything's different.", 65 73 67 99 91, three short
  // lines before two full ones, over "You know what's weird? / Day by day, nothing / seems to change, but /
  // pretty soon… / everything's different.", 92 78 83 50 92): the first line sets the measure, so one
  // under RAG_FIRST_MIN of the box costs as much as a line left RAG_FIRST of the box short — a little.
  const RAG_FIRST = 0.2, RAG_FIRST_MIN = 0.66;
  const RAG_REFIT = [1, 0.985, 0.97]; // the box evenLines sets the rag in, then narrower where the browser disagrees
  // No word alone on a line (Bill, 2026-10-18: "there should be no single word as a line"): one or two
  // words on a line under RAG_LONE_MIN of the box (Bill: over half is fine, a big face and a short
  // phrase) cost as much as a line left RAG_LONE of the box short — more than any shape, less than a
  // stack — so it happens only when nothing else fits. The last line may be one phrase of any few
  // words (it is never one word: noOrphans) but costs the same under RAG_LAST_FLOOR of the box (Bill). Spaced scripts only (a Chinese character is a word of
  // its own here); a last line is never one word anyway (noOrphans ties the last two).
  // One or two words that end a clause ("pretty soon…") are a phrase of their own: they count from
  // RAG_LONE_PHRASE of the box, not RAG_LONE_MIN (Bill, 2026-10-19, No. 5 on a 420 phone).
  const RAG_LONE = 1, RAG_LONE_MIN = 0.5, RAG_LONE_PHRASE = 0.4, RAG_LAST_FLOOR = 0.25, LONE_SCRIPT = /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Devanagari}\p{N}]/u;
  // Chinese and Japanese (2026-10-08): a line ends best where a phrase does, after ，。、！？ —
  // a line broken mid-phrase costs as much as one left RAG_PHRASE of the box short: a
  // tie-breaker between ways about as even, as SOFT_END is (Bill: even lines first).
  const RAG_PHRASE = 0.15;
  // …and inside a word, twice that (RAG_SPLIT): still only a tie-breaker, after evenness.
  const RAG_SPLIT = 2;
  // Spaced languages too (Bill, 2026-10-13): a line that ends without punctuation costs
  // RAG_PHRASE_SPACED × what a Chinese line broken mid-phrase does (the same, at 1) — a tie-breaker,
  // so clauses keep together when that is about as even ("You know what's weird? / Day by day,
  // nothing seems / to change…"). It gives way to the no-shapes rule: No. 14 on a phone keeps
  // "is vast; When looking / down, abundance…" (Bill: keep it), since "…looking down," makes the
  // lines 90 82 74.
  const CLAUSE_END = /[,;:.!?…—–)\]"'”’»。，、！？；：]$/, RAG_PHRASE_SPACED = 1;
  // Desktop and tablet (Bill, 2026-11-01; tuned on his marks, md/checks/rag-exact: 45 quotes and widths, left
  // the site as it was, right the new rag, each "tuned is better", "live is better" or "okay with now"). There
  // every way to set the quote in its fewest lines is tried (ragBreaks, step 2), with these on top; with them
  // it gives what he chose in 20 of the 23 desktop and tablet cases (not No. 5 at 1024 and 768, No. 28 at 1024). A phone keeps
  // the line-by-line rag as it was: no tuning did better there than leaving it (17 of 22 either way).
  // · No jump (RAG_JUMP): two lines in a row, the last not counted, more than RAG_JUMP_STEP of the box apart.
  // · A line that ends a sentence (SENTENCE_END) is a little better: the others cost RAG_SENTENCE.
  // · No line but the last filled to the edge (RAG_EDGE from RAG_EDGE_MIN).
  // · A bare "is" at the end of a line RAG_IS_MIN of the box or longer costs RAG_IS, not RAG_SOFT (No. 14: "…the
  //   universe / is vast;"); a shorter line keeps it ("That dying is / what, to live,"), and "it is," may end one.
  // (Tried and taken out, Bill: 15 of 18 worse: more weight on a line ending mid-clause, less on a heavy ending.)
  const RAG_JUMP = 0.25, RAG_JUMP_STEP = 0.22, RAG_SENTENCE = 0.1, RAG_EDGE = 0.15, RAG_EDGE_MIN = 0.97;
  const RAG_IS = 0.3, RAG_IS_MIN = 0.8;
  const SENTENCE_END = /[.?!…。！？]["'”’)\]»」』]*$/;
  // Whether lines of these widths make one of the shapes ragBreaks avoids where it can — a wedge or a
  // diamond (RAG_SHAPE), a stair (RAG_STAIR), a spike (RAG_SPIKE), a heavy ending (RAG_HEAVY): the same
  // tests, on the lines it chose. True means none of the ways to set the quote in its fewest lines avoided one.
  function ragShaped(w, box) {
    const step = RAG_STEP * box, st = RAG_STAIR_STEP * box, last = w.length - 1;
    for (let t = 1; t <= last; t++) {
      if (t === last && w[t] - w[t - 1] > step) return true; // heavy ending
      if (t < 2) continue;
      if ((w[t] - w[t - 1] > step && w[t - 1] - w[t - 2] > step) || (t !== last && w[t - 1] - w[t] > step && w[t - 2] - w[t - 1] > step)) return true; // wedge, diamond
      if (t !== last && w[t - 1] - w[t - 2] > RAG_SPIKE_STEP * box && w[t - 1] - w[t] > RAG_SPIKE_STEP * box) return true; // spike
      if (t >= 3 && ((w[t - 2] - w[t - 3] > st && w[t - 1] - w[t - 2] > st && w[t] - w[t - 1] > st) || (w[t - 3] - w[t - 2] > st && w[t - 2] - w[t - 1] > st && w[t - 1] - w[t] > st))) return true; // stair
    }
    return false;
  }
  const RAG_OLD = LOCAL && /[?&]ragold\b/.test(location.search); // (localhost: ?ragold keeps the line-by-line answer, to compare: md/checks/rag-exact)
  const stackKey = (text) => text.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  function ragBreaks(width, open, gap, box, keys = [], mid = [], sentence = [], tied = [], stepIn = false) {
    const desk = !mqMobile.matches; // (desktop and tablet: the tuned rag; a phone: as it was)
    const n = width.length, W = [0], G = [0];
    for (let k = 0; k < n; k++) { W.push(W[k] + width[k]); G.push(G[k] + gap[k]); } // (gap[k]: the space before word k, on one line with it)
    const span = (i, j) => W[j] - W[i] + G[j] - G[i + 1]; // words i…j-1 on one line
    // What line `l` (1 = the first), words i…j-1, costs, given where the three lines before it start
    // (above, above2, above3; -1 where there is none).
    const lineCost = (i, j, l, above, above2, above3) => {
      const w = span(i, j), short = box - w, last = j === n;
      const stack = above >= 0 && keys[i] && keys[i] === keys[above] ? (RAG_STACK * box) ** 2 : 0;
      const soft = !last && SOFT_END.has(keys[j - 1]) ? ((desk && keys[j - 1] === 'is' && mid[j] && w >= RAG_IS_MIN * box ? RAG_IS : RAG_SOFT) * box) ** 2 : 0; // ("is" at the end of a long line, nothing after it — mid[j]: no comma or stop — RAG_IS)
      const phrase = !last && mid[j] ? mid[j] * (RAG_PHRASE * box) ** 2 : 0; // (j: where the next line starts)
      let shape = 0, spike = 0;
      const tie = !last && tied[j] ? (RAG_TIE * box) ** 2 : 0; // (a tie broken: a line ending on "a", "an", "of", "from")
      const lone = n > 1 && !last && j - i <= 2 && w < (mid[j] ? RAG_LONE_MIN : RAG_LONE_PHRASE) * box && LONE_SCRIPT.test(keys[i] || '') ? (RAG_LONE * box) ** 2 : 0; // (one or two words on a line under half the box)
      const firstShort = l === 1 && i === 0 && !last && w < RAG_FIRST_MIN * box ? (RAG_FIRST * box) ** 2 : 0; // (a first line under RAG_FIRST_MIN of the box)
      const orphan = last && n > 1 && w < RAG_LAST_FLOOR * box && LONE_SCRIPT.test(keys[i] || '') ? (RAG_LONE * box) ** 2 : 0; // (a last line under a quarter of the box)
      if (above2 >= 0) { // the two lines before this one: i is where the first ends, `above` where the one before it ends
        const w1 = span(above, i), w2 = span(above2, above), step = RAG_STEP * box;
        if ((w - w1 > step && w1 - w2 > step) || (!last && w1 - w > step && w2 - w1 > step)) shape = (RAG_SHAPE * box) ** 2; // (lines that shrink into the last line are how a paragraph ends: no shape)
        if (!last && w1 - w2 > RAG_SPIKE_STEP * box && w1 - w > RAG_SPIKE_STEP * box) spike = (RAG_SPIKE * box) ** 2; // (the line before this one sticks out past both — unless this one is the last: a short last line is how a paragraph ends)
      }
      let stair = 0;
      if (above3 >= 0) { // four lines: this one and the three before it
        const a = span(above3, above2), b = span(above2, above), c = span(above, i), st = RAG_STAIR_STEP * box;
        if (b - a > st && c - b > st && w - c > st) stair = (RAG_STAIR * box) ** 2;
        else if (a - b > st && b - c > st && c - w > st) stair = ((stepIn ? RAG_STAIR_IN : RAG_STAIR) * box) ** 2; // (stepping in, where the rag would otherwise grow: RAG_STAIR_IN)
      }
      const heavy = last && above >= 0 && w - span(above, i) > RAG_STEP * box ? (RAG_HEAVY * box) ** 2 : 0; // (a last line longer than the one above it)
      if (!desk) return tie + stack + soft + phrase + shape + spike + lone + firstShort + orphan + stair + heavy + (last ? (w < box * RAG_LAST_MIN ? short * short : RAG_LAST * short * short) : short * short);
      const jump = above >= 0 && !last && Math.abs(w - span(above, i)) > RAG_JUMP_STEP * box ? (RAG_JUMP * box) ** 2 : 0; // (two lines in a row far apart)
      const unsentence = !last && sentence.length && !sentence[j - 1] ? (RAG_SENTENCE * box) ** 2 : 0; // (a line that does not end a sentence)
      const edge = !last && w > RAG_EDGE_MIN * box ? (RAG_EDGE * box) ** 2 : 0; // (a line filled to the edge)
      return tie + jump + unsentence + edge + stack + soft + phrase + shape + spike + lone + firstShort + orphan + stair + heavy + (last ? (w < box * RAG_LAST_MIN ? short * short : RAG_LAST * short * short) : short * short);
    };
    // 1. The fewest lines, and a first answer: line by line, the cheapest way to each word for each
    // line count (the lines before taken from that way).
    let prev = new Array(n + 1).fill(Infinity), trail = [], found = null;
    prev[0] = 0;
    for (let l = 1; l <= n && !found; l++) {
      const cur = new Array(n + 1).fill(Infinity), back = new Array(n + 1).fill(-1);
      for (let j = 1; j <= n; j++) {
        if (j < n && !open[j]) continue; // a line cannot end inside a tie
        for (let i = j - 1; i >= 0; i--) {
          if (i > 0 && !open[i]) continue;
          if (span(i, j) > box) break;
          if (prev[i] === Infinity) continue;
          const above = l > 1 ? trail[l - 2][i] : -1, above2 = l > 2 && above >= 0 ? trail[l - 3][above] : -1, above3 = l > 3 && above2 >= 0 ? trail[l - 4][above2] : -1;
          const cost = prev[i] + lineCost(i, j, l, above, above2, above3);
          if (cost < cur[j]) { cur[j] = cost; back[j] = i; }
        }
      }
      trail.push(back);
      if (cur[n] < Infinity) { found = []; for (let j = n, k = trail.length - 1; k > 0; k--) { j = trail[k][j]; found.unshift(j); } }
      prev = cur;
    }
    if (!found) return null;
    // 2. The best of every way in that many lines. The line-by-line pass keeps one way to each word, but
    // a shape, a stair, a heavy ending depend on the lines before, so it could drop the way that would
    // have ended best (No. 3 on a 1920 desktop: "…twenty-first / century will not be those who /
    // cannot read and write, but those / who cannot learn, unlearn, and relearn.", 72 70 76 92, a heavy
    // last line, over ten ways its own rules rank higher; Bill, 2026-11-01). So every way is tried,
    // dropped as soon as it costs more than the best found (its first answer to start with) or the
    // words left cannot fill the lines left.
    if (RAG_OLD || !desk) return found;
    const L = found.length + 1;
    const fewest = new Array(n + 1).fill(0); // the fewest lines words j… can take (filling each line in turn)
    for (let j = n - 1; j >= 0; j--) { let end = -1; for (let e = j + 1; e <= n && span(j, e) <= box; e++) if (e === n || open[e]) end = e; fewest[j] = end < 0 ? Infinity : 1 + fewest[end]; }
    const starts = [0];
    const costOf = (st) => st.reduce((t, s, k) => t + lineCost(s, k + 1 < st.length ? st[k + 1] : n, k + 1, k > 0 ? st[k - 1] : -1, k > 1 ? st[k - 2] : -1, k > 2 ? st[k - 3] : -1), 0);
    let best = costOf([0, ...found]), bestStarts = found;
    const walk = (i, l, acc) => {
      for (let j = i + 1; j <= n; j++) {
        if (j < n && !open[j]) continue;
        if (span(i, j) > box) break;
        if ((j === n) !== (l === L)) continue;
        if (j < n && (fewest[j] > L - l || n - j < L - l)) continue;
        const c = acc + lineCost(i, j, l, l > 1 ? starts[l - 2] : -1, l > 2 ? starts[l - 3] : -1, l > 3 ? starts[l - 4] : -1);
        if (c >= best) continue;
        if (j === n) { best = c; bestStarts = starts.slice(1); continue; }
        starts.push(j); walk(j, l + 1, c); starts.pop();
      }
    };
    walk(0, 1, 0);
    return bestStarts;
  }

  // The simpler rule, where the text cannot be rewritten (annotations inside) or a word group is
  // wider than the box (a script written without spaces, such as Thai): the box is
  // narrowed to the least width at which the quote takes the same number of lines.
  const EVEN_STEPS = 8; // halvings: finds the width to within 1/256 of the box
  function narrowBox(quoteEl) {
    quoteEl.style.width = '';
    const full = quoteEl.getBoundingClientRect().width, lines = lineCount(quoteEl);
    if (lines < 2 || !full) return;
    let lo = full / 2, hi = full; // at `hi` it fits in `lines`
    for (let i = 0; i < EVEN_STEPS; i++) {
      const mid = (lo + hi) / 2;
      quoteEl.style.width = `${mid}px`;
      if (lineCount(quoteEl) === lines) hi = mid; else lo = mid;
    }
    quoteEl.style.width = `${Math.ceil(hi)}px`;
    if (lineCount(quoteEl) !== lines) quoteEl.style.width = ''; // never at the cost of a line
  }
  // The size the main screen shows this quote in (the notes quote takes the same): tried on a
  // hidden copy in the main quote's place.
  function fittedTier(q, original) {
    const wrap = currentWrap();
    if (!wrap) return null;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;left:0;top:0;width:100%;visibility:hidden;pointer-events:none';
    probe.innerHTML = quoteHTML(q, { original });
    wrap.appendChild(probe);
    const el = probe.querySelector('.quote');
    fitTier(el);
    const t = el.dataset.tier;
    probe.remove();
    return t;
  }

  // An annotated word's underline, ANN_BELOW under the baseline whatever the face (css/app.css → .ann):
  // the face's box reaches `descent` under the baseline, so the line is lifted from the box's foot by
  // the difference, or the box lengthened by it. Measured per quote with annotations, in its own face
  // (the original's words in theirs), and again once a face has come in.
  const ANN_BELOW = 0.16;
  const annCanvas = document.createElement('canvas').getContext('2d');
  function annDrops() {
    document.querySelectorAll('.quote').forEach((q) => {
      if (!q.querySelector('.ann')) return;
      const cs = getComputedStyle(q), size = parseFloat(cs.fontSize);
      annCanvas.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
      const d = annCanvas.measureText('Hg').fontBoundingBoxDescent;
      if (!size || !Number.isFinite(d)) return; // (no metrics: the css default stands)
      const lift = d / size - ANN_BELOW;
      q.style.setProperty('--ann-drop', `${Math.max(0, lift).toFixed(3)}em`);
      q.style.setProperty('--ann-pad', `${Math.max(0, -lift).toFixed(3)}em`);
    });
  }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => annDrops());
  function quoteHTML(q, { original = false, withAnnotations = false, keepLines = false, tierAs = null } = {}) {
    const orig = q.originalLanguage;
    const showOrig = original && orig;
    const size = showOrig ? tier(orig.text, 2) : tier(q.text);
    const font = fontOf(q, tier(q.text)); // the face goes by the English words' length, in either language
    // Poet has no ellipsis: three periods instead.
    const shown = showOrig ? orig.text : q.text;
    const inFace = !showOrig || nativeInFace(orig.text, font); // the original in the quote's own face, or in Noto
    const raw = inFace && font === 'poet' ? shown.replace(/…/g, '...') : shown;
    let text = noOrphans(raw);
    const locked = keepLines && lockedLines && lockedLines.text === text;
    if (locked) text = lockedLines.broken;
    const body = withAnnotations && q.annotations && q.annotations.length
      ? annotate(text, q.annotations, !!showOrig) : esc(text);
    const langBtn = orig
      ? (() => { const b = langButtonInner(showOrig ? 'en' : orig.lang); return `<button class="lang" data-lang style="${b.style}" aria-pressed="${showOrig ? 'true' : 'false'}" aria-label="${showOrig ? 'Show English' : 'Show original language'}">${b.html}</button>`; })()
      : '';
    const script = showOrig && !inFace ? quoteScript(orig.text, q.author && q.author.country) : '';
    const nativeAttr = showOrig ? `${inFace ? '' : ` data-native data-script="${script}"`}${RTL_SCRIPTS.has(script) ? ' dir="rtl"' : ''} lang="${esc(orig.lang)}"` : ''; // data-native = set in Noto, in its script's (css/fonts.css); Arabic and Hebrew read right to left
    const grown = locked && lockedLines.size && mqMobile.matches ? ` style="font-size: ${lockedLines.size}px"` : ''; // (a phone: notes and the page are one size)
    return `${langBtn}<blockquote class="quote${locked ? ' quote--locked' : ''}" data-tier="${tierAs || size}"${size === 'l' || size === 'xl' ? ` data-short="${size}"` : ''} data-font="${font}"${nativeAttr}${grown}>${body}</blockquote>`;
  }

  /* ---------- Deck ---------- */

  // "No. 8": on a change the number rolls like the form's pager. The box shows one line; the old
  // number slides out of it and the next slides in, upward going forward, downward going back.
  const NUMBER_MS = 300;
  let numberDir = 0, numberShown = null, numberTimer = 0;
  function setNumber(id) {
    const el = $('number'), dir = numberDir, old = numberShown;
    numberDir = 0;
    numberShown = id;
    clearTimeout(numberTimer);
    const still = () => { el.innerHTML = `No. <span class="num"><span class="num-roll"><span>${id}</span></span></span>`; };
    if (!dir || old === null || old === id || reduceMotion.matches) return still();
    const lines = dir > 0 ? [old, id] : [id, old];
    el.innerHTML = `No. <span class="num"><span class="num-roll">${lines.map((n) => `<span${n === id ? '' : ' aria-hidden="true"'}>${n}</span>`).join('')}</span></span>`;
    const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease';
    const up = 'translateY(-50%)', rest = 'translateY(0)'; // half the roll = one line
    el.querySelector('.num-roll').animate([{ transform: dir > 0 ? rest : up }, { transform: dir > 0 ? up : rest }], { duration: NUMBER_MS, easing, fill: 'forwards' });
    numberTimer = setTimeout(still, NUMBER_MS + 30); // a timer, not onfinish: animations stall in hidden tabs
  }

  function renderDeck() {
    track.style.transition = 'none';
    track.style.transform = '';
    track.innerHTML = [-1, 0, 1].map((pos) =>
      `<div class="slide" data-pos="${pos}"${pos ? ' aria-hidden="true"' : ''}><div class="q-wrap">${
        quoteHTML(at(pos), { original: pos === 0 && state.original })}</div></div>`).join('');
    fitDeck();
    const q = current();
    setNumber(q.id);
    warmNotesSoon();
    const video = videoOf(q);
    if (video) { const info = lookupVideo(video); if (info.thumb) { const warm = new Image(); warm.src = info.thumb; } } // asked now, so the notes know what to show (and the thumbnail never pops in)
    else if (q.source && q.source.kind === 'book' && q.source.cover) { const warm = new Image(); warm.src = q.source.cover; } // a book's cover, likewise
    try { sessionStorage.setItem('wwk-quote', q.id); } catch (e) {} // a reload stays on this quote; the address stays clean (no #id)
    markSeen(q.id);
  }

  const advance = (dir) => {
    state.idx = mod(state.idx + dir, state.list.length);
    state.original = false;
    numberDir = dir;
    renderDeck();
  };
  const currentWrap = () => track.querySelector('.slide[data-pos="0"] .q-wrap');

  /* The cut-up as a sequence of beats that can be stepped one at a time (the finger does that on
     a touch screen) or played at the normal pace (`play`). Beats 0..GROUPS-1: the leaving quote's
     groups jump out. Beat GROUPS: the swap — the words become the next quote, still scattered.
     Beats GROUPS+1..2*GROUPS: the new quote's groups jump home. Before the swap a beat can be
     undone (`back`); the swap is one-way. */
  const beats = () => 2 * GROUPS + 1; // (GROUPS is declared further down, with the cut-up)
  let cut = null; // the cut-up in progress
  function startCut(dir) {
    flushLanding();
    if (rgbLens) rgbLens.off(); // (the RGB lens: off before the quote is cut up)
    const c = { dir, n: 0, leaving: buildScraps(currentWrap(), false), arriving: null, playing: false, ended: false };
    currentWrap().style.visibility = 'hidden';
    state.animating = true;
    cut = c;
    const end = () => {
      if (c.ended) return;
      c.ended = true;
      // Hand over from the scraps to the real quote with a dissolve, not a swap: the scraps sit
      // on their words to a fraction of a pixel, but Safari snaps the two to whole pixels
      // differently, and a swap showed as a slight jump at the end of every change.
      currentWrap().style.visibility = '';
      (c.arriving || c.leaving).dissolve();
      state.animating = false;
      if (cut === c) cut = null;
      if (c.onLanded) { const back = c.onLanded; c.onLanded = null; back(); } // (a change undone before the swap: the arrow comes back all the same)
    };
    c.forward = () => {
      if (c.ended || c.n >= beats()) return;
      const b = c.n++;
      if (b < GROUPS) c.leaving.pose(b, true);                                   // out
      else if (b === GROUPS) {                                                   // swap
        advance(dir);
        c.arriving = buildScraps(currentWrap(), true);
        if (!c.arriving.real) currentWrap().style.visibility = 'hidden'; // (real: the quote itself is there, its words unseen until they land)
        c.leaving.dissolve();
      } else c.arriving.pose(b - GROUPS - 1, false, true);                       // home: the new quote's words fade into place
      if (c.n === beats() && c.onLanded) { const back = c.onLanded; c.onLanded = null; back(); } // the last words are landing: the pressed arrow comes back in
      if (c.n === beats()) setTimeout(end, c.arriving.homeMax + 60); // once the slowest word reads as arrived (HOME_FADE_DONE); slack: Safari runs the last fade a frame or two late
    };
    c.back = () => {
      if (c.n === 0 || c.n > GROUPS) return; // nothing to undo, or past the swap
      c.leaving.pose(--c.n, false);
      if (c.n === 0) setTimeout(() => { if (c.n === 0) end(); }, SCRAP_FADE_MS + 60); // all home again (and still so): no change after all
    };
    c.rewind = () => { // before the swap: the groups that are out jump home at the normal pace
      if (c.playing || c.ended || c.n > GROUPS) return;
      c.playing = true;
      const tick = () => { if (c.n === 0) return; const b = c.n; c.back(); setTimeout(tick, beatAt(b) - beatAt(b - 1)); };
      tick();
    };
    c.play = () => { // the rest of the beats at the normal pace
      if (c.playing || c.ended) return;
      c.playing = true;
      const tick = () => { if (c.n >= beats()) return; const b = c.n; c.forward(); setTimeout(tick, beatAt(b + 1) - beatAt(b)); };
      tick();
    };
    return c;
  }

  function go(dir) {
    if (cut) return cut.play(); // a change left mid-way by the finger completes first
    if (state.animating || modeBusy || langBusy || state.mode !== 'main' || state.list.length < 2) return;
    if (reduceMotion.matches) return advance(dir);
    startCut(dir).play();
  }

  // Wheel: exactly one step per gesture. A trackpad swipe is not one event but a stream that
  // keeps coming (inertia) for a second or more, fading unevenly. So:
  //  · a pause of WHEEL_GAP_MS ends the gesture — the next event may step again;
  //  · inside an unbroken stream, step again only for a clear new push: well after the last
  //    step, several times stronger than the weakest event since then (jitter never is) AND
  //    several times stronger than the stream was a moment ago (WHEEL_RECENT_MS). The second
  //    test is what tells a push from one long swipe that starts gently and speeds up: that
  //    one rises little by little, a push jumps. (It used to step twice on such a swipe.)
  const WHEEL_GAP_MS = 180, WHEEL_MIN = 12, WHEEL_COOLDOWN_MS = 500, WHEEL_PUSH_RATIO = 3, WHEEL_PUSH_MIN = 60, WHEEL_RECENT_MS = 120;
  const wheel = { lastAt: 0, steppedAt: -Infinity, floor: Infinity, recent: [] };
  deck.addEventListener('wheel', (e) => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1; // lines / pages → px (a mouse wheel in Firefox can report lines: 3 a notch)
    const now = performance.now(), abs = Math.abs(e.deltaY * unit);
    const newGesture = now - wheel.lastAt > WHEEL_GAP_MS;
    wheel.lastAt = now;
    if (newGesture) { wheel.floor = Infinity; wheel.recent = []; }
    wheel.recent = wheel.recent.filter((r) => now - r.at <= WHEEL_RECENT_MS);
    const lately = wheel.recent.length ? wheel.recent.reduce((sum, r) => sum + r.abs, 0) / wheel.recent.length : Infinity;
    wheel.recent.push({ at: now, abs });

    const stepped = wheel.steppedAt > -Infinity && !newGesture; // already stepped during this stream
    const freshPush = stepped
      && now - wheel.steppedAt > WHEEL_COOLDOWN_MS
      && abs > Math.max(WHEEL_PUSH_MIN, wheel.floor * WHEEL_PUSH_RATIO, lately * WHEEL_PUSH_RATIO);
    wheel.floor = Math.min(wheel.floor, abs);

    if ((state.animating && !cut) || abs < WHEEL_MIN || (stepped && !freshPush)) return;
    wheel.steppedAt = now;
    wheel.floor = abs;
    go(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  /* ---------- Touch: the cut-up follows the finger ----------
     On a touch screen the change is not played but scrubbed: every SCRUB_TRAVEL / 7 beats of the
     screen height the finger travels fires the next beat (out, out, out, swap, home, home, home).
     Lift the finger and it settles: past the swap (or on a flick) the rest plays out at the normal
     pace; before it, the groups jump back home and nothing changes. Before the swap a drag back
     undoes beats; the swap is one-way. (Reduced motion: a swipe just changes the quote.) */
  const SCRUB_TRAVEL = 0.5;   // screen heights of travel for the whole change
  const FLICK_MIN_PX = 24, FLICK_VELOCITY = 0.5; // px, px/ms
  let touch = null;
  deck.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || e.target.closest('button') || state.mode !== 'main' || modeBusy || langBusy || state.list.length < 2) return;
    if (state.animating) return; // a change is playing out (a lifted cut always settles)
    touch = { y: e.touches[0].clientY, t: performance.now(), dy: 0, dir: 0, n0: 0, lastY: e.touches[0].clientY, lastT: performance.now(), v: 0 };
    lastBeat = 0;
  }, { passive: true });
  deck.addEventListener('touchmove', (e) => {
    if (!touch) return;
    const y = e.touches[0].clientY, now = performance.now();
    touch.v = (y - touch.lastY) / Math.max(1, now - touch.lastT); // latest velocity, for the flick
    touch.lastY = y; touch.lastT = now;
    touch.dy = y - touch.y;
    if (reduceMotion.matches) return;
    if (!touch.dir) { if (Math.abs(touch.dy) < 8) return; touch.dir = touch.dy < 0 ? 1 : -1; }
    const travel = -touch.dy * touch.dir; // in the direction of the change
    const beatPx = deck.clientHeight * SCRUB_TRAVEL / beats();
    const target = Math.max(0, Math.min(beats(), touch.n0 + Math.trunc(travel / beatPx))); // trunc: a beat back takes a full beat of travel too
    if (touch.done) return; // one drag, one change: past the last beat the finger is ignored until it lifts
    if (!cut && target > 0) startCut(touch.dir);
    if (!cut || cut.playing) return;
    touch.target = target;
    pace();
  }, { passive: true });
  // The finger says how far the change has got (touch.target); the beats follow it one at a
  // time and never closer together than they are when the change plays by itself (a wheel, a
  // key, an arrow: CUT_MS for the seven). A slow drag still scrubs beat by beat, as slowly as
  // the finger goes; a quick swipe no longer runs the whole change through in a few frames.
  let paceTimer = 0, lastBeat = 0;
  const beatGap = (n) => (n > 0 ? beatAt(n) - beatAt(n - 1) : 0); // from the beat before to beat n, at the normal pace
  function pace() {
    clearTimeout(paceTimer);
    if (!touch || !cut || cut.playing || cut.ended) return;
    const fwd = cut.n < touch.target, back = cut.n > touch.target && cut.n <= GROUPS;
    if (!fwd && !back) return;
    const now = performance.now(), wait = lastBeat + beatGap(cut.n) - now;
    if (wait > 0) { paceTimer = setTimeout(pace, wait); return; }
    if (fwd) cut.forward(); else cut.back();
    lastBeat = now;
    if (cut.n >= beats()) { touch.done = true; return; }
    pace(); // still behind the finger: the next beat in its turn
  }
  const endTouch = () => {
    if (!touch) return;
    const { dy, v, done, target = 0 } = touch;
    touch = null;
    clearTimeout(paceTimer);
    if (done) return; // this drag already made its change
    const flick = Math.abs(dy) > FLICK_MIN_PX && Math.abs(v) > FLICK_VELOCITY;
    if (reduceMotion.matches) { if (flick || Math.abs(dy) > deck.clientHeight * 0.12) go(dy < 0 ? 1 : -1); return; }
    if (!cut) { if (flick) go(dy < 0 ? 1 : -1); return; }
    if (cut.playing) return;
    // Lifted: it settles. A flick in the change's direction, or being past the swap, completes it;
    // otherwise the groups jump back home and nothing changes.
    // (The finger may be ahead of the beats: where it had got to counts, and what is left plays
    // on from the last beat at the normal pace, not on top of it.)
    const c = cut, settle = (flick && (dy < 0 ? 1 : -1) === c.dir) || Math.max(c.n, target) > GROUPS ? c.play : c.rewind;
    setTimeout(() => { if (cut === c) settle(); }, Math.max(0, lastBeat + beatGap(c.n) - performance.now()));
  };
  deck.addEventListener('touchend', endTouch);
  deck.addEventListener('touchcancel', endTouch);

  // A pressed arrow rolls like the number of "No. 8", in two halves that keep time with the
  // quote: it leaves its box (.arrow-crop) the way it points as the change starts, the box
  // stays empty while the words are out, and the same arrow comes in from the other side with
  // the last jump, as the last of the new quote's words start to land (CUT_MS after the press).
  // (Waiting until the words were 80% in, about a second, felt too slow.)
  // (`translate`, not `transform`: the lower arrow is the upper one turned by a transform.)
  const ARROW_ROLL_MS = 300; // each half
  function press(btn, dir) {
    const before = cut;
    go(dir);
    if (!cut || cut === before) return; // no change began (busy, one quote only, reduced motion)
    const icon = btn.querySelector('.arrow-crop .icon');
    const timing = { duration: ARROW_ROLL_MS, easing: getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease', fill: 'both' };
    icon.getAnimations().forEach((a) => a.cancel());
    icon.animate([{ translate: '0 0' }, { translate: `0 ${dir * 100}%` }], timing);
    cut.onLanded = () => {
      icon.getAnimations().forEach((a) => a.cancel());
      icon.animate([{ translate: `0 ${dir * -100}%` }, { translate: '0 0' }], timing);
      setTimeout(() => icon.getAnimations().forEach((a) => { if (a.playState === 'finished') a.cancel(); }), ARROW_ROLL_MS + 30);
    };
  }
  $('prevBtn').addEventListener('click', (e) => (state.mode === 'notes' ? notesGo(-1, e.currentTarget) : press(e.currentTarget, -1)));
  $('nextBtn').addEventListener('click', (e) => (state.mode === 'notes' ? notesGo(1, e.currentTarget) : press(e.currentTarget, 1)));

  // A mouse click leaves focus on the button, so the next arrow-key press would draw a focus
  // ring around it. Drop focus after pointer clicks; Tab navigation keeps its (quiet) ring.
  document.addEventListener('pointerup', () => {
    const el = document.activeElement;
    if (el && el !== document.body && el.matches('button, a')) el.blur();
  });

  /* ---------- Notes mode ---------- */

  // The video spot: the video's own thumbnail when there is one, else the platform's logo on
  // black (a square-ish card, a smaller play mark in the palette's colour; YouTube's logo is a
  // play mark already and gets none). A thumbnail that fails to load turns into the logo card.
  const playLabel = (video) => (VIDEO[video.platform].music ? 'Play music' : 'Play video');
  const logoThumbHTML = (video) => `<button class="thumb thumb--logo" data-video data-platform="${video.platform}" aria-label="${playLabel(video)}">
      <img class="thumb-logo" src="assets/icons/${VIDEO[video.platform].music ? 'music' : 'video'}-${video.platform}.svg" alt="">
      ${video.platform === 'youtube' ? '' : '<span class="thumb-play thumb-play--sm"><span class="icon"></span></span>'}
    </button>`;
  function thumbHTML(video) {
    const info = lookupVideo(video);
    if (!info.thumb || info.state === 'offline' || info.state === 'broken') return logoThumbHTML(video);
    const second = video.platform === 'youtube' ? ` data-second="https://i.ytimg.com/vi/${video.id}/mqdefault.jpg"` : '';
    const c = video.crop, pct = (v) => `${(v * 100).toFixed(3)}%`; // cropped: the thumbnail drawn larger, so the window shows just that part
    const style = c ? ` style="left:${pct(-c.x / c.w)};top:${pct(-c.y / c.h)};width:${pct(1 / c.w)};height:${pct(1 / c.h)}"` : '';
    const pos = c ? ` data-pos="${c.w < 1 ? pct(c.x / (1 - c.w)) : '50%'} ${c.h < 1 ? pct(c.y / (1 - c.h)) : '50%'}"` : ''; // (the morph: the same part in view)
    return `<button class="thumb" data-video data-platform="${video.platform}" data-orientation="${video.orientation}"${pos} aria-label="${playLabel(video)}">
      <img src="${esc(info.thumb)}"${second}${style} alt="" decoding="sync">
      <span class="thumb-play"><img src="assets/icons/play.svg" alt=""></span>
    </button>`;
  }
  // A book's cover (since 2026-10-05; picked in the library, source.cover): in the video spot, as
  // wide as a thumbnail at its own height — a picture only, not a button (the source's title
  // carries any link). A cover that fails to load simply goes.
  function coverHTML(q) {
    const src = q.source || {};
    if (src.kind !== 'book' || !src.cover) return '';
    return `<span class="thumb thumb--cover"><img src="${esc(src.cover)}" alt="${src.title ? `Cover of ${esc(src.title)}` : 'Book cover'}" decoding="sync"></span>`;
  }
  // (error does not bubble: caught on the way down.) A YouTube thumbnail has a smaller second
  // address to try; after that, or for any other, the logo card takes the thumbnail's place.
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.parentNode || !img.parentNode.matches || !img.parentNode.matches('.thumb:not(.thumb--logo)')) return;
    if (img.parentNode.matches('.thumb--cover')) { img.parentNode.remove(); return; } // a book's cover: none, then
    if (img.dataset.second) { img.src = img.dataset.second; delete img.dataset.second; return; }
    const video = videoOf(current());
    if (video) img.parentNode.outerHTML = logoThumbHTML(video);
  }, true);

  const lastTheme = new Map(); // quote id → the palette notes last opened with
  // "Words from": who said it — as its kind asks (the form's "Who said or wrote it?", 2026-10-06;
  // a quote from before has no kind and is a known person) — then the source, added by renderNotes.
  // · A known person: the name · the native name · the country. The native name always has its
  //   own row, so it sits in the same place at every width and an Arabic or Hebrew one never shares
  //   a line with the English; with no English name, it is the first row.
  // · Someone known, oneself: the name as typed ("My grandmother", "Bill") · the country.
  // · A fictional character: the name · "Fictional character" · the country (of the film, show or
  //   book). · Other (a band, a brand, scripture…): the name · the country, if any.
  // · A saying: where it is from, "Chinese proverb". · Not sure: "somewhere" (Words from somewhere).
  // Every row wraps like the source's when it is too long; names go through nativeRuns like
  // anything typed (their script's Noto; Arabic and Hebrew right to left).
  function whoRows(a) {
    const row = (html, cls = 'n-source') => `<span class="${cls}">${html}</span>`;
    const kind = a.kind || 'person', country = a.country ? regionName(a.country) : '';
    if (kind === 'unknown') return row('somewhere'); // "Words from somewhere" (Bill, 2026-11-10; it was "Unknown")
    if (kind === 'saying') return row(`${esc(a.origin || 'A')} proverb`);
    const name = (a.name || '').trim(), native = kind === 'person' ? (a.nativeName || '').trim() : '';
    let html = name ? row(nativeRuns(esc(kind === 'acquaintance' ? name.charAt(0).toUpperCase() + name.slice(1) : name))) : '';
    if (native) html += row(nativeRuns(esc(native)), `n-source${name ? ' n-native-name' : ''}`);
    if (!html) html = row('somewhere'); // (a person with no name at all: not let through by the form)
    if (kind === 'character') html += row('Fictional character', 'n-row'); // (Bill, 2026-10-17; its country is the film's, show's or book's)
    if (country) html += row(esc(country), 'n-row');
    return html;
  }

  let themeNext = null;
  function pickTheme(q) {
    const cats = q.categories.length ? q.categories : ['perspective'];
    const pool = cats.length > 1 ? cats.filter((k) => k !== lastTheme.get(q.id)) : cats;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function renderNotes() {
    const q = current();
    quoteHant = quoteIsHant(q);
    const cats = q.categories.length ? q.categories : ['perspective'];
    // The palette is one of the quote's categories, drawn at random each time notes open, and
    // never the same as the previous time for this quote — so a second look gets another colour.
    const theme = themeNext || pickTheme(q); // (themeNext: chosen ahead by notesGo, which tints toward it before the swap)
    themeNext = null;
    lastTheme.set(q.id, theme);
    // The notes layer and its Close link carry the palette themselves, so the layer can be
    // revealed over the still-grey page.
    app.dataset.theme = notes.dataset.theme = $('notesBtn').dataset.theme = theme;

    notes.style.setProperty('--n-cats', cats.length); // a phone moves the notes down for a fourth and fifth (css .n-pin)
    $('nCats').innerHTML = cats.map((k) =>
      `<li><svg class="sym" viewBox="0 0 60 60" data-sym="${k}" aria-hidden="true"></svg><span>${esc(CAT_BY_KEY[k].name)}</span></li>`).join('');
    noteSyms();

    $('nFrom').innerHTML = notesFrom(q);

    renderNotesQuote();

    const video = videoOf(q);
    $('nVideoPin').innerHTML = $('nVideoCol').innerHTML = video ? thumbHTML(video) : coverHTML(q);

    $('nKept').innerHTML = notesKept(q);
    $('nBody').innerHTML = notesBody(q) + addThoughtsHTML(q);
  }
  // Under "Words from": who, then the source (a block: its own row).
  function notesFrom(q) {
    let from = whoRows(q.author || {});
    const src = q.source || {}, link = videoLink(q);
    if (src.title) {
      let label = ITALIC_KINDS.has(src.kind) ? `<i>${nativeRuns(esc(src.title))}</i>` : nativeRuns(esc(src.title)); // (Noto upright inside the italics: css .n-native)
      if (src.year) label += `, ${esc(src.year)}`;
      const linked = link && !videoOf(q); // a video plays in the video spot; any other link is the title's
      from += `<span class="n-source">${linked ? `<span role="link" tabindex="0" data-href="${esc(link)}" data-out>${label}</span>` : label}</span>`; // (a block: its own row)
    } else if (link && !videoOf(q)) {
      // A link with no name to show (and not a video, which has the video spot): the row reads
      // "Source link", with the year when there is one, underlined like a titled link.
      from += `<span class="n-source"><span role="link" tabindex="0" data-href="${esc(link)}" data-out>Source link${src.year ? `, ${esc(src.year)}` : ''}</span></span>`;
    } else if (src.year) {
      from += `<span class="n-source">${esc(src.year)}</span>`; // no name, no link of its own: the year alone
    }
    return from;
  }
  const notesKept = (q) => (q.keptBy ? nativeRuns(esc(q.keptBy)) : 'a fellow human');
  function notesBody(q) {
    // The personal note first, under "Kept by" and with no title of its own — it reads as the
    // keeper's — then the context, titled "Context/" (Bill, 2026-10-09; "/Context/" from 2026-10-06; the other way round,
    // with the note titled "/Note/", from 2026-10-04).
    let body = q.reflection ? `<div>${paragraphs(q.reflection)}</div>` : '';
    if (q.context) body += `<div class="n-context"><p>Context/</p><div>${paragraphs(q.context)}</div></div>`;
    return body + relatedHTML(q) + thoughtsHTML(q);
  }

  /* ---------- Related quotes (Figma 717:6, since 2026-11-21) ----------
     Quotes the library has linked to this one (its edit view → Related), under the context and
     before the thoughts: "Related/", then each as its number — a dashed link, as the menu's — over
     its whole words in quotation marks, indented as the keeper's name, the opening mark hung in
     the margin. A link holds both ways: a quote lists the ones named on it (`related`, public
     numbers) and the ones that name it; only quotes on the site show, lowest number first. A tap
     on the number opens that quote's notes (toRelated). */
  function relatedOf(q) {
    const own = new Set((Array.isArray(q.related) ? q.related : []).map(Number));
    return state.all.filter((x) => x.id !== q.id && (own.has(x.id) || (Array.isArray(x.related) && x.related.map(Number).includes(q.id))));
  }
  // Its words run on as one paragraph (a poem's lines too: .n-rel p), with no orphan: the last
  // two words stay together (noOrphans; Bill, 2026-11-24: "…that is given / us.").
  function relatedHTML(q) {
    const list = relatedOf(q);
    if (!list.length) return '';
    return `<div class="n-related"><p>Related/</p>${list.map((r) => `<div class="n-rel"><p><span class="n-rel-no" role="link" tabindex="0" data-related="${r.id}">No. ${r.id}</span></p><div class="n-indent n-indent--kept"><p class="n-rel-q">“${nativeRuns(esc(noOrphans(r.text.replace(/\s*\n\s*/g, ' '))))}”</p></div></div>`).join('')}</div>`;
  }
  // Notes to notes (Bill, 2026-12-19): the same change as the arrows' and "Next" (notesGo) — on a
  // tablet and up the old parts shrink and blur away, the other quote's grow in from in front; on
  // a phone the page scrolls on, up into its notes. The colour goes straight. The deck moves to that quote too, so Close
  // lands on it. A quote the menu's category has left out of the deck is put in after the current one.
  function toRelated(id) {
    const q = state.all.find((x) => x.id === id);
    if (!q || q === current()) return;
    notesGo(1, null, q);
  }

  /* ---------- Notes: on to the next quote's notes, or back (since 2026-11-24; Bill) ----------
     Where the quote is pinned and the notes scroll over it (a tablet and up): the page's arrows
     stay in notes, bottom right, in the palette's colour. Pressed (or the left / right key), the
     sheet takes the next quote of the deck at once, the notes back at their top, and what was on
     it leaves on a copy (.notes-ghost, no colour of its own). Both go in the same order, one part
     after the other (NAV.stagger): the quote · "Words from" · the notes' column · the
     categories and the thumbnail. Each old part fades and blurs out, shrinking a little (NAV.out,
     .blur, .scaleOut); each new one fades and blurs in from a little larger (NAV.in, .scaleIn),
     the first as the old quote is gone (NAV.inAt) — the later old
     parts are still leaving then, so the sheet is never empty. The categories' symbols draw in, as
     when notes open. The sheet's colour, Close and the arrows go from the one palette to the other
     over the whole of it, straight (a sheet of the new colour fading in under the notes: tint). The
     pressed arrow rolls as on the page: out as the change starts, back in with the new quote.
     A phone, where everything scrolls together: no arrows, but "Next" at the foot of the notes,
     bottom right, on Close's right edge. Pressed, the whole page goes on scrolling up — the next
     quote's notes follow from below — while the colour changes; Close stays where it is
     (NAV_SLIDE_MS). All of it as Web Animations of opacity, filter, transform and colour, started
     once: nothing is written into the page while it moves. */
  // Out: each old part's fade (ms), to this blur (px) and this size. In: each new part's fade, from that
  // blur and from its own size; the first starts `inAt` after the press. `stagger`: one part to the next.
  // The sizes are of the whole sheet about the middle of the window: leaving, it sinks back (0.9);
  // arriving, it comes from in front (1.05). (Bill's numbers, 2026-11-24, from a tuning panel on a test page.)
  const NAV = { out: 300, in: 300, inAt: 300, stagger: 100, blur: 20, scaleOut: 0.9, scaleIn: 1.05 };
  const NAV_SLIDE_MS = 700;
  const NAV_ORDER = ['#nQuoteWrap', '.n-from', '#nCol', '#nCats, #nVideoPin']; // who goes first, out and in
  // A palette's two colours as the browser computes them (to tint from one to the other).
  const paletteOf = (theme) => {
    const probe = document.createElement('i');
    probe.dataset.theme = theme;
    probe.style.cssText = 'display:none;background:var(--bg);color:var(--fg)';
    app.appendChild(probe);
    const cs = getComputedStyle(probe), out = { bg: cs.backgroundColor, fg: cs.color };
    probe.remove();
    return out;
  };
  let navRuns = []; // the new notes' parts coming in
  let tintRun = 0;
  const NAV_TINT_STOPS = 6; // the sheets on the way from the one palette's colour to the other's (tint)
  const rgbOf = (c) => { if (c[0] !== '#') return c.match(/[\d.]+/g).slice(0, 3).map(Number); const h = c.slice(1), x = h.length === 3 ? h.replace(/./g, '$&$&') : h; return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)); }; // (rgb() as computed, or #hex)
  const easeInOutAt = (t) => { // CSS ease-in-out, cubic-bezier(0.42, 0, 0.58, 1): its progress at time t
    const bz = (u, p1, p2) => 3 * (1 - u) * (1 - u) * u * p1 + 3 * (1 - u) * u * u * p2 + u * u * u;
    let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; (bz(m, 0.42, 0.58) < t ? (lo = m) : (hi = m)); }
    return bz(lo, 0, 1);
  };
  function endTint() { // the notes take their own colour back
    app.querySelectorAll(':scope > .notes-tint').forEach((el) => el.remove());
    notes.classList.remove('is-tinting');
  }
  // `target`: a quote to go to instead of the next or previous one (a Related link: toRelated).
  function notesGo(dir, btn, target) {
    if (state.mode !== 'notes' || modeBusy || langBusy || state.animating || (!target && state.list.length < 2)) return;
    if (!$('annOverlay').hidden || !$('videoOverlay').hidden || !$('menu').hidden) return;
    clearQuoteSelection();
    let i = target ? state.list.indexOf(target) : mod(state.idx + dir, state.list.length);
    const q = target || state.list[i];
    const theme = pickTheme(q);
    const swap = () => {
      if (i < 0) { i = state.idx + 1; state.list.splice(i, 0, q); }
      state.idx = i;
      state.original = false;
      themeNext = theme;
      closeOverlays({ instant: true });
      renderDeck();
      applyMode('notes');
    };
    if (reduceMotion.matches || !Element.prototype.animate) return swap();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); // (out of the thoughts box: its keyboard goes)
    const from = paletteOf(app.dataset.theme), to = paletteOf(theme), easing = easeCurve();
    const tint = (ms) => { // the sheet, Close and the arrows, from the one palette to the other
      // The sheet's colour is not animated itself: sheets of the colours on the way lie under the
      // notes (which have none of their own meanwhile) and fade in one over the other — opacity
      // only. (An animated background-color crashed the tab in Chrome 158, Bill, 2026-11-24: "Aw,
      // Snap", error 5, each time at the same check in Chrome's style code for animated paint.)
      // Straight from the one colour to the other (Bill, 2026-11-24: by way of the colours between them
      // on the wheel — navy to green through teal — he saw "another color" before the final one).
      const sheet = (color) => { const el = document.createElement('div'); el.className = 'notes-tint'; el.style.backgroundColor = color; notes.before(el); return el; };
      if (!app.querySelector(':scope > .notes-tint')) sheet(from.bg); // (pressed again mid-way: the new sheets go over what is showing)
      notes.classList.add('is-tinting');
      // Mixed as light, not as numbers (2026-12-07): a sheet fading over another blends their sRGB values,
      // and two dark colours of far hues meet darker than either — growth to drive was 30% darker
      // half-way. So the way runs through NAV_TINT_STOPS sheets mixed in linear light, each fading in over
      // the last in its share of the change (in time with ease-in-out): every channel still between the
      // two colours, the brightness even.
      const lin = (c) => c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      const srgb = (c) => c.map((v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
      const A = lin(rgbOf(from.bg)), B = lin(rgbOf(to.bg));
      const at = (y) => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; (easeInOutAt(m) < y ? (lo = m) : (hi = m)); } return lo; }; // (the time ease-in-out reaches y)
      for (let k = 1; k <= NAV_TINT_STOPS; k++) {
        const f = k / NAV_TINT_STOPS, t0 = at((k - 1) / NAV_TINT_STOPS), t1 = k === NAV_TINT_STOPS ? 1 : at(f);
        const c = k === NAV_TINT_STOPS ? to.bg : `rgb(${srgb(A.map((a, i) => a + (B[i] - a) * f)).join(', ')})`;
        sheet(c).animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.max(1, (t1 - t0) * ms), delay: t0 * ms, easing: 'linear', fill: 'both' });
      }
      const run = ++tintRun;
      setTimeout(() => { if (run === tintRun) endTint(); }, ms + 30);
      [$('notesBtn'), $('nNext'), $('nShare'), app.querySelector(':scope > .arrows')].forEach((el) => el.animate([{ color: from.fg }, { color: to.fg }], { duration: ms, easing: 'ease-in-out' }));
    };
    // What is on the sheet now leaves on a copy of it (no colour of its own: the sheet's shows through).
    const leavingCopy = () => {
      const ghost = notes.cloneNode(true);
      ghost.removeAttribute('id');
      ghost.classList.remove('is-scrolling');
      ghost.classList.add('notes-ghost');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      notes.after(ghost); // after the notes: their ids are found first
      ghost.scrollTop = notes.scrollTop;
      return ghost;
    };
    if (mqMobile.matches) { // a phone: the page scrolls on, up into the next quote's notes
      modeBusy = true; // Close waits for the change
      const h = notes.clientHeight, timing = { duration: NAV_SLIDE_MS, easing, fill: 'both' };
      const ghost = leavingCopy();
      const fade = app.querySelector(':scope > .n-topfade');
      fade.style.setProperty('--bg', from.bg); // the top fade leaves in the colour it had
      swap();
      tint(NAV_SLIDE_MS);
      ghost.animate([{ transform: 'translateY(0px)' }, { transform: `translateY(${-dir * h}px)` }], timing);
      const parts = [...notes.children].map((el) => el.animate([{ translate: `0 ${dir * h}px` }, { translate: '0 0px' }], timing)); // (the sheet stays: its colour is the page's)
      requestAnimationFrame(() => setTimeout(() => {
        ghost.remove();
        parts.forEach((a) => a.cancel());
        fade.style.removeProperty('--bg');
        modeBusy = false;
      }, NAV_SLIDE_MS + 20));
      return;
    }
    // The pressed arrow rolls out of its box, the way it points (as on the page: press).
    const icon = btn && btn.querySelector('.arrow-crop .icon');
    const roll = { duration: ARROW_ROLL_MS, easing, fill: 'both' };
    if (icon) { icon.getAnimations().forEach((a) => a.cancel()); icon.animate([{ translate: '0 0' }, { translate: `0 ${dir * 100}%` }], roll); }
    // Every part grows or shrinks about the middle of the window, so the sheet moves as one.
    const mid = (el) => { const r = el.getBoundingClientRect(); return `${(innerWidth / 2 - r.left).toFixed(1)}px ${(innerHeight / 2 - r.top).toFixed(1)}px`; };
    const pose = (el, opacity, filter, scale) => ({ opacity, filter, scale, transformOrigin: mid(el) });
    const blur = `blur(${NAV.blur}px)`;
    const partsOf = (root) => NAV_ORDER.map((sel) => [...root.querySelectorAll(sel)]);
    // Each part leaves from wherever it stands (pressed again mid-way: still coming in).
    const stands = partsOf(notes).map((els) => els.map((el) => { const cs = getComputedStyle(el); return { opacity: cs.opacity, filter: cs.filter === 'none' ? 'blur(0px)' : cs.filter, scale: cs.scale === 'none' ? '1' : cs.scale }; }));
    const ghost = leavingCopy();
    swap();
    navRuns.forEach((a) => a.cancel());
    partsOf(ghost).forEach((els, n) => els.forEach((el, k) => { const was = stands[n][k] || { opacity: 1, filter: 'blur(0px)', scale: '1' }; el.animate([pose(el, was.opacity, was.filter, was.scale), pose(el, 0, blur, NAV.scaleOut)], { delay: n * NAV.stagger, duration: NAV.out, easing, fill: 'both' }); }));
    navRuns = partsOf(notes).flatMap((els, n) => els.map((el) => el.animate([pose(el, 0, blur, NAV.scaleIn), pose(el, 1, 'blur(0px)', 1)], { delay: NAV.inAt + n * NAV.stagger, duration: NAV.in, easing, fill: 'backwards' })));
    const last = NAV_ORDER.length - 1;
    $('nCats').querySelectorAll('svg.sym').forEach((svg, k) => drawNoteSym(svg, NAV.inAt + last * NAV.stagger + k * NOTE_SYM_STAGGER_MS)); // the categories' symbols draw in as they come
    tint(NAV.inAt + last * NAV.stagger + NAV.in);
    modeBusy = true; // Close, and the next press, wait until the new quote starts to come in
    requestAnimationFrame(() => {
      setTimeout(() => ghost.remove(), last * NAV.stagger + NAV.out + 30);
      setTimeout(() => {
        if (icon) {
          icon.getAnimations().forEach((a) => a.cancel());
          icon.animate([{ translate: `0 ${dir * -100}%` }, { translate: '0 0' }], roll);
          setTimeout(() => icon.getAnimations().forEach((a) => { if (a.playState === 'finished') a.cancel(); }), ARROW_ROLL_MS + 30);
        }
        modeBusy = false;
      }, NAV.inAt);
    });
  }
  $('nNext').addEventListener('click', () => notesGo(1));
  // While the sheet drops in or away, the notes' arrows ride on it as a copy (cropped by the same
  // edge as everything on it); the page's own, in ink, are under it. A phone: "Next", if it is there.
  // "Share" rides with them, bottom left (on a phone, as "Next": only once it is there).
  function arrowsOnSheet() {
    if (mqMobile.matches && !app.classList.contains('is-at-end')) return null;
    const copies = [mqMobile.matches ? $('nNext') : app.querySelector(':scope > .arrows'), $('nShare')].map((real) => {
      const copy = real.cloneNode(true);
      if (real.tagName === 'BUTTON') { copy.removeAttribute('id'); copy.tabIndex = -1; }
      if (real === $('nNext')) { copy.style.right = 'auto'; copy.style.left = `${real.offsetLeft}px`; }
      copy.classList.add('arrows-ghost');
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
      copy.querySelectorAll('button').forEach((el) => { el.tabIndex = -1; });
      copy.style.bottom = 'auto';
      copy.style.top = `${notes.scrollTop + real.offsetTop}px`;
      notes.appendChild(copy);
      return copy;
    });
    return { remove: () => copies.forEach((c) => c.remove()) };
  }

  /* ---------- Share (since 2026-12-20; Bill: visitors asked to share a quote) ----------
     "Share", bottom left in notes, set as Close and "Next" are. Tablet and up it is there with the
     arrows; on a phone, as "Next", only once the notes have been read to their end (.is-at-end).
     Pressed: the quote's address is copied — wordswekeep.org/<number>?notes, which 404.html opens
     straight into that quote's notes, as step 1's link on the form does — and a toast says
     "Link copied" No share sheet (Bill, 2026-12-20). */
  // The clipboard: the async API where it is allowed, else the old copy command (an older
  // Safari, a page not served securely).
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fall through */ }
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* none */ }
    ta.remove();
    return ok;
  }
  const SHARE_ORIGIN = 'https://wordswekeep.org';
  async function shareQuote() {
    const q = current();
    if (!q || state.mode !== 'notes' || modeBusy) return;
    const url = `${SHARE_ORIGIN}/${q.id}?notes`;
    if (await copyText(url)) toast('Link copied');
    else toast(url); // (no clipboard at all: the address shown, to copy by hand)
  }
  $('nShare').addEventListener('click', shareQuote);

  /* Notes' fonts, fetched before Notes is pressed (Bill, 2026-10-10: the best performance at every
     step). Once a quote has settled, its notes' words are laid out out of sight with the notes'
     own classes, so the browser picks and fetches exactly the font pieces they will need — the
     text face, its italic, the Notos of a name or a word in another script. Opening notes then
     finds them in hand instead of swapping faces mid-move. */
  const WARM_MS = 600; // after the quote has arrived, out of the way of its own animation
  let warmTimer = 0;
  function warmNotesSoon() {
    clearTimeout(warmTimer);
    warmTimer = setTimeout(() => {
      const q = current();
      if (!q) return;
      const hant = quoteHant;
      quoteHant = quoteIsHant(q); // (as renderNotes sets it: which Chinese a run is drawn in)
      $('nWarm').innerHTML = `<p>Words from Kept by Context/ Related/ Thoughts/ Add thoughts + ${esc(THANKS)}</p><div class="n-meta">${notesFrom(q)}</div><p>${notesKept(q)}</p><div class="n-body">${notesBody(q)}</div>`;
      quoteHant = hant;
    }, WARM_MS);
  }

  /* ---------- Thoughts (Figma 525:759, since 2026-10-09) ----------
     A visitor's thoughts under a quote. Approved ones (the library's Thoughts tab) come with the
     quote in quotes.json (`thoughts`) and are shown under the context as "Thoughts/", oldest
     first. New ones are sent to the submit Worker (THOUGHT_URL) from the box "Add thoughts +"
     opens; once sent, the box gives way to a line of thanks, which stays for that quote until
     the tab is closed (sessionStorage `wwk-thanked`). Fields and buttons: css/form.css, on the
     dark ground (css/app.css → .n-add). */
  let thankedIds = null; // read once it is first needed: `session` is set up further down
  const thanked = () => thankedIds || (thankedIds = new Set((session.get('wwk-thanked') || '').split(',').filter(Boolean)));
  function thoughtsHTML(q) {
    const list = (Array.isArray(q.thoughts) ? q.thoughts : []).filter((t) => t && t.text).slice().sort((a, b) => ((a.submittedAt || '') > (b.submittedAt || '') ? 1 : -1));
    if (!list.length) return '';
    return `<div class="n-thoughts"><p>Thoughts/</p>${list.map((t) => `<div class="n-thought"><p>${t.name ? nativeRuns(esc(t.name)) : 'A fellow human'}:</p><div class="n-indent n-indent--kept">${paragraphs(t.text)}</div></div>`).join('')}</div>`;
  }
  const THANKS = '(Thanks for sharing your thoughts! We’ll take it from here.)';
  function addThoughtsHTML(q) {
    if (thanked().has(String(q.id))) return `<div class="n-add"><p class="n-thanks">${THANKS}</p></div>`;
    return `<div class="n-add" data-quote="${q.id}">
      <button type="button" class="more n-add-open"><span>Add thoughts</span><span class="icon icon-plus"></span></button>
      <div class="fold n-add-box" hidden><div class="stack">
        <div class="fw fw--closable"><textarea class="field n-add-text" placeholder="Your thoughts" rows="3" aria-label="Your thoughts" maxlength="2000"></textarea><button type="button" class="fw-close n-add-close" aria-label="Close"><span class="icon icon-x"></span></button></div>
        <div class="fold n-add-more" hidden><div>
          <div class="fw"><input class="field n-add-name" type="text" placeholder="First name or nickname, optional" autocomplete="nickname" maxlength="120" aria-label="First name or nickname, optional"></div>
          <button type="button" class="btn n-add-send"><span class="label">Add thoughts</span></button>
          <p class="send-note">Thoughts appear here once approved. <span role="link" tabindex="0" data-href="info#privacy" data-out>How we keep them</span></p>
        </div></div>
      </div></div>
      <p class="n-thanks" hidden>${THANKS}</p>
    </div>`;
  }
  // A fold opens and shuts as on the form (js/form.js, js/admin.js → fold: change all three).
  const FOLD_MS = 200; // the folds' --fold-ms (css/form.css): the page's timed ease keeps step with it
  const foldTimers = new WeakMap();
  function fold(el, open) {
    clearTimeout(foldTimers.get(el));
    const wait = reduceMotion.matches ? 0 : FOLD_MS;
    if (open) { if (!el.hidden && el.classList.contains('is-open')) return; el.hidden = false; void el.offsetHeight; el.classList.add('is-open'); foldTimers.set(el, setTimeout(() => el.classList.add('is-settled'), wait)); }
    else { if (el.hidden) return; el.classList.remove('is-open', 'is-settled'); foldTimers.set(el, setTimeout(() => { el.hidden = true; }, wait)); }
  }
  let sendingThought = false;
  async function sendThought(root) {
    if (sendingThought) return;
    const text = root.querySelector('.n-add-text').value.trim(), name = root.querySelector('.n-add-name').value.trim();
    const btn = root.querySelector('.n-add-send');
    if (!text) return;
    const thought = { quote: Number(root.dataset.quote), text, name, website: '', elapsed: Math.round(performance.now()) }; // elapsed: the Worker keeps nothing sent sooner than a person could
    sendingThought = true;
    btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true');
    try {
      if (THOUGHT_URL) {
        const r = await fetch(THOUGHT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(thought) });
        if (!r.ok) throw new Error(`Thought failed: ${r.status}`);
      } else {
        let kept = []; try { kept = JSON.parse(localStorage.getItem('wwk-thoughts') || '[]'); } catch (e) { /* none */ }
        kept.push(thought); try { localStorage.setItem('wwk-thoughts', JSON.stringify(kept)); } catch (e) { /* site data blocked */ }
        console.log('[Words We Keep] thought (offline, saved to localStorage "wwk-thoughts"):', thought);
      }
      thanked().add(root.dataset.quote); session.set('wwk-thanked', [...thanked()].join(','));
      if (!root.isConnected) return;
      root.querySelector('.n-add-text').blur();
      shutBox(root, root.querySelector('.n-thanks'));
    } catch (err) {
      console.error(err);
      toast('That could not be sent. Please try again.');
    } finally {
      sendingThought = false;
      btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy');
    }
  }
  $('nBody').addEventListener('click', (e) => {
    const rel = e.target.closest('[data-related]'); if (rel) { toRelated(Number(rel.dataset.related)); return; }
    const root = e.target.closest('.n-add'); if (!root) return;
    if (e.target.closest('.n-add-open')) {
      const box = root.querySelector('.n-add-box');
      root.querySelector('.n-add-open').hidden = true;
      fold(box, true);
      root.querySelector('.n-add-text').focus({ preventScroll: true });
      // As the box unfolds, the notes glide to their end in the same motion (Bill, 2026-10-09:
      // open, then move, read as two steps): the end is where the page will be once the box
      // is at its full height — measured now from the box's content — so the box, the name
      // field and the button that unfold under it when there are words, and the column's own
      // foot are all in view, and nothing moves while one types. On a phone the keyboard rises
      // after this and the keyboard rule (keyboardSoon → keepAboveKeyboard) makes its room and
      // sets the page, at once, when it is up.
      // The name field, the button and the line under it are still hidden: the notes hold their
      // height (measured, with the 1px the fold opens by) at their foot until they unfold into
      // it, so the end is already where it will be then. Measured, not summed from tokens: the
      // fold's content changed twice on 2026-10-10 (the line, the form's 40 to the button).
      const more = box.querySelector('.n-add-more');
      if (more.hidden) {
        more.hidden = false; // (read and hidden again before anything is drawn)
        laterRoom = more.firstElementChild.scrollHeight + cssPx('--gap-1', 1);
        more.hidden = true;
      } else laterRoom = 0; // (words already there: they are open, nothing to hold)
      setRoom(notes, roomOf(notes) + laterRoom);
      const end = notes.scrollHeight - notes.clientHeight + box.firstElementChild.scrollHeight;
      if (reduceMotion.matches) notes.scrollTop = end; else easeScrollBy(notes, end - notes.scrollTop, FOLD_MS);
      keyboardSoon();
    } else if (e.target.closest('.n-add-close')) {
      root.querySelector('.n-add-text').blur();
      shutBox(root, root.querySelector('.n-add-open'));
    } else if (e.target.closest('.n-add-send')) sendThought(root);
  });
  // The box folds shut and `next` (the opener, or the thanks) fades in under it, rising into
  // its place as the box goes. The notes hold the box's height of room while it folds, then
  // glide back (releaseRoom): at the end of the page the fold alone dropped everything above.
  let laterRoom = 0; // room held for the name field and the button while they are hidden (px)
  function shutBox(root, next) {
    const box = root.querySelector('.n-add-box');
    const shrink = box.offsetHeight;
    laterRoom = 0; // (released with the rest below)
    next.hidden = false; next.classList.add('is-back');
    setRoom(notes, roomOf(notes) + shrink);
    keyboardRoom = null; // (any keyboard room is released with this one)
    fold(box, false);
    releaseRoom(notes, shrink);
  }
  $('nBody').addEventListener('input', (e) => { // words typed: the name and the button unfold; none left: they fold away
    if (!e.target.classList.contains('n-add-text')) return;
    const more = e.target.closest('.n-add').querySelector('.n-add-more'), opening = !!e.target.value.trim() && more.hidden;
    fold(more, !!e.target.value.trim());
    // They unfold into the room held for them since the box opened: once they fill it (the
    // fold's 200ms), the room goes — the page does not move.
    if (opening && laterRoom) { const give = laterRoom; laterRoom = 0; setTimeout(() => { const cur = roomOf(notes); setRoom(notes, cur - give > 1 ? cur - give : 0); }, reduceMotion.matches ? 0 : FOLD_MS); }
  });
  // Return starts a new paragraph in the box, Shift+Return breaks the line (the form's and the
  // library's rule, js/form.js and js/admin.js: change all three).
  const composing = (e) => e.isComposing || e.keyCode === 229;
  document.addEventListener('keydown', (e) => {
    const ta = e.target;
    if (e.key !== 'Enter' || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || composing(e) || !ta.matches || !ta.matches('textarea.field') || ta.readOnly) return;
    e.preventDefault();
    const v = ta.value, s0 = ta.selectionStart, s1 = ta.selectionEnd;
    if (!v.slice(0, s0).trim()) return;
    const nb = v.slice(0, s0).match(/\n*$/)[0].length, na = v.slice(s1).match(/^\n*/)[0].length;
    const add = '\n'.repeat(Math.max(0, 2 - nb - na));
    if (add || s0 !== s1) { if (!document.execCommand('insertText', false, add)) { ta.setRangeText(add, s0, s1, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true })); } }
    const at = s0 + add.length + na; ta.setSelectionRange(at, at);
  });

  function renderNotesQuote() {
    const wrap = $('nQuoteWrap');
    const tierAs = fittedTier(current(), state.original);
    wrap.innerHTML = quoteHTML(current(), { original: state.original, withAnnotations: true, keepLines: true, tierAs });
    annDrops();
    evenLines(wrap.querySelector('.quote:not(.quote--locked)')); // phone: an even rag (a locked quote already has the main quote's lines)
    // Belt and braces: if a locked line does not fit here after all (it would wrap into an
    // orphan), let the quote wrap naturally rather than show a broken line.
    const locked = wrap.querySelector('.quote--locked');
    if (locked) {
      const wanted = locked.textContent.split('\n').length;
      const got = new Set(measureWords(locked).map((w) => Math.round(w.top))).size;
      if (got !== wanted) { wrap.innerHTML = quoteHTML(current(), { original: state.original, withAnnotations: true, tierAs }); evenLines(wrap.querySelector('.quote')); annDrops(); }
    }
    wrap.classList.toggle('has-lang', !!current().originalLanguage);
    layoutNotes();
  }

  // Desktop/tablet: the quote is pinned, so the notes column starts a fixed distance below it.
  function layoutNotes() {
    if (state.mode !== 'notes') return;
    const col = $('nCol');
    if (mqMobile.matches) { col.style.marginTop = ''; return; }
    const wrap = $('nQuoteWrap');
    col.style.marginTop = `${wrap.offsetTop + wrap.offsetHeight}px`; // the gap below is --notes-quote-gap
    notes.style.setProperty('--quote-bottom', `${wrap.offsetTop + wrap.offsetHeight}px`); // a tablet's thumbnail sits this far down, pinned (css #nVideoPin)
  }

  // The pinned layer ("Words from", the quote, the thumbnail) also fades as the notes scroll up
  // over it, to its palette's --pin-dim-min by the time their first line reaches the quote's last
  // (the column's top gap, --notes-quote-gap): blurred, the quote can be as dense as the text's own
  // colour, and the notes must keep AA over it. Each palette fades only as far as AA needs — the
  // more the quote shows, the more depth (Bill, 2026-10-10; css/app.css). All of it fades, so the
  // blur is evenly faint. Desktop and tablet only: on a phone it scrolls away with the notes.
  // A phone's "Next" is there once the notes have been read to their end (or fit the window).
  const NEXT_END_PX = 24;
  function syncNext() { if (app.classList.contains('is-revealing')) return; /* (the sheet's parts are moving: it is measured as they land) */ app.classList.toggle('is-at-end', state.mode === 'notes' && notes.scrollHeight - notes.scrollTop - notes.clientHeight <= NEXT_END_PX); }
  if (typeof ResizeObserver === 'function') new ResizeObserver(syncNext).observe($('nCol')); // (the thoughts box unfolding, fonts, a turn of the phone)
  let scrollIdle, pinBlur = -1, pinDim = -1;
  notes.addEventListener('scroll', () => {
    syncNext();
    app.classList.toggle('is-scrolled', notes.scrollTop > 2); // the mobile top fade only exists once something can slide under it
    // Blur in half-pixel steps, and only touch the style when the step changes: a blur filter is
    // re-rasterized whenever its value changes, and once the cap is reached (200px down) nothing
    // needs to change at all. Keeps the glide cheap on weaker (integrated) GPUs.
    const blur = Math.round(Math.min(25, notes.scrollTop / 8) * 2) / 2;
    if (blur !== pinBlur) {
      pinBlur = blur;
      $('nPin').style.setProperty('--pin-blur', `${blur}px`);
      $('nPin').classList.toggle('is-blurred', blur > 0);
      $('nPin').style.pointerEvents = blur > 4 && !mqMobile.matches ? 'none' : ''; // phone: nothing is pinned or blurred, and the thumbnail lives in here
    }
    const gap = parseFloat(getComputedStyle($('nCol')).paddingTop) || 120;
    const least = parseFloat(getComputedStyle($('nPin')).getPropertyValue('--pin-dim-min')) || 0.26;
    const dim = Math.round((1 - (1 - least) * Math.min(1, notes.scrollTop / gap)) * 100) / 100;
    if (dim !== pinDim) { pinDim = dim; $('nPin').style.setProperty('--pin-dim', dim); }
    notes.classList.add('is-scrolling');
    clearTimeout(scrollIdle);
    scrollIdle = setTimeout(() => notes.classList.remove('is-scrolling'), 150);
  }, { passive: true });

  /* Dada cut-up (Figma 236:4851) — used when moving from one quote to the next.
     The quote is snipped into 1–2 word scraps. Stop-motion: the scraps are dealt into three
     random groups that jump OUT one beat apart and scatter over the screen (some cropped by the
     edge); one beat later the words swap to the next quote, already scattered; then its groups
     jump HOME one beat apart and the new quote is whole. At most DEPTH_MAX_SCRAPS scatter, each
     at its own distance (lens depth); the rest of the words fade where they stand. */
  const GROUPS = 3;
  const CUT_MS = 450;           // the whole cut-up, first jump to last (6 gaps of 75ms). 300 was the first pace:
                                // slowed against flashing; 600 was too slow
  const CUT_SLOWMO = 1;         // beat spacing: 1 = even; higher = faster ends, longer hold in the middle
                                // (tried 2.2 over 700ms: a held beat reads as a freeze/lag, not slow-mo, since nothing moves between jumps)
  function beatAt(n) {
    const x = n / (2 * GROUPS), p = CUT_SLOWMO;
    const f = x < 0.5 ? 0.5 * Math.pow(2 * x, p) : 1 - 0.5 * Math.pow(2 * (1 - x), p);
    return Math.round(CUT_MS * f);
  }
  const SCRAP_FADE_MS = 150;    // softness of each jump: a cross-dissolve that overlaps the next beat
  // The new quote's words, landing in their places, fade in slowly and not all alike: each
  // scrap draws its own length at random between the two, wherever it is in the quote (the
  // scattered copy still leaves at the jump's pace).
  const HOME_FADE_MIN_MS = 600, HOME_FADE_MAX_MS = 2000;
  // The site's curve is nearly all the way there long before it ends (a long, flat tail): the
  // words read as arrived while the fade is still running. The change is over, and the next
  // one may start, once every word is this far in — not when the last fade has run out.
  const HOME_FADE_DONE = 0.8;
  const SCRAP_GAP = 14;         // breathing room kept between scraps (px)
  const SCRAP_ROOM = 1;         // em of box around a scattered scrap's letters, so Safari's layer never crops them, whatever the face
  // Lens depth: each scattered scrap has its own distance. The closer it is, the larger, the more
  // out of focus and the fainter; home is sharp.
  const DEPTH_SCALE_MIN = 1;    // the farthest scrap: the landed size, sharp
  const DEPTH_SCALE_MAX = 8;    // the closest scrap
  const DEPTH_BLUR_MAX = 12;    // blur of the closest scrap (px)
  const DEPTH_ALPHA_MIN = 0.05; // opacity of the closest scrap; the farthest is 1
  const DEPTH_LINGER_MS = 250;  // extra time the closest scrap takes to disappear (the farthest: none)
  const DEPTH_MAX_SCRAPS = 12;  // how many scraps scatter at most; the rest fade in place
  const DEPTH_BIAS = 1.6;       // 1 = distances spread evenly; higher = fewer close ones
  let modeBusy = false;

  // A range's first box with ink in it. Safari lists, first, a zero-width box at the end of the
  // previous line for a word that follows a preserved line break (the break's own box) — taking
  // that put the word on the wrong line and joined lines in the scan-in stand-in.
  const inkRect = (range) => { const rects = range.getClientRects(); return [...rects].find((r) => r.width > 0) || rects[0]; };

  // Measure every word of the rendered quote (each CJK character counts as a word).
  function measureWords(quoteEl) {
    const words = [];
    const walker = document.createTreeWalker(quoteEl, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let node;
    while ((node = walker.nextNode())) {
      const re = /\S+/g;
      let m;
      while ((m = re.exec(node.data))) {
        let parts = CJK_CHAR.test(m[0])
          ? [...m[0]].map((ch, k) => ({ text: ch, start: m.index + k, cjk: true }))
          : [{ text: m[0], start: m.index, cjk: false }];
        // A hyphenated word may be broken across lines at a hyphen ("twenty-" / "first"): then
        // each part is its own word, on its own line. (Measured as one, the word would be put
        // on the first line whole, and every line after would be recorded wrong.)
        parts = parts.flatMap((p) => {
          if (p.cjk || !/-./.test(p.text)) return [p];
          range.setStart(node, p.start);
          range.setEnd(node, p.start + p.text.length);
          if (range.getClientRects().length < 2) return [p];
          let at = 0;
          return p.text.match(/[^-]*-|[^-]+/g).map((piece) => { const part = { text: piece, start: p.start + at, cjk: false }; at += piece.length; return part; });
        });
        parts.forEach((p) => {
          range.setStart(node, p.start);
          range.setEnd(node, p.start + p.text.length);
          const r = inkRect(range);
          if (r) words.push({ text: p.text, cjk: p.cjk, left: r.left, top: r.top, right: r.right, node, start: p.start, end: p.start + p.text.length });
        });
      }
    }
    return words;
  }

  // Snip into scraps of 1–2 words (2–4 CJK characters), never across a line break.
  function cutScraps(words) {
    const scraps = [];
    let i = 0;
    while (i < words.length) {
      const first = words[i];
      const want = first.cjk ? 2 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 2);
      const group = [first];
      while (group.length < want && words[i + group.length] && Math.abs(words[i + group.length].top - first.top) < 4) {
        group.push(words[i + group.length]);
      }
      i += group.length;
      scraps.push({ text: group.map((w) => w.text).join(first.cjk ? '' : ' '), left: first.left, top: first.top, node: first.node, start: first.start, endNode: group[group.length - 1].node, end: group[group.length - 1].end });
    }
    return scraps;
  }

  // Build the scrap layer for the quote inside `wrap`. Scraps start at home (exactly on their
  // words) or, with startOut, already scattered. pose(group, out) jumps one group.
  function buildScraps(wrap, startOut) {
    const quoteEl = wrap.querySelector('.quote');
    const scraps = cutScraps(measureWords(quoteEl));
    const cs = getComputedStyle(quoteEl);
    const layer = document.createElement('div');
    layer.className = 'dada';
    layer.setAttribute('aria-hidden', 'true');
    Object.assign(layer.style, {
      fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontStyle: cs.fontStyle,
      lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, fontFeatureSettings: cs.fontFeatureSettings,
    });
    app.appendChild(layer);

    const vw = window.innerWidth, vh = window.innerHeight, range = document.createRange();
    const rgb = (cs.color.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).join(', ');
    const inkAt = (alpha) => `rgba(${rgb}, ${alpha.toFixed(3)})`; // the quote's colour, fainter
    // A scrap's distance (0 = farthest, 1 = closest) sets its size, blur and opacity.
    const setDepth = (p, near) => {
      p.near = near;
      p.scale = DEPTH_SCALE_MIN + (DEPTH_SCALE_MAX - DEPTH_SCALE_MIN) * near;
      p.w = p.w0 * p.scale;
      p.h = p.h0 * p.scale;
      p.dx = p.dy = 0;
      // Measured in the larger type, not worked out: at these sizes a rounding of the line box
      // is tens of pixels, enough to put one scrap on another.
      p.el.style.fontSize = `${p.scale.toFixed(3)}em`;
      range.selectNodeContents(p.el);
      const r = range.getBoundingClientRect();
      p.el.style.fontSize = '';
      if (r.width) { p.w = r.width; p.h = r.height; p.dx = r.left - p.scrap.left; p.dy = r.top - p.scrap.top; }
      // Never much wider than the window (a phone): it comes further away until it fits.
      p.spread = Math.ceil(near * DEPTH_BLUR_MAX * 3);
      if (p.w > 1.2 * vw && near > 0.02) return setDepth(p, near * 0.8);
      p.el.style.zIndex = Math.round(near * 1000); // the closer scrap is always in front of the farther
      // The blur is a text-shadow under transparent letters, not a `filter` (as in the language
      // sweep): iOS Safari draws a filtered scrap on a layer of its own and now and then leaves a
      // row of it unpainted — a pink hairline along the scrap's edge. Whole pixels and a clip
      // did not cure it; with no filter there is no such layer. The shadow's radius is twice
      // the blur's (a blur's radius is its standard deviation, a shadow's is two of them); the
      // scrap's faintness is the shadow's own alpha, clear of the jump's fade.
      p.blurPx = Math.round(near * DEPTH_BLUR_MAX);
      p.blur = p.blurPx >= 1
        ? `0 0 ${2 * p.blurPx}px ${inkAt(1 - (1 - DEPTH_ALPHA_MIN) * near)}` : '';
    };
    const pieces = scraps.map((scrap) => {
      const el = document.createElement('span');
      el.className = 'dada-scrap';
      el.textContent = scrap.text;
      el.style.left = `${scrap.left}px`;
      el.style.top = `${scrap.top}px`;
      layer.appendChild(el);
      // Line boxes and glyph boxes differ; nudge so the scrap's glyphs sit exactly on the word.
      range.selectNodeContents(el);
      const own = inkRect(range);
      if (own) { el.style.left = `${2 * scrap.left - own.left}px`; el.style.top = `${2 * scrap.top - own.top}px`; }
      const p = { el, scrap, w0: el.offsetWidth, h0: el.offsetHeight };
      setDepth(p, Math.pow(Math.random(), DEPTH_BIAS));
      return p;
    });

    // Scatter: spread over the whole screen — and a little past its edges, so some scraps get
    // cropped — without landing on each other or on the text already on the page.
    const taken = [...app.querySelectorAll('.chrome, .n-cats li, .n-from, .n-kept, .n-body, .thumb')]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width && r.height && r.top < vh && r.bottom > 0);
    // The quote itself is kept clear too: its words are still there, or already
    // there, while the scraps are out.
    range.selectNodeContents(quoteEl);
    taken.push(range.getBoundingClientRect());
    const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left) + SCRAP_GAP)
      * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) + SCRAP_GAP);
    // Only so many scraps scatter (picked at random); the rest stay where they are
    // and fade out, or in, on their group's beat.
    pieces.map((_, i) => i).sort(() => Math.random() - 0.5).slice(DEPTH_MAX_SCRAPS).forEach((i) => { pieces[i].stay = true; });
    // The largest are placed first, and a scrap that finds no clear spot comes
    // a step further away (smaller, sharper) and tries again.
    [...pieces].sort((a, b) => b.near - a.near).forEach((p) => {
      if (p.stay) return;
      let best = null;
      for (let attempt = 0, round = 0; attempt < 120; attempt++) {
        if (attempt === 119 && best.cost > 0 && round < 10 && p.near > 0.02) { setDepth(p, p.near * 0.75); best = null; attempt = 0; round++; }
        const left = -0.35 * p.w + Math.random() * (vw - 0.3 * p.w);
        const top = -0.25 * p.h + Math.random() * (vh - 0.5 * p.h);
        const box = { left, top, right: left + p.w, bottom: top + p.h };
        const cost = taken.reduce((sum, r) => sum + overlap(box, r), 0);
        if (!best || cost < best.cost) best = { box, cost };
        if (cost === 0) break;
      }
      taken.push(best.box);
      // The scrap is set in larger type, not scaled up: a scaled scrap is drawn small
      // and enlarged, which muddies the blur.
      p.out = `translate(${Math.round(best.box.left - p.scrap.left - p.dx)}px, ${Math.round(best.box.top - p.scrap.top - p.dy)}px)`; // whole pixels (see the blur)
      p.size = `${p.scale.toFixed(3)}em`;
    });

    // Deal the scraps into groups at random (as evenly as possible).
    pieces.forEach((p) => { p.homeMs = Math.round(HOME_FADE_MIN_MS + (HOME_FADE_MAX_MS - HOME_FADE_MIN_MS) * Math.random()); });
    const order = pieces.map((_, i) => i).sort(() => Math.random() - 0.5);
    order.forEach((pieceIndex, n) => { pieces[pieceIndex].group = n % GROUPS; });

    // A jump is still a jump — position changes in one frame — but the characters soften it:
    // the scrap dissolves out of its old spot while it dissolves into the new one.
    const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease';
    const fade = (el, from, to, ms = SCRAP_FADE_MS) => el.animate([{ opacity: from }, { opacity: to }], { duration: ms, easing, fill: 'forwards' });
    // A scattered scrap takes longer to go the closer (more blurred) it is.
    const leaveMs = (p) => SCRAP_FADE_MS + (p.isOut ? Math.round(p.near * DEPTH_LINGER_MS) : 0);
    // A scrap that has finished fading in goes back to being plain text: while the (filled)
    // animation is attached, Safari keeps the scrap on a composited layer and shows a reused,
    // scaled, clipped raster of it — lighter and softer than the real quote, which then
    // "snapped" crisp at the handover. Cancelling the finished animation drops the layer.
    // One settle per scrap, the latest: an earlier one would cut a later fade short (a blink).
    const settling = new Map();
    const unsettle = (el) => { clearTimeout(settling.get(el)); settling.delete(el); };
    const settle = (el, ms) => { unsettle(el); settling.set(el, setTimeout(() => { el.getAnimations().forEach((a) => a.cancel()); el.style.opacity = ''; }, ms + 30)); };
    const fadeIn = (el, ms = SCRAP_FADE_MS) => { fade(el, 0, 1, ms); settle(el, ms); };
    // Where a scrap's fade has got to: what leaves starts from there, not from full strength.
    const shown = (el) => { const o = parseFloat(getComputedStyle(el).opacity); return Number.isFinite(o) ? o : 1; };
    // Safari draws a filtered scrap on a layer the size of its box and crops what falls outside:
    // the blur's spread, the italic overhang, the tall letters. A scattered scrap gets a wider
    // box (padding, with the same negative margin so the glyphs stay where they are).
    const room = (p, out) => {
      const spread = p.spread;
      // A full em on every side, whatever the face (the measured --ink-x / --ink-y still cropped
      // in places, and each new face reaches differently), plus the blur's spread.
      p.el.style.padding = out ? `calc(${SCRAP_ROOM}em + ${spread}px)` : '';
      p.el.style.margin = out ? `calc(-${SCRAP_ROOM}em - ${spread}px)` : '';
    };
    // Far or home: the scrap's blur and faintness (see setDepth).
    const depth = (p, out) => {
      p.el.style.color = out && p.blur ? 'transparent' : '';
      p.el.style.textShadow = out ? p.blur : '';
    };
    // The new quote's words do not land as copies: each scrap's words are the quote's own,
    // wrapped where they stand and unseen (transparent) until their scrap comes home, then
    // faded in by colour. So a word is in its final drawing from the moment it lands — its
    // ligatures, its spacing, its exact pixels — and nothing is left to settle when the
    // copies hand over. (A copy sits a fraction of a pixel off and is drawn on a layer of its
    // own while it fades; the handover showed as the whole quote adjusting.) Colour, not
    // opacity: iOS Safari does not animate opacity on a plain inline span.
    let real = false;
    if (startOut && pieces.length && pieces.every((p) => p.scrap.node === p.scrap.endNode && p.scrap.node === quoteEl.firstChild) && quoteEl.childNodes.length === 1) {
      try {
        [...pieces].reverse().forEach((p) => { // last first: earlier offsets stay valid
          range.setStart(p.scrap.node, p.scrap.start); range.setEnd(p.scrap.node, p.scrap.end);
          p.word = document.createElement('span');
          p.word.className = 'q-word';
          p.word.style.color = 'transparent';
          range.surroundContents(p.word);
        });
        real = true;
        drawWhole(quoteEl, CUT_MS + HOME_FADE_MAX_MS + 200); // from the swap until the slowest word is in
        wrap.classList.add('is-wiping'); // the language button waits for the last word, as before
      } catch (e) { unwrap(); }
    }
    function unwrap() { // the quote back to its one text node
      pieces.forEach((p) => { if (p.word && p.word.parentNode) p.word.replaceWith(...p.word.childNodes); p.word = null; });
      quoteEl.getAnimations().forEach((a) => a.cancel()); // (drawWhole)
      quoteEl.normalize();
    }
    const land = (p) => {
      p.word.animate([{ color: 'transparent' }, { color: cs.color }], { duration: p.homeMs, easing, fill: 'forwards' });
    };
    const pose = (group, out, landing = false) => pieces.forEach((p) => { // landing: the new quote coming home, at each scrap's own slow fade
      const inMs = landing ? p.homeMs : SCRAP_FADE_MS;
      if (landing && real) {
        if (p.group !== group) return;
        if (!p.stay) { const from = shown(p.el); unsettle(p.el); p.el.getAnimations().forEach((a) => a.cancel()); fade(p.el, from, 0, leaveMs(p)); } // the far copy goes, where it is
        land(p);
        return;
      }
      if (p.group !== group) return;
      if (p.stay) {
        if (out) { const from = shown(p.el); unsettle(p.el); p.el.getAnimations().forEach((a) => a.cancel()); fade(p.el, from, 0); p.el.style.opacity = '0'; }
        else { p.el.style.opacity = ''; fadeIn(p.el, inMs); }
        return;
      }
      const ghost = p.el.cloneNode(true);
      const from = shown(p.el);
      ghost.getAnimations?.().forEach((a) => a.cancel());
      layer.appendChild(ghost);
      fade(ghost, from, 0, leaveMs(p));
      setTimeout(() => ghost.remove(), leaveMs(p) + 30); // timers, not onfinish: animations stall in hidden tabs
      p.el.style.transform = out ? p.out : 'none';
      depth(p, out);
      p.el.style.fontSize = out ? p.size : '';
      room(p, out);
      p.isOut = out;
      fadeIn(p.el, inMs);
    });
    if (startOut) pieces.forEach((p) => { if (p.stay) { p.el.style.opacity = '0'; return; } p.el.style.transform = p.out; depth(p, true); p.el.style.fontSize = p.size; room(p, true); p.isOut = true; fadeIn(p.el); });
    const dissolve = () => {
      let btnIn = false;
      if (real) { // the page is free and the language button comes in; the words finish their fade, then the wrappers come off
        real = false;
        btnIn = true;
        flushLanding();
        landing = { finish: unwrap, timer: setTimeout(flushLanding, Math.max(0, ...pieces.map((p) => p.homeMs)) + 30) }; // from the last beat's own start, give or take: every fade is over by then
      }
      pieces.forEach((p) => { const from = shown(p.el); unsettle(p.el); p.el.getAnimations().forEach((a) => a.cancel()); fade(p.el, from, 0, leaveMs(p)); });
      // The language button's entrance once this work is done and a frame is out (Bill, 2026-10-25, iPhone:
      // it "jumped a little"): started with it, its first quarter fell in the ~60ms the work above takes
      // and was never drawn. Out of sight until then (is-wiping).
      if (btnIn) requestAnimationFrame(() => requestAnimationFrame(() => { wrap.classList.remove('is-wiping'); wrap.querySelector('.lang')?.classList.add('is-in'); }));
      setTimeout(() => layer.remove(), SCRAP_FADE_MS + DEPTH_LINGER_MS + 30);
    };
    return { layer, pose, dissolve, homeMax: Math.round(easeTimeFor(HOME_FADE_DONE, easing) * Math.max(0, ...pieces.map((p) => p.homeMs))), get real() { return real; } };
  }

  // Put the page in a mode, instantly (the transition around it lives in setMode).
  function applyMode(mode) {
    state.mode = mode;
    app.dataset.mode = mode;
    musicSync(mode);
    const inNotes = mode === 'notes';
    $('notesBtn').textContent = inNotes ? 'Close' : 'Notes';
    notes.hidden = !inNotes;
    if (inNotes) {
      renderNotes();
      notes.scrollTop = 0;
      dropGlide();
      app.classList.remove('is-scrolled');
      $('nPin').style.setProperty('--pin-blur', '0px');
      $('nPin').classList.remove('is-blurred');
      $('nPin').style.setProperty('--pin-dim', 1);
      pinBlur = 0; pinDim = 1;
      layoutNotes();
      syncNext();
    } else {
      app.classList.remove('is-scrolled', 'is-at-end');
      delete app.dataset.theme;
      delete notes.dataset.theme;
      delete $('notesBtn').dataset.theme;
      lean.x = lean.y = lean.tx = lean.ty = 0;
      closeOverlays({ instant: true });
      renderDeck(); // keeps the language toggle in sync
    }
  }

  // Progress (0–1) of a cubic-bezier curve at a given time (0–1).
  function easeProgressAt(time, curve) {
    const m = /cubic-bezier\(([^)]+)\)/.exec(curve);
    const [x1, y1, x2, y2] = m ? m[1].split(',').map(Number) : [0.25, 0.1, 0.25, 1];
    const bez = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (bez(x1, x2, mid) < time) lo = mid; else hi = mid; }
    return bez(y1, y2, (lo + hi) / 2);
  }

  // When (0–1 of the duration) does the site's easing curve reach a given progress (0–1)?
  function easeTimeFor(progress, curve) {
    const m = /cubic-bezier\(([^)]+)\)/.exec(curve);
    const [x1, y1, x2, y2] = m ? m[1].split(',').map(Number) : [0.25, 0.1, 0.25, 1];
    const bez = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    let lo = 0, hi = 1; // the curve parameter at which y = progress (y rises monotonically here)
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (bez(y1, y2, mid) < progress) lo = mid; else hi = mid; }
    return bez(x1, x2, (lo + hi) / 2);
  }

  /* Entering notes only — "scanning" the page into notes mode as the dropping edge passes.
     One rule for the whole page: the further DOWN the screen an item sits, the harder the scan
     hits it. At the top of the viewport an item is barely stretched and its colors barely part;
     at the bottom it is stretched the most and its colors part the most. Every item:
       · is stretched vertically from its TOP edge (its bottom pulls back up to true size);
       · has its colors split — red trailing below green, blue below red, softly blurred —
         recovering in three hard steps.
       · is left with a soft patch of palette color behind it as the edge passes, fading after.
     The dropping edge itself carries a band that blurs the content it passes over (.scan-edge).
     and the video preview and the notes column also rise RISE_PX into place. */
  const RISE_PX = 80, RISE_MS = 400;
  const SCAN_STRETCH_TOP = 1.1, SCAN_STRETCH_BOTTOM = 2.4, SCAN_STRETCH_MS = 420; // top → bottom of the viewport
  const SCAN_STRETCH_QUOTE = 2;      // the quote is the exception to the ramp: its own, more dramatic, stretch
  // …except in a face whose letters are costly to draw big. Chrome keeps each letter as a small
  // image only up to 256 screen pixels; past that it draws it from its outline, on every redraw.
  // Author's joined letters are tall (≈1.6em) and finely drawn: stretched 2× they crossed the
  // limit and opening notes on No. 22 held a frame for ~65ms, then ~30ms at each colour step
  // (2026-10-13, Bill's recording; traced in Chrome at 1440 and 1710 wide). So in such a face the
  // stretch stops where the em reaches this many screen pixels (measured clean at 160, holding
  // from 173): 1.37× on a 1710 Mac, 1.6× at 1440, the full 2× on a phone — and never past
  // SCAN_HEAVY_FACE_MAX (2026-10-16: on a screen of ordinary density, 1721 wide, the em is 57px
  // and the limit above allowed the full 2×; No. 22 still held a frame 50–58ms in every entry,
  // clean from 1.3× down, measured in the page's own frames).
  const SCAN_HEAVY_FACE_EM = { author: 156 }, SCAN_HEAVY_FACE_MAX = 1.3;
  function quoteStretch(quoteEl) {
    const limit = !quoteEl.hasAttribute('data-native') && SCAN_HEAVY_FACE_EM[quoteEl.dataset.font];
    if (!limit) return SCAN_STRETCH_QUOTE;
    const em = parseFloat(getComputedStyle(quoteEl).fontSize) * (window.devicePixelRatio || 1);
    return Math.max(1, Math.min(SCAN_HEAVY_FACE_MAX, limit / em));
  }
  // A plain drop for a browser that clearly cannot keep up (Bill, 2026-10-16: the move into notes
  // matters more than the hover lens, so it keeps the scan wherever it can; where it cannot, none
  // of it — "just a simple swipe like how we return to the home"). Each entry watches its own
  // drop's frames (rAF timestamps only); an entry is slow when, past its first frame (the notes being
  // built), a frame was held SCAN_SLOW_HOLD_MS or the median frame ran over SCAN_SLOW_FRAME_MS
  // (under 25 fps). After SCAN_SLOW_TO_STEP slow entries it steps down, for the tab (sessionStorage
  // wwk-scan, as the lens keeps its own): 1, a plain drop — the notes cropped in on the same curve,
  // no scanner head (band, blur, hairline), no colour split, no stretch, no rise, no afterglow, the
  // symbols and underlines simply there; 2, if even that cannot keep up, no animation at all —
  // straight into notes and back, as with reduced motion (Bill). Not triggered in Chrome or Safari
  // on Bill's Mac.
  const SCAN_SLOW_HOLD_MS = 100, SCAN_SLOW_FRAME_MS = 40, SCAN_SLOW_TO_STEP = 2;
  let scanLevel = (() => { try { return Math.min(2, Number(sessionStorage.getItem('wwk-scan')) || 0); } catch (e) { return 0; } })();
  let scanSlowSeen = 0;
  function watchScan() { // call the result once the entry is over: it judges the drop's frames (what is seen as the swipe)
    const gaps = []; let last = 0, raf = 0, until = 0;
    const tick = (now) => { if (last) gaps.push(now - last); else until = now + REVEAL_MS; last = now; if (now < until) raf = requestAnimationFrame(tick); }; // (from the drop's first frame)
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      const after = gaps.slice(1);
      if (document.hidden || after.length < 4 || Math.max(...after) > 1000) return; // a tab put away meanwhile: no verdict
      const median = after.slice().sort((a, b) => a - b)[after.length >> 1];
      if (scanLevel >= 2 || (Math.max(...after) < SCAN_SLOW_HOLD_MS && median <= SCAN_SLOW_FRAME_MS)) return;
      if (++scanSlowSeen < SCAN_SLOW_TO_STEP) return;
      scanSlowSeen = 0; scanLevel++;
      try { sessionStorage.setItem('wwk-scan', String(scanLevel)); } catch (e) {}
    };
  }
  const SCAN_RGB_IMAGE_BOOST = 3;    // the video preview's split, relative to text at the same depth
  const SCAN_RGB_TOP = 0.8, SCAN_RGB_BOTTOM = 6;     // red's trail in px (blue trails twice as far)
  const SCAN_GLOW_TOP = 10, SCAN_GLOW_BOTTOM = 34, SCAN_GLOW_MS = 900; // afterglow patch padding (px) and fade
  const SCAN_STEP_MS = 90;                           // each of the three RGB strengths holds this long
  const lerp = (a, b, t) => a + (b - a) * t;

  // RGB split for the IMAGE only: SVG filters, built on demand (native, no library). Text gets its
  // split from colored text-shadows instead — SVG filters are rasterized on the CPU and were the
  // main cause of the scan stuttering.
  const rgbFilterCache = new Map();
  function rgbFilters(redTrail) {
    const key = Math.round(redTrail * 2) / 2; // half-pixel buckets keep the count small
    if (rgbFilterCache.has(key)) return rgbFilterCache.get(key);
    const ids = [1, 0.6, 0.3].map((k, i) => {
      const d = key * k, blur = Math.max(0.3, d * 0.28), id = `rgb-${String(key).replace('.', '_')}-${i}`;
      $('rgbDefs').insertAdjacentHTML('beforeend', `
        <filter id="${id}" x="-2%" y="-2%" width="104%" height="${104 + Math.ceil(key * 1.2)}%" color-interpolation-filters="sRGB">
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
          <feOffset in="r" dy="${d}" result="r1"/><feGaussianBlur in="r1" stdDeviation="${blur}" result="r2"/>
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
          <feOffset in="b" dy="${2 * d}" result="b1"/><feGaussianBlur in="b1" stdDeviation="${blur * 1.4}" result="b2"/>
          <feBlend in="r2" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b2" mode="screen"/>
        </filter>`);
      return id;
    });
    rgbFilterCache.set(key, ids);
    return ids;
  }

  // The quote's stretch is played line by line. A stand-in is laid exactly over the real quote,
  // one block per visual line; the real quote sits out the scan. Every line starts where the
  // stretched quote would put it and travels back up — all setting off together, the first line
  // arriving soonest and each following line a little later, so the quote closes up like a blind.
  const SCAN_LINE_FIRST_MS = 380, SCAN_LINE_LAST_MS = 520;
  // The quote's colour split. On the other items it is colored text-shadows, swapped at each step;
  // on the quote's stretched lines every swap made Chrome redraw them whole, at up to 2× and with
  // the blur, three times in 270ms — on Bill's new laptop (2026-10-16, his recording) the drop
  // stood still for 80–160ms as it passed the quote, then jumped; traced here at 1721 wide, No. 23
  // spent 425–645ms on the GPU and held frames up to 643ms. So each line carries the shadows as
  // two copies of its text under it (red over blue), each its own layer, drawn once: the steps
  // only move, soften and fade them, which the GPU does without drawing the letters again. Same
  // offsets as the shadows (red d, blue 2d), and the same softness (a shadow's blur radius is
  // twice a filter's blur).
  // Chrome only (Blink: Chrome, Edge, Arc, Brave, Android — the browsers with userAgentData). Safari
  // draws a layer with a filter at low resolution while its line is being stretched: the copies
  // came out as a purple haze, not crisp red and blue, so WebKit (every iPhone browser too) keeps
  // the text-shadows, unchanged.
  const SPLIT_LAYERS = !!navigator.userAgentData;
  function splitCopies(line, text, trail, at) {
    const own = document.createElement('span');
    own.className = 'quote-split-own'; // positioned, after the copies: the line's own text stays on top
    own.textContent = text;
    line.replaceChildren(own);
    [['red', 1, 0.3, 'rgba(255, 45, 70, 0.85)'], ['blue', 2, 0.45, 'rgba(70, 95, 255, 0.85)']].forEach(([name, far, soft, color]) => {
      const copy = document.createElement('span');
      copy.className = `quote-split quote-split--${name}`;
      copy.textContent = text;
      copy.style.color = color;
      line.prepend(copy); // (red, then blue in front of it: blue is under red, both under the line's own text — as the shadows were)
      const step = (k) => ({ transform: `translateY(${(far * trail * k).toFixed(2)}px)`, filter: `blur(${(soft * trail * k / 2).toFixed(2)}px)`, opacity: 1, easing: 'step-end' });
      copy.animate([{ ...step(1), offset: 0 }, { ...step(0.6), offset: 1 / 3 }, { ...step(0.3), offset: 2 / 3 }, { opacity: 0, offset: 1 }],
        { duration: 3 * SCAN_STEP_MS, delay: at, fill: 'forwards' });
    });
  }

  function scanQuoteLines(quoteEl, at, wide, tall, easing, trail) {
    const words = measureWords(quoteEl);
    const lines = [];
    words.forEach((w) => {
      const line = lines[lines.length - 1];
      if (line && Math.abs(line.top - w.top) < 4) line.words.push(w); else lines.push({ top: w.top, words: [w] });
    });
    const standIn = quoteEl.cloneNode(false); // same classes/attributes → same type, size, color
    standIn.classList.add('quote-lines');
    Object.assign(standIn.style, {
      left: `${quoteEl.offsetLeft}px`, top: `${quoteEl.offsetTop}px`,
      width: `${quoteEl.offsetWidth}px`, height: `${quoteEl.offsetHeight}px`,
    });
    quoteEl.after(standIn);
    const range = document.createRange();
    const last = Math.max(1, lines.length - 1);
    let longest = 0;
    lines.forEach((line, i) => {
      const el = document.createElement('span');
      el.className = 'quote-line';
      // The line's text is read straight out of the real quote (first word → last word), so its
      // spacing is exact. Re-joining the words with spaces is wrong wherever an underlined phrase
      // meets punctuation — "undertakings" + "." are two text runs with no space between them.
      const firstWord = line.words[0], lastWord = line.words[line.words.length - 1];
      range.setStart(firstWord.node, firstWord.start);
      range.setEnd(lastWord.node, lastWord.end);
      el.textContent = range.toString().replace(/\n/g, '');
      standIn.appendChild(el);
      // Put the line's first glyph exactly on the real line's first glyph (measured both ways),
      // whatever the real line box happens to be.
      range.selectNodeContents(el);
      const own = inkRect(range) || el.getBoundingClientRect();
      const first = line.words[0];
      el.style.left = `${first.left - own.left}px`;
      el.style.top = `${first.top - own.top}px`;
      if (trail) splitCopies(el, el.textContent, trail, at); // (after the measuring: only the line's own text is measured)
      const drop = (first.top - lines[0].top) * (tall - 1); // where the stretched quote would put this line
      const duration = Math.round(lerp(SCAN_LINE_FIRST_MS, SCAN_LINE_LAST_MS, i / last));
      longest = Math.max(longest, duration);
      el.animate(
        [{ transform: `translateY(${drop.toFixed(1)}px) scale(${wide}, ${tall})` }, { transform: 'translateY(0) scale(1, 1)' }],
        { duration, delay: at, easing, fill: 'backwards' },
      );
    });
    quoteEl.style.visibility = 'hidden';
    // The stand-in is not taken away as soon as its lines have landed: scanIn does that
    // (`finish`) once the afterglow is gone. While the glow patches are animating behind the
    // page, iOS puts the real quote on a layer of its own and crops it at its box — the italic
    // J lost its tail for the rest of the scan. The stand-in's lines have room for it.
    const finish = () => {
      standIn.remove();
      quoteEl.style.visibility = '';
      animateDashes(quoteEl, true); // the underlines draw in once the quote is handed over
    };
    return { standIn, ends: at + longest + 30, finish };
  }

  function scanIn(dropCurve, mainQuoteSize) {
    const vh = window.innerHeight, easing = easeCurve();
    document.querySelectorAll('.scan-glows').forEach((el) => el.remove());
    const glowLayer = document.createElement('div');
    glowLayer.className = 'scan-glows';
    notes.prepend(glowLayer);
    // Nothing is written into the page while the edge drops (2026-10-16: an extension that watches
    // the page woke on every one of the ~48 timed style changes the scan made and held the drop to
    // 10 fps): the colour split's steps are Web Animations too, and what they leave behind (their
    // end states, the stretch's transform-origin) is tidied once the scan is over.
    const leftovers = [], origins = [];

    // Measure everything first (final positions), then start moving things.
    const measure = (el) => {
      const top = el.getBoundingClientRect().top;
      if (top >= vh) return null; // below the screen: the edge never reaches it
      const depth = Math.max(0, top) / vh; // 0 at the top of the viewport … 1 at the bottom
      return { el, depth, at: Math.round(easeTimeFor(depth, dropCurve) * REVEAL_MS) };
    };
    const risers = [$('nVideoPin'), $('nCol')].map((el) => {
      const probe = el.id === 'nVideoPin' ? el.querySelector('.thumb') : el;
      const m = probe && measure(probe);
      return m ? { el, at: m.at } : null;
    }).filter(Boolean);
    const items = [
      ...document.querySelectorAll('#nCats li'), notes.querySelector('.n-from'),
      notes.querySelector('#nVideoPin .thumb'), notes.querySelector('#nVideoCol .thumb'),
      notes.querySelector('#nQuoteWrap .quote'),
      notes.querySelector('.n-kept'), ...document.querySelectorAll('#nBody p'),
    ].filter((el) => el && el.offsetParent !== null).map(measure).filter(Boolean);

    // The category symbols draw in once the drop has landed, one after another (Bill, 2026-10-16:
    // until then as the edge reached them — redrawn every frame, they were the largest share of the
    // drawing while the edge was moving, ~200ms of the GPU's work in each entry).
    items.filter(({ el }) => el.parentNode === $('nCats')).forEach(({ el, at }, i) => drawNoteSym(el.querySelector('.sym'), Math.max(at, REVEAL_MS) + i * NOTE_SYM_STAGGER_MS));

    risers.forEach(({ el, at }) => el.animate(
      [{ transform: `translateY(${RISE_PX}px)` }, { transform: 'translateY(0)' }],
      { duration: RISE_MS, delay: at, easing, fill: 'backwards' },
    ));

    let ends = Math.max(0, ...risers.map((r) => r.at + RISE_MS));
    let handOver = null; // the quote's stand-in → the real quote
    items.forEach(({ el, depth, at }) => {
      const isThumb = el.classList.contains('thumb'), isQuote = el.classList.contains('quote');

      const trail = lerp(SCAN_RGB_TOP, SCAN_RGB_BOTTOM, depth); // the colour split's strength here (below)

      // Stretch, always from the item's top edge. (Set as a real style: an origin given only
      // inside the keyframes is not reliably honoured, which made the quote stretch from its middle.)
      let shadowTarget = el; // where the text's color split is drawn
      if (isQuote) {
        // The quote also starts at the width it had on the main screen and draws in to the left.
        // In Chrome its colour split rides on its lines (splitCopies), not on text-shadows below.
        const wide = Math.max(1, mainQuoteSize / parseFloat(getComputedStyle(el).fontSize));
        const lines = scanQuoteLines(el, at, wide, quoteStretch(el), easing, SPLIT_LAYERS ? trail : 0);
        shadowTarget = SPLIT_LAYERS ? null : lines.standIn;
        handOver = lines.finish;
        ends = Math.max(ends, lines.ends);
      } else if (!isThumb) { // the preview keeps its own transforms (hover, pointer-lean)
        const tall = lerp(SCAN_STRETCH_TOP, SCAN_STRETCH_BOTTOM, depth);
        el.style.transformOrigin = '50% 0';
        origins.push(el);
        el.animate([{ transform: `scale(1, ${tall})` }, { transform: 'scale(1, 1)' }],
          { duration: SCAN_STRETCH_MS, delay: at, easing, fill: 'backwards' });
      }

      // Color split, three hard steps down to clean: red trails below the text, blue below red,
      // both slightly soft. Text: colored shadows (cheap). Image: an SVG channel split.
      if (isThumb) {
        const ids = rgbFilters(trail * SCAN_RGB_IMAGE_BOOST); // an image reads a split far more quietly than type does
        leftovers.push(el.animate([...ids, null].map((id, i) => ({ filter: id ? `url(#${id})` : 'none', offset: i / 3, easing: 'step-end' })),
          { duration: 3 * SCAN_STEP_MS, delay: at, fill: 'forwards' }));
      } else if (shadowTarget) {
        leftovers.push(shadowTarget.animate([1, 0.6, 0.3, 0].map((k, i) => {
          const d = trail * k;
          return { offset: i / 3, easing: 'step-end', textShadow: k
            ? `0 ${d.toFixed(2)}px ${(d * 0.3).toFixed(2)}px rgba(255, 45, 70, 0.85), 0 ${(2 * d).toFixed(2)}px ${(d * 0.45).toFixed(2)}px rgba(70, 95, 255, 0.85)`
            : 'none' };
        }), { duration: 3 * SCAN_STEP_MS, delay: at, fill: 'forwards' }));
      }

      // Afterglow: a soft patch of the palette color behind the item, lit as the edge passes and
      // fading after it. Only its opacity animates, so it costs almost nothing to draw.
      const box = el.getBoundingClientRect();
      const pad = lerp(SCAN_GLOW_TOP, SCAN_GLOW_BOTTOM, depth) * 2;
      const patch = document.createElement('i');
      patch.className = 'scan-glow';
      Object.assign(patch.style, {
        left: `${box.left - pad}px`, top: `${box.top - pad}px`,
        width: `${box.width + 2 * pad}px`, height: `${box.height + 2 * pad}px`,
      });
      glowLayer.appendChild(patch);
      patch.animate([{ opacity: lerp(0.35, 0.7, depth) }, { opacity: 0 }],
        { duration: SCAN_GLOW_MS, delay: at, easing: 'ease-out', fill: 'both' });

      ends = Math.max(ends, at + Math.max(SCAN_STRETCH_MS, 4 * SCAN_STEP_MS, SCAN_GLOW_MS));
    });
    requestAnimationFrame(() => setTimeout(() => { // (from the first frame, as the animations: setMode)
      glowLayer.remove(); if (handOver) handOver(); // the glow goes first, then the real quote takes over, in one frame
      leftovers.forEach((a) => a.cancel()); origins.forEach((el) => { el.style.transformOrigin = ''; }); // (each split ended clean: nothing changes on screen)
    }, ends + 60));
    return ends;
  }

  /* Changing mode, either way: a backdrop drops from the top edge to the bottom over REVEAL_MS.
     Entering, the finished notes frame is cropped into view over the grey page (and scanned —
     see scanIn). Leaving, the notes frame is cropped away from the top, uncovering the finished
     grey page with no effects; only the quote moves, easing back to its main size and spot. */
  const REVEAL_MS = 600;
  const SCAN_BAND_LAG_MS = 120; // the blur band reaches back to where the edge was this long ago…
  const SCAN_BAND_MAX = 200;    // …but never taller than this (keep in step with .scan-edge in app.css)
  const EXIT_TRAVEL_MS = 400;   // leaving: the quote's ease back to its main size and spot
  const DROP_BAND_SAMPLES = 60; // the band's height, worked out ahead at this many points of the drop (every 10ms)

  function setMode(mode) {
    flushLanding();
    if (modeBusy || langBusy || state.animating || mode === state.mode) return;
    clearQuoteSelection(); // (copying the notes quote: the selection does not travel)
    if (rgbLens) rgbLens.off(); // (the RGB lens: off before the quote is measured and carried into notes)
    // With the music on, the scan has a sound (Bill, 2026-10-15): the music cuts as it starts
    // (NOTES_CUT_S, not the 3s fade) and fades back in as notes close, as before.
    const still = reduceMotion.matches || scanLevel >= 2; // no animation: reduced motion, or a browser that could not keep up with even a plain drop (watchScan)
    const sound = mode === 'notes' && playerOn() && !still && scanLevel < 1 && music.hasEffect('notes'); // (not loaded yet: the usual 3s fade, no cut; with the full scan only — a browser stepped down has none, Bill)
    if (sound) music.stop(NOTES_CUT_S);
    musicSync(mode); // the music fades out as notes open, back in as they close
    if (still) return applyMode(mode);
    if (sound) music.effect('notes'); // its page flip + laser, timed to the drop (md/checks/sounds); after musicSync, which hands the iPhone back to 'auto'
    if (mode === 'main') sfx('close'); // notes closing (Bill, 2026-11-22); the music is fading back in under it
    modeBusy = true;
    const toNotes = mode === 'notes';
    const mainWrap = () => track.querySelector('.slide[data-pos="0"] .q-wrap');
    const dropCurve = getComputedStyle(document.documentElement).getPropertyValue('--ease-drop').trim() || easeCurve();

    const fromEl = (toNotes ? mainWrap() : $('nQuoteWrap')).querySelector('.quote');
    const from = fromEl.getBoundingClientRect();
    const fromSize = parseFloat(getComputedStyle(fromEl).fontSize);

    let scanEnds = 0;
    if (toNotes) {
      lockLines(fromEl);
      applyMode('notes');
      scanEnds = scanLevel >= 1 ? 0 : scanIn(dropCurve, fromSize); // (a plain drop: no scan — watchScan)
    } else {
      // The grey page has to be complete before it is uncovered.
      closeOverlays({ instant: true });
      renderDeck();
      $('notesBtn').textContent = 'Notes';
      delete $('notesBtn').dataset.theme;
    }
    document.querySelectorAll('.scan-edge, .quote-float-layer, .arrows-ghost, .notes-ghost').forEach((el) => el.remove());
    navRuns.forEach((a) => a.cancel()); navRuns = []; // (a change between notes still coming in: whole at once)
    endTint();
    const sheetArrows = arrowsOnSheet(); // (the notes' arrows, on the sheet while it moves)
    app.classList.add('is-revealing'); // grey page underneath, notes frame (own palette) on top
    // The start state is set here as plain inline styles, in place before the first paint; the
    // drop itself is run by the browser (dropAnimations, below). A browser-run clip-path animation
    // could show the layer uncropped for a frame as it started or was handed back (the flash): so
    // the inline styles hold the same crop underneath from the first frame, and the end state is
    // written in before the animations are let go.
    const cropAt = (e, t = 0) => {
      const rest = `${((1 - e) * 100).toFixed(3)}%`;
      notes.style.clipPath = toNotes ? `inset(0 0 ${rest} 0)` : `inset(${(e * 100).toFixed(3)}% 0 0 0)`;
      if (layer) layer.style.clipPath = `inset(0 0 ${rest} 0)`; // the travelling quote: only above the edge
      if (scanEdge) {
        scanEdge.style.transform = `translateY(${(e * window.innerHeight).toFixed(1)}px)`;
        // The blur band trails the edge: it spans from where the edge was SCAN_BAND_LAG_MS ago
        // to where it is now. So content stays blurred for that long after the edge passes it —
        // long enough to see, however fast the drop is — and the band closes to nothing by
        // itself as the edge slows into the bottom of the viewport.
        const past = easeProgressAt(Math.max(0, t - SCAN_BAND_LAG_MS / REVEAL_MS), dropCurve);
        const band = Math.min(SCAN_BAND_MAX, (e - past) * window.innerHeight, (1 - e) * window.innerHeight * 4); // fully closed on landing
        scanEdge.style.setProperty('--band', (band / SCAN_BAND_MAX).toFixed(4));
        // (No opacity fade on this element: anything below opacity 1 would switch the blur off.)
        if (e >= 1) scanEdge.style.visibility = 'hidden';
      }
    };
    // Entering: a band of light rides the dropping edge, like a scanner head.
    let scanEdge = null;
    if (toNotes && scanLevel < 1) { // (a plain drop: no scanner head — watchScan)
      scanEdge = document.createElement('div');
      scanEdge.className = 'scan-edge';
      scanEdge.dataset.theme = app.dataset.theme;
      app.appendChild(scanEdge);
    }
    let layer = null;
    // The drop, run by the browser rather than by script each frame (2026-10-16): Bill saw the
    // edge stand still mid-way on a work laptop and not in an incognito window — browser
    // extensions watching the page ran on every per-frame style change, on the thread that moved
    // the edge. As Web Animations nothing is written into the page while it drops, so nothing
    // wakes them. The same curve and the same positions as cropAt: the crop and the edge on
    // dropCurve over REVEAL_MS; the band's height worked out ahead at DROP_BAND_SAMPLES points
    // and played linearly between them.
    const dropAnimations = () => {
      if (!Element.prototype.animate) return null; // (no Web Animations: the drop by script, as before)
      const vh = window.innerHeight;
      const timing = { duration: REVEAL_MS, easing: dropCurve, fill: 'both' };
      // The crop is two slides, not a clip: the box slides in from above (its own edge is the
      // crop: the notes are a scroller and clip what they hold) while what it holds slides the
      // other way, so the content stands still and only the edge moves. Slides are transforms,
      // and transforms run on the compositor: whatever holds the page's own thread — an extension
      // doing a burst of work a moment after the page changed (Bill's work laptop, 2026-10-16:
      // the drop still jumped from half-way, not in a Guest window) — the drop goes on. (A clip
      // animated on the page's thread froze with it; a clip-path animation on the compositor drew
      // no notes for two frames as it was handed back.) The edge and its band slide on the
      // compositor too, so all of it is drawn together.
      const runs = [];
      const slides = (box, from, to, parts, prop) => {
        runs.push(box.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], timing));
        parts.forEach((el) => runs.push(el.animate(prop === 'translate'
          ? [{ translate: `0 ${-from}px` }, { translate: `0 ${-to}px` }]
          : [{ transform: `translateY(${-from}px)` }, { transform: `translateY(${-to}px)` }], timing)));
      };
      notes.style.clipPath = ''; // (cropAt's start state: the slides take over from the first frame)
      // The notes' parts by `translate`, which adds to their own transforms (the column rises).
      if (toNotes) slides(notes, -vh, 0, [...notes.children], 'translate');
      else slides(notes, 0, vh, [...notes.children], 'translate');
      // The quote's layer on the way back: cropped at its own box; its quote and button move by
      // `translate` and `scale`, so the counter-slide is a transform.
      if (layer) { layer.style.clipPath = ''; layer.style.overflow = 'hidden'; slides(layer, -vh, 0, [...layer.children], 'transform'); }
      if (scanEdge) {
        runs.push(scanEdge.animate([{ transform: 'translateY(0px)' }, { transform: `translateY(${vh}px)` }], timing));
        runs.push(scanEdge.animate([{ visibility: 'visible' }, { visibility: 'visible', offset: 0.999 }, { visibility: 'hidden' }], { duration: REVEAL_MS, fill: 'forwards' })); // landed: out of sight (its hairline would sit on the bottom row)
        const band = [];
        for (let i = 0; i <= DROP_BAND_SAMPLES; i++) {
          const t = i / DROP_BAND_SAMPLES, e = easeProgressAt(t, dropCurve);
          const past = easeProgressAt(Math.max(0, t - SCAN_BAND_LAG_MS / REVEAL_MS), dropCurve);
          const h = Math.max(0, Math.min(SCAN_BAND_MAX, (e - past) * vh, (1 - e) * vh * 4));
          band.push({ transform: `scaleY(${(h / SCAN_BAND_MAX).toFixed(4)})`, offset: t });
        }
        ['::before', '::after'].forEach((pseudoElement) => {
          try { runs.push(scanEdge.animate(band, { duration: REVEAL_MS, easing: 'linear', fill: 'both', pseudoElement })); } catch (err) {} // (a browser without pseudo-element animations: no band, the edge still drops)
        });
      }
      // Their clock starts with the first frame they are drawn in, not at the click: where building
      // the notes holds that frame (an extension woken by it: 260ms in a test), the drop starts
      // late but whole, instead of leaping ahead. (The timers that end the entry wait for that
      // same frame: requestAnimationFrame below and in scanIn.)
      return runs;
    };

    // Entering: the quote belongs to the notes frame and is cut in by the crop (and scanned).
    // Leaving: no effects at all — the quote just eases from its notes size and spot to its
    // main ones. It rides a layer above the drop, cropped by the same edge so the black quote
    // only ever shows over the grey page; the real main quote sits out the trip.
    if (!toNotes) {
      const wrap = mainWrap();
      const real = wrap.querySelector('.quote');
      const to = real.getBoundingClientRect(), cs = getComputedStyle(real);
      layer = document.createElement('div');
      layer.className = 'quote-float-layer';
      const float = document.createElement('div');
      float.className = 'quote-float';
      Object.assign(float.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px` });
      const copy = real.cloneNode(true);
      Object.assign(copy.style, { fontSize: cs.fontSize, width: '100%', maxWidth: 'none' });
      float.appendChild(copy);
      layer.appendChild(float);
      app.appendChild(layer);
      wrap.style.visibility = 'hidden';

      // Start posed exactly on the notes quote, set off when the edge reaches it.
      const lift = Math.round(easeTimeFor(Math.min(1, Math.max(0, from.top / window.innerHeight)), dropCurve) * REVEAL_MS);
      // Room for the letters' ink on the layer (app.css, --ink-x / --ink-y), at the larger of the two sizes.
      const em = Math.max(fromSize, parseFloat(cs.fontSize));
      float.style.setProperty('--overhang', `${Math.ceil(0.8 * em)}px`);
      float.style.setProperty('--overhang-y', `${Math.ceil(0.5 * em)}px`);
      const pad = getComputedStyle(float);
      float.style.transformOrigin = `${pad.paddingLeft} ${pad.paddingTop}`; // the text's corner (the layer is larger than the text)
      float.style.scale = fromSize / parseFloat(cs.fontSize);
      float.style.translate = `${from.left - to.left}px ${from.top - to.top}px`;
      float.getBoundingClientRect(); // commit the start pose
      float.style.transition = `translate ${EXIT_TRAVEL_MS}ms var(--ease) ${lift}ms, scale ${EXIT_TRAVEL_MS}ms var(--ease) ${lift}ms`;
      float.style.translate = '0px 0px';
      float.style.scale = 1;
      // The language button makes the trip with the quote: a copy on the same layer, from its
      // place in the notes to its place on the page (it kept out of sight until the page's own
      // appeared at the end, a jump).
      const fromBtn = $('nQuoteWrap').querySelector('.lang'), toBtn = wrap.querySelector('.lang');
      if (fromBtn && toBtn) {
        const a = fromBtn.getBoundingClientRect(), b = toBtn.getBoundingClientRect();
        const btn = toBtn.cloneNode(true);
        btn.classList.remove('is-in', 'is-back'); // (no entrance of its own: it travels)
        Object.assign(btn.style, { left: `${b.left}px`, top: `${b.top}px`, translate: `${a.left - b.left}px ${a.top - b.top}px` });
        layer.appendChild(btn);
        btn.getBoundingClientRect(); // commit the start pose
        btn.style.transition = `translate ${EXIT_TRAVEL_MS}ms var(--ease) ${lift}ms`;
        btn.style.translate = '0px 0px';
      }
      scanEnds = lift + EXIT_TRAVEL_MS;
    }
    cropAt(0);
    let drops = dropAnimations(), dropFrame = 0;
    if (!drops) { // (the drop by script, frame by frame: cropAt)
      drops = [];
      let dropStart = 0;
      const dropTick = (now) => {
        if (!dropStart) dropStart = now;
        const t = Math.min(1, (now - dropStart) / REVEAL_MS);
        cropAt(easeProgressAt(t, dropCurve), t);
        dropFrame = t < 1 ? requestAnimationFrame(dropTick) : 0;
      };
      dropFrame = requestAnimationFrame(dropTick);
    }
    const judgeScan = toNotes ? watchScan() : null; // (a plain drop next time, if this one could not keep up)

    requestAnimationFrame(() => setTimeout(() => {
      if (layer) layer.remove();
      if (!toNotes) applyMode('main'); // re-renders the grey page's quote, visible again
      if (scanEdge) scanEdge.remove();
      if (sheetArrows) sheetArrows.remove();
      notes.style.clipPath = '';
      cancelAnimationFrame(dropFrame);
      drops.forEach((a) => a.cancel()); // (after the end state is written in: never a frame uncropped)
      if (judgeScan) judgeScan();
      app.classList.remove('is-revealing');
      syncNext();
      modeBusy = false;
    }, Math.max(REVEAL_MS, scanEnds) + 20));
  }

  $('notesBtn').addEventListener('click', () => setMode(state.mode === 'notes' ? 'main' : 'notes'));

  /* ---------- Notes: smooth (eased) wheel scrolling ----------
     Wheel and trackpad input does not move the notes directly: it moves a target, and the page
     glides after it, covering SCROLL_EASE of the remaining distance every frame. Touch keeps the
     device's own momentum scrolling; keyboard, scrollbar and anything else stay native. */
  const SCROLL_EASE = 0.11;   // lower = longer, silkier glide; higher = tighter
  const glide = { pos: 0, target: 0, raf: 0 };

  function glideStep() {
    const gap = glide.target - glide.pos;
    if (Math.abs(gap) < 0.4) {
      glide.pos = glide.target;
      notes.scrollTop = glide.pos;
      glide.raf = 0;
      return;
    }
    glide.pos += gap * SCROLL_EASE; // kept as a fraction: scrollTop itself rounds to whole pixels
    notes.scrollTop = glide.pos;
    glide.raf = requestAnimationFrame(glideStep);
  }

  // A box under the pointer that can still scroll the way the wheel goes (the thoughts box) scrolls itself first.
  function scrollsInside(el, dy) {
    for (; el && el !== notes; el = el.parentElement) {
      if (el.scrollHeight <= el.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
      if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
    }
    return false;
  }
  notes.addEventListener('wheel', (e) => {
    if (reduceMotion.matches || e.ctrlKey || app.classList.contains('is-dim') || scrollsInside(e.target, e.deltaY)) return; // ctrl+wheel = pinch zoom
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? notes.clientHeight : 1; // lines / pages → px
    if (!glide.raf) glide.pos = glide.target = notes.scrollTop;
    const max = notes.scrollHeight - notes.clientHeight;
    glide.target = Math.max(0, Math.min(max, glide.target + e.deltaY * unit));
    if (!glide.raf) glide.raf = requestAnimationFrame(glideStep);
  }, { passive: false });

  // Any other kind of scrolling (keys, scrollbar, touch, entering notes) takes over cleanly.
  const dropGlide = () => { cancelAnimationFrame(glide.raf); glide.raf = 0; glide.pos = glide.target = notes.scrollTop; };
  ['touchstart', 'mousedown'].forEach((type) => notes.addEventListener(type, dropGlide, { passive: true }));
  window.addEventListener('keydown', dropGlide);

  /* ---------- Notes: the video preview leans toward the pointer (desktop only) ---------- */
  const LEAN_X = 14, LEAN_Y = 10;   // furthest the preview drifts, in px
  const LEAN_EASE = 0.07;           // how lazily it follows (lower = floatier)
  const lean = { x: 0, y: 0, tx: 0, ty: 0, raf: 0 };

  function leanStep() {
    lean.x += (lean.tx - lean.x) * LEAN_EASE;
    lean.y += (lean.ty - lean.y) * LEAN_EASE;
    const settled = Math.abs(lean.tx - lean.x) < 0.05 && Math.abs(lean.ty - lean.y) < 0.05;
    const thumb = document.querySelector('#nVideoPin button.thumb'); // (a video or music to play: a book's cover is a picture only, so it stays still — Bill, 2026-12-07)
    if (thumb && state.mode === 'notes') thumb.style.translate = `${lean.x.toFixed(2)}px ${lean.y.toFixed(2)}px`;
    lean.raf = settled ? 0 : requestAnimationFrame(leanStep);
  }

  function leanTo(tx, ty) {
    lean.tx = tx; lean.ty = ty;
    if (!lean.raf) lean.raf = requestAnimationFrame(leanStep);
  }

  notes.addEventListener('mousemove', (e) => {
    if (!mqHoverDesktop.matches || reduceMotion.matches || app.classList.contains('is-dim') || !document.querySelector('#nVideoPin button.thumb')) return;
    leanTo((e.clientX / window.innerWidth - 0.5) * 2 * LEAN_X, (e.clientY / window.innerHeight - 0.5) * 2 * LEAN_Y);
  });
  notes.addEventListener('mouseleave', () => leanTo(0, 0));

  /* ---------- Annotation dashes ----------
     The dashed underlines draw in left to right — all within the same beat, each one starting
     DASH_STAGGER_MS after the one above it — and wipe away left to right before a translation. */
  const DASH_IN_MS = 300, DASH_OUT_MS = 100, DASH_STAGGER_MS = 50;

  function animateDashes(scope, show) {
    const anns = [...scope.querySelectorAll('.ann')];
    const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease';
    anns.forEach((el, i) => {
      el.getAnimations().forEach((anim) => anim.cancel()); // one dash animation at a time
      const thickness = getComputedStyle(el).backgroundSize.split(' ')[1] || '1px';
      const side = show ? 'left' : 'right'; // wiping away left→right means the line shrinks toward the right
      const pos = `${side} bottom ${getComputedStyle(el).getPropertyValue('--ann-drop').trim() || '0.08em'}`; // (the line's own height under the baseline: annDrops)
      const none = { backgroundPosition: pos, backgroundSize: `0% ${thickness}` };
      const full = { backgroundPosition: pos, backgroundSize: `100% ${thickness}` };
      el.animate(show ? [none, full] : [full, none], {
        duration: show ? DASH_IN_MS : DASH_OUT_MS, delay: show ? i * DASH_STAGGER_MS : 0, easing, fill: 'both',
      });
    });
    return anns.length;
  }

  /* ---------- Language toggle: typewriter ----------
     Both languages move at once, left to right, inside LANG_MS: each character of the current
     text blurs out while each character of the other language blurs in over the same spot.
     The 中 / EN button hides for the duration. */
  const LANG_MS = 400;        // the whole paragraph, start to finish
  const LANG_BTN_OUT_MS = 50; // the button slipping away before it (css .lang.is-out)
  const LANG_CHAR_MS = 160;   // one character's blur in / blur out
  const LANG_BLUR = 8;        // px
  let langBusy = false;

  // Wrap every visible character of the quote in a span (keeps annotation buttons intact).
  const WORD_SWEEP = new Set(['arab', 'hebr', 'thai', 'deva']);
  function spanify(quoteEl) {
    const chars = [];
    const walker = document.createTreeWalker(quoteEl, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    // Arabic, Hebrew, Thai and Devanagari sweep a word at a time: their letters join, or carry
    // marks, and a letter alone in its own span would fall apart for the length of the sweep.
    const byWord = WORD_SWEEP.has(quoteEl.dataset.script);
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      (byWord ? node.data.match(/\s|\S+/g) || [] : [...node.data]).forEach((ch) => {
        if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(ch)); return; }
        const span = document.createElement('span');
        span.textContent = ch;
        frag.appendChild(span);
        chars.push(span);
      });
      node.replaceWith(frag);
    });
    return chars;
  }

  // Stagger the characters left to right so the last one finishes exactly at LANG_MS.
  // The blur is a text-shadow, not a filter: a filter animation on each of a hundred-odd inline
  // spans is composited per span, and Safari drops most of them (only a few characters blurred,
  // at random). A text-shadow is painted in place and animates reliably everywhere: the glyph's
  // colour goes to transparent while its shadow spreads, so it reads as the glyph blurring away.
  function sweep(chars, show) {
    const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease';
    const ink = getComputedStyle(chars[0] || document.body).color;
    const clear = { opacity: 1, color: ink, textShadow: `0 0 0 ${ink}` };
    const gone = { opacity: 0, color: 'transparent', textShadow: `0 0 ${LANG_BLUR}px ${ink}` };
    const span = Math.max(0, LANG_MS - LANG_CHAR_MS);
    chars.forEach((c, i) => {
      c.animate(show ? [gone, clear] : [clear, gone], {
        duration: LANG_CHAR_MS, delay: chars.length > 1 ? (i / (chars.length - 1)) * span : 0, easing, fill: 'both',
      });
    });
  }

  function toggleLanguage() {
    if (langBusy || modeBusy || state.animating) return;
    clearQuoteSelection(); // (copying the notes quote: the selection does not travel)
    flushLanding();
    const inNotes = state.mode === 'notes';
    const render = () => (inNotes ? renderNotesQuote() : renderDeck());
    state.original = !state.original;
    sfx('language'); // (Bill, 2026-11-22) at the press, which sets the change off; with reduced motion too, on the instant change
    if (reduceMotion.matches) return render();

    langBusy = true;
    if (rgbLens) rgbLens.off(); // (the RGB lens: off before the outgoing words are copied)
    const wrap = inNotes ? $('nQuoteWrap') : track.querySelector('.slide[data-pos="0"] .q-wrap');
    // The button sets the change off (Bill, 2026-10-06): it slips 10px towards the quote, down and
    // to the right, fading as it goes (LANG_BTN_OUT_MS), and only then does the paragraph change.
    // The underlines (if this language has any) leave at the same time.
    wrap.querySelector('.lang')?.classList.add('is-out');
    const hadDashes = inNotes && animateDashes(wrap, false) > 0;
    setTimeout(() => {
      wrap.classList.add('is-wiping'); // the button stays out of sight until the new words are in
      swapLanguage(wrap, inNotes, render);
    }, Math.max(LANG_BTN_OUT_MS, hadDashes ? DASH_OUT_MS : 0));
  }

  function swapLanguage(wrap, inNotes, render) {
    // The outgoing text becomes a ghost laid exactly over its old spot…
    const old = wrap.querySelector('.quote');
    const before = { top: old.getBoundingClientRect().top, height: wrap.offsetHeight };
    const ghost = old.cloneNode(true);
    ghost.classList.add('quote-ghost');
    ghost.setAttribute('aria-hidden', 'true');
    Object.assign(ghost.style, { left: `${old.offsetLeft}px`, top: `${old.offsetTop}px`, width: `${old.offsetWidth}px`, maxWidth: 'none' }); // maxWidth: the incoming quote may be narrower (evenLines narrows a CJK one) and its wrap with it; the ghost keeps the width it had
    // …while the incoming text takes its real place underneath.
    wrap.innerHTML = quoteHTML(current(), { original: state.original, withAnnotations: inNotes, tierAs: inNotes ? fittedTier(current(), state.original) : null });
    if (inNotes) annDrops();
    if (inNotes) evenLines(wrap.querySelector('.quote')); else fitTier(wrap.querySelector('.quote'));
    wrap.appendChild(ghost);
    wrap.classList.add('is-typing');

    // The two languages rarely take the same number of lines. Nothing should jump: the block
    // glides to its new resting place and whatever sits below it follows, over the same LANG_MS.
    const glide = `${LANG_MS}ms var(--ease)`;
    const col = $('nCol');
    if (inNotes) {
      if (mqMobile.matches) {
        // Mobile: the quote is in the flow, so ease its height and everything below follows.
        const after = wrap.offsetHeight;
        wrap.style.height = `${before.height}px`;
        wrap.getBoundingClientRect();
        wrap.style.transition = `height ${glide}`;
        wrap.style.height = `${after}px`;
      } else {
        // Desktop/tablet: the quote is pinned; the notes column eases to its new start.
        col.style.transition = `margin-top ${glide}`;
        layoutNotes();
      }
    } else {
      // Main: the quote is centred on its own height, so a new height moves its top edge (FLIP).
      const shift = before.top - wrap.querySelector('.quote:not(.quote-ghost)').getBoundingClientRect().top;
      wrap.style.transition = 'none';
      wrap.style.translate = `0px ${shift}px`;
      wrap.getBoundingClientRect();
      wrap.style.transition = `translate ${glide}`;
      wrap.style.translate = '0px 0px';
    }
    sweep(spanify(ghost), false);
    sweep(spanify(wrap.querySelector('.quote:not(.quote-ghost)')), true);
    setTimeout(() => {
      wrap.classList.remove('is-typing', 'is-wiping');
      wrap.style.transition = wrap.style.translate = wrap.style.height = '';
      col.style.transition = '';
      render(); // back to the plain markup, button included…
      (inNotes ? $('nQuoteWrap') : track.querySelector('.slide[data-pos="0"] .q-wrap')).querySelector('.lang')?.classList.add('is-back'); // …which comes back in from where it went (css .lang.is-back)
      if (inNotes) animateDashes($('nQuoteWrap'), true); // underlines return, if this language has any
      langBusy = false;
    }, LANG_MS + 30);
  }

  /* ---------- Language toggle, annotations, video (delegated) ---------- */

  app.addEventListener('click', (e) => {
    if (e.target.closest('[data-lang]')) return toggleLanguage();
    const ann = e.target.closest('[data-ann]');
    if (ann) return quoteSelected() ? undefined : openAnnotation(ann); // (a drag that selected words ends on an underlined one: not a tap)
    const thumb = e.target.closest('[data-video]');
    if (thumb) return openVideo(thumb);
    if (quoteTap(e)) { app.classList.remove('is-over-quote'); setMode('notes'); }
  });

  /* ---------- Copying the notes quote (Bill, 2026-12-17) ----------
     People asked to copy the words: in notes the quote, and only the quote, can be selected
     (css: #nQuoteWrap .quote, its highlight in the notes' colours turned over). What is copied is
     the words as they are kept — the selected stretch mapped back onto the quote's own text — not
     as set: without the rag's line breaks (lockLines, evenLines), the word joiners and no-break
     spaces that keep a line from ending badly (noOrphans), or Poet's three periods for an
     ellipsis. A poem's own line breaks stay. The selection goes as the quote changes, switches
     language or notes close (the quote is rebuilt or carried off), and with a press anywhere
     else in notes. */
  const notesQuote = () => $('nQuoteWrap').querySelector('.quote');
  function quoteSelected() {
    const sel = getSelection(), q = notesQuote();
    return !!(q && sel && sel.rangeCount && !sel.isCollapsed && q.contains(sel.getRangeAt(0).commonAncestorContainer));
  }
  function clearQuoteSelection() {
    const sel = getSelection(), q = notesQuote();
    if (q && sel && sel.rangeCount && q.contains(sel.getRangeAt(0).commonAncestorContainer)) { sel.removeAllRanges(); drawQuoteSelection(); } // (its ground at once, not at the next selectionchange: Close carries the quote off)
  }
  // shown index → index in the kept text: the shown text only ever adds characters (a break after
  // a hyphen or a CJK character, a word joiner) or swaps them (a space for a break or a no-break
  // space, three periods for an ellipsis).
  function keptIndex(shown, kept) {
    const map = new Array(shown.length + 1);
    let i = 0, j = 0;
    while (i < shown.length) {
      map[i] = j;
      const c = shown[i], k = kept[j];
      if (c === k) { i++; j++; }
      else if (c === WJ) i++;
      else if ((c === '\n' || c === NBSP) && /\s/.test(k || '')) { i++; j++; }
      else if (c === '\n') i++;
      else if (c === '.' && k === '…' && shown.startsWith('...', i)) { map[i + 1] = map[i + 2] = j; i += 3; j++; }
      else { i++; j++; }
    }
    map[shown.length] = j;
    return map;
  }
  document.addEventListener('copy', (e) => {
    if (!quoteSelected() || !e.clipboardData) return;
    const q = notesQuote(), r = getSelection().getRangeAt(0);
    const before = document.createRange();
    before.selectNodeContents(q);
    before.setEnd(r.startContainer, r.startOffset);
    const start = before.toString().length, end = start + r.toString().length;
    const item = current(), orig = item.originalLanguage;
    const kept = q.hasAttribute('lang') && orig ? orig.text : item.text; // (the original is the one shown with a lang attribute: quoteHTML)
    const map = keptIndex(q.textContent, kept);
    const text = kept.slice(map[start], map[Math.min(end, map.length - 1)]).trim();
    if (!text) return;
    e.clipboardData.setData('text/plain', text);
    e.preventDefault();
  });
  notes.addEventListener('pointerdown', (e) => { if (e.button === 0 && !e.target.closest('#nQuoteWrap .quote')) clearQuoteSelection(); });
  // The highlight's ground (css .q-sel): one box per selected line, under the whole quote, so no
  // line's ground covers the letters of the line above (the browser's own highlight does, with the
  // quote's tight leading). A line's box reaches the next selected line's, as the browser's did.
  function drawQuoteSelection() {
    const wrap = $('nQuoteWrap');
    let layer = wrap.querySelector(':scope > .q-sel');
    if (!quoteSelected()) { if (layer) layer.replaceChildren(); return; }
    if (!layer) { layer = document.createElement('div'); layer.className = 'q-sel'; layer.setAttribute('aria-hidden', 'true'); wrap.prepend(layer); } // (the quote is rebuilt with wrap.innerHTML: the layer comes back as needed)
    const at = wrap.getBoundingClientRect(), lines = [];
    [...getSelection().getRangeAt(0).getClientRects()].forEach((r) => {
      if (!(r.width > 0.5)) return;
      const mid = (r.top + r.bottom) / 2;
      const line = lines.find((l) => mid > l.top && mid < l.bottom);
      if (line) line.boxes.push(r), Object.assign(line, { top: Math.min(line.top, r.top), bottom: Math.max(line.bottom, r.bottom) });
      else lines.push({ top: r.top, bottom: r.bottom, boxes: [r] });
    });
    lines.sort((a, b) => a.top - b.top);
    lines.forEach((l, i) => { const next = lines[i + 1]; if (next && next.top > l.bottom) l.bottom = next.top = (l.bottom + next.top) / 2; });
    layer.replaceChildren(...lines.flatMap((l) => l.boxes.map((r) => {
      const b = document.createElement('i');
      b.style.cssText = `left:${(r.left - at.left).toFixed(2)}px;top:${(l.top - at.top).toFixed(2)}px;width:${r.width.toFixed(2)}px;height:${(l.bottom - l.top).toFixed(2)}px`;
      return b;
    })));
  }
  document.addEventListener('selectionchange', drawQuoteSelection);
  // A scroll of the notes takes the selection away (Bill, 2026-12-17) — not while the button is
  // still down, when a drag past the window's edge scrolls the notes itself as it selects.
  let quotePressed = false;
  document.addEventListener('pointerdown', (e) => { quotePressed = e.button === 0 && !!e.target.closest && !!e.target.closest('#nQuoteWrap .quote'); }, true);
  ['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => { quotePressed = false; }, true));
  notes.addEventListener('scroll', () => { if (!quotePressed) clearQuoteSelection(); }, { passive: true });
  window.addEventListener('resize', drawQuoteSelection);

  /* Tapping the quote on the main page opens notes (Bill, 2026-10-11): a shortcut beside Notes,
     which stays. In notes only Close closes them (Bill, the same day: tapping the quote there
     was taken out). Only the words count, not the empty end of a line: the point is tested
     against the quote's own line boxes (the track takes no pointer events, so the tap lands on
     the deck and is placed by geometry). Nothing about the quote's setting is touched. */
  const QUOTE_DRAG_PX = 6; // a mouse that moved further between press and release made no tap
  function overQuote(x, y) {
    if (state.mode !== 'main' || modeBusy || langBusy || state.animating || app.classList.contains('is-typing') || app.classList.contains('is-dim') || !$('menu').hidden) return false;
    const q = track.querySelector('.slide[data-pos="0"] .q-wrap .quote:not(.quote-ghost)');
    if (!q) return false;
    const range = document.createRange();
    range.selectNodeContents(q);
    // One box per line — its words' boxes joined, so the space between two words counts — and
    // each line's box reaching halfway to the lines above and below, so moving from one line to
    // the next never leaves the quote (Bill, 2026-10-11: the cursor flickered between lines). The
    // empty end of a short line and the space around the quote still do not count.
    const lines = [];
    [...range.getClientRects()].forEach((r) => {
      if (!(r.width > 0)) return;
      const mid = (r.top + r.bottom) / 2;
      const line = lines.find((l) => mid > l.top && mid < l.bottom);
      if (line) Object.assign(line, { left: Math.min(line.left, r.left), right: Math.max(line.right, r.right), top: Math.min(line.top, r.top), bottom: Math.max(line.bottom, r.bottom) });
      else lines.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    });
    lines.sort((a, b) => a.top - b.top);
    return lines.some((l, i) => {
      const top = i ? (lines[i - 1].bottom + l.top) / 2 : l.top;
      const bottom = i < lines.length - 1 ? (l.bottom + lines[i + 1].top) / 2 : l.bottom;
      return x >= l.left && x <= l.right && y >= Math.min(top, l.top) && y <= Math.max(bottom, l.bottom);
    });
  }
  let pressAt = null;
  app.addEventListener('pointerdown', (e) => { pressAt = { x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' }; });
  function quoteTap(e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.target.closest('button, [data-href], input, textarea')) return false;
    if (pressAt && pressAt.mouse && Math.hypot(e.clientX - pressAt.x, e.clientY - pressAt.y) > QUOTE_DRAG_PX) return false;
    return overQuote(e.clientX, e.clientY);
  }
  /* ---------- The magnifying glass (Figma 552:3086; Bill, 2026-10-11) ----------
     Over the quote's words on the main page, with a mouse, the cursor is a magnifying glass:
     the real cursor is hidden (css: .has-glass) and the glass is drawn where the mouse is, above
     everything — the quote and its RGB lens too — so its white can be frosted: see-through white
     over a blur of whatever is under it, split letters included (a cursor image cannot blur).
     Three layers, none with a filter on a parent (that would stop the blur seeing the page): the
     shadow (outside the glass only), the white as frosted glass (cut to its shape), the black
     glass. Bill's values, tuned on md/checks/cursor/ (frosted in Safari too, his choice: there it
     can trail a fast mouse, Safari drawing the RGB lens each frame). Hidden while not over the
     words; the hot spot is the lens's centre. Pressed, it shrinks to GLASS_PRESS round that spot
     and grows back as the button is let go (Bill, 2026-10-14; css: .glass.is-pressed). */
  const GLASS_PX = 28;          // the glass across, as a cursor (the art is 96)
  const GLASS_WHITE = 0.35;     // how much white stays in it
  const GLASS_FROST = 3;        // px of blur of what is under it
  const GLASS_SHADOW = 0.35, GLASS_SHADOW_BLUR = 1.5, GLASS_SHADOW_DROP = 1; // as the system arrow's (px)
  const GLASS_PRESS = 0.9;      // the glass's size while the button is down
  const GLASS_ART = 96, GLASS_LENS = [35.18, 35.39]; // the art's size; the hot spot (the lens's centre) in it
  const GLASS_WHITE_D = 'M35.1765 0.986412C54.1759 0.986412 69.5787 16.3884 69.5789 35.3878C69.5789 42.773 67.2498 49.614 63.2888 55.2188C72.5892 63.3876 82.5899 72.2721 85.9119 74.2266C87.0598 75.1722 88.8288 74.9155 90.0994 73.7862C91.3701 72.6568 92.905 67.8927 92.905 67.8927C92.905 67.8927 94.8512 72.8741 95.1375 76.0304C95.4237 79.1866 95.0463 83.902 93.4109 86.8643C91.0795 91.0873 87.3571 93.8077 83.5779 94.6944C77.9575 96.0128 73.9881 92.9693 71.6961 90.6339C69.8996 88.8033 60.1912 76.2527 51.9226 65.4425C46.9664 68.2099 41.2563 69.7901 35.1765 69.7901C16.1772 69.79 0.775162 54.3872 0.775162 35.3878C0.775343 16.3885 16.1773 0.986577 35.1765 0.986412Z';
  const GLASS_BLACK_D = 'M28.0789 4.51738C38.7863 2.9195 43.0295 12.1804 43.3709 14.6609C38.2559 13.239 33.2947 14.3119 30.7517 15.4529C20.0678 20.2449 12.0389 32.8181 12.0388 45.2391C12.0388 48.1892 12.4676 51.4107 13.2537 54.4148C17.4496 56.5862 22.2113 57.8162 27.2615 57.8162C44.1413 57.8161 57.274 46.9648 55.781 28.202C55.12 19.886 50.3976 11.6526 46.3797 8.25859C61.5093 11.6725 66.9109 23.4853 66.9109 35.9363C66.9108 43.3011 64.1715 50.333 59.6824 55.9217C68.4894 63.5005 81.363 75.1951 83.6843 77.1082C86.4067 79.3518 90.0367 78.903 92.3054 76.2107C92.7076 85.1595 87.4406 90.3737 82.7771 91.4676C79.0221 92.3484 75.9775 90.1274 74.156 88.326C71.0853 85.289 58.7813 69.8252 52.864 62.3367C47.8814 65.8488 41.9377 67.9529 35.6463 67.9529C27.7013 67.9529 20.4678 64.9196 15.0349 59.949C8.10556 54.3083 3.6541 44.7083 3.65407 35.1033C3.65407 20.0293 14.8889 6.48538 28.0789 4.51738Z';
  function makeGlass() {
    const NS = 'http://www.w3.org/2000/svg';
    const k = GLASS_ART / GLASS_PX, padPx = Math.ceil(GLASS_SHADOW_BLUR * 2 + GLASS_SHADOW_DROP + 1);
    const pad = padPx * k, box = GLASS_ART + 2 * pad, px = GLASS_PX + 2 * padPx, vb = `${-pad} ${-pad} ${box} ${box}`;
    const shadow = `<svg xmlns="${NS}" width="${px}" height="${px}" viewBox="${vb}"><defs><filter id="glassBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${GLASS_SHADOW_BLUR * k / 2}"/></filter><mask id="glassOut" maskUnits="userSpaceOnUse" x="${-pad}" y="${-pad}" width="${box}" height="${box}"><rect x="${-pad}" y="${-pad}" width="${box}" height="${box}" fill="white"/><path d="${GLASS_WHITE_D}" fill="black"/></mask></defs><g mask="url(#glassOut)"><path d="${GLASS_WHITE_D}" fill="#000" fill-opacity="${GLASS_SHADOW}" filter="url(#glassBlur)" transform="translate(0 ${GLASS_SHADOW_DROP * k})"/></g></svg>`;
    const cut = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${NS}" viewBox="${vb}"><path d="${GLASS_WHITE_D}"/></svg>`)}")`;
    const el = document.createElement('div');
    el.className = 'glass';
    el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--glass-px', `${px}px`);
    el.innerHTML = `<div class="glass-in"><div class="glass-shadow">${shadow}</div><div class="glass-frost"></div><div class="glass-black"><svg xmlns="${NS}" width="${px}" height="${px}" viewBox="${vb}"><path d="${GLASS_BLACK_D}" fill="#000"/></svg></div></div>`; // (.glass-in: what shrinks when pressed, round the hot spot)
    const frost = el.querySelector('.glass-frost');
    Object.assign(frost.style, { background: `rgba(255, 255, 255, ${GLASS_WHITE})`, webkitBackdropFilter: `blur(${GLASS_FROST}px)`, backdropFilter: `blur(${GLASS_FROST}px)`, webkitMaskImage: cut, maskImage: cut });
    document.body.appendChild(el);
    document.documentElement.classList.add('has-glass');
    const hx = padPx + GLASS_LENS[0] / k, hy = padPx + GLASS_LENS[1] / k;
    el.style.setProperty('--glass-origin', `${hx}px ${hy}px`);
    el.style.setProperty('--glass-press', GLASS_PRESS);
    return {
      move(x, y) { el.style.transform = `translate(${x - hx}px, ${y - hy}px)`; },
      show(on) { el.classList.toggle('is-on', on); if (!on) el.classList.remove('is-pressed'); },
      press(on) { el.classList.toggle('is-pressed', on); },
    };
  }

  // A mouse over the quote gets the magnifying glass (above; a class on .app, the cursor only,
  // nothing else) — the pointing hand where there is no glass (a hover without a fine pointer).
  if (matchMedia('(hover: hover)').matches) {
    const glass = matchMedia('(pointer: fine)').matches ? makeGlass() : null;
    let hoverFrame = 0, hoverAt = null, watching = 0;
    const setOver = (on) => {
      app.classList.toggle('is-over-quote', on);
      if (!glass) return;
      glass.show(on);
      // While the glass shows, the quote is looked at every frame: Space, a key, the wheel or the
      // menu can take it away (or start it moving) without the mouse moving, and the glass must
      // not stay behind over notes or a quote on its way in.
      if (on && !watching) watching = requestAnimationFrame(function watch() {
        if (!overQuote(hoverAt.clientX, hoverAt.clientY)) { watching = 0; setOver(false); return; }
        watching = requestAnimationFrame(watch);
      });
    };
    app.addEventListener('mousemove', (e) => {
      hoverAt = e;
      if (glass) glass.move(e.clientX, e.clientY); // at once: it is the cursor
      if (!hoverFrame) hoverFrame = requestAnimationFrame(() => { hoverFrame = 0; setOver(overQuote(hoverAt.clientX, hoverAt.clientY)); });
    });
    app.addEventListener('mouseleave', () => setOver(false));
    if (glass) {
      app.addEventListener('pointerdown', (e) => { if (e.button === 0 && app.classList.contains('is-over-quote')) glass.press(true); });
      ['pointerup', 'pointercancel', 'blur'].forEach((t) => window.addEventListener(t, () => glass.press(false)));
    }
  }


  /* ---------- RGB lens (Bill, 2026-10-11; tuned on rgb-hover-tuning, md/handoff.md) ----------
     Around the mouse, over the quote on the main page, the letters split into red and green
     copies pushed away from the cursor, strongest a little way out from it and fading to nothing
     at the lens's edge. An SVG filter on the drawn quote: its text, lines, kerning and ligatures
     are never touched. Desktop with a mouse only; never in notes; off while anything else moves
     (arrival, a change of quote, the language switch, notes coming or going, the menu) and back
     once it is done. Every check of it against those: md/checks/rgb-hover (run after any change). */
  const RGB_HOVER = { radius: 240, strength: 4, core: 0.3, falloff: 2, red: 0.8, green: 0.4, blue: 0, follow: 0.5, fade: 520 };
  // (var: the functions above call rgbLens && rgbLens.off() and may run before this line has)
  var rgbLens = (() => {
    if (window.self !== window.top || !matchMedia('(hover: hover) and (pointer: fine)').matches) return { off() {} }; // (in a frame: the tuning page draws its own)
    const v = RGB_HOVER, NS = 'http://www.w3.org/2000/svg';
    // The lens's size, by what the browser can afford (Bill, 2026-10-13). Safari draws an SVG filter
    // on the processor, every step over its whole area, each frame — at 240 it held the page to ~25
    // fps in his Safari while the mouse moved; 160 felt right there. Chrome and the other Chromium
    // browsers draw it on the graphics chip: 240. Firefox, unknown: 160. Then the frames decide (in
    // tick): a lens that keeps the page well under its own frame rate steps down — 240 → 160 → off —
    // and stays down for the tab (sessionStorage wwk-lens). sessionStorage wwk-lens "pin-240",
    // "pin-160" or "pin-off" fixes a size and stops the stepping (md/checks/rgb-hover sets it).
    const SIZES = [240, 160, 0];
    // Too slow: the median of LENS_SAMPLE drawn frames over LENS_SLOW × the screen's own frame time,
    // but never under LENS_SLOW_MIN_MS, and always when over LENS_SLOW_MAX_MS (under 25 fps it reads
    // as choppy whatever the screen does: Bill's Safari at 30 fps drew the 160 lens at 18).
    const LENS_SLOW = 1.5, LENS_SLOW_MIN_MS = 26, LENS_SLOW_MAX_MS = 40, LENS_SAMPLE = 40;
    const chromium = !!window.chrome || /Chrome\/|Chromium\/|Edg\//.test(navigator.userAgent);
    let kept = null; try { kept = sessionStorage.getItem('wwk-lens'); } catch (e) {}
    const pinned = kept && kept.startsWith('pin-');
    const keptSize = kept ? kept.replace('pin-', '') : null;
    let level = keptSize !== null && SIZES.includes(keptSize === 'off' ? 0 : +keptSize) ? SIZES.indexOf(keptSize === 'off' ? 0 : +keptSize) : (chromium ? 0 : 1);
    if (!SIZES[level]) return { off() {} }; // (off for this tab)
    let R = SIZES[level];
    // The push at a distance from the cursor, 0–1: none at the cursor, the peak at core × radius,
    // none again at the radius.
    const push = (dist) => {
      const core = v.core * R;
      if (dist >= R) return 0;
      return dist < core ? dist / core : Math.pow(1 - (dist - core) / (R - core), v.falloff);
    };
    const shift = Math.ceil(v.strength * Math.max(1, Math.abs(v.red), Math.abs(v.green), Math.abs(v.blue))) + 1; // the furthest any copy moves
    const border = shift + 6; // "still" around the field picture: whatever a browser does to an image's edge happens outside every step that reads it
    // How far out the push still moves anything (¼ px): the filter works only in that square. And
    // the field: a picture 2 × (half + border) across, centred on the cursor. Red and green carry
    // the way each point is pushed (128 = still), away from the cursor; feDisplacementMap reads a
    // point from where the colour says, so the picture stores the opposite of the push. Made again
    // when the size steps down.
    let half = R, field = '';
    const makeField = () => {
      half = R;
      for (let d = v.core * R; d < R; d += 1) if (v.strength * push(d) < 0.25) { half = Math.ceil(d); break; }
      const size = 2 * (half + border), canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext('2d'), img = ctx.createImageData(size, size), px = img.data;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - half - border, dy = y + 0.5 - half - border, dist = Math.hypot(dx, dy), m = dist >= half ? 0 : push(dist);
        const i = (y * size + x) * 4;
        px[i] = Math.round(128 - (dist ? dx / dist : 0) * m * 127);
        px[i + 1] = Math.round(128 - (dist ? dy / dist : 0) * m * 127);
        px[i + 2] = 128; px[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      field = canvas.toDataURL();
    };
    makeField();

    // The filter. Inside the lens's square: the quote laid on its page colour (so black ink splits
    // into colour as the eye sees it), one shifted copy per colour that moves (a colour at 0 is
    // the quote as it is), each colour kept from its own copy, added up. Outside: the quote itself.
    const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
    const svg = el('svg', { width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false', style: 'position:absolute' });
    const filter = el('filter', { id: 'rgbHover', 'color-interpolation-filters': 'sRGB', filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse' }, el('defs', {}, svg));
    const fieldImg = el('feImage', { preserveAspectRatio: 'none', result: 'push', href: field }, filter);
    fieldImg.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', field);
    const paper = el('feFlood', { 'flood-color': '#E6E6E6', result: 'paper' }, filter);
    el('feComposite', { in: 'SourceGraphic', in2: 'paper', operator: 'over', result: 'flat' }, filter);
    const only = { r: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', g: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', b: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0' };
    const share = { r: v.red, g: v.green, b: v.blue }, maps = {};
    for (const c of ['r', 'g', 'b']) {
      if (share[c]) maps[c] = el('feDisplacementMap', { in: 'flat', in2: 'push', scale: 0, xChannelSelector: 'R', yChannelSelector: 'G', result: `d${c}` }, filter);
      el('feColorMatrix', { in: share[c] ? `d${c}` : 'flat', type: 'matrix', values: only[c], result: c }, filter); // (a colour that does not move skips its copy)
    }
    el('feComposite', { in: 'r', in2: 'g', operator: 'arithmetic', k2: 1, k3: 1, result: 'rg' }, filter);
    el('feComposite', { in: 'rg', in2: 'b', operator: 'arithmetic', k2: 1, k3: 1, result: 'lens' }, filter);
    const steps = [...filter.children];
    // The last step spans the whole filter area, always: left to itself its area follows the
    // others', and with the lens off the quote Safari then drew nothing at all.
    const merge = el('feMerge', {}, filter);
    el('feMergeNode', { in: 'SourceGraphic' }, merge); el('feMergeNode', { in: 'lens' }, merge);
    document.body.appendChild(svg);

    const mouse = { x: 0, y: 0, in: false }, lens = { x: 0, y: 0, amt: 0 };
    let target = null, raf = 0, last = 0, lastKey = '';
    // Room around the quote's box, the filter's area: whatever a script draws outside its line
    // boxes — an italic letter hanging out, Devanagari's headline and the vowel signs above it,
    // Thai's tone marks, stacked accents, a long descender. The site's measure of how far ink
    // reaches (--ink-x 0.8em, --ink-y 0.5em, css) at the quote's own size, never under 32px.
    let padX = 32 + shift, padY = 32 + shift;
    // The quote the lens may work on: the main page's, at rest — nothing else moving.
    function liveQuote() {
      if (state.mode !== 'main' || modeBusy || langBusy || state.animating || reduceMotion.matches || !$('menu').hidden
        || app.classList.contains('is-typing') || app.classList.contains('is-revealing') || app.classList.contains('is-dim') || document.querySelector('.dada')) return null;
      const wrap = track.querySelector('.slide[data-pos="0"] .q-wrap');
      const q = wrap && wrap.querySelector('.quote:not(.quote-ghost)');
      if (!q || q.querySelector('.q-word') || wrap.style.visibility === 'hidden' || wrap.querySelector('.quote-ghost, .lang.is-out')
        || wrap.classList.contains('is-typing') || wrap.classList.contains('is-wiping')) return null;
      return q;
    }
    function off() {
      lastKey = ''; lens.amt = 0;
      if (target) { target.style.filter = target.style.transform = ''; target = null; }
    }
    // The frames: the screen's own frame time — measured over the first frames after loading, then
    // the median of the latest frames the lens did not redraw (a Mac in Low Power Mode runs every
    // page at 30 fps: that is the screen, not the lens; starting from 60 and creeping up, the lens
    // took Bill's 30 fps Safari for slow and switched itself off, 2026-10-13) — and the time of each
    // frame after one the lens redrew.
    let screenMs = 16.7, drewLast = false, slow = [], plain = [];
    const median = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
    (() => { const g = []; let t = 0; const m = (n) => { if (t) g.push(n - t); t = n; if (g.length < 45) requestAnimationFrame(m); else { plain = g.filter((x) => x < 100).slice(-30); if (plain.length) screenMs = median(plain); } }; requestAnimationFrame(m); })();
    function stepDown() {
      level++; R = SIZES[level] || 0; slow = [];
      try { sessionStorage.setItem('wwk-lens', R ? String(R) : 'off'); } catch (e) {}
      if (!R) { off(); dead = true; return; }
      makeField();
      fieldImg.setAttribute('href', field); fieldImg.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', field);
      lastKey = '';
    }
    let dead = false;
    function tick(now) {
      raf = 0;
      if (dead) return;
      const gap = last ? now - last : 0;
      const dt = Math.min(64, now - (last || now)); last = now;
      if (gap) {
        if (drewLast) {
          slow.push(gap);
          if (!pinned && slow.length >= LENS_SAMPLE) {
            if (median(slow) > Math.min(LENS_SLOW_MAX_MS, Math.max(LENS_SLOW_MIN_MS, LENS_SLOW * screenMs))) { stepDown(); if (dead) return; } else slow = [];
          }
        } else if (gap < 100) { plain.push(gap); if (plain.length > 30) plain.shift(); if (plain.length >= 10) screenMs = median(plain); }
      }
      drewLast = false;
      const q = liveQuote();
      if (q !== target) {
        off();
        if (q) {
          target = q; lens.x = mouse.x; lens.y = mouse.y;
          // Safari counts a filter's pixels from the nearest layer above the element, not from
          // the element (in notes: the page's corner — the quote vanished there). A transform
          // that moves nothing makes the quote its own frame of reference; its pixels are the
          // same with and without (compared in WebKit).
          target.style.transform = 'translate(0px)';
          paper.setAttribute('flood-color', getComputedStyle(document.body).backgroundColor);
          const fs = parseFloat(getComputedStyle(target).fontSize) || 0;
          padX = Math.max(32, Math.ceil(0.8 * fs)) + shift; padY = Math.max(32, Math.ceil(0.5 * fs)) + shift;
        }
      }
      if (!target) { if (mouse.in) raf = requestAnimationFrame(tick); return; } // (something is moving: back once it is done, the mouse resting or not)
      const r = target.getBoundingClientRect();
      const near = mouse.in && mouse.x > r.left - half && mouse.x < r.right + half && mouse.y > r.top - half && mouse.y < r.bottom + half;
      const step = v.fade ? dt / v.fade : 1;
      lens.amt = Math.max(0, Math.min(1, lens.amt + (near ? step : -step)));
      const k = 1 - Math.pow(1 - v.follow, dt / 16.7);
      lens.x += (mouse.x - lens.x) * k; lens.y += (mouse.y - lens.y) * k;
      if (lens.amt <= 0) { target.style.filter = ''; lastKey = ''; if (near) raf = requestAnimationFrame(tick); return; }
      // The lens's square, inside the filter's area (padX, padY: room for ink outside the box).
      const fx = Math.round(lens.x - r.left - half), fy = Math.round(lens.y - r.top - half);
      const lx = Math.max(-padX, fx), ly = Math.max(-padY, fy);
      const lw = Math.min(r.width + padX, fx + 2 * half) - lx, lh = Math.min(r.height + padY, fy + 2 * half) - ly;
      const ix = Math.max(lx, 0), iy = Math.max(ly, 0);
      const iw = Math.min(lx + lw, r.width) - ix, ih = Math.min(ly + lh, r.height) - iy;
      // The lens not on the quote's box: no filter at all (Safari draws nothing for a filter
      // whose steps all lie outside its area).
      if (lw < 1 || lh < 1 || iw < 1 || ih < 1) { target.style.filter = ''; lastKey = ''; raf = requestAnimationFrame(tick); return; }
      // Only what changed is set: any change makes Safari redraw the whole filter, so a mouse at
      // rest, or a lens that has caught up, costs nothing.
      const s = Math.round(40 * v.strength * lens.amt) / 20; // (the scale, in steps of 1/20 px)
      const key = [fx, fy, s, Math.round(r.width), Math.round(r.height)].join();
      if (key !== lastKey || !target.style.filter) {
        lastKey = key;
        filter.setAttribute('x', -padX); filter.setAttribute('y', -padY);
        filter.setAttribute('width', r.width + 2 * padX); filter.setAttribute('height', r.height + 2 * padY);
        merge.setAttribute('x', -padX); merge.setAttribute('y', -padY);
        merge.setAttribute('width', r.width + 2 * padX); merge.setAttribute('height', r.height + 2 * padY);
        // Three areas (a step reads nothing outside its own area: a copy at the edge of it lost
        // its red — the blue line): the copies a shift inside the filter's edge; the quote on its
        // page colour a shift further than the copies on every side, so a copy always reads real
        // pixels; the last step, which adds the colours up, a shift inside the copies. It covers the
        // ink outside the quote's box too: kept to the box, it left the tops of Devanagari letters
        // unsplit (Bill, 2026-10-13, a Hindi quote in Chrome). It paints the page colour where it
        // reaches, so the language button, in that margin, is drawn above the quote (css .lang).
        const mx = Math.max(lx, -padX + shift), my = Math.max(ly, -padY + shift);
        const mw = Math.min(lx + lw, r.width + padX - shift) - mx, mh = Math.min(ly + lh, r.height + padY - shift) - my;
        const area = (n, a) => { n.setAttribute('x', a[0]); n.setAttribute('y', a[1]); n.setAttribute('width', Math.max(1, a[2])); n.setAttribute('height', Math.max(1, a[3])); };
        // The last step a shift inside the others: Safari loses a colour along the very edge of a
        // step's area (a blue and cyan line 45px under the quote, md/checks/rgb-hover stray.mjs).
        const fin = [mx + shift, my + shift, mw - 2 * shift, mh - 2 * shift];
        steps.forEach((n, i) => area(n, i < 3 ? [mx - shift, my - shift, mw + 2 * shift, mh + 2 * shift] : i < steps.length - 1 ? [mx, my, mw, mh] : fin));
        area(fieldImg, [fx - border, fy - border, 2 * (half + border), 2 * (half + border)]);
        for (const c in maps) maps[c].setAttribute('scale', s * share[c]);
        target.style.filter = 'url(#rgbHover)';
        drewLast = true;
      }
      raf = requestAnimationFrame(tick);
    }
    const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
    document.addEventListener('mousemove', (e) => { if (dead) return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; wake(); });
    document.documentElement.addEventListener('mouseleave', () => { mouse.in = false; wake(); });
    // Off at once when something is about to move (before it copies or measures the quote: the
    // language switch's copy of the outgoing words took the filter with it); back by itself.
    return { off() { off(); if (mouse.in) wake(); } };
  })();

  app.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-ann]')) { e.preventDefault(); openAnnotation(e.target); }
  });

  function dim(on) { app.classList.toggle('is-dim', on); }

  /* Word annotation: the underlined words zoom out of the quote into the enlarged word, and
     zoom back into their place on Back. */
  const ANN_MS = 200;
  // A token's value in px, resolved through layout (a calc()/clamp() string can't be parsed).
  const cssProbe = document.createElement('div');
  cssProbe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:0';
  function cssPx(token, fallback) {
    if (!cssProbe.isConnected) document.body.appendChild(cssProbe);
    cssProbe.style.height = `var(${token})`;
    const v = cssProbe.offsetHeight;
    return v > 0 ? v : fallback;
  }
  let annSource = null, annPose = '', annBusy = false;

  // Pose the enlarged word so its glyphs sit exactly on the source words in the quote.
  function annStartPose(word, source) {
    // Glyph boxes (via ranges), not line boxes. Copy the numbers out before touching another range.
    const glyphBox = (el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      const b = inkRect(r) || el.getBoundingClientRect();
      return { left: b.left, top: b.top };
    };
    const src = glyphBox(source);
    const scale = parseFloat(getComputedStyle(source).fontSize) / parseFloat(getComputedStyle(word).fontSize);
    const box = word.getBoundingClientRect();
    const glyph = glyphBox(word);
    const tx = src.left - box.left - (glyph.left - box.left) * scale;
    const ty = src.top - box.top - (glyph.top - box.top) * scale;
    return `translate(${tx}px, ${ty}px) scale(${scale})`;
  }

  /* Keyboard focus in the menu and the overlays (Bill, 2026-10-10): opening one moves the focus
     into it and makes everything else on the page inert (Tab stays inside, nothing behind it is
     reached); closing it gives the focus back to what opened it. Nothing is drawn: the box shows
     only for a keyboard (:focus-visible). */
  const layerFocus = { back: null };
  function focusInto(layer, first, keep = []) { // keep: what stays usable beside the layer (the menu's "Add words")
    const back = document.activeElement;
    layerFocus.back = back && back !== document.body ? back : null;
    [...app.children].forEach((c) => { if (c !== layer && c.id !== 'toast' && !keep.includes(c)) c.inert = true; });
    if (first) first.focus({ preventScroll: true });
  }
  function focusBack() {
    [...app.children].forEach((c) => { c.inert = false; });
    const back = layerFocus.back;
    layerFocus.back = null;
    if (back && back.isConnected && !back.hidden) back.focus({ preventScroll: true });
  }

  function openAnnotation(el) {
    if (annBusy) return;
    sfx('annotation');
    const a = current().annotations[+el.dataset.ann];
    const rect = el.getClientRects()[0];
    const overlay = $('annOverlay'), word = $('annWord'), text = $('annText'), back = $('annBack');
    const quoteEl = el.closest('.quote'); // the enlarged word is set in the quote's face, at the quote's scale
    word.textContent = el.textContent.replace(/\n/g, (m, k, t) => (CJK_CHAR.test(t[k - 1] || '') || CJK_CHAR.test(t[k + 1] || '') ? '' : ' ')); // a word the rag broke over two lines comes back together
    word.dataset.font = quoteEl.dataset.font; word.dataset.tier = quoteEl.dataset.tier;
    ['native', 'script'].forEach((k) => { if (quoteEl.dataset[k] != null) word.dataset[k] = quoteEl.dataset[k]; else delete word.dataset[k]; }); // the original's words: its script's font
    word.lang = quoteEl.lang || ''; word.dir = quoteEl.dir || '';
    const rtl = rtlFirst(a.explanation);
    text.innerHTML = nativeRuns(rtl ? ltrRuns(esc(noOrphans(a.explanation))) : esc(noOrphans(a.explanation)));
    text.dir = rtl ? 'rtl' : '';
    [word, text, back].forEach((n) => { n.style.transition = 'none'; });
    word.style.transform = '';
    // The window is measured before the word shows, and the word is held inside the margins
    // before it is laid out: one line wider than a phone widened the page itself, the window
    // read wider with it (416 on a 375 phone), and the word ran to the screen's edge.
    const vw = window.innerWidth, vh = window.innerHeight, m = 20;
    word.style.whiteSpace = 'normal';
    word.style.width = 'max-content'; // one line while it fits, wherever its left lands
    word.style.maxWidth = `${vw - 2 * m}px`;
    overlay.hidden = false;
    dim(true);
    focusInto(overlay, back);

    // Final layout: the enlarged word sits near where it was in the quote.
    const w = word.offsetWidth, h = word.offsetHeight;
    const gap = cssPx('--ann-gap', 16); // tokens.css (16 desktop, 12 tablet, 8 phone), scaled by --u
    const backGutter = vw >= 600 ? 49 : 0;
    const left = Math.max(m + backGutter, Math.min(rect.left - 14, vw - m - Math.max(w, text.offsetWidth)));
    const top = Math.max(64, Math.min(rect.top - (h - rect.height) / 2, vh - h - text.offsetHeight - gap - 29));
    word.style.left = text.style.left = `${left}px`;
    word.style.top = `${top}px`;
    text.style.top = `${top + h + gap}px`;
    back.style.left = `${left - (backGutter ? 44 : 9)}px`;   // the X's 32px hit box; its strokes sit ~9px in
    back.style.top = `${top - (backGutter ? 26 : 36)}px`;

    annSource = el;
    if (reduceMotion.matches) return;
    // Zoom in from the quote.
    annBusy = true;
    annPose = annStartPose(word, el); // reused for the way back (a resize closes the overlay)
    word.style.transform = annPose;
    text.style.opacity = back.style.opacity = 0;
    el.style.visibility = 'hidden';
    word.getBoundingClientRect(); // commit the start pose
    word.style.transition = `transform ${ANN_MS}ms var(--ease)`;
    text.style.transition = back.style.transition = `opacity ${ANN_MS}ms var(--ease)`;
    word.style.transform = 'none';
    text.style.opacity = back.style.opacity = 1;
    setTimeout(() => { annBusy = false; }, ANN_MS);
  }

  function closeAnnotation({ instant = false } = {}) {
    const overlay = $('annOverlay'), word = $('annWord'), text = $('annText'), back = $('annBack');
    if (overlay.hidden) return;
    focusBack();
    const source = annSource;
    const done = () => {
      overlay.hidden = true;
      if (source) source.style.visibility = '';
      [word, text, back].forEach((n) => { n.style.transition = 'none'; n.style.opacity = ''; });
      word.style.transform = '';
      annSource = null;
      annBusy = false;
    };
    if (annBusy && !instant) return; // still zooming in — ignore until it lands
    app.classList.add('is-ann-closing'); // the blur clears with the word, in ANN_MS (css)
    setTimeout(() => app.classList.remove('is-ann-closing'), ANN_MS + 30);
    dim(false);
    if (instant || reduceMotion.matches || !source || !source.isConnected) return done();
    // Zoom back into the quote.
    annBusy = true;
    word.style.transition = `transform ${ANN_MS}ms var(--ease)`;
    text.style.transition = back.style.transition = `opacity ${ANN_MS}ms var(--ease)`;
    word.style.transform = annPose;
    text.style.opacity = back.style.opacity = 0;
    setTimeout(done, ANN_MS);
  }

  /* Video: the thumbnail itself grows into the player, and shrinks back on close. */
  const MORPH_MS = 400;
  let videoThumb = null, videoBusy = false;

  const setRect = (el, r) => Object.assign(el.style, {
    left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
  });

  // A stand-in showing the thumbnail image, animated between two rectangles.
  function morph(poster, from, to, done, bg = '', pos = '') {
    const el = document.createElement('div');
    el.className = 'video-morph';
    el.style.background = bg; // (music: the player's grey)
    if (poster) el.innerHTML = `<img src="${esc(poster)}" alt=""${pos ? ` style="object-position:${pos}"` : ''}>`; // (a logo card has none: the morph is a black box)
    setRect(el, from);
    app.appendChild(el);
    el.getBoundingClientRect(); // commit the start rect before transitioning
    el.style.transition = ['left', 'top', 'width', 'height'].map((p) => `${p} ${MORPH_MS}ms var(--ease)`).join(', ');
    setRect(el, to);
    let finished = false;
    const finish = () => { if (finished) return; finished = true; done(el); };
    el.addEventListener('transitionend', finish, { once: true });
    setTimeout(finish, MORPH_MS + 80);
  }

  // The library's toast (js/admin.js): fades up, stays, fades down; a new one replaces the one showing.
  const TOAST_STAY_MS = 2000;
  let toastTimer = 0;
  function toast(text) {
    const el = $('toast');
    clearTimeout(toastTimer);
    el.textContent = text;
    el.hidden = false;
    void el.offsetHeight;
    el.classList.add('is-in');
    toastTimer = setTimeout(() => {
      el.classList.remove('is-in');
      toastTimer = setTimeout(() => { el.hidden = true; }, 300);
    }, 300 + TOAST_STAY_MS);
  }
  // A thumbnail's picture, to morph into the player; a logo card has none.
  const posterOf = (thumb) => { const img = thumb && !thumb.classList.contains('thumb--logo') && thumb.querySelector('img'); return img ? (img.currentSrc || img.src) : ''; };
  async function openVideo(thumb) {
    const video = videoOf(current());
    if (!video || videoBusy) return;
    videoBusy = true;
    // Only a video the platform has just vouched for is opened: a broken link, or a platform
    // that cannot be reached from here, gets a word instead of a dead player.
    const info = await lookupVideo(video).done;
    const music = !!VIDEO[video.platform].music;
    if (info.state !== 'ok' || !thumb.isConnected) { videoBusy = false; if (thumb.isConnected) toast(music ? 'Music not available.' : 'Video not available.'); return; }
    if (info.id) video.id = info.id;
    if (info.vertical) video.orientation = 'vertical';
    sfx('annotation'); // the annotation's click, as the player opens too (Bill, 2026-11-22); over (0.22s) before the player itself is in (MORPH_MS)
    videoThumb = thumb;
    const poster = music ? '' : posterOf(thumb); // music: a cover would not stretch into the player's banner — the morph is the container's grey
    const box = $('videoBox'), frame = $('videoFrame');
    box.dataset.orientation = video.orientation;
    box.style.setProperty('--player-h', music ? `${VIDEO[video.platform].height(video)}px` : '');
    box.dataset.platform = video.platform;
    box.classList.remove('is-ready');
    frame.innerHTML = '';
    frame.style.backgroundImage = poster ? `url("${poster}")` : '';
    frame.style.backgroundPosition = (!music && thumb.dataset.pos) || '';
    frame.style.backgroundColor = music ? VIDEO[video.platform].bg : '';
    $('videoOverlay').hidden = false;
    focusInto($('videoOverlay'), $('videoClose'));
    const from = thumb.getBoundingClientRect(), to = box.getBoundingClientRect();
    thumb.style.visibility = 'hidden';
    dim(true);
    morph(poster, from, to, (el) => {
      frame.innerHTML = `<iframe src="${esc(VIDEO[video.platform].player(video))}" title="${music ? 'Music' : 'Video'}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
      box.classList.add('is-ready');
      setTimeout(() => el.remove(), 250); // the poster stays underneath while the player loads
      videoBusy = false;
    }, frame.style.backgroundColor, frame.style.backgroundPosition);
  }

  function closeVideo() {
    if ($('videoOverlay').hidden || videoBusy) return;
    focusBack();
    const thumb = videoThumb, box = $('videoBox'), frame = $('videoFrame');
    const music = box.dataset.orientation === 'music';
    const poster = music ? '' : posterOf(thumb);
    const reset = () => {
      frame.innerHTML = '';
      box.classList.remove('is-ready');
      $('videoOverlay').hidden = true;
      if (thumb) thumb.style.visibility = '';
      videoThumb = null;
      videoBusy = false;
    };
    if (!thumb || !thumb.isConnected) { dim(false); return reset(); }
    videoBusy = true;
    const from = box.getBoundingClientRect(), to = thumb.getBoundingClientRect();
    frame.innerHTML = '';
    box.classList.remove('is-ready');
    dim(false);
    morph(poster, from, to, (el) => { reset(); el.remove(); }, frame.style.backgroundColor, (!music && thumb.dataset.pos) || '');
  }

  function closeOverlays({ instant = false } = {}) {
    if (!$('annOverlay').hidden) return closeAnnotation({ instant });
    if (!$('videoOverlay').hidden && !instant) return closeVideo();
    if (!$('videoOverlay').hidden) focusBack();
    $('videoOverlay').hidden = true;
    $('videoFrame').innerHTML = '';
    $('videoBox').classList.remove('is-ready');
    document.querySelectorAll('.video-morph').forEach((el) => el.remove());
    if (videoThumb) videoThumb.style.visibility = '';
    videoThumb = null;
    videoBusy = false;
    dim(false);
  }

  $('annBack').addEventListener('click', closeOverlays);
  $('videoClose').addEventListener('click', closeOverlays);
  [$('annOverlay'), $('videoOverlay')].forEach((o) =>
    o.addEventListener('click', (e) => { if (e.target === o) closeOverlays(); }));

  /* ---------- Browser chrome colour ----------
     iOS Safari tints its toolbars and the overscroll area from the page's own colour: Safari 15–18
     from theme-color, Safari 26+ from the body background (theme-color is ignored there, and a
     position: fixed element at a viewport edge would take over — so nothing on the page is fixed).
     All three follow the page: the palette in notes mode, paper on the main page and in the menu. */
  const menuEl = $('menu');
  function syncChromeColor() {
    const root = document.documentElement;
    const inNotes = !menuEl.hidden ? false : !!app.dataset.theme;
    const color = inNotes ? paletteOf(app.dataset.theme).bg : getComputedStyle(root).getPropertyValue('--paper').trim(); // (the palette's own colour, not the notes' as drawn: between two notes they have none — notesGo)
    root.style.backgroundColor = document.body.style.backgroundColor = color;
    $('themeColor').setAttribute('content', color);
  }
  new MutationObserver(syncChromeColor).observe(app, { attributes: true, attributeFilter: ['data-theme'] });
  new MutationObserver(syncChromeColor).observe(menuEl, { attributes: true, attributeFilter: ['hidden'] });
  syncChromeColor();

  /* ---------- Symbols ----------
     The six category symbols (All + the five categories) are ribbons: assets/symbols holds the
     drawing code (ribbon-draw.js, used as it came), how each one draws in (symbol-draw-in.json)
     and how one redraws into another (symbol-transitions.json); the timings live in those
     files. Two are drawn live: the mark at the top left (the current category's symbol; it
     draws in with the typing and as the menu closes) and the menu's one large symbol. The
     symbols elsewhere (notes, the form, the library) are still images: css .icon-mark. */
  const SYM_DIR = 'assets/symbols/'; // the drawing code (no shapes in it)
  const SYM_DATA = 'https://fonts.wordswekeep.org/s/'; // the symbols' shapes and motion: the fonts Worker, not the public repo (2026-10-10)
  const SYM = { all: 'All', perspective: 'Perspective', growth: 'Growth', drive: 'Drive', community: 'Community', romance: 'Romance' };
  const SYM_SMALL = { levels: 2, pieces: 10 }, SYM_SMALL_STRIDE = 3; // the 24px mark: the file's low-cost settings
  const symJSON = (file) => fetch(SYM_DATA + file).then((r) => { if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.json(); });
  let markSym = null, menuSym = null; // { lib, model, r } once their files are in
  // The mark needs the draw-in file only, so it is ready first; the menu's symbol needs both.
  const markReady = Promise.all([import(new URL(SYM_DIR + 'ribbon-draw.js', document.baseURI).href), symJSON('symbol-draw-in.json')]).then(([lib, data]) => {
    const model = lib.createModel(data);
    return (markSym = { lib, model, r: lib.createRenderer($('markSym'), model, SYM_SMALL) });
  });
  const menuReady = Promise.all([markReady, symJSON('symbol-transitions.json')]).then(([mark, data]) => {
    const model = mark.lib.createModel(data);
    $('menuSym').style.setProperty('--sym-ms', `${model.S.durationMs}ms`); // it glides to the next row for as long as it redraws
    return (menuSym = { lib: mark.lib, model, r: mark.lib.createRenderer($('menuSym'), model, { drawInModel: mark.model }) });
  });
  markReady.catch((err) => { console.error(err); $('menuBtn').classList.add('is-static'); }); // no files: the still logo
  menuReady.catch(() => {});

  // The mark: the current category's symbol draws itself in (or, `animate` false, is simply there).
  let markStop = null;
  let markBusy = false; // the mark is drawing (in, out, or the hover's redraw); markStop alone stays set after a draw-in
  let markDrawn = false; // the mark has been put on the page (drawn in, or simply there) — until then it stays empty
  function drawMark(animate = true) {
    const name = SYM[state.filter];
    markReady.then(({ lib, model, r }) => {
      if (markStop) markStop();
      markStop = null;
      $('menuBtn').classList.remove('is-static');
      markBusy = false;
      markDrawn = true;
      if (!animate) return r.rest(name);
      r.drawIn(name, 0);
      markBusy = true;
      markStop = lib.play(model, (t) => r.drawIn(name, t, SYM_SMALL_STRIDE), () => { markBusy = false; }); // reduced motion: straight to the end
    }).catch(() => {});
  }
  // Notes: each category's symbol beside its name (renderNotes), drawn live so it can draw in
  // as the notes arrive (scanIn → drawNoteSym). Without the symbols' files: the still images.
  const NOTE_SYM_STAGGER_MS = 50; // a quote in several categories: each symbol starts this long after the one above
  function noteSyms() {
    const svgs = [...$('nCats').querySelectorAll('svg.sym')];
    const make = () => svgs.forEach((svg) => {
      if (!svg.isConnected || svg._r) return;
      svg._r = markSym.lib.createRenderer(svg, markSym.model, SYM_SMALL);
      svg._r.rest(SYM[svg.dataset.sym]);
    });
    if (markSym) return make(); // at once: the scan starts in this same turn
    // The files came in after the scan had passed (notes opened that fast, or a slow line): the
    // symbols draw in now rather than appearing whole (2026-10-10).
    markReady.then(() => { make(); if (scanLevel < 1) svgs.forEach((svg, i) => drawNoteSym(svg, i * NOTE_SYM_STAGGER_MS)); /* (a plain drop: still) */ }).catch(() => svgs.forEach((svg) => {
      const still = document.createElement('span');
      still.className = 'icon icon-mark';
      still.dataset.sym = svg.dataset.sym;
      svg.replaceWith(still);
    }));
  }
  function drawNoteSym(svg, delay) {
    if (!svg || !svg._r) return;
    const name = SYM[svg.dataset.sym];
    svg._r.drawIn(name, 0);
    setTimeout(() => { if (svg.isConnected) markSym.lib.play(markSym.model, (t) => svg._r.drawIn(name, t, SYM_SMALL_STRIDE)); }, delay);
  }

  // The reverse: the mark undraws itself, thin tip back to thick tip, over `ms`; then `done`.
  function undrawMark(ms, done) {
    if (markStop) markStop();
    markStop = null;
    markBusy = false;
    if (!markSym) return done(); // not loaded: nothing to play
    const name = SYM[state.filter], t0 = performance.now(), ease = markSym.model.ease;
    // The site's curve runs forwards in time (off fast, a long brake), so most of the symbol is
    // gone early and the end is seen: `at(left)` is the draw-in time at which `left` of it is drawn.
    const at = (left) => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (ease(mid) < left) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    let raf = 0;
    const tick = (now) => {
      const t = Math.min((now - t0) / ms, 1);
      markSym.r.drawIn(name, t < 1 ? at(1 - ease(t)) : 0, SYM_SMALL_STRIDE);
      if (t < 1) raf = requestAnimationFrame(tick); else { markStop = null; markBusy = false; done(); }
    };
    markBusy = true;
    raf = requestAnimationFrame(tick);
    markStop = () => cancelAnimationFrame(raf);
  }
  function clearMark() { // nothing drawn: the state a draw-in starts from
    if (markStop) markStop();
    markStop = null;
    markBusy = false;
    if (markSym) markSym.r.drawIn(SYM[state.filter], 0);
  }

  // Hovering the mark (a mouse, at any width): it redraws, along the pair's bridge, into another symbol and
  // straight back (fast, a slow drift while it is up, fast back), growing to 28 with it, MARK_HOVER_MS each way — on All, into one of the current quote's categories
  // (picked at random when it has several); on a category, into All. It needs the transitions
  // file (the menu's): once that is in, the mark's renderer is made again to carry both.
  const MARK_HOVER_MS = 400;   // each half: into the other symbol, and back
  const MARK_HOVER_HOLD = 3;   // the way out: 1 = even speed; higher = a faster start, a longer drift while the new shape is up
  const MARK_HOVER_BACK = 'cubic-bezier(0.8, 0, 0.35, 1)'; // the way back: slow out of the drift, quick, slowing to land
  const MARK_HOVER_SIZE = 28 / 24; // it grows with the redraw, 24 → 28 at the other symbol, and back (the same curve)
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  let markMorph = false; // the mark's renderer can redraw from one symbol into another
  menuReady.then(function swap() {
    if (markBusy) return setTimeout(swap, 100); // the mark is drawing (in or out): not mid-way
    const svg = $('markSym');
    svg.replaceChildren();
    markSym.r = markSym.lib.createRenderer(svg, menuSym.model, { ...SYM_SMALL, drawInModel: markSym.model });
    // (menu open: the mark is undrawn. Not drawn in yet: it stays empty for its draw-in — the
    // morph file can arrive first, which showed the whole symbol before it drew in, 2026-10-10)
    if (menuEl.hidden && markDrawn) markSym.r.rest(SYM[state.filter]); else markSym.r.drawIn(SYM[state.filter], 0);
    markMorph = true;
  }).catch(() => {});
  function hoverMark() {
    if (!markMorph || markBusy || reduceMotion.matches || !canHover.matches || !menuEl.hidden || state.mode !== 'main') return;
    if (menuBusy || modeBusy || langBusy || state.animating) return; // the menu could not open now (the quote typing in, changing, …): no invitation to it either (openMenu's own test)
    const from = state.filter;
    let to = 'all';
    if (from === 'all') {
      const cats = (current() && current().categories) || [];
      if (!cats.length) return;
      to = cats[Math.floor(Math.random() * cats.length)];
    }
    const a = SYM[from], b = SYM[to], t0 = performance.now();
    // Fast out, a slow drift while the new shape is up, fast back, a gentle landing: the way
    // out is 1 - (1 - 2τ)^MARK_HOVER_HOLD, the way back MARK_HOVER_BACK. The way back rewinds the same
    // bridge. The file's own easing is undone first (the head's progress is ease(time)), so
    // the speed is this curve's, not the file's.
    const M = menuSym.model, D = M.S.durationMs, lag = M.S.thinEndDelayMs, run = Math.max(D - lag, 1);
    const unease = (v) => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (M.ease(mid) < v) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const timeFor = (shape) => Math.min(1, (unease(shape) * run + shape * lag) / D); // the trailing end lands as the shape reaches 1
    const svg = $('markSym');
    let raf = 0;
    const tick = (now) => {
      const tau = (now - t0) / (2 * MARK_HOVER_MS);
      if (tau >= 1) { markSym.r.rest(a); svg.style.scale = ''; markStop = null; markBusy = false; return; }
      const shape = tau < 0.5
        ? 1 - Math.pow(1 - 2 * tau, MARK_HOVER_HOLD)                 // out: fast, slowing into the new shape
        : 1 - easeProgressAt(2 * tau - 1, MARK_HOVER_BACK);          // back: out of the slow-mo, quick, easing onto the original
      markSym.r.transition(a, b, timeFor(shape), SYM_SMALL_STRIDE);
      svg.style.scale = (1 + (MARK_HOVER_SIZE - 1) * shape).toFixed(4);
      raf = requestAnimationFrame(tick);
    };
    if (markStop) markStop(); // (a finished draw-in's)
    markBusy = true;
    raf = requestAnimationFrame(tick);
    markStop = () => { cancelAnimationFrame(raf); markSym.r.rest(a); svg.style.scale = ''; markBusy = false; }; // a click opens the menu mid-way: it undraws from the symbol itself, at its own size
  }
  $('menuBtn').addEventListener('mouseenter', hoverMark);

  // The menu's symbol. One redraw runs at a time, rest to rest: a preview that changes on the
  // way is picked up as the current one lands (`want`), from the symbol then shown.
  // With a mouse the redraw waits until the pointer has rested on a row for MENU_SYM_WAIT_MS, so a
  // sweep over several rows goes straight to the one it stops on, with no stop on the way.
  const MENU_SYM_WAIT_MS = 120;
  const menuMark = { shown: null, want: null, busy: false, stop: null, wait: 0 };
  const menuSymPlace = (key) => $('menuSym').style.setProperty('--at', [ALL, ...CATEGORIES].findIndex((c) => c.key === key)); // the row it is centred on (css; desktop and tablet)
  function menuSymStop() {
    if (menuMark.stop) menuMark.stop();
    menuMark.stop = null; menuMark.busy = false;
    clearTimeout(menuMark.wait); menuMark.wait = 0;
  }
  function menuSymPlay(model, step) {
    menuMark.busy = true;
    menuMark.stop = menuSym.lib.play(model, step, () => { menuMark.busy = false; if (!menuMark.wait) menuSymGo(); }); // the pointer still moving: its timer takes over
    if (!menuMark.busy) menuMark.stop = null; // reduced motion: it was over at once
  }
  function menuSymOpen(key) { // the menu opens: the current category's symbol draws in, on its row
    menuSymStop();
    menuMark.shown = menuMark.want = key;
    menuSymPlace(key);
    if (menuSym) menuSym.r.drawIn(SYM[key], 0);
    menuReady.then(() => {
      if (menuEl.hidden || menuMark.busy) return;
      const now = (menuMark.shown = menuMark.want); // the preview may have moved on while the files loaded
      menuSymPlace(now);
      menuSymPlay(markSym.model, (t) => menuSym.r.drawIn(SYM[now], t));
    }).catch(() => {});
  }
  function menuSymTo(key) { // the preview moves: the symbol redraws into that category's, gliding to its row
    menuMark.want = key;
    clearTimeout(menuMark.wait); menuMark.wait = 0;
    if (mqHoverDesktop.matches && !reduceMotion.matches) menuMark.wait = setTimeout(() => { menuMark.wait = 0; menuSymGo(); }, MENU_SYM_WAIT_MS);
    else menuSymGo(); // touch: a tap is already a decision
  }
  function menuSymGo() {
    const key = menuMark.want;
    if (menuMark.busy || !menuSym || menuEl.hidden || key === menuMark.shown) return;
    const from = menuMark.shown;
    menuMark.shown = key;
    menuSymPlace(key);
    if (!reduceMotion.matches) sfx('morph'); // (reduced motion: no redraw to go with)
    menuSymPlay(menuSym.model, (t) => menuSym.r.transition(SYM[from], SYM[key], t));
  }

  /* ---------- Menu ---------- */

  const quotesFor = (key) => (key === 'all' ? state.all : state.all.filter((q) => q.categories.includes(key)));
  const countFor = (key) => quotesFor(key).length;
  // How many countries or regions the words come from, each counted once: the author's country,
  // or a saying's origin where it names one nation ("Chinese" → China; Bill, 2026-10-11). An
  // origin that is a culture, faith or language of several countries (African, Arabic, Buddhist,
  // Jewish, Latin, Sanskrit, Tamil, Zen…) and "Unknown" count for none. The origins are picked
  // from the form's list, never typed (js/form.js → ORIGINS): a nation added there goes here too.
  const ORIGIN_COUNTRY = {
    afghan: 'AF', albanian: 'AL', american: 'US', armenian: 'AM', 'aboriginal australian': 'AU', brazilian: 'BR',
    bulgarian: 'BG', burmese: 'MM', cambodian: 'KH', chinese: 'CN', croatian: 'HR', czech: 'CZ', danish: 'DK',
    dutch: 'NL', estonian: 'EE', ethiopian: 'ET', filipino: 'PH', finnish: 'FI', french: 'FR', georgian: 'GE',
    german: 'DE', ghanaian: 'GH', greek: 'GR', hawaiian: 'US', hungarian: 'HU', icelandic: 'IS', indian: 'IN',
    indonesian: 'ID', irish: 'IE', italian: 'IT', jamaican: 'JM', japanese: 'JP', kenyan: 'KE', korean: 'KR',
    latvian: 'LV', lithuanian: 'LT', malay: 'MY', 'māori': 'NZ', mexican: 'MX', mongolian: 'MN', 'native american': 'US',
    nepali: 'NP', nigerian: 'NG', norwegian: 'NO', persian: 'IR', polish: 'PL', portuguese: 'PT', romanian: 'RO',
    russian: 'RU', scottish: 'GB', serbian: 'RS', slovak: 'SK', somali: 'SO', spanish: 'ES', swedish: 'SE',
    thai: 'TH', turkish: 'TR', ukrainian: 'UA', vietnamese: 'VN', welsh: 'GB',
  };
  const regionOf = (q) => (q.author && (q.author.country || ORIGIN_COUNTRY[String(q.author.origin || '').trim().toLowerCase()])) || '';
  const regionsFor = (key) => new Set(quotesFor(key).map(regionOf).filter(Boolean)).size;

  function renderMenu() {
    // The description may be inside a list row (phone); the list is about to be rebuilt.
    menuEl.insertBefore(document.querySelector('.cat-desc'), $('menuApply'));
    $('catList').innerHTML = [ALL, ...CATEGORIES].map((c) => {
      const cls = ['cat-row', c.key === state.filter && 'is-selected',
        c.key === state.preview && 'is-preview'].filter(Boolean).join(' ');
      const empty = countFor(c.key) === 0;
      return `<li${c === CATEGORIES[CATEGORIES.length - 1] ? ' class="cat-last"' : ''}><button class="${cls}" data-cat="${c.key}"${empty ? ' data-empty' : ''}>
        <span class="cat-name">${esc(c.name)}</span><span class="icon cat-ind"></span></button>${c === CATEGORIES[CATEGORIES.length - 1] ? '<span class="cat-rule" aria-hidden="true"></span>' : ''}</li>`; // (cat-rule: the phone's line under Romance, its own element so it fades with the row: Bill, 2026-10-19)
    }).join('')
      // Phone only (css .menu-foot): "Add words" and "Privacy" as the list's last row (Bill, 2026-10-18).
      + '<li class="menu-foot"><button class="link" id="menuAdd" role="link" data-href="add">Add words</button><button class="link" role="link" data-href="info" data-out>Info</button></li>';
    updateMenuPreview();
  }

  // The description, with its links (if it has any) as role="link" spans like the notes' source
  // (no address strip; `follow` handles the click); a web link opens a new tab.
  function setDesc(el, cat) {
    const text = noOrphans(cat.desc);
    const found = (cat.links || [])
      .map((l) => ({ ...l, at: text.indexOf(l.text) }))
      .filter((l) => l.at >= 0)
      .sort((a, b) => a.at - b.at);
    const parts = [];
    let from = 0;
    for (const l of found) {
      if (l.at < from) continue;
      const a = document.createElement('span');
      a.setAttribute('role', 'link');
      a.tabIndex = 0;
      a.dataset.href = l.href;
      if (!l.href.startsWith('mailto:')) a.setAttribute('data-out', '');
      a.textContent = l.text;
      parts.push(text.slice(from, l.at), a);
      from = l.at + l.text.length;
    }
    parts.push(text.slice(from));
    el.replaceChildren(...parts);
  }

  function updateMenuPreview() {
    const key = state.preview;
    const cat = key === 'all' ? ALL : CAT_BY_KEY[key];
    document.querySelectorAll('.cat-row').forEach((row) => {
      const k = row.dataset.cat;
      row.classList.toggle('is-preview', k === key);
      row.classList.toggle('is-selected', k === state.filter);
    });
    const n = countFor(key);
    placeDesc(key, () => {
      setDesc($('catDescText'), cat);
      const r = regionsFor(key);
      $('catCount').textContent = `${n} quote${n === 1 ? '' : 's'}${r ? `, ${r} region${r === 1 ? '' : 's'}` : ''}`;
      sizeDescLine();
    });
    menuSymTo(key);
    const apply = $('menuApply');
    apply.textContent = key === 'all' ? 'See all words' : `See ${cat.name.toLowerCase()} words`;
    apply.disabled = n === 0;
    apply.style.opacity = n === 0 ? 0.3 : '';
  }

  // Desktop/tablet: the hairline between the description and the count is given its height
  // explicitly, so it glides (css transition, in step with the rows) when a longer or shorter
  // description takes the space above it, instead of snapping.
  function sizeDescLine(instant = false) {
    const desc = document.querySelector('.cat-desc'), line = document.querySelector('.cat-desc-line');
    if (mqMobile.matches || !desc || !line) { if (line) line.style.height = ''; return; }
    const gap = parseFloat(getComputedStyle(desc).rowGap) || 0;
    const h = desc.clientHeight - $('catDescText').offsetHeight - $('catCount').offsetHeight - 2 * gap;
    const from = line.offsetHeight, to = Math.max(0, h);
    line.style.height = `${to}px`; // the count never moves: the new length is set at once…
    if (instant || !from || !to || from === to || reduceMotion.matches) return;
    // …and the line itself grows or shrinks into it from its own centre.
    line.getAnimations().forEach((a) => a.cancel());
    line.animate([{ transform: `scaleY(${from / to})` }, { transform: 'scaleY(1)' }], { duration: DESC_LINE_MS, easing: easeCurve() });
  }
  const DESC_LINE_MS = 150; // the hairline's stretch from its centre

  /* Phone: the description lives in the list, under the previewed row, and moves with the
     preview like an accordion: under the old row a copy of the text simply fades out, fast
     (DESC_OUT_MS), while its space closes up; under the new row the space opens and the text's
     lines fade in top to bottom, each as the space reaches it. The text is never
     clipped. Tablet/desktop: it stays in the menu's own column. */
  const DESC_MS = 450; // the space under a row opening or closing
  const DESC_OUT_MS = 100; // the old description is gone almost at once
  const LINE_MS = 250, LINE_STAGGER_MS = 50;
  // Wrap each rendered line of the description in a plain inline span (no layout effect).
  function wrapLines(p) {
    const words = measureWords(p);
    const lines = [];
    words.forEach((w) => {
      const line = lines[lines.length - 1];
      if (line && Math.abs(line.top - w.top) < 4) line.last = w; else lines.push({ top: w.top, first: w, last: w });
    });
    const range = document.createRange();
    return lines.reverse().map((line) => { // last line first: earlier offsets stay valid
      // A word inside a link (setDesc) takes the whole link into its line: a range that cut
      // through the link's span could not be wrapped.
      const linkOf = (w) => w.node.parentElement.closest('[data-href]');
      const a = linkOf(line.first), b = linkOf(line.last);
      if (a) range.setStartBefore(a); else range.setStart(line.first.node, line.first.start);
      if (b) range.setEndAfter(b); else range.setEnd(line.last.node, line.last.end);
      const span = document.createElement('span');
      span.className = 'desc-line';
      try { range.surroundContents(span); } catch (e) { return null; }
      return span;
    }).filter(Boolean).reverse();
  }
  function placeDesc(key, setText) {
    const desc = document.querySelector('.cat-desc');
    const home = mqMobile.matches ? document.querySelector(`.cat-row[data-cat="${key}"]`)?.closest('li') : menuEl;
    const moving = home && desc.parentNode !== home;
    const animate = moving && mqMobile.matches && !reduceMotion.matches && !$('menu').hidden;
    const shut = { height: '0px', marginBottom: '0px' };
    const gapOf = (el) => parseFloat(getComputedStyle(el).marginBottom) || 0; // under the description (app.css); above it is the row's own
    const open = (el) => ({ height: `${el.offsetHeight}px`, marginBottom: `${gapOf(el)}px` });
    const fold = (el, show) => {
      const easing = easeCurve();
      const from = open(el);                                     // measured at full height, before folding
      if (!show) {
        // Shutting: the whole text fades out at once, quickly; the space closes with the row.
        el.querySelector('p').animate([{ opacity: 1 }, { opacity: 0 }], { duration: DESC_OUT_MS, easing, fill: 'both' });
        el.animate([from, shut], { duration: DESC_MS, easing, fill: 'both' });
        return new Promise((r) => setTimeout(r, DESC_MS + 20));
      }
      // Opening: the space opens with the row; each line starts to fade in only once the space
      // has opened down to its bottom edge, so no line ever shows over the row below (nothing
      // is cropped), and never sooner than LINE_STAGGER_MS after the line above.
      const lines = wrapLines(el.querySelector('p'));
      const height = el.offsetHeight, room = height + gapOf(el);
      el.animate([shut, from], { duration: DESC_MS, easing, fill: 'both' });
      // The fade is the text's colour (transparent → ink), not `opacity`: iOS Safari does not
      // animate opacity on a plain inline span — each line jumped in at the end of its delay.
      const ink = getComputedStyle(el).color;
      let last = 0;
      lines.forEach((span, i) => {
        const reached = easeTimeFor((height * (i + 1) / lines.length) / room, easing) * DESC_MS;
        last = i ? Math.max(reached, last + LINE_STAGGER_MS) : reached;
        span.animate([{ color: 'transparent' }, { color: ink }], { duration: LINE_MS, delay: last, easing, fill: 'both' });
      });
      return new Promise((r) => setTimeout(r, Math.max(DESC_MS, last + LINE_MS) + 20));
    };
    if (animate && desc.parentNode !== menuEl) {
      // A copy stays behind and folds shut while the real one moves on.
      const ghost = desc.cloneNode(true);
      ghost.setAttribute('aria-hidden', 'true');
      ghost.querySelectorAll('[id]').forEach((el) => { if (el.id === 'catCount') el.remove(); else el.removeAttribute('id'); }); // the real one keeps the ids; the count is hidden by id on a phone
      desc.after(ghost);
      fold(ghost, false).then(() => ghost.remove());
    }
    if (moving) { if (home === menuEl) menuEl.insertBefore(desc, $('menuApply')); else home.appendChild(desc); }
    setText();
    if (animate && home !== menuEl) {
      desc.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      const p = desc.querySelector('p');
      p.normalize();
      fold(desc, true).then(() => {
        desc.getAnimations({ subtree: true }).forEach((a) => a.cancel());
        p.querySelectorAll('.desc-line').forEach((span) => span.replaceWith(...span.childNodes)); // wrappers off (the links stay)
        p.normalize();
      });
    }
  }

  /* Menu motion: the mark undraws itself (its draw-in played backwards), then the list arrives —
     each row fades in MENU_STAGGER_MS after the one above, while the menu's symbol draws in.
     The descriptor (and Back / Privacy / the apply button) fade in together with the first row.
     "Add words" (Bill, 2026-10-18) never goes: lifted over the menu (.is-menu-open), it stays put
     at the bottom left through opening and closing, and stays usable (focusInto's keep). */
  const MENU_ICON_MS = 300, MENU_ITEM_MS = 400, MENU_STAGGER_MS = 50;
  const MENU_OUT_MS = 250, MENU_BG_MS = 250; // leaving: each row's fade, then the background's
  const MENU_RETURN_MS = 400;              // closing with nothing changed: the quote fades back in (Notes + arrows: css, 400ms)
  let menuBusy = false;
  const easeCurve = () => getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease';

  // The rows that fade in and out one after another: the categories, and on a phone the last row
  // with "Add words" and "Privacy" (hidden elsewhere: left out, so the timing is unchanged there).
  // Phone: is there more of the list below what shows? (css .menu.has-more: the fade at the foot).
  // Written only when the answer changes; asked as the list scrolls and as its contents change size
  // (the description folding open and shut).
  function menuMore() {
    const list = $('catList'), more = mqMobile.matches && list.scrollHeight - list.scrollTop - list.clientHeight > 1;
    if (more !== $('menu').classList.contains('has-more')) $('menu').classList.toggle('has-more', more);
  }
  $('catList').addEventListener('scroll', menuMore, { passive: true });
  if (window.ResizeObserver) { const ro = new ResizeObserver(menuMore); ro.observe($('catList')); ro.observe(document.querySelector('.cat-desc')); }
  const menuRows = () => [...document.querySelectorAll('#catList .cat-row, #catList .menu-foot')].filter((el) => el.offsetParent !== null);
  function openMenu() {
    if (menuBusy || modeBusy || langBusy || state.animating) return;
    const reveal = () => {
      state.preview = state.filter;
      renderMenu();
      app.classList.add('is-menu-open');
      $('menu').hidden = false;
      focusInto($('menu'), document.querySelector('#catList .cat-row.is-selected') || $('menuBack'), mqMobile.matches ? [] : [$('addBtn')]); // (a phone: the menu's own Add words, in its list)
      menuSymOpen(state.filter);
      sizeDescLine(true); // the hairline is at full length as the menu appears; it glides only between items
      menuMore();
      if (state.mode === 'main') app.classList.add('is-typing'); // Notes and the arrows go under the menu already hidden: they type back in with the quote on close
      menuBusy = false;
      if (reduceMotion.matches) return;
      const easing = easeCurve();
      // Each element fades up to its own opacity (an empty category's row is dimmed by css), not to 1.
      const fadeIn = (el, delay) => el.animate([{ opacity: 0 }, { opacity: getComputedStyle(el).opacity }], { duration: MENU_ITEM_MS, delay, easing, fill: 'backwards' });
      menuRows().forEach((row, i) => {
        fadeIn(row, i * MENU_STAGGER_MS);
        const rule = row.closest('li') && row.closest('li').querySelector(':scope > .cat-rule');
        if (rule && rule.offsetParent !== null) fadeIn(rule, i * MENU_STAGGER_MS); // (the line under Romance, with Romance)
      });
      [document.querySelector('.cat-desc'), $('menuBack'), $('menuPrivacy'), $('menuApply')].forEach((el) => fadeIn(el, 0)); // the symbol is not faded: it draws in
    };
    if (reduceMotion.matches) return reveal();
    menuBusy = true;
    undrawMark(MENU_ICON_MS, reveal);
  }

  // Leaving mirrors arriving: rows fade out one after another (the symbol and the descriptor go
  // with the first row), the grey background fades last, and at the top left the chosen
  // category's symbol draws in — on Back too. `changed`: a new category was applied — the (new)
  // quote types itself in, the symbol with it. Otherwise the page comes back as it was: the
  // quote, Notes and the arrows simply fade in with the background.
  function closeMenu(changed = false) {
    const menu = $('menu');
    if (menu.hidden || menuBusy) return;
    focusBack();
    const icon = $('markSym');
    let holdChrome = false; // the words are fading back in: Notes and the arrows wait for them
    const finish = () => {
      menu.hidden = true;
      app.classList.remove('is-menu-open');
      menu.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      menuSymStop();
      icon.getAnimations().forEach((a) => a.cancel());
      if (reduceMotion.matches) drawMark(false);
      menuBusy = false;
      if (!state.animating && !holdChrome) showChrome(); // no arrival ran (reduced motion / notes): show them at once
    };
    if (reduceMotion.matches) return finish();

    menuBusy = true;
    const easing = easeCurve();
    const fadeOut = (el, delay) => el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: MENU_OUT_MS, delay, easing, fill: 'forwards' });
    const rows = menuRows().filter((el) => !el.classList.contains('menu-foot')); // (the phone's Add words / Privacy row goes with Back, not last: Bill, 2026-10-19)
    rows.forEach((row, i) => {
      fadeOut(row, i * MENU_STAGGER_MS);
      const rule = row.closest('li') && row.closest('li').querySelector(':scope > .cat-rule');
      if (rule && rule.offsetParent !== null) fadeOut(rule, i * MENU_STAGGER_MS); // (the line under Romance, with Romance)
    });
    [document.querySelector('.cat-desc'), $('menuSym'), $('menuBack'), $('menuPrivacy'), $('menuApply'), document.querySelector('#catList .menu-foot')].forEach((el) => el && fadeOut(el, 0));

    const itemsGone = MENU_OUT_MS + Math.max(0, rows.length - 1) * MENU_STAGGER_MS;
    const wrap = currentWrap();
    if (wrap && state.mode === 'main' && changed) wrap.style.visibility = 'hidden'; // the new quote types in (arrive) as the background goes
    setTimeout(() => {
      clearMark(); // the mark undrew itself as the menu opened: it draws in again
      icon.getAnimations().forEach((a) => a.cancel());
      if (state.mode === 'main') {
        if (changed) arrive(); // the symbol draws in as the typing starts
        else { // nothing changed: the quote comes back word by word, as after a change, without the scraps
          drawMark();
          const arrived = wrap ? wordsIn(wrap) : 0;
          if (arrived) {
            holdChrome = true;
            wrap.classList.add('is-wiping'); // the language button waits with Notes and the arrows…
            setTimeout(() => { wrap.classList.remove('is-wiping'); wrap.querySelector('.lang')?.classList.add('is-in'); showChrome(); }, arrived); // …until the words read as arrived
          } else { // (not plain text: the whole quote fades in)
            if (wrap) wrap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MENU_RETURN_MS, easing, fill: 'backwards' });
            showChrome();
          }
        }
      }
      fadeOut(menu, 0).effect.updateTiming({ duration: MENU_BG_MS }); // background last, over the symbol drawing in
      setTimeout(finish, MENU_BG_MS);
    }, itemsGone);
  }

  function applyFilter(key) {
    if (menuBusy || countFor(key) === 0) return;
    sfx('enter');
    const changed = key !== state.filter;
    if (changed) {
      state.filter = key;
      state.list = deal(key === 'all' ? state.all : state.all.filter((q) => q.categories.includes(key)));
      state.idx = 0;
      state.original = false;
      renderDeck();
      musicSync(); // the new category's music crosses over from the last one's
    }
    closeMenu(changed);
  }

  $('menuBtn').addEventListener('click', openMenu);
  $('menuBack').addEventListener('click', () => closeMenu(false));
  $('menuApply').addEventListener('click', () => applyFilter(state.preview));

  const catList = $('catList');
  catList.addEventListener('click', (e) => {
    const row = e.target.closest('[data-cat]');
    if (!row) return;
    if (mqHoverDesktop.matches) return applyFilter(row.dataset.cat);
    // Touch: the first tap previews (the symbol redraws, the name is underlined, the description
    // shows); a tap on the underlined row applies.
    if (state.preview === row.dataset.cat) return applyFilter(row.dataset.cat);
    state.preview = row.dataset.cat;
    sfx('point');
    updateMenuPreview();
  });
  catList.addEventListener('mouseover', (e) => {
    previewHeld = false;
    const row = e.target.closest('[data-cat]');
    if (!row || !mqHoverDesktop.matches || state.preview === row.dataset.cat) return;
    state.preview = row.dataset.cat;
    sfx('point'); // the pointer comes onto a row; the symbol's redraw (and its sound) follows once it rests there
    updateMenuPreview();
  });
  // Leaving the list goes back to the selected category — except to the right, toward the
  // description: the previewed one stays, to be read (and its links clicked), until the pointer
  // comes back left of the list's edge.
  let previewHeld = false;
  const backToSelected = () => { previewHeld = false; state.preview = state.filter; updateMenuPreview(); };
  catList.addEventListener('mouseleave', (e) => {
    if (!mqHoverDesktop.matches) return;
    if (e.clientX >= catList.getBoundingClientRect().right - 1) { previewHeld = true; return; }
    backToSelected();
  });
  menuEl.addEventListener('mousemove', (e) => {
    if (!previewHeld || !mqHoverDesktop.matches || catList.contains(e.target)) return;
    if (e.clientX < catList.getBoundingClientRect().right - 1) backToSelected();
  });

  /* ---------- Keyboard & resize ---------- */

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (e.target.matches && e.target.matches('input, textarea')) return e.target.blur(); // out of the thoughts box first, not out of notes
      if (!$('menu').hidden) return closeMenu();
      if (!$('annOverlay').hidden || !$('videoOverlay').hidden) return closeOverlays();
      if (state.mode === 'notes') return setMode('main');
    }
    // Space opens notes and closes them, as Notes / Close does (Bill, 2026-10-10) — not while typing,
    // and not on a control reached with Tab, which Space presses as usual.
    if (e.key === ' ' && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const t = e.target;
      if (t.matches && (t.matches('input, textarea, select, [contenteditable]') || t.matches('button:focus-visible, a:focus-visible, [role="link"]:focus-visible, [tabindex]:focus-visible'))) return;
      if (!$('menu').hidden || !$('annOverlay').hidden || !$('videoOverlay').hidden) return;
      e.preventDefault();
      if (!e.repeat && !app.classList.contains('is-typing')) setMode(state.mode === 'notes' ? 'main' : 'notes'); // (while the quote types in, Notes is not there yet)
      return;
    }
    // Notes scroll by keyboard (Bill, 2026-12-07): the keys go to the page, never to the notes' own scroller,
    // so it is done here — Shift+↑/↓ a step (plain ↑/↓ on a phone, where they change nothing), Page Up / Down a
    // screen, Home / End the top and the end. Held, they keep going.
    if (state.mode === 'notes' && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target.matches && e.target.matches('input, textarea, select, [contenteditable]'))) {
      const sc = $('notes'), h = sc.clientHeight;
      const arrow = (e.key === 'ArrowDown' || e.key === 'ArrowUp') && (e.shiftKey || mqMobile.matches);
      const by = arrow ? (e.key === 'ArrowDown' ? 1 : -1) * Math.round(h * (e.repeat ? 0.05 : 0.2)) // (held: small steps at the key's repeat, about 1.5 screens a second)
        : e.key === 'PageDown' ? Math.round(h * 0.85) : e.key === 'PageUp' ? -Math.round(h * 0.85) : 0;
      const to = e.key === 'Home' ? 0 : e.key === 'End' ? sc.scrollHeight : null;
      if (by || to !== null) {
        e.preventDefault();
        if (!$('menu').hidden || !$('annOverlay').hidden || !$('videoOverlay').hidden || modeBusy || state.animating) return;
        const behavior = reduceMotion.matches || e.repeat ? 'auto' : 'smooth';
        return to !== null ? sc.scrollTo({ top: to, behavior }) : sc.scrollBy({ top: by, behavior });
      }
    }
    if (state.mode === 'notes' && !mqMobile.matches && !e.repeat && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key) && !(e.target.matches && e.target.matches('input, textarea, select, [contenteditable]'))) {
      e.preventDefault(); // notes: the arrow keys change the quote, down / right on, up / left back, as on the page (Bill, 2026-12-07; up / down never scrolled the notes: the keys go to the page, not the notes' scroller); the pressed arrow rolls
      const dir = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
      return notesGo(dir, $(dir > 0 ? 'nextBtn' : 'prevBtn'));
    }
    if (state.mode !== 'main' || !$('menu').hidden) return;
    // A held key changes the quote once: chained cut-ups are a long run of flashes.
    const held = e.repeat;
    if (['ArrowDown', 'ArrowRight', 'PageDown', 'j'].includes(e.key)) { e.preventDefault(); if (!held) go(1); }
    if (['ArrowUp', 'ArrowLeft', 'PageUp', 'k'].includes(e.key)) { e.preventDefault(); if (!held) go(-1); }
  });

  let relayoutTimer;
  window.addEventListener('resize', () => {
    // Only the annotation overlay is positioned from window metrics. Leave the video alone:
    // entering native fullscreen fires a resize too.
    if (!$('annOverlay').hidden) closeOverlays({ instant: true });
    // The notes quote takes the main quote's new line breaks (the main deck is still laid out
    // under the notes), so the two never disagree after a resize — now, and again once fluid
    // type has settled.
    const relock = () => {
      if (!state.animating && !modeBusy && !langBusy) fitDeck(); // a short quote's size follows the window
      if (!$('menu').hidden) updateMenuPreview(); // the description's place depends on the breakpoint
      if (state.mode === 'notes' && !modeBusy && !langBusy) {
        lockLines(track.querySelector('.slide[data-pos="0"] .quote'));
        renderNotesQuote();
      }
      layoutNotes();
    };
    relock();
    clearTimeout(relayoutTimer);
    relayoutTimer = setTimeout(relock, 200);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutNotes);
  // A face that arrives late (the next quote's, fetched as it is first shown) can change how
  // many lines a short quote takes.
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (!state.animating && !modeBusy && !langBusy && !app.classList.contains('is-typing')) fitDeck(); });
  document.addEventListener('visibilitychange', layoutNotes); // a hidden tab gets no resize events
  // The pinned quote can change height without a window resize (fluid type, fonts, language toggle).
  if (typeof ResizeObserver === 'function') new ResizeObserver(layoutNotes).observe($('nQuoteWrap'));

  /* ---------- Quote faces ---------- */

  // A local preview has no fonts Worker: the same faces, from the project's own folder.
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    const local = document.createElement('style');
    local.textContent = FONT_FILES.map((key) => `@font-face { font-family: '${FONT_BY_KEY[key].name}'; src: url('/workers/fonts/files/${key}.woff2') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; }`).join('\n');
    document.head.appendChild(local);
  }

  /* ---------- Boot ---------- */

  // The faces' tuned settings (data/faces.json, saved from the library's Fonts tab) laid over
  // css/fonts.css: per face its leading, its tracking (%) and its size against the tier's at
  // each length. The same function is in js/admin.js: change both.
  function facesCSS(table) {
    const num = (v) => typeof v === 'number' && Number.isFinite(v);
    return Object.entries(table || {}).map(([key, f]) => {
      const s = f && f.scale;
      if (!/^[a-z]+$/.test(key) || !s || ![s.l, s.m, s.s, f.leading, f.tracking].every(num)) return '';
      const at = `[data-font="${key}"]`;
      return `${at} { --qf-leading: ${f.leading}; --qf-tracking: ${f.tracking / 100}em; }\n`
        + `${at}[data-tier="xl"] { --qf-scale: ${num(s.xl) ? s.xl : Math.round(s.l * 0.85 * 1e4) / 1e4};${num(f.leadingXL) ? ` --qf-leading: ${f.leadingXL};` : ''} }\n` // XShort: its own size and leading once tuned, else 0.85 × the face's Short and the face's leading
        + `${at}[data-tier="l"] { --qf-scale: ${s.l}; }\n${at}[data-tier="m"] { --qf-scale: ${s.m}; }\n`
        + `${at}[data-tier="s"], ${at}[data-tier="xs"] { --qf-scale: ${s.s}; }`;
    }).join('\n');
  }
  // Read before the first quote is drawn (a short quote's size depends on its lines). A
  // missing or broken file changes nothing: fonts.css stands.
  const facesReady = fetch(FACES_URL, { cache: 'no-cache' }) /* always checked against the server: a save in the library shows on the next load */.then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((table) => {
    const css = facesCSS(table);
    if (!css) return;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
  });

  Promise.all([fetch(DATA_URL, { cache: 'no-cache' }) /* always checked against the server, as the faces: GitHub Pages lets a browser keep it 10 minutes unasked, so a publish showed late; unchanged, the answer is a short 304 */, facesReady])
    .then(([r]) => { if (!r.ok) throw new Error(`quotes.json: ${r.status}`); return r.json(); })
    .then((quotes) => {
      state.all = quotes.filter((q) => q.status === 'live').sort((a, b) => a.id - b.id);
      state.list = deal(state.all); // the deck is dealt at random, the unseen first (deal): no. 1 is not first, and the next is not no. 2
      const live = new Set(state.all.map((q) => String(q.id))); Object.keys(seen()).forEach((id) => { if (!live.has(id)) delete seenIds[id]; }); // (a quote taken down is forgotten)
      // A reload comes back to the quote this tab was on (renderDeck keeps it), and a quote's own
      // address — wordswekeep.org/8 — opens it: 404.html leaves the number in the same place.
      // (Until 2026-10-06 the address was #8.)
      let kept = null;
      try { kept = sessionStorage.getItem('wwk-quote'); } catch (e) {}
      if (LOCAL && /[?&]q=\d+/.test(location.search)) kept = new URLSearchParams(location.search).get('q'); // (localhost: ?q=39 opens that quote, whatever the tab was on — md/checks frames)
      const wanted = parseInt(kept, 10);
      const found = state.list.findIndex((q) => q.id === wanted);
      // A quote marked "Don't show as the first quote" in the library (`notFirst`) is never the
      // one a visitor lands on — unless its own address was opened. The first quote in the deck
      // that may be comes to the front.
      if (found < 0 && state.list.length && state.list[0].notFirst) {
        const ok = state.list.findIndex((q) => !q.notFirst);
        if (ok > 0) { state.list.unshift(state.list.splice(ok, 1)[0]); state.list = spreadFaces(state.list); } // (moved to the front, then the faces spread again round it)
      }
      state.idx = found >= 0 ? found : 0;
      renderDeck();
      if (thoughtFor || notesFor) intoThoughts(); else arrive();
    })
    .catch((err) => {
      console.error(err);
      drawMark(false);
      showChrome();
      track.innerHTML = '<div class="slide" data-pos="0"><div class="q-wrap"><blockquote class="quote" data-tier="m">The words couldn’t be loaded. Please refresh.</blockquote></div></div>';
    });

  /* ---------- Arrival: the quote types itself in, letter by letter ----------
     On every load, coming back from the form, and as the menu closes: the letters appear one
     after another, left to right, top to bottom — a copy of each letter (measured off the
     rendered quote, like the cut-up's scraps) sits exactly on its place and switches on in one
     frame, ARRIVE_STAGGER_MS after the one before (tightened for long quotes so the whole thing
     stays under ARRIVE_MAX_MS, never closer than ARRIVE_MIN_STAGGER_MS). ARRIVE_LETTER_MS > 0
     fades each letter instead. Then the copies are swapped for the real quote. Waits for the
     fonts: the letters are measured off the rendered text. */
  // Typing rhythm. Every gap is ARRIVE_STAGGER_MS give or take ARRIVE_JITTER (a human is never even),
  // plus a breath at a word break and a longer one after punctuation. If the whole quote would
  // take longer than ARRIVE_MAX_MS the gaps are scaled down together, so the rhythm keeps its shape.
  const ARRIVE_LETTER_MS = 0;        // 0 = each letter simply appears; > 0 = fades in over this long
  const ARRIVE_STAGGER_MS = 50;      // base gap between letters
  const ARRIVE_JITTER = 0.4;         // ± this fraction of the gap, at random
  const ARRIVE_SPACE_MS = 40;        // extra before the first letter of a word
  const ARRIVE_COMMA_MS = 120;       // extra after , ; : — and their CJK forms
  const ARRIVE_STOP_MS = 260;        // extra after . ! ? … and a line break
  const ARRIVE_FINAL_MS = 200;       // extra before the closing period (or ! ? … ” ’) of the whole quote
  const ARRIVE_MAX_MS = 2600;        // budget for the letter gaps of the whole quote (the breaths and
                                     // pauses are never compressed — they are what makes it read
                                     // as typing); a long quote types faster, never below…
  const ARRIVE_MIN_GAP_MS = 24;      // …this gap between letters — unless the whole quote would then take longer than…
  const ARRIVE_TOTAL_MS = 4000;      // …this, start to finish: then the letters keep to their budget and the pauses are shortened to fit
  const COMMA_RE = /[,;:—–、；：]/, STOP_RE = /[.!?…。！？]/;
  function typingSchedule(letters) {
    // Letter gaps (jittered) are budgeted; pauses are added on top, unscaled.
    const gaps = [], pauses = [];
    letters.forEach((l, i) => {
      if (i === 0) { gaps.push(0); pauses.push(0); return; }
      const prev = letters[i - 1];
      gaps.push(ARRIVE_STAGGER_MS * (1 + ARRIVE_JITTER * (2 * Math.random() - 1)));
      let pause = l.wordStart ? ARRIVE_SPACE_MS : 0;
      if (STOP_RE.test(prev.text) || l.top - prev.top > 4) pause += ARRIVE_STOP_MS;
      else if (COMMA_RE.test(prev.text)) pause += ARRIVE_COMMA_MS;
      if (i === letters.length - 1 && /[.!?…。！？”’"']/.test(l.text)) pause += ARRIVE_FINAL_MS; // the full stop lands a beat after the last word
      pauses.push(pause);
    });
    const sum = gaps.reduce((a, b) => a + b, 0), rests = pauses.reduce((a, b) => a + b, 0);
    let scale = sum > ARRIVE_MAX_MS ? Math.max(ARRIVE_MIN_GAP_MS / ARRIVE_STAGGER_MS, ARRIVE_MAX_MS / sum) : 1, rest = 1;
    // A long quote is still typed within ARRIVE_TOTAL_MS: the letters take their budget whatever
    // the gap comes to (several to a frame, if need be), and the pauses share what is left —
    // all shortened alike, so the rhythm keeps its shape.
    if (sum * scale + rests > ARRIVE_TOTAL_MS) {
      scale = Math.min(scale, ARRIVE_MAX_MS / sum);
      rest = rests ? Math.min(1, (ARRIVE_TOTAL_MS - sum * scale) / rests) : 1;
    }
    const at = [];
    let t = 0;
    gaps.forEach((g, i) => { t += g * scale + pauses[i] * rest; at.push(t); });
    return at;
  }
  function measureLetters(quoteEl) {
    const letters = [], range = document.createRange();
    letters.words = []; // each word whole: its text and place (the typing swaps a typed word's letters for it)
    measureWords(quoteEl).forEach((w, word) => {
      letters.words.push({ text: w.text, left: w.left, top: w.top });
      for (let i = w.start; i < w.end; i++) {
        range.setStart(w.node, i); range.setEnd(w.node, i + 1);
        const r = inkRect(range);
        if (r) letters.push({ text: w.node.data[i], left: r.left, top: r.top, wordStart: i === w.start, word });
      }
    });
    return letters;
  }
  // Notes and the arrows come in with the fade "Add words" has coming back from the form (css
  // .app.chrome-in: fade-in, --chrome-in). After the typing they wait until the real quote has been
  // drawn, and CHROME_IN_WAIT_MS more: the swap from the typed letters to the real quote is a
  // heavy frame, and a fade begun in or right after it is over by the time it shows — they
  // jumped in (50ms was not enough on a phone).
  const THOUGHT_OPEN_MS = 300; // from the form's "Add thoughts instead": notes are in, then the thoughts box opens this much later
  const CHROME_IN_MS = 600, CHROME_IN_WAIT_MS = 400; // CHROME_IN_MS: css --chrome-in
  let chromeShown = false; // Notes and the arrows have come in once (the player waits for it on a tablet or a phone)
  function showChrome() {
    if (!chromeShown) { chromeShown = true; showPlayer(); }
    if (!app.classList.contains('is-typing')) return;
    app.classList.add('chrome-in');
    app.classList.remove('is-typing');
    setTimeout(() => app.classList.remove('chrome-in'), CHROME_IN_MS + 100);
  }
  let markStill = false;
  const ARRIVE_FONT_WAIT_MS = 3000; // the longest the typing waits for the quote's font
  function arrive() {
    const wrap = currentWrap();
    const still = markStill; // back from the form the logo never left: it is not drawn again
    markStill = false;
    if (!wrap || reduceMotion.matches) { showChrome(); drawMark(false); return; }
    wrap.style.visibility = 'hidden';
    state.animating = true;
    app.classList.add('is-typing'); // Notes and the arrows wait for the last letter, then fade in
    const done = () => {
      state.animating = false;
      // Only once the real quote has actually been drawn (two frames on), and a beat after that.
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(showChrome, CHROME_IN_WAIT_MS)));
      setTimeout(showChrome, CHROME_IN_WAIT_MS + 800); // a hidden tab runs no frames: they still come in
    };
    // The letters are measured off the rendered quote, so its own font must be in first.
    // `fonts.ready` alone is not enough: on a first visit it can resolve before the quote's font
    // has even been asked for, the letters are then measured in the fallback (wider) and drawn
    // in the real font — spaced out until the swap. Ask for the quote's faces by name, and
    // don't wait for them longer than ARRIVE_FONT_WAIT_MS.
    const quoteEl = wrap.querySelector('.quote');
    const face = getComputedStyle(quoteEl);
    const asked = document.fonts && document.fonts.load
      ? document.fonts.load(`${face.fontStyle} ${face.fontWeight} ${face.fontSize} ${face.fontFamily}`, quoteEl.textContent).catch(() => {})
      : Promise.resolve();
    const ready = Promise.race([
      asked.then(() => (document.fonts && document.fonts.ready) || null),
      new Promise((r) => setTimeout(r, ARRIVE_FONT_WAIT_MS)),
    ]);
    ready.then(() => requestAnimationFrame(() => {
      if (currentWrap() !== wrap) { done(); drawMark(false); return; } // the deck was rebuilt meanwhile
      drawMark(!still); // the symbol draws in from the first letter
      fitDeck(); // the face is in now: a short quote that takes three lines goes down a size before it is typed
      const letters = measureLetters(quoteEl);
      const cs = getComputedStyle(quoteEl);
      const layer = document.createElement('div');
      layer.className = 'dada';
      layer.setAttribute('aria-hidden', 'true');
      Object.assign(layer.style, { fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontStyle: cs.fontStyle, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, fontFeatureSettings: cs.fontFeatureSettings });
      app.appendChild(layer);
      const range = document.createRange();
      const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease';
      const at = typingSchedule(letters);
      // A copy laid exactly over its place in the rendered quote (its own ink on the measured ink).
      const place = (text, left, top) => {
        const el = document.createElement('span');
        el.className = 'dada-scrap';
        el.textContent = text;
        el.style.left = `${left}px`; el.style.top = `${top}px`;
        if (ARRIVE_LETTER_MS > 0) el.style.opacity = '0'; else el.style.visibility = 'hidden';
        layer.appendChild(el);
        range.selectNodeContents(el);
        const own = inkRect(range);
        if (own) { el.style.left = `${2 * left - own.left}px`; el.style.top = `${2 * top - own.top}px`; }
        return el;
      };
      const typed = letters.map((l) => place(l.text, l.left, l.top));
      // Letters set one by one have no ligatures and none of the face's letter-to-letter
      // shaping, so a word settles as its last letter lands, not when the whole quote is done:
      // with that letter the word's letters are swapped for the word set whole.
      const whole = new Map(); // a word's last letter → { the word set whole, its letters }
      if (ARRIVE_LETTER_MS === 0) {
        const lettersOf = new Map();
        letters.forEach((l, i) => { if (!lettersOf.has(l.word)) lettersOf.set(l.word, []); lettersOf.get(l.word).push(i); });
        lettersOf.forEach((ids, word) => {
          if (ids.length < 2) return;
          const w = letters.words[word];
          whole.set(ids[ids.length - 1], { el: place(w.text, w.left, w.top), ids });
        });
      }
      letters.forEach((l, i) => {
        const el = typed[i];
        if (ARRIVE_LETTER_MS > 0) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ARRIVE_LETTER_MS, delay: at[i], easing, fill: 'forwards' });
        else setTimeout(() => { // typewriter: visibility, which cannot fade, in one frame
          const w = whole.get(i);
          if (!w) { el.style.visibility = ''; return; }
          w.ids.forEach((k) => { typed[k].style.visibility = 'hidden'; });
          w.el.style.visibility = '';
        }, at[i]);
      });
      const total = (at[at.length - 1] || 0) + ARRIVE_LETTER_MS;
      setTimeout(() => {
        wrap.style.visibility = '';
        layer.remove(); // the copies sit on the letters to a fraction of a pixel; a plain swap keeps the typewriter crisp
        wrap.querySelector('.lang')?.classList.add('is-in'); // the 中 / EN button fades up as the last letter lands
        done();
      }, total + 30);
    }));
  }
  // sessionStorage throws when site data is blocked (strict privacy settings, some in-app browsers).
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
    remove(k) { try { sessionStorage.removeItem(k); } catch (e) {} },
  };
  if (session.get('wwk-home')) { // back from the form: the chrome fades in around the logo
    session.remove('wwk-home');
    markStill = true;
    $('menuBtn').classList.add('is-static'); // the still logo holds the place until the drawn one is ready
    app.classList.add('is-arriving');
    setTimeout(() => app.classList.remove('is-arriving'), CHROME_IN_MS + 100);
  }
  // From the form's "Add thoughts instead" (Bill, 2026-10-11; js/form.js → sameWords): the
  // words they were adding are already here. The form left that quote in wwk-quote; the page
  // opens straight into its notes — no typing in (Bill: they have just typed it themselves) —
  // fading in as the chrome does back from the form, and its thoughts box opens as
  // "Add thoughts +" opens it (the notes gliding to their end).
  // A quote's address with ?notes (wordswekeep.org/23?notes, 404.html → wwk-notes; Bill,
  // 2026-10-18 — the form's "matching or similar words", opened in a new tab) arrives the same way,
  // into its notes, without opening the thoughts box.
  const thoughtFor = session.get('wwk-thought'), notesFor = session.get('wwk-notes');
  session.remove('wwk-thought'); session.remove('wwk-notes');
  function intoThoughts() {
    const q = state.list[state.idx];
    if (!q || String(q.id) !== (thoughtFor || notesFor)) { arrive(); return; } // that quote is no longer on the site: the usual arrival
    markStill = false;
    drawMark(false); // the logo never left
    if (!chromeShown) { chromeShown = true; showPlayer(); } // (in notes: it is there when they close)
    app.classList.remove('is-typing');
    app.classList.add('is-into-thoughts');
    setTimeout(() => app.classList.remove('is-into-thoughts'), CHROME_IN_MS + 100);
    applyMode('notes');
    const open = thoughtFor && $('nBody').querySelector('.n-add-open'); // (none once they have sent a thought on it this visit: the thanks stands there)
    if (open && !open.hidden) setTimeout(() => open.click(), reduceMotion.matches ? 0 : THOUGHT_OPEN_MS);
  }

  /* ---------- A field above the phone's keyboard ----------
     When a field takes focus, and again whenever the phone's visible area changes while it has
     it (the keyboard rising, the page panned), the nearest scroller moves so the field sits in
     view: its bottom KEYBOARD_GAP above the keyboard, its top below the chrome. Every page here
     is absolute boxes with an inner scroller, which iOS does not scroll for a focused field by
     itself (Bill, 2026-10-09: the thoughts box stayed under the keyboard). While the keyboard is
     up the scroller is given the keyboard's height of room at its foot (a spacer, below), or a field at
     the end of the page could never rise above it (Bill's second screenshot, the same day). The
     same in js/app.js, js/form.js and js/admin.js: change all three. */
  // Room at a scroller's foot: a spacer element, its last child (`.kb-room`), never padding on
  // the scroller — Safari on iOS does not count a scroll container's own bottom padding as
  // scrollable space, so the page could not move into it (the simulator, 2026-10-09: a 486px
  // move asked for, none taken; Chrome counts it, which is why the pane always passed).
  const roomEl = (sc, make) => { let el = sc.querySelector(':scope > .kb-room'); if (!el && make) { el = document.createElement('div'); el.className = 'kb-room'; el.setAttribute('aria-hidden', 'true'); sc.appendChild(el); } return el; };
  const roomOf = (sc) => { const el = roomEl(sc); return el ? parseFloat(el.style.height) || 0 : 0; };
  const setRoom = (sc, px) => { const el = roomEl(sc, px > 0); if (el) el.style.height = px > 0 ? `${px}px` : '0px'; };
  const KEYBOARD_GAP = 20, KEYBOARD_TOP = 80, KEYBOARD_MIN = 100; // a visible area shorter than the window by this much = the keyboard is up
  const safeTop = () => { const p = document.createElement('div'); p.style.cssText = 'position:absolute;visibility:hidden;height:var(--safe-t)'; document.body.appendChild(p); const h = p.offsetHeight; p.remove(); return h; }; // the status bar's height from the home screen (tokens.css --safe-t; 0 in a browser): the chrome sits that much lower
  const scrollerOf = (el) => { for (el = el.parentElement; el && el !== document.body; el = el.parentElement) { if (/auto|scroll/.test(getComputedStyle(el).overflowY)) return el; } return null; };
  let keyboardRoom = null; // the scroller given room, while the keyboard is up
  const keyboardHeight = () => { const vv = window.visualViewport; const h = vv ? window.innerHeight - vv.height : 0; return h >= KEYBOARD_MIN ? h : 0; };
  // `below`: room to keep in view under the field as well (what will unfold under it).
  function keepAboveKeyboard(field, below = 0) {
    const sc = scrollerOf(field);
    if (!sc) { field.scrollIntoView({ block: 'nearest' }); return; } // nothing of ours scrolls here: the browser pans its visible area instead
    // A field tapped by hand (not focused by the script) has iOS reveal its caret by panning the
    // whole page — the window, not the scroller — so the chrome slides off the top and the field
    // still ends behind the keyboard (the simulator, 2026-10-09: the second open). That pan is
    // undone first; the scroller then does the work, as always.
    const vv0 = window.visualViewport;
    if (window.scrollY > 0 || (vv0 && vv0.pageTop > 0)) { kbDebug(`unpan ${Math.round(window.scrollY)}/${vv0 ? Math.round(vv0.pageTop) : '-'}`); window.scrollTo(0, 0); }
    const kb = keyboardHeight();
    if (keyboardRoom && keyboardRoom !== sc) { setRoom(keyboardRoom, 0); keyboardRoom = null; }
    if (kb) { setRoom(sc, kb + (sc === notes ? laterRoom : 0)); keyboardRoom = sc; } else if (keyboardRoom) { setRoom(keyboardRoom, 0); keyboardRoom = null; }
    const vv = window.visualViewport, top = (vv ? vv.offsetTop : 0) + KEYBOARD_TOP + safeTop(), bottom = (vv ? vv.offsetTop + vv.height : window.innerHeight) - KEYBOARD_GAP;
    const r = field.getBoundingClientRect();
    let by = 0;
    if (r.bottom + below > bottom) by = r.bottom + below - bottom;
    if (r.top - by < top) by = r.top - top; // too tall for the room: its top wins
    kbDebug(`kb ${kb} vv ${vv ? `${Math.round(vv.height)}@${Math.round(vv.offsetTop)}` : '-'} win ${window.innerHeight} field ${Math.round(r.top)}–${Math.round(r.bottom)} by ${Math.round(by)} st ${Math.round(sc.scrollTop)} room ${roomOf(sc)}`);
    if (Math.abs(by) <= 1) return;
    // With the keyboard up the move is instant: iOS moves the page itself as its keyboard rises
    // and on keystrokes (it reveals the caret's line, no more), and an eased move of ours was
    // overtaken by it and lost (Bill's recordings, 2026-10-09: the box behind the keyboard, the
    // page thrown to its top). Set at once, as often as iOS moves it, ours stands. Without a
    // keyboard (desktop), the ease.
    if (kb) { sc.scrollTop += by; kbDebug(`→ st ${Math.round(sc.scrollTop)} of ${sc.scrollHeight - sc.clientHeight}`); } else glideBy(sc, by);
  }
  // `?kb` in the address: the rule's numbers at the top of the window, to read off a phone.
  const kbDebugOn = /[?&]kb\b/.test(location.search);
  let kbDebugEl = null;
  function kbDebug(line) {
    if (!kbDebugOn) return;
    if (!kbDebugEl) { kbDebugEl = document.createElement('pre'); kbDebugEl.style.cssText = 'position:absolute;left:0;top:0;z-index:99;margin:0;padding:4px 8px;font:11px/1.3 monospace;color:#fff;background:rgba(0,0,0,.7);white-space:pre-wrap;pointer-events:none'; document.body.appendChild(kbDebugEl); }
    kbDebugEl.style.top = `${window.scrollY + (window.visualViewport ? window.visualViewport.offsetTop : 0)}px`; // stays in the visible area when iOS pans the page
    kbDebugEl.textContent = `${new Date().toISOString().slice(14, 23)} ${line}\n${kbDebugEl.textContent}`.split('\n').slice(0, 6).join('\n');
  }
  // A scroller moves by `by` on the site's curve over `ms` (the thoughts box's fold: FOLD_MS, so
  // the page and the box move as one — Bill's recordings, 2026-10-09: a jump first, then the
  // wheel's longer exponential glide, which fought the fold and read as lag); any other scroller,
  // the browser's smooth scroll. `then` runs once it is there. A wheel or touch meanwhile ends it.
  function glideBy(sc, by, then, ms = FOLD_MS) {
    if (sc === notes && !reduceMotion.matches) easeScrollBy(notes, by, ms, then);
    else {
      sc.scrollTo({ top: sc.scrollTop + by, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      if (then) setTimeout(then, reduceMotion.matches ? 0 : 450);
    }
  }
  let easeRun = null; // the one timed scroll under way: a new one takes over from where the page is now
  function easeScrollBy(sc, by, ms, then) {
    const curve = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim();
    const from = sc.scrollTop, t0 = performance.now();
    const run = {};
    easeRun = run;
    const step = (now) => {
      if (easeRun !== run) return; // taken over, or ended by a wheel or a touch (below)
      const p = Math.min(1, (now - t0) / ms);
      sc.scrollTop = from + by * easeProgressAt(p, curve); // (clamped by the browser while the box is still growing: it keeps step with the fold; a nudge from iOS as its keyboard rises is overridden, not given way to — Bill's recording, 2026-10-09)
      if (p < 1) requestAnimationFrame(step); else { easeRun = null; if (then) then(); }
    };
    requestAnimationFrame(step);
  }
  ['wheel', 'touchstart'].forEach((t) => notes.addEventListener(t, () => { easeRun = null; }, { passive: true })); // the visitor takes over
  // Takes the room at a scroller's foot away without a jump: first the page glides back by what
  // it would lose, then the room goes. (Taking it away at once dropped everything above by that
  // much: the box folding shut, the keyboard going — Bill's recording, 2026-10-09.)
  // `going`: content still in the page that is about to fold away (the box), counted as gone.
  function releaseRoom(sc, going = 0) {
    const pad = roomOf(sc); if (!pad) return;
    const lose = Math.max(0, sc.scrollTop - (sc.scrollHeight - pad - going - sc.clientHeight));
    const done = () => { if (roomOf(sc) === pad) setRoom(sc, 0); }; // unless something else has set new room since
    if (lose <= 1) { done(); return; }
    glideBy(sc, -lose, done);
  }
  let keyboardTimer = 0;
  const keyboardSettle = () => { // whatever has focus now (not an event's target: a window without focus fires no focus events)
    const f = document.activeElement;
    if (f && f.matches && f.matches('input, textarea')) keepAboveKeyboard(f, f.classList.contains('n-add-text') ? laterRoom : 0); // the thoughts box: with the room held under it for the fields that unfold there
    else if (keyboardRoom) { const sc = keyboardRoom; keyboardRoom = null; if (sc === notes) laterRoom = 0; releaseRoom(sc); } // the keyboard went with the focus: the room goes too, with a glide
  };
  const keyboardSoon = () => { clearTimeout(keyboardTimer); keyboardTimer = setTimeout(keyboardSettle, 350); }; // once the keyboard has risen (iOS: ~300ms) and a fold has opened
  document.addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches('input, textarea')) keyboardSoon(); });
  document.addEventListener('input', (e) => { if (e.target.matches && e.target.matches('input, textarea')) keyboardSettle(); }); // and as one types: the field is brought back if it slipped behind the keyboard (Bill, 2026-10-09: it did, once the keyboard had been put away and brought back)
  document.addEventListener('focusout', keyboardSoon);
  if (window.visualViewport) ['resize', 'scroll'].forEach((t) => window.visualViewport.addEventListener(t, () => { kbDebug(`vv ${t}`); keyboardSettle(); }));

  /* ---------- Box buttons (the thoughts box's "Add thoughts"): pressed (Bill, 2026-10-15; css: form.css → .btn.is-pressed) ----------
     The public pages only (not the library). Held down, a box button's box shrinks a little and its
     words stay their size; let go, it comes back — but never before the way in (--press-down) is over, so a quick tap shows the whole dip. */
  document.documentElement.classList.add('btn-press'); // (the box drawn behind the words: css → .btn-press)
  const PRESS_IN_MS = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--press-down')) || 100;
  const pressBtn = (b) => { if (!b || b.disabled) return; b._pressedAt = performance.now(); b.classList.add('is-pressed'); };
  const releaseBtns = () => document.querySelectorAll('.btn.is-pressed').forEach((b) => {
    setTimeout(() => b.classList.remove('is-pressed'), Math.max(0, PRESS_IN_MS - (performance.now() - b._pressedAt)));
  });
  document.addEventListener('pointerdown', (e) => { if (e.button === 0 && e.target.closest) pressBtn(e.target.closest('.btn')); }, true);
  ['pointerup', 'pointercancel'].forEach((t) => window.addEventListener(t, releaseBtns, true));
  window.addEventListener('blur', (e) => { if (e.target === window) releaseBtns(); }); // the window losing focus mid-press (not a field's blur)
  document.addEventListener('keydown', (e) => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.btn')) pressBtn(e.target); }, true);
  document.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') releaseBtns(); }, true);

  /* ---------- Links ---------- */
  // Links are buttons with a data-href, not <a href>: a browser shows an <a>'s address in a
  // strip at the foot of the window whenever the pointer is over it. This is what a click on
  // one does (unless its own handler has dealt with it): go there; in a new tab with ⌘ / Ctrl,
  // a middle click, or for a link out of the site (data-out).
  const follow = (el, e) => {
    const href = el.dataset.href;
    if (el.hasAttribute('data-out') || e.metaKey || e.ctrlKey || e.button === 1) window.open(href, '_blank', 'noopener');
    else location.href = href;
  };
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-href]'); if (el && !e.defaultPrevented) follow(el, e); });
  document.addEventListener('auxclick', (e) => { const el = e.target.closest('[data-href]'); if (el && e.button === 1) follow(el, e); });
  document.addEventListener('keydown', (e) => { // a span with role="link" (the notes' source) answers Enter like a link
    if (e.key === 'Enter' && e.target.matches && e.target.matches('span[data-href]')) follow(e.target, e);
    if (e.key === 'Enter' && e.target.matches && e.target.matches('span[data-related]')) toRelated(Number(e.target.dataset.related));
  });

  /* ---------- Add words: hand over to the form ---------- */
  const LEAVE_MS = 100;
  // From the open menu (Bill, 2026-10-18: it was a jump): there is no logo at the top left to carry
  // over (it drew itself out as the menu opened), so everything fades, the menu with it, over
  // LEAVE_MENU_MS before the form opens, and the form fades its logo in with the rest
  // (wwk-arrive = 'menu', js/form.js).
  const LEAVE_MENU_MS = 300;
  const NOTES_CUT_S = 0.05; // the music, cut as notes open with their sound (Bill, 2026-10-15): short enough to be a cut, long enough not to click
  const ADD_SOUND_MS = 400; // the "add" sound's length: the page stays for it (it only plays with the music on, whose fade is longer still)
  const LEAVE_MUSIC_S = 0.6; // playing music fades out over this, and the page waits for it: a new page stops the old one's sound (Bill, 2026-10-13)
  // The page's "Add words", and on a phone the menu's (its list's last row).
  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('#addBtn, #menuAdd');
    if (!btn) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab: `follow` opens it
    e.preventDefault();
    const href = btn.dataset.href;
    const fromMenu = !$('menu').hidden;
    session.set('wwk-arrive', fromMenu ? 'menu' : '1');
    app.classList.toggle('is-leaving-menu', fromMenu);
    app.classList.add('is-leaving');
    const playing = !!music && music.state().playing;
    if (playing) music.stop(LEAVE_MUSIC_S);
    musicLeaving = true; musicSync();
    const sounding = sfx('add'); // its sound (Bill, 2026-11-22), 0.37s: the page waits for it too, as for the music
    setTimeout(() => { location.href = href; }, Math.max(playing ? LEAVE_MUSIC_S * 1000 : 0, sounding ? ADD_SOUND_MS : 0, reduceMotion.matches ? 0 : fromMenu ? LEAVE_MENU_MS : LEAVE_MS));
  }, true); // (capturing: before `follow`, which would go at once)
  window.addEventListener('pageshow', () => app.classList.remove('is-leaving', 'is-leaving-menu')); // back button (bfcache)

  /* ---------- Music (Figma 555:563; js/music.js plays it) ----------
     Each category's own loop, on the main page and under the menu, never in notes. Whatever
     starts or stops it — the player, notes, a new category, the tab hidden — it fades over 3
     seconds (music.js), never sudden. On desktop it starts on landing: a browser lets sound start
     only after a first click or key, so that is when it fades in (the player shows play until
     then). A tablet or a phone waits for the player. The choice is kept (localStorage wwk-music:
     on / off); a kept "off" stops desktop starting it. */
  const music = window.Music;
  const player = $('player');
  const MARQUEE_PX_S = 20;      // the playing name's speed, px a second
  const MARQUEE_SWAP_MS = 300;  // paused: the rolling name fades out, then in again at its start, each this long
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  // Desktop: a mouse and a wide window — never an iPad, even with a trackpad and in landscape (it
  // calls itself a Mac; its touch points give it away). Tablets and phones never start by themselves.
  const iPad = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  const musicDesktop = mqHoverDesktop.matches && !iPad;
  let musicWanted = !!music && musicDesktop && store.get('wwk-music') !== 'off';
  let musicUnlocked = false;    // a click or key has let sound start
  let musicMode = 'main';       // where the page is going (setMode tells this before it gets there)
  let musicLeaving = false;     // "Add words": the page is going
  function musicSync(mode) {
    if (!music) return;
    if (mode) musicMode = mode;
    if (musicWanted && musicUnlocked && musicMode === 'main' && !document.hidden && !musicLeaving) music.play(state.filter);
    else { music.stop(); music.trackName(state.filter).then(setPlayerName, () => {}); } // (playing, music.js names the track it picked)
    // In notes with the player on, a desktop keeps the audio awake (silent), so the sounds there —
    // an annotation, notes closing — start at the click; woken for them, the closing sound came a
    // second late on Bill's Mac (2026-11-22). A tablet or phone lets it sleep as before (its
    // audio session is shared with the notes' Spotify / YouTube players).
    music.hold(musicDesktop && musicWanted && musicUnlocked && musicMode === 'notes' && !document.hidden && scanLevel < 1);
    drawPlayer();
  }
  const playerOn = () => musicWanted && musicUnlocked;
  // The small sounds (Bill, 2026-11-22; js/music.js → EFFECTS): an annotation opening, notes
  // closing, and in the menu a row pointed at, the symbol's redraw and the choice. Like the
  // notes sound: only with the music on, and not for a browser that cannot keep up (watchScan).
  function sfx(name) { return !!(music && playerOn() && scanLevel < 1 && music.effect(name)); }
  function drawPlayer() {
    const on = playerOn();
    player.classList.toggle('is-on', on);
    player.setAttribute('aria-pressed', String(on));
    player.setAttribute('aria-label', on ? 'Pause background music' : 'Play background music'); // ("Play music" is the notes' Spotify / Apple Music thumbnail)
    marquee(on && !reduceMotion.matches);
  }
  // The name rolls round while the music plays: two copies side by side, moved left by one
  // copy's width, over and over. Paused, it fades out still rolling and fades back in still, at
  // its start.
  let roll = null;
  const rollEl = () => player.querySelector('.player-roll');
  function marquee(go) {
    const el = rollEl(), w = el.firstElementChild.offsetWidth; // one name and its gap
    if (go) {
      if (roll || !w) return;
      el.getAnimations().forEach((a) => a.cancel());
      roll = el.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-w}px)` }], { duration: (w / MARQUEE_PX_S) * 1000, iterations: Infinity });
    } else if (roll) {
      const going = roll; roll = null;
      const easing = easeCurve();
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MARQUEE_SWAP_MS, easing, fill: 'forwards' }).finished.then(() => {
        if (roll) return; // playing again meanwhile
        going.cancel();
        el.getAnimations().forEach((a) => a.cancel());
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MARQUEE_SWAP_MS, easing });
      }, () => {});
    }
  }
  // The player fades in once music.json is in. On a tablet or a phone it waits for the quote to
  // type in and starts with Notes and the arrows, but slowly, over PLAYER_SLOW_IN_MS (Bill,
  // 2026-10-14) — on landing and back from the form. Desktop: as soon as it can, over CHROME_IN_MS.
  const PLAYER_SLOW_IN_MS = 4000;
  let playerReady = false;
  function showPlayer() {
    if (!music || !playerReady || !player.hidden) return;
    const last = !musicDesktop;
    if (last && !chromeShown) return; // showChrome calls again
    player.hidden = false;
    player.animate([{ opacity: 0 }, { opacity: 1 }], { duration: last && !reduceMotion.matches ? PLAYER_SLOW_IN_MS : CHROME_IN_MS, easing: easeCurve() });
    drawPlayer();
  }
  function setPlayerName(name) {
    const el = rollEl();
    if (!name || el.firstElementChild.textContent === name) return;
    [...el.children].forEach((s) => { s.textContent = name; });
    if (roll) { roll.cancel(); roll = null; drawPlayer(); }
  }
  if (music) {
    music.on((s) => { if (s.name) setPlayerName(s.name); });
    music.trackName(state.filter).then((name) => {
      setPlayerName(name);
      playerReady = true;
      showPlayer();
    }, () => {}); // no music.json: no player
    player.addEventListener('click', () => {
      musicUnlocked = true;
      music.unlock();
      musicWanted = !player.classList.contains('is-on');
      store.set('wwk-music', musicWanted ? 'on' : 'off');
      musicSync();
    });
    // The first click or key anywhere lets sound start (the player's own click does it above);
    // after that, a click brings back a context the phone stopped (another app's sound, a call).
    const firstGesture = (e) => {
      if (e.target.closest && e.target.closest('#player')) return;
      if (!musicUnlocked && musicWanted) { musicUnlocked = true; music.unlock(); setTimeout(() => musicSync(), 0); return; }
      if (playerOn() && musicMode === 'main' && !document.hidden && !music.unlocked()) music.unlock(); // (not in notes: the music is meant to be asleep there)
    };
    ['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, firstGesture, true));
    // In notes the audio is asleep: the press on the Notes button wakes it, so the closing sound,
    // at the click a moment later, starts on audio already awake (Bill, 2026-11-22: it came late).
    $('notesBtn').addEventListener('pointerdown', () => { if (playerOn() && state.mode === 'notes' && scanLevel < 1) music.warm(); });
    // Desktop tries at once: a browser that lets this site play sound (Chrome, for a site often
    // listened to; Safari set to "Allow All Auto-Play") fades it in on landing. One that does not
    // keeps the audio held, and the first click or key starts it, above.
    if (musicWanted) {
      music.unlock();
      setTimeout(() => { if (!musicUnlocked && music.unlocked()) { musicUnlocked = true; musicSync(); } }, 300);
    }
    document.addEventListener('visibilitychange', () => musicSync());
    window.addEventListener('pageshow', (e) => { if (e.persisted) { musicLeaving = false; musicSync(); } });
  }
})();
