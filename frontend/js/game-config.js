// ============================================
// BubbleShop — Game Configuration Registry
// ============================================
// ไฟล์กลางที่ทุกหน้า (shop + admin) ใช้ร่วมกัน
// กำหนด theme, labels, features ของแต่ละเกม
//
// ข้อมูลจริงอยู่ใน Firestore collection `games/{slug}` (owner แก้ได้คนเดียว)
// BUILTIN_GAMES ด้านล่างใช้เป็น:
//   1) ค่าตั้งต้นตอน seed ลง Firestore ครั้งแรก
//   2) ค่าสำรองตอนโหลดจาก Firestore ไม่ได้ ร้านเดิมจะได้ไม่พัง

const GAME_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,30}$/;
const GAME_TYPES = ['item', 'account'];
const GAME_STATUSES = ['draft', 'open', 'closed'];
const GAME_CACHE_KEY = 'bubbleshop.games.v1';
const GAME_WINDOW_NAME_PREFIX = 'bubbleshop.games.v1:'; // สำรองเมื่อ sessionStorage ใช้ไม่ได้ (เช่น in-app browser บางตัว)

// theme รับเฉพาะตัวแปรที่แม่แบบใช้จริง และค่าต้องเป็นสี (#rrggbb) หรือ "r, g, b"
const THEME_KEYS = ['--bg-darkest', '--bg-dark', '--bg-medium', '--primary', '--primary-light', '--primary-light-rgb', '--accent', '--accent-rgb'];
const THEME_HEX_PATTERN = /^#[0-9a-f]{6}$/i;
const THEME_RGB_PATTERN = /^\d{1,3},\s*\d{1,3},\s*\d{1,3}$/;

const BUILTIN_GAMES = {
  talesrunner: {
    id: 'talesrunner',
    name: 'TalesRunner',
    shortName: 'TR',
    status: 'open',
    order: 0,
    type: 'item',              // สินค้าแบบ stock
    shopTitle: 'BubbleShop — TalesRunner',
    headerTitle: 'TalesRunner Shop',
    favicon: '',               // TODO: add game favicon
    theme: {
      '--bg-darkest': '#1a0533',
      '--bg-dark': '#2d1b69',
      '--bg-medium': '#4a1a6b',
      '--primary': '#6b2fa0',
      '--primary-light': '#9b4dca',
      '--primary-light-rgb': '155, 77, 202',
      '--accent': '#ff69b4',
      '--accent-rgb': '255, 105, 180'
    },
    features: {
      cart: true,               // มีตะกร้า
      multiQty: true,           // สั่งหลายชิ้น
      categories: true,         // มีหมวดหมู่
      promoPrice: true,         // มีราคาโปร
      bundles: true,            // มี bundle
      coupon: true,             // มีคูปอง
      slipUpload: true,         // แนบสลิป
      characterName: true,      // ถามชื่อตัวละคร
      reservation: true         // ระบบจอง
    },
    orderFields: {
      facebook: { label: 'ชื่อ Facebook', required: true },
      characterName: { label: 'ชื่อตัวละคร', required: true }
    }
  },

  nte: {
    id: 'nte',
    name: 'NTE: Neverness to Everness',
    shortName: 'NTE',
    subtitle: 'Neverness to Everness Accounts',
    status: 'open',
    order: 1,
    type: 'account',            // ขายไอดีเกม (unique listing)
    shopTitle: 'BubbleShop — NTE',
    headerTitle: 'NTE Shop',
    favicon: '',
    theme: {
      '--bg-darkest': '#080911',
      '--bg-dark': '#0c0e1e',
      '--bg-medium': '#10132a',
      '--primary': '#1a1d3a',
      '--primary-light': '#54e7ff',
      '--primary-light-rgb': '84, 231, 255',
      '--accent': '#ff5fb7',
      '--accent-rgb': '255, 95, 183'
    },
    features: {
      cart: false,              // ไม่มีตะกร้า — ซื้อทีละ 1
      multiQty: false,          // สั่งทีละ 1 ไอดี
      categories: false,        // ไม่มีหมวดหมู่
      promoPrice: false,        // ไม่มีราคาโปร
      bundles: false,           // ไม่มี bundle
      coupon: false,            // ไม่มีคูปอง (เผื่อเพิ่มทีหลัง)
      slipUpload: true,         // แนบสลิป
      characterName: false,     // ไม่ต้อง — เป็นการซื้อไอดี
      reservation: false        // ไม่มีระบบจอง
    },
    orderFields: {
      facebook: { label: 'ชื่อ Facebook / Line ID', required: true }
    },
    // NTE-specific listing fields
    listingFields: {
      diamonds: { label: 'เพชรเหลือ', type: 'number' },
      rateUpPulls: { label: 'ตู้เรท (กิจ)', type: 'number' },
      normalPulls: { label: 'ตู้ธรรมดา', type: 'number' },
      storyChapter: { label: 'เนื้อเรื่องถึงด่าน', type: 'text' },
      images: { label: 'รูปภาพ', type: 'images' },
      note: { label: 'หมายเหตุ', type: 'textarea' }
    }
  }
};

// ค่าเริ่มต้นตามรูปแบบร้าน — ร้านใหม่ที่ไม่ได้ระบุ features เองจะได้ค่าตาม type
const GAME_TYPE_DEFAULTS = {
  item: {
    features: {
      cart: true, multiQty: true, categories: true, promoPrice: true, bundles: true,
      coupon: true, slipUpload: true, characterName: true, reservation: true
    },
    orderFields: {
      facebook: { label: 'ชื่อ Facebook', required: true },
      characterName: { label: 'ชื่อตัวละคร', required: true }
    }
  },
  account: {
    features: {
      cart: false, multiQty: false, categories: false, promoPrice: false, bundles: false,
      coupon: false, slipUpload: true, characterName: false, reservation: false
    },
    orderFields: {
      facebook: { label: 'ชื่อ Facebook / Line ID', required: true }
    }
  }
};

// ============ REGISTRY (in-memory) ============

let gameRegistry = Object.assign({}, BUILTIN_GAMES);

/**
 * ประกอบ config เกมจากข้อมูลใน Firestore + ค่าตั้งต้น
 * คืน null ถ้าข้อมูลไม่ถูกต้อง (slug / type / status ผิดรูป) — ไม่ให้ข้อมูลเสียทำหน้าร้านพัง
 */
function sanitizeTheme(theme) {
  const clean = {};
  if (!theme || typeof theme !== 'object') return clean;
  for (const key of THEME_KEYS) {
    const val = theme[key];
    if (typeof val !== 'string') continue;
    const ok = key.endsWith('-rgb') ? THEME_RGB_PATTERN.test(val) : THEME_HEX_PATTERN.test(val);
    if (ok) clean[key] = val;
  }
  return clean;
}

function normalizeGameConfig(slug, raw) {
  if (!GAME_SLUG_PATTERN.test(slug) || !raw || typeof raw !== 'object') return null;
  const builtin = BUILTIN_GAMES[slug] || {};
  const type = GAME_TYPES.includes(raw.type) ? raw.type : builtin.type;
  if (!type) return null;
  const status = GAME_STATUSES.includes(raw.status) ? raw.status : (builtin.status || 'draft');
  const typeDefaults = GAME_TYPE_DEFAULTS[type];
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : (builtin.name || slug);
  return {
    ...builtin,
    ...raw,
    id: slug,
    type,
    status,
    name,
    shortName: raw.shortName || builtin.shortName || name,
    shopTitle: raw.shopTitle || builtin.shopTitle || ('BubbleShop — ' + name),
    headerTitle: raw.headerTitle || builtin.headerTitle || (name + ' Shop'),
    order: Number.isFinite(raw.order) ? raw.order : (builtin.order ?? 99),
    theme: { ...(builtin.theme || BUILTIN_GAMES[type === 'account' ? 'nte' : 'talesrunner'].theme), ...sanitizeTheme(raw.theme) },
    features: { ...typeDefaults.features, ...(builtin.features || {}), ...(raw.features || {}) },
    orderFields: raw.orderFields || builtin.orderFields || typeDefaults.orderFields
  };
}

/** แทนที่ registry ทั้งชุด (เก็บ built-in ไว้เสมอ กันกรณี Firestore ยังไม่ถูก seed) */
function setGameRegistry(rawBySlug) {
  const next = Object.assign({}, BUILTIN_GAMES);
  for (const [slug, raw] of Object.entries(rawBySlug || {})) {
    const cfg = normalizeGameConfig(slug, raw);
    if (cfg) next[slug] = cfg;
  }
  gameRegistry = next;
}

function readGameCache() {
  try {
    const raw = sessionStorage.getItem(GAME_CACHE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* sessionStorage ถูกปิด → ลอง window.name */ }
  try {
    if (typeof window.name === 'string' && window.name.startsWith(GAME_WINDOW_NAME_PREFIX)) {
      return JSON.parse(window.name.slice(GAME_WINDOW_NAME_PREFIX.length));
    }
  } catch (e) { /* ข้อมูลเสีย — ใช้ค่าตั้งต้น */ }
  return null;
}

function writeGameCache(rawBySlug) {
  const json = JSON.stringify(rawBySlug);
  try {
    sessionStorage.setItem(GAME_CACHE_KEY, json);
    return;
  } catch (e) { /* storage เต็ม/ถูกปิด → ใช้ window.name (อยู่ต่อข้ามหน้าในแท็บเดียวกัน) */ }
  try { window.name = GAME_WINDOW_NAME_PREFIX + json; } catch (e) { /* ignore */ }
}

/** ล้าง cache (ใช้หลัง owner แก้ข้อมูลร้าน) */
function clearGameCache() {
  try { sessionStorage.removeItem(GAME_CACHE_KEY); } catch (e) { /* ignore */ }
  try { if (String(window.name).startsWith(GAME_WINDOW_NAME_PREFIX)) window.name = ''; } catch (e) { /* ignore */ }
}

// ใช้ cache ทันทีตอนโหลดสคริปต์ หน้าร้านจะได้ theme ถูกตั้งแต่เฟรมแรก
setGameRegistry(readGameCache());

let _gameRegistryPromise = null;

/**
 * โหลดข้อมูลเกมจาก Firestore (ครั้งเดียวต่อหน้า) แล้วยิง event `gameregistry:updated`
 * โหลดไม่ได้ → ใช้ cache/ค่าตั้งต้นต่อไปเงียบๆ (log ไว้ใน console)
 * @param {{ force?: boolean }} [opts] force = โหลดใหม่แม้เคยโหลดแล้ว
 */
function loadGameRegistry(opts = {}) {
  if (_gameRegistryPromise && !opts.force) return _gameRegistryPromise;
  if (typeof db === 'undefined' || !db) return Promise.resolve(gameRegistry);
  _gameRegistryPromise = db.collection('games').get()
    .then(snap => {
      const rawBySlug = {};
      snap.docs.forEach(doc => { rawBySlug[doc.id] = doc.data(); });
      setGameRegistry(rawBySlug);
      writeGameCache(rawBySlug);
      document.dispatchEvent(new CustomEvent('gameregistry:updated', { detail: { games: getAllGames({ includeHidden: true }) } }));
      return gameRegistry;
    })
    .catch(err => {
      console.warn('[games] โหลดข้อมูลเกมจาก Firestore ไม่ได้ ใช้ค่าสำรอง:', err.message);
      _gameRegistryPromise = null; // ให้ลองใหม่ได้รอบหน้า
      return gameRegistry;
    });
  return _gameRegistryPromise;
}

// ============ PUBLIC API ============

/**
 * ดึง config ของเกม
 * @param {string} gameId
 * @returns {object} game config (fallback to talesrunner)
 */
function getGameConfig(gameId) {
  return gameRegistry[gameId] || gameRegistry.talesrunner;
}

/** มีเกมนี้ใน registry ไหม (รวม draft/closed) */
function hasGame(gameId) {
  return Object.prototype.hasOwnProperty.call(gameRegistry, gameId);
}

/**
 * ตรวจหาว่าหน้าเว็บนี้เป็นเกมอะไร ตามลำดับ:
 *   1) ?g=<slug> (หน้ากลาง shop.html ส่งต่อมา)
 *   2) ส่วนแรกของ URL path (/nte/, /talesrunner/, /<slug>)
 *   3) data-game attribute บน <body> (ค่าตั้งต้นของแม่แบบ)
 *   4) default → talesrunner
 */
function detectCurrentGame() {
  // ?g=<slug> มาจากหน้ากลาง (shop.html) ที่ส่งต่อมายังแม่แบบ
  const fromParam = (new URLSearchParams(window.location.search).get('g') || '').toLowerCase();
  if (GAME_SLUG_PATTERN.test(fromParam) && hasGame(fromParam)) return fromParam;

  // URL มาก่อน: แม่แบบเดียวกันถูกเสิร์ฟให้หลายเกม (/<slug>) ส่วน data-game ในไฟล์คือค่าตั้งต้นของแม่แบบ
  const firstSegment = window.location.pathname.toLowerCase().split('/').filter(Boolean)[0] || '';
  if (hasGame(firstSegment)) return firstSegment;

  const bodyGame = document.body.getAttribute('data-game');
  if (bodyGame && hasGame(bodyGame)) return bodyGame;

  return 'talesrunner';
}

/**
 * Apply theme CSS variables สำหรับเกมที่ระบุ
 * ใช้ได้ทั้ง shop frontend และ admin
 */
function applyGameTheme(gameId) {
  const config = getGameConfig(gameId);
  const root = document.documentElement;
  for (const [prop, val] of Object.entries(config.theme || {})) {
    if (typeof prop === 'string' && prop.startsWith('--') && typeof val === 'string') {
      root.style.setProperty(prop, val);
    }
  }
  document.body.setAttribute('data-game', gameId);
}

/**
 * ดึง list ของเกม เรียงตาม order
 * @param {{ includeHidden?: boolean }} [opts] includeHidden = รวม draft/closed (ใช้ในหน้า admin)
 */
function getAllGames(opts = {}) {
  return Object.values(gameRegistry)
    .filter(g => opts.includeHidden || g.status === 'open')
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

// ============ STOREFRONT ENTRY ============

const PREVIEW_BANNER_ID = 'shopPreviewBanner';

/**
 * เรียกจากแม่แบบหน้าร้านตอนเริ่ม (และหลังโหลด registry ใหม่)
 * - มาจาก ?g=<slug> → เปลี่ยน URL กลับเป็น /<slug> (ลูกค้าเห็นลิงก์สวย แชร์ต่อได้)
 * - ร้านยังไม่เปิด: มี ?preview → แสดงแถบหน้าตัวอย่าง, ไม่มี → ส่งไปหน้าแจ้งของ shop.html
 */
function enterGameShop(gameId, templateType) {
  const params = new URLSearchParams(window.location.search);
  const isPreview = params.has('preview');
  const requested = (params.get('g') || '').toLowerCase();

  // ขอร้าน ?g=X แต่ยังไม่รู้จัก X (โหลดข้อมูลร้านไม่ได้) → ห้ามแสดงร้านอื่นแทน
  if (requested && requested !== gameId) {
    showStoreUnavailable(requested);
    return;
  }
  // ร้านนี้ใช้แม่แบบอื่น → ให้หน้ากลางพาไปแม่แบบที่ถูก
  const cfgType = getGameConfig(gameId).type;
  if (templateType && cfgType && cfgType !== templateType) {
    window.location.replace('/' + gameId + (isPreview ? '?preview=1' : ''));
    return;
  }

  if (params.has('g')) {
    const keep = isPreview ? '?preview=1' : '';
    history.replaceState(null, '', '/' + gameId + keep + window.location.hash);
  }

  const cfg = getGameConfig(gameId);
  if (cfg.status === 'open') {
    const banner = document.getElementById(PREVIEW_BANNER_ID);
    if (banner) banner.remove();
    return;
  }
  if (!isPreview) {
    window.location.replace('/shop.html?gate=' + encodeURIComponent(gameId));
    return;
  }
  if (document.getElementById(PREVIEW_BANNER_ID)) return;
  const banner = document.createElement('div');
  banner.id = PREVIEW_BANNER_ID;
  banner.setAttribute('role', 'status');
  banner.style.cssText = 'position:sticky;top:0;z-index:9999;padding:10px 16px;text-align:center;' +
    'font:700 14px/1.4 system-ui,sans-serif;background:#ffd166;color:#1a1400;';
  banner.textContent = 'หน้าตัวอย่าง — ร้านนี้ยังไม่เปิด ลูกค้ายังสั่งซื้อไม่ได้';
  document.body.prepend(banner);
}

// หน้าบังทั้งจอ เมื่อเปิดร้านที่ขอไม่ได้ (กันลูกค้าสั่งของผิดร้าน)
function showStoreUnavailable(slug) {
  if (document.getElementById('shopUnavailable')) return;
  const overlay = document.createElement('div');
  overlay.id = 'shopUnavailable';
  overlay.setAttribute('role', 'alert');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:24px;' +
    'background:#080911;color:#f7f7ff;font:16px/1.6 system-ui,sans-serif;text-align:center;';
  const box = document.createElement('div');
  const title = document.createElement('h1');
  title.style.cssText = 'margin:0 0 8px;font-size:1.3rem;';
  title.textContent = 'เปิดร้านไม่ได้';
  const body = document.createElement('p');
  body.style.cssText = 'margin:0 0 20px;color:#aaaac0;';
  body.textContent = 'โหลดข้อมูลร้านไม่สำเร็จ ลองเปิดลิงก์ร้านอีกครั้ง';
  const link = document.createElement('a');
  link.href = '/' + (GAME_SLUG_PATTERN.test(slug) ? slug : '');
  link.textContent = 'ลองอีกครั้ง';
  link.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;padding:0 22px;border-radius:13px;' +
    'background:#ff5fb7;color:#0a0a1a;font-weight:700;text-decoration:none;';
  box.append(title, body, link);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
}
