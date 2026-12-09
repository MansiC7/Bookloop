# BOOKLOOP — Community-Powered Book Exchange & Marketplace

> *“One book. Many readers. Endless stories.”*

 ⁠🚀 Live Demo — Try BOOKLOOP https://bookloop-ndkp.onrender.com/

BOOKLOOP is a full-stack web application where readers exchange pre-loved books (paying only for shipping) or purchase second-hand copies directly from fellow community members.

---

## Core Features

- **Landing Page & Live Community Metrics**: Editorial homepage featuring recently added books, popular reads, genre directory, how-it-works guide, completed swaps, reader testimonials, and live statistics.
- **Book Discovery & Multi-Owner Comparison**: Search by title, author, ISBN, genre, or keywords; filter by location, condition (`Like New`, `Very Good`, `Good`, `Acceptable`), exchange availability, purchase availability, and max price. View and compare multiple copies of the same book owned by different readers side-by-side.
- **Two Transaction Workflows**:
  - **Option A — Book Exchange**: Propose a swap by offering a book from your own bookshelf. Both readers confirm before the swap becomes active, track shipping, and mark completion.
  - **Option B — Second-Hand Purchase**: Transparent price + shipping breakdown before checkout, tokenized payment confirmation (raw card numbers are never stored), and order lifecycle tracking (`Pending`, `Accepted`, `Payment Pending`, `Paid`, `Shipped`, `Delivered`, `Completed`, `Cancelled`).
- **Private Messaging & Notifications**: Authenticated reader-to-reader messaging tied to listings, exchange offers, and orders, plus wishlist match alerts.
- **Personal Wishlist & Dashboard**: Save desired titles for automatic availability notifications, manage your bookshelf, monitor active/completed transactions, and edit your profile.
- **Ratings, Trust & Admin Panel**: Post-transaction star ratings and reviews, listing/user reporting, and an administrator moderation desk with first-run passcode claim, user suspension, listing removal, and transaction oversight.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express (`server.ts`)
- **Database**:
  - **Relational Schema Reference**: Full PostgreSQL schema in `db/schema.sql` covering all 13 tables (`users`, `genres`, `books`, `book_listings`, `wishlists`, `exchange_requests`, `purchase_orders`, `payments`, `shipping_details`, `messages`, `reviews`, `notifications`, `reports`).
  - **Local Runtime Store**: Atomic JSON persistence (`data/bookloop-db.json`) so the application runs immediately out of the box without external database provisioning.
- **Security**:
  - `crypto.scryptSync` password hashing with per-user random salts and timing-safe comparison.
  - HMAC-SHA256 signed `Authorization: Bearer` tokens stored strictly in client memory (never in `localStorage`).
  - Strict MIME/size validation and `path.resolve` boundary checks on uploaded book/profile images.

---

## Local Installation & Running

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` if you wish to customize optional variables:

   - `STRIPE_SECRET_KEY` — Optional Stripe secret key for live purchase checkout (when omitted, BOOKLOOP runs a safe simulated checkout mode).
   - `ADMIN_PASSCODE` — Optional administrator passcode for the Admin Panel. When omitted, the `/admin` view renders a one-time **Claim Administrator Access** form that securely hashes and stores your chosen passcode.

3. **Start the development server**

   ```bash
   npm run dev
   ```

   The app runs on `http://localhost:3000`.

4. **Demo Reader Accounts (for instant testing)**

   Use the one-click demo buttons inside **Sign In** or sign in with:
   - Email: `maya@bookloop.community` / Password: `ReaderLoop2026!`
   - Email: `hannah@bookloop.community` / Password: `ReaderLoop2026!`

---

## PostgreSQL Setup (Production)

To migrate persistence to a hosted PostgreSQL instance (e.g., AWS RDS, Supabase, or Cloud SQL):

1. Provision a PostgreSQL 15+ database.
2. Apply the relational schema:

   ```bash
   psql "$DATABASE_URL" -f db/schema.sql
   ```

3. Replace the file-backed repository functions in `server/store.ts` with `pg` Pool queries targeting the tables in `db/schema.sql`.

---

## Build & Production Deployment

```bash
npm run build
NODE_ENV=production npm start
```

Deploy to Vercel, Render, Fly.io, or AWS ECS/App Runner with port `3000` exposed and persistent volume storage (or PostgreSQL + S3) configured.
