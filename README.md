# BubbleShop - Multi-Game Item Store

E-commerce web app for selling game items (TalesRunner) and game accounts (NTE: Neverness to Everness).
Built from scratch with vanilla HTML/CSS/JS + Firebase (no framework, no build step).

## Preview

### Customer Shop

![Shop Page](docs/screenshots/index-html.png)

### Admin Backoffice

![Admin Order Board](docs/screenshots/admin-html-tab-orderboard.png)

![Admin Stock Management](docs/screenshots/admin-html-tab-manage-stock.png)

## Live Demo

| Page                   | URL                                                |
| ---------------------- | -------------------------------------------------- |
| Game selector          | https://talesrunner-bubbleshop.web.app             |
| TalesRunner shop       | https://talesrunner-bubbleshop.web.app/talesrunner |
| NTE account shop       | https://talesrunner-bubbleshop.web.app/nte         |
| Admin (backoffice)     | https://talesrunner-bubbleshop.web.app/admin.html  |

## Tech Stack

- **Frontend:** HTML + CSS + vanilla JavaScript (zero dependencies)
- **Backend:** Firebase Firestore (realtime database) secured by Firestore rules — no server
- **Auth:** Firebase Authentication (email/password)
- **Hosting:** Firebase Hosting
- **Tests:** Playwright E2E against the live site

## Features

### Customer Shop

- Game selector with per-game theming (`frontend/js/game-config.js`)
- TalesRunner: product grid with real-time stock, cart, coupons, cart reservations
- NTE: unique account listings with details and images, reserve one account per order
- PromptPay QR checkout with slip upload
- Order history search by Facebook name
- Shop open/close hours display (auto-detect by day/time)
- Anti-spam: honeypot, fingerprint rate limit, App Check, duplicate order check

### Admin Backoffice

- Firebase Auth login with roles (owner / internal admin / external admin)
- Owner approval flow for new products, deletions, promo prices and toggles
- Real-time order board with a global game filter and revenue summary
- Product CRUD with drag & drop reordering, per-admin stock and stock history
- BAN list, coupons, PromptPay and Discord notification settings

## Project Structure

```
frontend/     # Everything Firebase Hosting serves (HTML, css/, js/, pic/)
backend/      # Firestore security rules + indexes
tools/        # Local admin utility pages (not deployed)
docs/         # Product doc + README screenshots
tests/        # Playwright E2E
firebase.json # Hosting (public: frontend) + Firestore config
```

## Setup & Deploy

```bash
cp frontend/js/firebase-config.js.example frontend/js/firebase-config.js  # fill in keys
firebase deploy --only hosting     # deploy frontend/
firebase deploy --only firestore   # deploy backend/ rules + indexes
```

## Development Timeline

First version built in **~20 hours** (March 27, 2026 22:00 — March 28, 2026), then extended with
the admin role/approval system and multi-game (NTE) support.
