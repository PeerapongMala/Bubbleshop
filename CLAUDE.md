# BubbleShop — Multi-Game Item Shop

## Project Overview
E-commerce web app for selling game items (TalesRunner) and game accounts (NTE: Neverness to Everness). Pure client-side (HTML/CSS/JS) hosted on Firebase Hosting with Firestore as the database and Firebase Auth for admin authentication.

- `/` — game selector landing page (lists open stores from Firestore `games`)
- `/talesrunner` — TalesRunner item shop (stock, cart, coupons, reservations)
- `/nte` — NTE account shop (unique listings, reserve one at a time)
- `/<slug>` — any store the owner created in admin; served by `shop.html`, which forwards to the item or account template
- `/admin.html` — shared admin panel with a global game filter

**Live site:** https://talesrunner-bubbleshop.web.app
**Firebase project:** telesrunner-afab6

## Tech Stack
- **Frontend:** Vanilla HTML/CSS/JS (no framework, no build step)
- **Database:** Cloud Firestore
- **Auth:** Firebase Authentication (email/password)
- **Hosting:** Firebase Hosting
- **No backend/server** — all logic is client-side, secured by Firestore rules

## Project Structure
```
├── frontend/                   # Firebase Hosting public root — everything here is deployed
│   ├── index.html              # Game selector landing page
│   ├── shop.html               # /<slug> router: loads games/{slug}, gates draft/closed, forwards to a template
│   ├── admin.html              # Admin panel (all games)
│   ├── talesrunner/index.html  # Item-store template (TalesRunner + every type=item store)
│   ├── nte/index.html          # Account-store template (NTE + every type=account store; self-contained script)
│   ├── css/
│   │   ├── style.css           # TalesRunner + admin base styles (shared with storefront)
│   │   ├── admin.css           # Admin-only redesign layer (NTE look, accent per store) — loaded after style.css
│   │   └── style-nte.css       # NTE design language
│   ├── js/
│   │   ├── firebase-config.js  # Firebase init (gitignored, copy from .example)
│   │   ├── game-config.js      # Game registry: loads games/{slug} (cached), BUILTIN_GAMES fallback, theme, store entry
│   │   ├── shop-core.js        # Storefront: items, categories, UI (filters by game)
│   │   ├── shop-cart.js        # Storefront: cart, item modal
│   │   ├── shop-checkout.js    # Storefront: order submission (transaction)
│   │   ├── shop-history.js     # Storefront: order history lookup
│   │   ├── shop-reservation.js # Storefront: cart reservation system
│   │   ├── shop-fingerprint.js # Storefront: fingerprint rate limit
│   │   ├── shop-visitors.js    # Shared: daily/total visitor counter
│   │   ├── admin-core.js       # Admin: auth, login, init, event delegation
│   │   ├── admin-products.js   # Admin: product CRUD, stock, categories, pending approvals
│   │   ├── admin-orders.js     # Admin: order board, delivery, revenue
│   │   ├── admin-settings.js   # Admin: roles, shop settings, coupons, seeds built-in games
│   │   ├── admin-stores.js     # Admin: stores tab (open a new game store, edit, open/close)
│   │   ├── modal-alert.js      # Shared: modal alerts, toasts, quota handling
│   │   ├── admin-icons.js      # Admin: SVG icon set (adminIcon(), <i data-icon>) — no emoji icons
│   │   └── no-devtools.js      # Anti-devtools (prod only)
│   └── pic/                    # Static images used by the pages
├── backend/
│   ├── firestore.rules         # Firestore security rules (the only "backend")
│   └── firestore.indexes.json
├── tools/                      # Local admin utility pages — NOT deployed
├── docs/
│   ├── PRODUCT.md              # Users, brand, design principles (read by /impeccable)
│   ├── screenshots/            # README images
│   └── notes/                  # Private planning notes (gitignored)
├── tests/                      # Playwright E2E (gitignored, runs against live site)
└── firebase.json               # Hosting (public: frontend) + Firestore config
```

Product images in Firestore `items.image` are base64 data URLs, not files in `frontend/pic/`.

## Admin Role System
Three roles with different permissions:
- **Owner** (`role: 'owner'`): Full access. Master UID hardcoded in Firestore rules. Can approve/reject all requests, manage admins, toggle shop.
- **Admin (internal)** (`role: 'admin'`): Can manage products, but changes to promo prices and product deletions require owner approval via `pending_actions`/`pending_deletes`.
- **External** (`role: 'external'`): Can only see shared products + own stock. Toggle active and adding products require owner approval. Cannot access settings tab.

## Key Firestore Collections
- `items` — Products (with `stockHistory` subcollection)
- `orders` — Customer orders (with `attachments` subcollection for slips)
- `admin_users` — Admin accounts and roles
- `pending_users` — Registration requests awaiting approval
- `pending_items` — New products awaiting owner approval
- `pending_deletes` — Delete requests awaiting owner approval
- `pending_actions` — Toggle/promo/category requests awaiting owner approval (deterministic doc IDs for dedup)
- `games` — One doc per store (`games/{slug}`): name, shortName, type (`item`|`account`, immutable), status (`draft`|`open`|`closed`), order, theme, tagline. Owner-only writes, no deletes
- `settings` — Shop state, PromptPay, etc.
- `coupons` — Discount coupons
- `reservations` — Cart reservations (TTL-based)
- `stats` — Revenue stats

## Approval System
Non-owner admins submit requests that go to `pending_*` collections. Owner sees these in the admin panel and can approve/reject. Deterministic doc IDs (e.g., `toggle_active_{itemId}`, `promo_{itemId}`, `cat_{name}`) prevent duplicate requests. `_approvingIds` Set prevents double-click on approve/reject buttons.

## Deployment
```bash
firebase deploy --only hosting    # Deploy site
firebase deploy --only firestore  # Deploy Firestore rules
```
Cache headers are set to `no-cache, no-store` in firebase.json — no version query strings needed on JS/CSS.

## Important Notes
- **Never commit `frontend/js/firebase-config.js`** — contains API keys. Use `firebase-config.js.example` as template.
- Anything placed in `frontend/` is public once deployed. Keep tools, notes and docs outside it.
- Items and orders carry a `game` field (a store slug); missing means `talesrunner`. Items also carry `type` (`item`|`account`); rules branch on it (legacy items without `type` fall back to `game == 'nte'`).
- New stores are created from admin → ตั้งค่า → ร้านค้า, not in code. `BUILTIN_GAMES` in `js/game-config.js` is only the fallback/seed for TalesRunner and NTE.
- Orders can only be created for stores whose `games` doc has `status: 'open'` (before the collection is seeded, only talesrunner/nte are allowed).
- Firestore rules use `isAdmin()` function checking master UID OR `admin_users` collection.
- Deleting an admin from `admin_users` does NOT delete their Firebase Auth account (client SDK limitation). Firestore rules block their access instead.
- Product pagination: 20 items per page in admin panel.
- External admins see products in 2 groups: "shared with you" (interactive) and "not shared" (faded, non-interactive).
- Duplicate product names are blocked on add and on approval.
- Stock history records can be deleted per-admin by owner.
- Storefront hides quota details from customers — shows generic "ร้านปิดชั่วคราว" message.

## Language
UI is in Thai. Code comments are in Thai. User (project owner) communicates in Thai — always reply in Thai.
