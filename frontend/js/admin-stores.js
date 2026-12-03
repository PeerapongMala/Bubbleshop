// ============================================
// Admin: ร้านค้า (เปิดร้านใหม่ / แก้ไข / เปิด-ปิดร้าน) — owner เท่านั้น
// ข้อมูลอยู่ใน Firestore `games/{slug}` (ดู game-config.js)
// ============================================

// slug ที่ชนกับไฟล์/โฟลเดอร์จริงบน Hosting หรือสงวนไว้
const RESERVED_SLUGS = new Set([
  'admin', 'css', 'js', 'pic', 'shop', 'index', 'api', 'tools', 'assets',
  'static', 'favicon', 'login', 'games', 'store', 'stores', 'new'
]);
const STORE_NAME_MAX = 60;
const STORE_SHORT_MAX = 5;
const STORE_TAGLINE_MAX = 80;
const DEFAULT_STORE_ACCENT = '#ff69b4';
const STORE_BG_FOR_CONTRAST = '#0a0a1a'; // พื้นหลังเข้มที่ใช้กับป้าย/ปุ่มของร้าน
const MIN_ACCENT_CONTRAST = 4.5;

const STORE_TYPE_LABEL = { item: 'ขายไอเทม (มี stock)', account: 'ขายไอดี (ชิ้นเดียว)' };
const STORE_STATUS_LABEL = { open: 'เปิดอยู่', draft: 'ร่าง', closed: 'ปิดอยู่' };

let editingStoreSlug = null; // null = กำลังสร้างร้านใหม่
let _storeSaving = false;

// ---------- helpers ----------

function slugifyStoreName(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 31);
}

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(rgb) {
  const [r, g, b] = rgb.map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA, hexB) {
  const a = hexToRgb(hexA), b = hexToRgb(hexB);
  if (!a || !b) return 0;
  const la = relativeLuminance(a), lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// theme ของร้าน:
// - ร้านใหม่ = theme ตั้งต้นของแม่แบบ + สีหลักที่เลือก (แบบขายไอดีใช้สีหลักเป็นสีรองด้วย)
// - แก้ไขร้านเดิม = theme เดิม เปลี่ยนแค่สีหลัก (ไม่ทับสีรองของร้านเดิม เช่น ฟ้าของ NTE)
function buildStoreTheme(type, accent, existingTheme) {
  const rgb = hexToRgb(accent).join(', ');
  if (existingTheme) return { ...existingTheme, '--accent': accent, '--accent-rgb': rgb };
  const base = type === 'account' ? BUILTIN_GAMES.nte.theme : BUILTIN_GAMES.talesrunner.theme;
  const theme = { ...base, '--accent': accent, '--accent-rgb': rgb };
  if (type === 'account') {
    theme['--primary-light'] = accent;
    theme['--primary-light-rgb'] = rgb;
  }
  return theme;
}

function storeUrl(slug) {
  return window.location.origin + '/' + slug;
}

// ---------- validation ----------

function validateStoreForm(values) {
  const errors = {};
  if (!values.name) errors.storeNameError = 'กรอกชื่อเกม';
  else if (values.name.length > STORE_NAME_MAX) errors.storeNameError = 'ชื่อยาวเกิน ' + STORE_NAME_MAX + ' ตัวอักษร';

  if (!values.shortName) errors.storeShortError = 'กรอกชื่อย่อ (ใช้บนป้ายร้าน)';
  else if (values.shortName.length > STORE_SHORT_MAX) errors.storeShortError = 'ชื่อย่อไม่เกิน ' + STORE_SHORT_MAX + ' ตัวอักษร';

  if (!editingStoreSlug) {
    if (!GAME_SLUG_PATTERN.test(values.slug)) {
      errors.storeSlugError = 'ใช้ a-z, 0-9 และ - ยาว 2–31 ตัว ขึ้นต้นด้วยตัวอักษรหรือตัวเลข';
    } else if (RESERVED_SLUGS.has(values.slug)) {
      errors.storeSlugError = 'ลิงก์ /' + values.slug + ' ใช้ไม่ได้ เพราะชนกับหน้าอื่นของเว็บ';
    } else if (hasGame(values.slug)) {
      errors.storeSlugError = 'มีร้าน /' + values.slug + ' อยู่แล้ว';
    }
    if (!GAME_TYPES.includes(values.type)) errors.storeTypeError = 'เลือกรูปแบบร้าน';
  }

  if (!hexToRgb(values.accent)) errors.storeAccentError = 'เลือกสีหลัก';
  if (values.tagline.length > STORE_TAGLINE_MAX) errors.storeTaglineError = 'คำโปรยไม่เกิน ' + STORE_TAGLINE_MAX + ' ตัวอักษร';
  return errors;
}

function readStoreForm() {
  const val = (id) => (document.getElementById(id).value || '').trim();
  const typeInput = document.querySelector('input[name="storeType"]:checked');
  return {
    name: val('storeName'),
    shortName: val('storeShortName').toUpperCase(),
    slug: val('storeSlug').toLowerCase(),
    type: typeInput ? typeInput.value : '',
    accent: val('storeAccent').toLowerCase(),
    tagline: val('storeTagline')
  };
}

function showStoreErrors(errors) {
  document.querySelectorAll('#storeForm .field-error').forEach(el => {
    el.textContent = errors[el.id] || '';
    el.classList.toggle('show', !!errors[el.id]);
  });
}

// ---------- render: list ----------

function renderStoreList() {
  const list = document.getElementById('storeList');
  if (!list || !isOwner) return;
  const games = getAllGames({ includeHidden: true });
  if (games.length === 0) {
    list.innerHTML = '<p class="store-empty">ยังไม่มีร้าน กด “เปิดร้านใหม่” เพื่อเริ่ม</p>';
    return;
  }
  list.innerHTML = games.map(g => {
    const rawAccent = g.theme && g.theme['--accent'];
    const accent = hexToRgb(rawAccent) ? rawAccent : DEFAULT_STORE_ACCENT;
    const slug = escapeHtml(g.id);
    const statusActions = {
      open: `<button class="btn-table secondary" data-store-action="close" data-slug="${slug}">ปิดร้าน</button>`,
      draft: `<button class="btn-table primary" data-store-action="open" data-slug="${slug}">เปิดร้าน</button>`,
      closed: `<button class="btn-table primary" data-store-action="open" data-slug="${slug}">เปิดร้านอีกครั้ง</button>`
    }[g.status] || '';
    const viewHref = '/' + slug + (g.status === 'open' ? '' : '?preview=1');
    return `
      <div class="store-row" data-slug="${slug}">
        <span class="store-badge" style="background:${accent};">${escapeHtml(g.shortName || '')}</span>
        <div class="store-info">
          <div class="store-name">${escapeHtml(g.name)}</div>
          <div class="store-meta">/${slug} · ${escapeHtml(STORE_TYPE_LABEL[g.type] || g.type)}</div>
        </div>
        <span class="store-status store-status-${escapeHtml(g.status)}">${escapeHtml(STORE_STATUS_LABEL[g.status] || g.status)}</span>
        <div class="store-actions">
          <a class="btn-table secondary" href="${viewHref}" target="_blank" rel="noopener">${g.status === 'open' ? 'ดูหน้าร้าน' : 'ดูตัวอย่าง'}</a>
          <button class="btn-table secondary" data-store-action="copy" data-slug="${slug}">คัดลอกลิงก์</button>
          <button class="btn-table secondary" data-store-action="edit" data-slug="${slug}">แก้ไข</button>
          ${statusActions}
        </div>
      </div>`;
  }).join('');
}

// ---------- render: form + preview ----------

function updateStorePreview() {
  const v = readStoreForm();
  const accent = hexToRgb(v.accent) ? v.accent : DEFAULT_STORE_ACCENT;
  const preview = document.getElementById('storePreview');
  if (!preview) return;
  preview.style.setProperty('--store-accent', accent);
  document.getElementById('storePreviewBadge').textContent = v.shortName || 'NEW';
  document.getElementById('storePreviewName').textContent = v.name || 'ชื่อเกม';
  document.getElementById('storePreviewTagline').textContent =
    v.tagline || (v.type === 'account' ? 'ขายไอดีเกม' : 'ไอเทมเกม ' + (v.name || ''));
  document.getElementById('storePreviewUrl').textContent = storeUrl(v.slug || 'slug');

  const ratio = contrastRatio(accent, STORE_BG_FOR_CONTRAST);
  const warn = document.getElementById('storeAccentWarn');
  warn.textContent = ratio < MIN_ACCENT_CONTRAST
    ? 'สีนี้เข้มเกินไป ตัวหนังสือสีนี้บนพื้นมืดจะอ่านยาก (contrast ' + ratio.toFixed(1) + ':1 ควรได้อย่างน้อย 4.5:1) ลองเลือกสีที่สว่างขึ้น'
    : '';
}

function openStoreForm(slug) {
  editingStoreSlug = slug || null;
  const cfg = slug ? getGameConfig(slug) : null;
  const form = document.getElementById('storeForm');
  document.getElementById('storeFormTitle').textContent = cfg ? 'แก้ไขร้าน ' + cfg.name : 'เปิดร้านใหม่';
  document.getElementById('storeName').value = cfg ? cfg.name : '';
  document.getElementById('storeShortName').value = cfg ? (cfg.shortName || '') : '';
  document.getElementById('storeSlug').value = cfg ? cfg.id : '';
  document.getElementById('storeSlug').disabled = !!cfg;
  document.getElementById('storeSlug').dataset.touched = cfg ? '1' : '';
  document.getElementById('storeTagline').value = cfg ? (cfg.tagline || '') : '';
  document.getElementById('storeAccent').value = (cfg && cfg.theme && cfg.theme['--accent']) || DEFAULT_STORE_ACCENT;
  document.querySelectorAll('input[name="storeType"]').forEach(r => {
    r.checked = cfg ? r.value === cfg.type : r.value === 'item';
    r.disabled = !!cfg;
  });
  document.getElementById('storeSlugHint').textContent = cfg
    ? 'ลิงก์และรูปแบบร้านเปลี่ยนไม่ได้หลังสร้าง (สินค้าและ order ผูกกับลิงก์นี้)'
    : 'ตั้งแล้วเปลี่ยนภายหลังไม่ได้';
  document.getElementById('saveStoreBtn').textContent = cfg ? 'บันทึก' : 'บันทึกเป็นร่าง';
  showStoreErrors({});
  form.hidden = false;
  document.getElementById('openStoreFormBtn').hidden = true;
  updateStorePreview();
  document.getElementById('storeName').focus();
}

function closeStoreForm() {
  document.getElementById('storeForm').hidden = true;
  document.getElementById('openStoreFormBtn').hidden = false;
  editingStoreSlug = null;
}

// ---------- actions ----------

async function refreshStoresAfterWrite() {
  clearGameCache();
  await loadGameRegistry({ force: true });
  renderStoreList();
}

async function saveStore() {
  if (_storeSaving) return;
  const values = readStoreForm();
  const errors = validateStoreForm(values);
  showStoreErrors(errors);
  if (Object.keys(errors).length > 0) return;

  const btn = document.getElementById('saveStoreBtn');
  const originalText = btn.textContent;
  _storeSaving = true;
  btn.disabled = true;
  btn.textContent = 'กำลังบันทึก...';
  try {
    const slug = editingStoreSlug || values.slug;
    const type = editingStoreSlug ? getGameConfig(slug).type : values.type;
    const data = {
      name: values.name,
      shortName: values.shortName,
      tagline: values.tagline,
      type,
      theme: buildStoreTheme(type, values.accent, editingStoreSlug ? getGameConfig(slug).theme : null),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    const ref = db.collection('games').doc(slug);
    if (editingStoreSlug) {
      // ไม่ส่ง status — merge คงค่าเดิมใน Firestore ไว้ (กันเขียนทับด้วยข้อมูลเก่าในเครื่อง)
      await ref.set(data, { merge: true });
      showToast('บันทึกร้าน ' + values.name + ' แล้ว');
    } else {
      const maxOrder = getAllGames({ includeHidden: true }).reduce((m, g) => Math.max(m, g.order ?? 0), 0);
      await db.runTransaction(async (tx) => {
        const existing = await tx.get(ref);
        if (existing.exists) throw new Error('มีร้าน /' + slug + ' อยู่แล้ว (อาจเพิ่งสร้างจากอีกหน้าต่าง)');
        tx.set(ref, {
          ...data,
          status: 'draft',
          order: maxOrder + 1,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      });
      showToast('สร้างร้าน ' + values.name + ' เป็นร่างแล้ว — กด “ดูตัวอย่าง” ก่อนเปิดร้าน');
    }
    closeStoreForm();
    await refreshStoresAfterWrite();
  } catch (e) {
    showAlert('บันทึกร้านไม่ได้: ' + e.message, 'ผิดพลาด');
  } finally {
    _storeSaving = false;
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

async function setStoreStatus(slug, status) {
  const cfg = getGameConfig(slug);
  const confirmText = status === 'open'
    ? `เปิดร้าน "${cfg.name}" ให้ลูกค้าเห็นบนหน้าแรกและสั่งซื้อได้?`
    : `ปิดร้าน "${cfg.name}"? ลูกค้าจะสั่งไม่ได้ แต่ข้อมูลสินค้าและ order ยังอยู่ครบ`;
  if (!await showConfirm(confirmText, status === 'open' ? 'ยืนยันเปิดร้าน' : 'ยืนยันปิดร้าน')) return;
  try {
    await db.collection('games').doc(slug).set({
      name: cfg.name,
      type: cfg.type,
      status,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    showToast(status === 'open' ? 'เปิดร้าน ' + cfg.name + ' แล้ว' : 'ปิดร้าน ' + cfg.name + ' แล้ว');
    await refreshStoresAfterWrite();
  } catch (e) {
    showAlert('เปลี่ยนสถานะร้านไม่ได้: ' + e.message, 'ผิดพลาด');
  }
}

async function copyStoreLink(slug) {
  const url = storeUrl(slug);
  try {
    await navigator.clipboard.writeText(url);
    showToast('คัดลอกลิงก์แล้ว: ' + url);
  } catch (e) {
    showAlert(url, 'คัดลอกลิงก์นี้ไปใช้ได้เลย');
  }
}

// ---------- setup ----------

function setupStores() {
  const card = document.getElementById('storesCard');
  if (!card) return;

  document.getElementById('openStoreFormBtn').addEventListener('click', () => openStoreForm(null));
  document.getElementById('cancelStoreBtn').addEventListener('click', closeStoreForm);
  document.getElementById('saveStoreBtn').addEventListener('click', saveStore);

  // พิมพ์ชื่อ → เสนอ slug ให้ (จนกว่าจะแก้ slug เอง)
  document.getElementById('storeName').addEventListener('input', () => {
    const slugInput = document.getElementById('storeSlug');
    if (!editingStoreSlug && !slugInput.dataset.touched) {
      slugInput.value = slugifyStoreName(document.getElementById('storeName').value);
    }
  });
  document.getElementById('storeSlug').addEventListener('input', (e) => {
    e.target.dataset.touched = '1';
    e.target.value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
  });
  document.getElementById('storeForm').addEventListener('input', updateStorePreview);
  document.getElementById('storeForm').addEventListener('change', updateStorePreview);

  document.getElementById('storeList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-store-action]');
    if (!btn) return;
    const { storeAction, slug } = btn.dataset;
    if (storeAction === 'edit') openStoreForm(slug);
    else if (storeAction === 'copy') copyStoreLink(slug);
    else if (storeAction === 'open') setStoreStatus(slug, 'open');
    else if (storeAction === 'close') setStoreStatus(slug, 'closed');
  });

  document.addEventListener('gameregistry:updated', renderStoreList);
}
