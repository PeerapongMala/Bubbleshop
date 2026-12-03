// ============================================
// BubbleShop — Game Configuration Registry
// ============================================
// ไฟล์กลางที่ทุกหน้า (shop + admin) ใช้ร่วมกัน
// กำหนด theme, labels, features ของแต่ละเกม

const GAME_REGISTRY = {
  talesrunner: {
    id: 'talesrunner',
    name: 'TalesRunner',
    shortName: 'TR',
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

// ============ UTILITY FUNCTIONS ============

/**
 * ดึง config ของเกมจาก registry
 * @param {string} gameId - 'talesrunner' | 'nte'
 * @returns {object} game config (fallback to talesrunner)
 */
function getGameConfig(gameId) {
  return GAME_REGISTRY[gameId] || GAME_REGISTRY.talesrunner;
}

/**
 * ตรวจหาว่าหน้าเว็บนี้เป็นเกมอะไร
 * อ่านจาก: 1) data-game attribute บน <body>
 *           2) URL path (/nte/, /talesrunner/)
 *           3) default → talesrunner
 */
function detectCurrentGame() {
  // 1. data-game attribute
  const bodyGame = document.body.getAttribute('data-game');
  if (bodyGame && GAME_REGISTRY[bodyGame]) return bodyGame;

  // 2. URL path
  const path = window.location.pathname.toLowerCase();
  if (path.includes('/nte')) return 'nte';
  if (path.includes('/talesrunner')) return 'talesrunner';

  // 3. default
  return 'talesrunner';
}

/**
 * Apply theme CSS variables สำหรับเกมที่ระบุ
 * ใช้ได้ทั้ง shop frontend และ admin
 */
function applyGameTheme(gameId) {
  const config = getGameConfig(gameId);
  const root = document.documentElement;
  for (const [prop, val] of Object.entries(config.theme)) {
    root.style.setProperty(prop, val);
  }
  document.body.setAttribute('data-game', gameId);
}

/**
 * ดึง list ของเกมทั้งหมดใน registry
 */
function getAllGames() {
  return Object.values(GAME_REGISTRY);
}

/**
 * ดึง theme map ของทุกเกม (backward-compatible กับ GAME_THEMES เดิม)
 */
const GAME_THEMES = {};
for (const [id, cfg] of Object.entries(GAME_REGISTRY)) {
  GAME_THEMES[id] = cfg.theme;
}
