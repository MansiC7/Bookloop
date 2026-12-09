import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import {
  getCompletedShowcase,
  getDb,
  getPlatformStats,
  hydrateListing,
  isValidCondition,
  saveDb,
  toPublicUser,
  UPLOADS_DIR,
} from './server/store.ts';
import {
  hashPassword,
  isSafeMediaUrl,
  resolveSafeUploadPath,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  type SessionPayload,
} from './server/security.ts';
import type { BookListing, TransactionStatus, WishlistItem } from './src/types/bookloop.ts';

interface AuthRequest extends Request {
  session?: SessionPayload;
}

const VALID_TRANSITIONS: TransactionStatus[] = [
  'Pending',
  'Accepted',
  'Payment Pending',
  'Paid',
  'Shipped',
  'Delivered',
  'Completed',
  'Cancelled',
];

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Please sign in to perform this action.' });
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
  const db = getDb();
  const user = db.users.find((u) => u.id === payload.userId);
  if (!user && payload.userId !== 'admin_root') {
    return res.status(401).json({ error: 'Account not found.' });
  }
  if (user?.isSuspended) {
    return res.status(403).json({ error: 'This account is currently suspended.' });
  }
  req.session = payload;
  next();
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Administrator sign-in required.' });
  }
  const payload = verifySessionToken(token);
  if (!payload || payload.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }
  req.session = payload;
  next();
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Serve uploaded book/profile images safely with path confinement
  app.get('/api/uploads/:filename', (req, res) => {
    const safePath = resolveSafeUploadPath(UPLOADS_DIR, String(req.params.filename || ''));
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ error: 'Image not found' });
    }
    res.sendFile(safePath);
  });

  // Upload image (base64 data URI) -> validated & stored safely on disk
  app.post('/api/uploads', requireAuth, (req: AuthRequest, res) => {
    try {
      const { dataUrl } = req.body as { dataUrl?: string };
      if (!dataUrl || typeof dataUrl !== 'string') {
        return res.status(400).json({ error: 'Image payload is required.' });
      }
      const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        return res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
      }
      const mime = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.byteLength > 2 * 1024 * 1024) {
        return res.status(400).json({ error: 'Image exceeds 2 MB size limit.' });
      }
      const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
      const filename = `img_${crypto.randomBytes(10).toString('hex')}.${ext}`;
      const safePath = resolveSafeUploadPath(UPLOADS_DIR, filename);
      if (!safePath) {
        return res.status(400).json({ error: 'Invalid upload filename.' });
      }
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      fs.writeFileSync(safePath, buffer);
      res.status(201).json({ url: `/api/uploads/${filename}` });
    } catch {
      res.status(500).json({ error: 'Could not save uploaded image.' });
    }
  });

  // ======================== AUTHENTICATION ========================
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, location, bio } = req.body as Record<string, string>;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const db = getDb();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const { hash, salt } = hashPassword(password);
    const newUser = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      name: name.trim().slice(0, 80),
      email: normalizedEmail,
      passwordHash: hash,
      passwordSalt: salt,
      avatarUrl: '',
      location: (location || 'Portland, OR').trim().slice(0, 80),
      bio: (bio || 'Reader on BOOKLOOP.').trim().slice(0, 400),
      role: 'reader' as const,
      isSuspended: false,
      booksExchangedCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb();
    const token = signSessionToken(newUser.id, newUser.role);
    res.status(201).json({ token, user: toPublicUser(newUser, db, true) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as Record<string, string>;
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.isSuspended) {
      return res.status(403).json({ error: 'This account has been suspended by an administrator.' });
    }
    const token = signSessionToken(user.id, user.role);
    res.json({ token, user: toPublicUser(user, db, true) });
  });

  app.post('/api/auth/demo-login', (req, res) => {
    const { userId } = req.body as { userId?: string };
    const db = getDb();
    const targetId = userId === 'usr_hannah' ? 'usr_hannah' : 'usr_maya';
    const user = db.users.find((u) => u.id === targetId && u.role === 'reader');
    if (!user || user.isSuspended) {
      return res.status(404).json({ error: 'Demo reader account unavailable.' });
    }
    const token = signSessionToken(user.id, user.role);
    res.json({ token, user: toPublicUser(user, db, true) });
  });

  app.post('/api/auth/reset-request', (req, res) => {
    const { email } = req.body as { email?: string };
    if (!email?.trim()) {
      return res.status(400).json({ error: 'Email is required.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    const code = crypto.randomInt(100000, 999999).toString();
    if (user) {
      db.passwordResets = db.passwordResets.filter((r) => r.email !== normalizedEmail);
      db.passwordResets.push({
        email: normalizedEmail,
        code,
        expiresAt: Date.now() + 1000 * 60 * 15,
      });
      saveDb();
    }
    // In production email would be sent via SMTP; return verification preview note only when account exists
    res.json({
      message: 'If that email is registered, a 6-digit reset code has been generated.',
      previewResetCode: user ? code : undefined,
    });
  });

  app.post('/api/auth/reset-confirm', (req, res) => {
    const { email, code, newPassword } = req.body as Record<string, string>;
    if (!email?.trim() || !code?.trim() || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'Valid email, 6-digit code, and password (8+ chars) are required.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const db = getDb();
    const record = db.passwordResets.find(
      (r) => r.email === normalizedEmail && r.code === code.trim() && r.expiresAt > Date.now()
    );
    if (!record) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const { hash, salt } = hashPassword(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    db.passwordResets = db.passwordResets.filter((r) => r.email !== normalizedEmail);
    saveDb();
    res.json({ message: 'Password updated. You can now sign in with your new password.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    if (req.session?.userId === 'admin_root') {
      return res.json({
        user: {
          id: 'admin_root',
          name: 'BOOKLOOP Administrator',
          email: 'admin@bookloop.community',
          avatarUrl: '',
          location: 'Community Trust Desk',
          bio: 'Platform moderation and community safety administrator.',
          role: 'admin',
          isSuspended: false,
          booksListedCount: 0,
          booksExchangedCount: 0,
          averageRating: 5,
          reviewCount: 0,
          createdAt: new Date().toISOString(),
        },
      });
    }
    const user = db.users.find((u) => u.id === req.session?.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ user: toPublicUser(user, db, true) });
  });

  app.patch('/api/profile', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.session?.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const { name, location, bio, avatarUrl } = req.body as Record<string, string>;
    if (name !== undefined && name.trim().length > 0) user.name = name.trim().slice(0, 80);
    if (location !== undefined) user.location = location.trim().slice(0, 80);
    if (bio !== undefined) user.bio = bio.trim().slice(0, 400);
    if (avatarUrl !== undefined) {
      if (!isSafeMediaUrl(avatarUrl)) {
        return res.status(400).json({ error: 'Invalid avatar image URL.' });
      }
      user.avatarUrl = avatarUrl.trim();
    }
    saveDb();
    res.json({ user: toPublicUser(user, db, true) });
  });

  app.get('/api/users/:id', (req, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Reader not found.' });
    }
    const listings = db.bookListings
      .filter((l) => l.ownerId === user.id && l.isAvailable)
      .map((l) => hydrateListing(l, db));
    const reviews = db.reviews
      .filter((r) => r.revieweeId === user.id)
      .map((r) => {
        const reviewer = db.users.find((u) => u.id === r.reviewerId);
        return {
          ...r,
          reviewer: reviewer ? toPublicUser(reviewer, db, false) : undefined,
        };
      });
    res.json({
      user: toPublicUser(user, db, false),
      listings,
      reviews,
    });
  });

  // ======================== HOMEPAGE & DISCOVERY ========================
  app.get('/api/home', (_req, res) => {
    const db = getDb();
    const active = db.bookListings
      .filter((l) => l.isAvailable)
      .filter((l) => !db.users.find((u) => u.id === l.ownerId)?.isSuspended);

    const recentListings = [...active]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 8)
      .map((l) => hydrateListing(l, db));

    const popularListings = [...active]
      .sort((a, b) => b.viewsCount - a.viewsCount)
      .slice(0, 8)
      .map((l) => hydrateListing(l, db));

    const genres = db.genres.map((g) => ({
      ...g,
      listingCount: active.filter((l) => {
        const book = db.books.find((b) => b.id === l.bookId);
        return book?.genreId === g.id;
      }).length,
    }));

    const testimonials = db.reviews.slice(0, 3).map((r) => {
      const reviewer = db.users.find((u) => u.id === r.reviewerId);
      const reviewee = db.users.find((u) => u.id === r.revieweeId);
      return {
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        reviewerName: reviewer?.name || 'Community Reader',
        reviewerCity: reviewer?.location || 'United States',
        partnerName: reviewee?.name || 'Fellow Reader',
      };
    });

    res.json({
      recentListings,
      popularListings,
      genres,
      completedExchanges: getCompletedShowcase(db),
      stats: getPlatformStats(db),
      testimonials,
    });
  });

  app.get('/api/genres', (_req, res) => {
    const db = getDb();
    res.json({ genres: db.genres });
  });

  app.get('/api/listings', (req, res) => {
    const db = getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const genreId = req.query.genreId ? Number(req.query.genreId) : null;
    const condition = String(req.query.condition || '').trim();
    const location = String(req.query.location || '').trim().toLowerCase();
    const exchangeOnly = req.query.exchangeOnly === 'true';
    const purchaseOnly = req.query.purchaseOnly === 'true';
    const maxPriceCents = req.query.maxPrice ? Math.round(Number(req.query.maxPrice) * 100) : null;
    const bookId = String(req.query.bookId || '').trim();
    const sort = String(req.query.sort || 'newest');

    let results = db.bookListings
      .filter((l) => l.isAvailable)
      .filter((l) => !db.users.find((u) => u.id === l.ownerId)?.isSuspended)
      .map((l) => hydrateListing(l, db));

    if (bookId) {
      results = results.filter((l) => l.bookId === bookId);
    }
    if (q) {
      results = results.filter((l) => {
        const title = l.book?.title.toLowerCase() || '';
        const author = l.book?.author.toLowerCase() || '';
        const isbn = l.book?.isbn.toLowerCase() || '';
        const genre = l.book?.genreName?.toLowerCase() || '';
        const desc = `${l.description} ${l.book?.synopsis || ''}`.toLowerCase();
        return (
          title.includes(q) ||
          author.includes(q) ||
          isbn.includes(q) ||
          genre.includes(q) ||
          desc.includes(q)
        );
      });
    }
    if (genreId) {
      results = results.filter((l) => l.book?.genreId === genreId);
    }
    if (condition) {
      results = results.filter((l) => l.condition === condition);
    }
    if (location) {
      results = results.filter((l) => l.location.toLowerCase().includes(location));
    }
    if (exchangeOnly) {
      results = results.filter((l) => l.exchangeAvailable);
    }
    if (purchaseOnly) {
      results = results.filter((l) => l.purchaseAvailable);
    }
    if (maxPriceCents !== null && !Number.isNaN(maxPriceCents) && maxPriceCents > 0) {
      results = results.filter((l) => l.purchaseAvailable && l.priceCents !== null && l.priceCents <= maxPriceCents);
    }

    if (sort === 'popular') {
      results.sort((a, b) => b.viewsCount - a.viewsCount);
    } else if (sort === 'price_asc') {
      results.sort((a, b) => (a.priceCents ?? 999999) - (b.priceCents ?? 999999));
    } else {
      results.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    res.json({ listings: results });
  });

  app.get('/api/listings/:id', (req, res) => {
    const db = getDb();
    const raw = db.bookListings.find((l) => l.id === req.params.id);
    if (!raw) {
      return res.status(404).json({ error: 'Book listing not found.' });
    }
    raw.viewsCount += 1;
    saveDb();

    const listing = hydrateListing(raw, db);
    const otherListingsForBook = db.bookListings
      .filter((l) => l.bookId === raw.bookId && l.isAvailable)
      .map((l) => hydrateListing(l, db));

    const ownerReviews = db.reviews
      .filter((r) => r.revieweeId === raw.ownerId)
      .map((r) => {
        const reviewer = db.users.find((u) => u.id === r.reviewerId);
        return {
          ...r,
          reviewer: reviewer ? toPublicUser(reviewer, db, false) : undefined,
        };
      });

    res.json({
      listing,
      allCopiesForBook: otherListingsForBook,
      ownerReviews,
    });
  });

  // ======================== PERSONAL BOOKSHELF (CRUD) ========================
  app.get('/api/my-books', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const myListings = db.bookListings
      .filter((l) => l.ownerId === req.session?.userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((l) => hydrateListing(l, db));
    res.json({ listings: myListings });
  });

  app.post('/api/listings', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.session?.userId);
    if (!user) return res.status(401).json({ error: 'Reader account required.' });

    const {
      title,
      author,
      isbn,
      genreId,
      condition,
      description,
      photoUrl,
      location,
      exchangeAvailable,
      purchaseAvailable,
      priceDollars,
      shippingDollars,
    } = req.body as Record<string, unknown>;

    if (!String(title || '').trim() || !String(author || '').trim()) {
      return res.status(400).json({ error: 'Book title and author are required.' });
    }
    if (!isValidCondition(String(condition || ''))) {
      return res.status(400).json({ error: 'Please select a valid book condition.' });
    }
    if (!exchangeAvailable && !purchaseAvailable) {
      return res.status(400).json({ error: 'Enable at least exchange or purchase availability.' });
    }
    const cleanPhoto = String(photoUrl || '').trim();
    if (!isSafeMediaUrl(cleanPhoto)) {
      return res.status(400).json({ error: 'Invalid book photo URL.' });
    }

    const cleanTitle = String(title).trim().slice(0, 140);
    const cleanAuthor = String(author).trim().slice(0, 120);
    const cleanIsbn = String(isbn || '978-0-000-00000-0').trim().slice(0, 32);
    const gId = Number(genreId) || 1;

    // Match existing book by ISBN or exact title+author so multi-owner comparisons group naturally!
    let book = db.books.find(
      (b) =>
        (cleanIsbn && cleanIsbn !== '978-0-000-00000-0' && b.isbn === cleanIsbn) ||
        (b.title.toLowerCase() === cleanTitle.toLowerCase() &&
          b.author.toLowerCase() === cleanAuthor.toLowerCase())
    );

    if (!book) {
      book = {
        id: `bk_${crypto.randomBytes(6).toString('hex')}`,
        title: cleanTitle,
        author: cleanAuthor,
        isbn: cleanIsbn,
        genreId: db.genres.some((g) => g.id === gId) ? gId : 1,
        synopsis: String(description || '').trim().slice(0, 500),
        coverUrl: cleanPhoto,
        publishedYear: 2024,
        createdAt: new Date().toISOString(),
      };
      db.books.push(book);
    }

    const priceCents = purchaseAvailable
      ? Math.max(100, Math.round((Number(priceDollars) || 10) * 100))
      : null;
    const shippingCents = Math.max(0, Math.round((Number(shippingDollars) || 4.5) * 100));

    const newListing: BookListing = {
      id: `lst_${crypto.randomBytes(6).toString('hex')}`,
      bookId: book.id,
      ownerId: user.id,
      condition: String(condition) as BookListing['condition'],
      description: String(description || '').trim().slice(0, 600),
      photoUrl: cleanPhoto || book.coverUrl,
      location: String(location || user.location).trim().slice(0, 80),
      exchangeAvailable: Boolean(exchangeAvailable),
      purchaseAvailable: Boolean(purchaseAvailable),
      priceCents,
      shippingCents,
      isAvailable: true,
      viewsCount: 1,
      createdAt: new Date().toISOString(),
    };
    db.bookListings.push(newListing);

    // Notify any users who wishlisted a matching book title!
    for (const wish of db.wishlists) {
      if (
        wish.userId !== user.id &&
        (wish.bookId === book.id ||
          book.title.toLowerCase().includes(wish.titleQuery.toLowerCase()))
      ) {
        wish.notifiedAvailable = true;
        db.notifications.unshift({
          id: `ntf_${crypto.randomBytes(6).toString('hex')}`,
          userId: wish.userId,
          kind: 'wishlist_match',
          title: 'Wishlist book now available',
          message: `"${book.title}" by ${book.author} was just listed in ${newListing.location}.`,
          linkTab: 'wishlist',
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }
    }

    saveDb();
    res.status(201).json({ listing: hydrateListing(newListing, db) });
  });

  app.patch('/api/listings/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const listing = db.bookListings.find((l) => l.id === req.params.id);
    if (!listing) return res.status(404).json({ error: 'Listing not found.' });
    if (listing.ownerId !== req.session?.userId && req.session?.role !== 'admin') {
      return res.status(403).json({ error: 'You can only edit your own listings.' });
    }

    const { condition, description, location, exchangeAvailable, purchaseAvailable, priceDollars, isAvailable, photoUrl } =
      req.body as Record<string, unknown>;

    if (condition !== undefined && isValidCondition(String(condition))) {
      listing.condition = String(condition) as BookListing['condition'];
    }
    if (description !== undefined) listing.description = String(description).trim().slice(0, 600);
    if (location !== undefined) listing.location = String(location).trim().slice(0, 80);
    if (exchangeAvailable !== undefined) listing.exchangeAvailable = Boolean(exchangeAvailable);
    if (purchaseAvailable !== undefined) listing.purchaseAvailable = Boolean(purchaseAvailable);
    if (priceDollars !== undefined) {
      listing.priceCents = listing.purchaseAvailable
        ? Math.max(100, Math.round(Number(priceDollars) * 100))
        : null;
    }
    if (isAvailable !== undefined) listing.isAvailable = Boolean(isAvailable);
    if (photoUrl !== undefined && isSafeMediaUrl(String(photoUrl))) {
      listing.photoUrl = String(photoUrl).trim();
    }

    saveDb();
    res.json({ listing: hydrateListing(listing, db) });
  });

  app.delete('/api/listings/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const idx = db.bookListings.findIndex((l) => l.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Listing not found.' });
    const listing = db.bookListings[idx];
    if (listing.ownerId !== req.session?.userId && req.session?.role !== 'admin') {
      return res.status(403).json({ error: 'You can only remove your own listings.' });
    }
    db.bookListings.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  // ======================== BOOK EXCHANGE WORKFLOW ========================
  app.get('/api/exchanges', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const userId = req.session?.userId;
    const list = db.exchangeRequests
      .filter((e) => e.requesterId === userId || e.ownerId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((e) => {
        const reqLst = db.bookListings.find((l) => l.id === e.requestedListingId);
        const offLst = db.bookListings.find((l) => l.id === e.offeredListingId);
        const requester = db.users.find((u) => u.id === e.requesterId);
        const owner = db.users.find((u) => u.id === e.ownerId);
        return {
          ...e,
          requestedListing: reqLst ? hydrateListing(reqLst, db) : undefined,
          offeredListing: offLst ? hydrateListing(offLst, db) : undefined,
          requester: requester ? toPublicUser(requester, db, false) : undefined,
          owner: owner ? toPublicUser(owner, db, false) : undefined,
          shippingDetails: db.shippingDetails.filter((s) => s.exchangeId === e.id),
        };
      });
    res.json({ exchanges: list });
  });

  app.post('/api/exchanges', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const userId = req.session?.userId;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const { requestedListingId, offeredListingId, note, shippingAddress } = req.body as {
      requestedListingId?: string;
      offeredListingId?: string;
      note?: string;
      shippingAddress?: { recipientName: string; addressLine: string; city: string; postalCode: string };
    };

    const reqListing = db.bookListings.find((l) => l.id === requestedListingId && l.isAvailable);
    const offListing = db.bookListings.find((l) => l.id === offeredListingId && l.isAvailable);
    if (!reqListing || !reqListing.exchangeAvailable) {
      return res.status(400).json({ error: 'Requested book is not available for exchange.' });
    }
    if (!offListing || offListing.ownerId !== userId) {
      return res.status(400).json({ error: 'Please select an available book from your own bookshelf.' });
    }
    if (reqListing.ownerId === userId) {
      return res.status(400).json({ error: 'You cannot exchange with your own listing.' });
    }

    const now = new Date().toISOString();
    const exchangeId = `exc_${crypto.randomBytes(6).toString('hex')}`;
    const newExchange = {
      id: exchangeId,
      requestedListingId: reqListing.id,
      offeredListingId: offListing.id,
      requesterId: userId,
      ownerId: reqListing.ownerId,
      status: 'Pending' as TransactionStatus,
      requesterConfirmed: true,
      ownerConfirmed: false,
      note: String(note || '').trim().slice(0, 500),
      createdAt: now,
      updatedAt: now,
    };
    db.exchangeRequests.push(newExchange);

    if (shippingAddress?.addressLine) {
      db.shippingDetails.push({
        id: `shp_${crypto.randomBytes(6).toString('hex')}`,
        orderId: null,
        exchangeId,
        userId,
        recipientName: String(shippingAddress.recipientName || '').trim().slice(0, 80),
        addressLine: String(shippingAddress.addressLine || '').trim().slice(0, 140),
        city: String(shippingAddress.city || '').trim().slice(0, 80),
        postalCode: String(shippingAddress.postalCode || '').trim().slice(0, 20),
        country: 'United States',
        carrier: 'USPS Media Mail',
        trackingCode: '',
        createdAt: now,
      });
    }

    const reqBook = db.books.find((b) => b.id === reqListing.bookId);
    const offBook = db.books.find((b) => b.id === offListing.bookId);
    const requester = db.users.find((u) => u.id === userId);

    db.notifications.unshift({
      id: `ntf_${crypto.randomBytes(6).toString('hex')}`,
      userId: reqListing.ownerId,
      kind: 'exchange_request',
      title: 'New exchange request',
      message: `${requester?.name || 'A reader'} offered "${offBook?.title}" for your "${reqBook?.title}".`,
      linkTab: 'exchanges',
      isRead: false,
      createdAt: now,
    });

    if (note?.trim()) {
      db.messages.push({
        id: `msg_${crypto.randomBytes(6).toString('hex')}`,
        senderId: userId,
        recipientId: reqListing.ownerId,
        listingId: reqListing.id,
        exchangeId,
        orderId: null,
        body: note.trim().slice(0, 800),
        isRead: false,
        createdAt: now,
      });
    }

    saveDb();
    res.status(201).json({ exchange: newExchange });
  });

  app.patch('/api/exchanges/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const userId = req.session?.userId;
    const exc = db.exchangeRequests.find((e) => e.id === req.params.id);
    if (!exc) return res.status(404).json({ error: 'Exchange request not found.' });
    if (exc.requesterId !== userId && exc.ownerId !== userId) {
      return res.status(403).json({ error: 'Not authorized to update this exchange.' });
    }

    const { action, status, shippingAddress, trackingCode } = req.body as {
      action?: string;
      status?: TransactionStatus;
      shippingAddress?: { recipientName: string; addressLine: string; city: string; postalCode: string };
      trackingCode?: string;
    };

    const now = new Date().toISOString();

    if (action === 'accept' && exc.ownerId === userId) {
      exc.ownerConfirmed = true;
      exc.status = exc.requesterConfirmed ? 'Accepted' : 'Pending';
    } else if (action === 'confirm' && (exc.requesterId === userId || exc.ownerId === userId)) {
      if (exc.requesterId === userId) exc.requesterConfirmed = true;
      if (exc.ownerId === userId) exc.ownerConfirmed = true;
      if (exc.requesterConfirmed && exc.ownerConfirmed && exc.status === 'Pending') {
        exc.status = 'Accepted';
      }
    } else if (action === 'reject' || status === 'Cancelled') {
      exc.status = 'Cancelled';
    } else if (status && VALID_TRANSITIONS.includes(status)) {
      exc.status = status;
    }

    if (shippingAddress?.addressLine && userId) {
      db.shippingDetails.push({
        id: `shp_${crypto.randomBytes(6).toString('hex')}`,
        orderId: null,
        exchangeId: exc.id,
        userId,
        recipientName: String(shippingAddress.recipientName || '').trim().slice(0, 80),
        addressLine: String(shippingAddress.addressLine || '').trim().slice(0, 140),
        city: String(shippingAddress.city || '').trim().slice(0, 80),
        postalCode: String(shippingAddress.postalCode || '').trim().slice(0, 20),
        country: 'United States',
        carrier: 'USPS Media Mail',
        trackingCode: String(trackingCode || '').trim().slice(0, 40),
        createdAt: now,
      });
    }

    if (exc.status === 'Completed') {
      const reqLst = db.bookListings.find((l) => l.id === exc.requestedListingId);
      const offLst = db.bookListings.find((l) => l.id === exc.offeredListingId);
      if (reqLst) reqLst.isAvailable = false;
      if (offLst) offLst.isAvailable = false;
      const u1 = db.users.find((u) => u.id === exc.requesterId);
      const u2 = db.users.find((u) => u.id === exc.ownerId);
      if (u1) u1.booksExchangedCount += 1;
      if (u2) u2.booksExchangedCount += 1;
    }

    exc.updatedAt = now;
    const otherUserId = exc.requesterId === userId ? exc.ownerId : exc.requesterId;
    db.notifications.unshift({
      id: `ntf_${crypto.randomBytes(6).toString('hex')}`,
      userId: otherUserId,
      kind: 'exchange_update',
      title: `Exchange ${exc.status}`,
      message: `Your book exchange status is now "${exc.status}".`,
      linkTab: 'exchanges',
      isRead: false,
      createdAt: now,
    });

    saveDb();
    res.json({ exchange: exc });
  });

  // ======================== PURCHASE ORDERS & CHECKOUT ========================
  app.get('/api/orders', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const userId = req.session?.userId;
    const orders = db.purchaseOrders
      .filter((o) => o.buyerId === userId || o.sellerId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((o) => {
        const lst = db.bookListings.find((l) => l.id === o.listingId);
        const buyer = db.users.find((u) => u.id === o.buyerId);
        const seller = db.users.find((u) => u.id === o.sellerId);
        const payment = db.payments.find((p) => p.orderId === o.id) || null;
        const shipping = db.shippingDetails.find((s) => s.orderId === o.id) || null;
        return {
          ...o,
          listing: lst ? hydrateListing(lst, db) : undefined,
          buyer: buyer ? toPublicUser(buyer, db, false) : undefined,
          seller: seller ? toPublicUser(seller, db, false) : undefined,
          payment,
          shipping,
        };
      });
    res.json({ orders });
  });

  app.post('/api/orders', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const buyerId = req.session?.userId;
    if (!buyerId) return res.status(401).json({ error: 'Sign in required.' });

    const { listingId, shippingAddress, cardLast4 } = req.body as {
      listingId?: string;
      shippingAddress?: { recipientName: string; addressLine: string; city: string; postalCode: string };
      cardLast4?: string;
    };

    const listing = db.bookListings.find((l) => l.id === listingId && l.isAvailable);
    if (!listing || !listing.purchaseAvailable || listing.priceCents === null) {
      return res.status(400).json({ error: 'This book is not available for purchase.' });
    }
    if (listing.ownerId === buyerId) {
      return res.status(400).json({ error: 'You cannot purchase your own listing.' });
    }
    if (!shippingAddress?.recipientName?.trim() || !shippingAddress?.addressLine?.trim() || !shippingAddress?.city?.trim() || !shippingAddress?.postalCode?.trim()) {
      return res.status(400).json({ error: 'Complete shipping address details are required.' });
    }

    const now = new Date().toISOString();
    const orderId = `ord_${crypto.randomBytes(6).toString('hex')}`;
    const totalCents = listing.priceCents + listing.shippingCents;

    const order = {
      id: orderId,
      listingId: listing.id,
      buyerId,
      sellerId: listing.ownerId,
      bookPriceCents: listing.priceCents,
      shippingCents: listing.shippingCents,
      totalCents,
      status: 'Paid' as TransactionStatus,
      createdAt: now,
      updatedAt: now,
    };
    db.purchaseOrders.push(order);

    db.shippingDetails.push({
      id: `shp_${crypto.randomBytes(6).toString('hex')}`,
      orderId,
      exchangeId: null,
      userId: buyerId,
      recipientName: shippingAddress.recipientName.trim().slice(0, 80),
      addressLine: shippingAddress.addressLine.trim().slice(0, 140),
      city: shippingAddress.city.trim().slice(0, 80),
      postalCode: shippingAddress.postalCode.trim().slice(0, 20),
      country: 'United States',
      carrier: 'USPS Media Mail',
      trackingCode: `BLP-${crypto.randomInt(10000000, 99999999)}`,
      createdAt: now,
    });

    // Store only masked last-4 reference (never store raw card numbers or CVV)
    const sanitizedLast4 = String(cardLast4 || '4242').replace(/\D/g, '').slice(-4) || '4242';
    db.payments.push({
      id: `pay_${crypto.randomBytes(6).toString('hex')}`,
      orderId,
      exchangeId: null,
      payerId: buyerId,
      amountCents: totalCents,
      provider: process.env.STRIPE_SECRET_KEY ? 'stripe' : 'stripe_sandbox',
      providerReference: `pi_${crypto.randomBytes(8).toString('hex')}`,
      cardLast4: sanitizedLast4,
      status: 'succeeded',
      createdAt: now,
    });

    listing.isAvailable = false;

    const book = db.books.find((b) => b.id === listing.bookId);
    const buyer = db.users.find((u) => u.id === buyerId);
    db.notifications.unshift({
      id: `ntf_${crypto.randomBytes(6).toString('hex')}`,
      userId: listing.ownerId,
      kind: 'purchase_order',
      title: 'Book purchased',
      message: `${buyer?.name || 'A reader'} purchased "${book?.title}". Ready to ship to ${shippingAddress.city}.`,
      linkTab: 'orders',
      isRead: false,
      createdAt: now,
    });

    saveDb();
    res.status(201).json({ order });
  });

  app.patch('/api/orders/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const userId = req.session?.userId;
    const order = db.purchaseOrders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.buyerId !== userId && order.sellerId !== userId) {
      return res.status(403).json({ error: 'Not authorized to update this order.' });
    }

    const { status } = req.body as { status?: TransactionStatus };
    if (!status || !VALID_TRANSITIONS.includes(status)) {
      return res.status(400).json({ error: 'Invalid transaction status.' });
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();

    if (status === 'Cancelled') {
      const lst = db.bookListings.find((l) => l.id === order.listingId);
      if (lst) lst.isAvailable = true;
    }
    if (status === 'Completed') {
      const seller = db.users.find((u) => u.id === order.sellerId);
      if (seller) seller.booksExchangedCount += 1;
    }

    const notifyTarget = order.buyerId === userId ? order.sellerId : order.buyerId;
    db.notifications.unshift({
      id: `ntf_${crypto.randomBytes(6).toString('hex')}`,
      userId: notifyTarget,
      kind: 'order_update',
      title: `Order ${status}`,
      message: `Purchase order #${order.id.slice(-5)} updated to "${status}".`,
      linkTab: 'orders',
      isRead: false,
      createdAt: order.updatedAt,
    });

    saveDb();
    res.json({ order });
  });

  // ======================== MESSAGING ========================
  app.get('/api/messages', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const userId = req.session?.userId;
    const msgs = db.messages
      .filter((m) => m.senderId === userId || m.recipientId === userId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((m) => {
        const sender = db.users.find((u) => u.id === m.senderId);
        const recipient = db.users.find((u) => u.id === m.recipientId);
        const lst = m.listingId ? db.bookListings.find((l) => l.id === m.listingId) : undefined;
        const bk = lst ? db.books.find((b) => b.id === lst.bookId) : undefined;
        return {
          ...m,
          sender: sender ? toPublicUser(sender, db, false) : undefined,
          recipient: recipient ? toPublicUser(recipient, db, false) : undefined,
          listingTitle: bk?.title,
        };
      });
    res.json({ messages: msgs });
  });

  app.post('/api/messages', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const senderId = req.session?.userId;
    if (!senderId) return res.status(401).json({ error: 'Authentication required.' });

    const { recipientId, listingId, exchangeId, orderId, body } = req.body as Record<string, string>;
    if (!recipientId || !body?.trim()) {
      return res.status(400).json({ error: 'Recipient and message text are required.' });
    }
    if (recipientId === senderId) {
      return res.status(400).json({ error: 'Cannot send a message to yourself.' });
    }
    const recipient = db.users.find((u) => u.id === recipientId);
    if (!recipient) return res.status(404).json({ error: 'Recipient not found.' });

    const now = new Date().toISOString();
    const msg = {
      id: `msg_${crypto.randomBytes(6).toString('hex')}`,
      senderId,
      recipientId,
      listingId: listingId || null,
      exchangeId: exchangeId || null,
      orderId: orderId || null,
      body: body.trim().slice(0, 1000),
      isRead: false,
      createdAt: now,
    };
    db.messages.push(msg);

    const sender = db.users.find((u) => u.id === senderId);
    db.notifications.unshift({
      id: `ntf_${crypto.randomBytes(6).toString('hex')}`,
      userId: recipientId,
      kind: 'message',
      title: `New message from ${sender?.name || 'a reader'}`,
      message: body.trim().slice(0, 100),
      linkTab: 'messages',
      isRead: false,
      createdAt: now,
    });

    saveDb();
    res.status(201).json({ message: msg });
  });

  app.patch('/api/messages/read', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const userId = req.session?.userId;
    const { partnerId } = req.body as { partnerId?: string };
    for (const m of db.messages) {
      if (m.recipientId === userId && (!partnerId || m.senderId === partnerId)) {
        m.isRead = true;
      }
    }
    saveDb();
    res.json({ ok: true });
  });

  // ======================== WISHLIST ========================
  app.get('/api/wishlist', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const items = db.wishlists
      .filter((w) => w.userId === req.session?.userId)
      .map((w) => {
        const matched = db.bookListings.filter((l) => {
          if (!l.isAvailable) return false;
          const b = db.books.find((bk) => bk.id === l.bookId);
          if (!b) return false;
          return (
            (w.bookId && b.id === w.bookId) ||
            b.title.toLowerCase().includes(w.titleQuery.toLowerCase())
          );
        });
        return {
          ...w,
          matchedListingCount: matched.length,
        };
      });
    res.json({ wishlist: items });
  });

  app.post('/api/wishlist', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const userId = req.session?.userId;
    if (!userId) return res.status(401).json({ error: 'Sign in required.' });

    const { bookId, titleQuery, authorQuery } = req.body as Record<string, string>;
    if (!titleQuery?.trim()) {
      return res.status(400).json({ error: 'Book title is required for wishlist.' });
    }
    const existing = db.wishlists.find(
      (w) =>
        w.userId === userId &&
        ((bookId && w.bookId === bookId) || w.titleQuery.toLowerCase() === titleQuery.trim().toLowerCase())
    );
    if (existing) {
      return res.json({ item: existing });
    }

    const matchedCount = db.bookListings.filter((l) => {
      if (!l.isAvailable) return false;
      const b = db.books.find((bk) => bk.id === l.bookId);
      return b && (b.id === bookId || b.title.toLowerCase().includes(titleQuery.trim().toLowerCase()));
    }).length;

    const item: WishlistItem = {
      id: `wsh_${crypto.randomBytes(6).toString('hex')}`,
      userId,
      bookId: bookId || null,
      titleQuery: titleQuery.trim().slice(0, 140),
      authorQuery: (authorQuery || '').trim().slice(0, 100),
      notifiedAvailable: matchedCount > 0,
      createdAt: new Date().toISOString(),
    };
    db.wishlists.push(item);
    saveDb();
    res.status(201).json({ item: { ...item, matchedListingCount: matchedCount } });
  });

  app.delete('/api/wishlist/:id', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const idx = db.wishlists.findIndex((w) => w.id === req.params.id && w.userId === req.session?.userId);
    if (idx === -1) return res.status(404).json({ error: 'Wishlist item not found.' });
    db.wishlists.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  // ======================== NOTIFICATIONS, REVIEWS & REPORTS ========================
  app.get('/api/notifications', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const items = db.notifications
      .filter((n) => n.userId === req.session?.userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ notifications: items });
  });

  app.patch('/api/notifications/read', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    for (const n of db.notifications) {
      if (n.userId === req.session?.userId) n.isRead = true;
    }
    saveDb();
    res.json({ ok: true });
  });

  app.post('/api/reviews', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const reviewerId = req.session?.userId;
    if (!reviewerId) return res.status(401).json({ error: 'Sign in required.' });

    const { revieweeId, exchangeId, orderId, rating, comment } = req.body as {
      revieweeId?: string;
      exchangeId?: string;
      orderId?: string;
      rating?: number;
      comment?: string;
    };

    const numRating = Number(rating);
    if (!revieweeId || Number.isNaN(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Rating between 1 and 5 is required.' });
    }
    if (revieweeId === reviewerId) {
      return res.status(400).json({ error: 'You cannot review yourself.' });
    }

    const review = {
      id: `rev_${crypto.randomBytes(6).toString('hex')}`,
      reviewerId,
      revieweeId,
      exchangeId: exchangeId || null,
      orderId: orderId || null,
      rating: Math.round(numRating),
      comment: String(comment || '').trim().slice(0, 500),
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    saveDb();
    res.status(201).json({ review });
  });

  app.post('/api/reports', requireAuth, (req: AuthRequest, res) => {
    const db = getDb();
    const reporterId = req.session?.userId;
    if (!reporterId) return res.status(401).json({ error: 'Sign in required.' });

    const { targetType, targetId, reason, details } = req.body as {
      targetType?: 'listing' | 'user';
      targetId?: string;
      reason?: string;
      details?: string;
    };
    if ((targetType !== 'listing' && targetType !== 'user') || !targetId || !reason?.trim()) {
      return res.status(400).json({ error: 'Valid target and reason are required.' });
    }

    const report = {
      id: `rpt_${crypto.randomBytes(6).toString('hex')}`,
      reporterId,
      targetType,
      targetId,
      reason: reason.trim().slice(0, 120),
      details: String(details || '').trim().slice(0, 500),
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
    db.reports.unshift(report);
    saveDb();
    res.status(201).json({ report });
  });

  // ======================== ADMIN AUTH & MODERATION ========================
  app.get('/api/admin/status', (_req, res) => {
    const db = getDb();
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const isClaimed = hasEnvPasscode || Boolean(db.adminCredential);
    res.json({ isClaimed, usesEnvPasscode: hasEnvPasscode });
  });

  app.post('/api/admin/claim', (req, res) => {
    const db = getDb();
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
      return res.status(403).json({ error: 'Admin passcode is configured on the server.' });
    }
    if (db.adminCredential) {
      return res.status(409).json({ error: 'Admin access has already been claimed.' });
    }
    const { passcode } = req.body as { passcode?: string };
    if (!passcode || passcode.length < 8) {
      return res.status(400).json({ error: 'Choose an admin passcode of at least 8 characters.' });
    }
    const { hash, salt } = hashPassword(passcode);
    db.adminCredential = {
      passcodeHash: hash,
      passcodeSalt: salt,
      claimedAt: new Date().toISOString(),
    };
    saveDb();
    const token = signSessionToken('admin_root', 'admin');
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const { passcode } = req.body as { passcode?: string };
    if (!passcode) return res.status(400).json({ error: 'Admin passcode is required.' });

    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPass);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return res.status(401).json({ error: 'Invalid administrator passcode.' });
      }
      const token = signSessionToken('admin_root', 'admin');
      return res.json({ token });
    }

    const db = getDb();
    if (!db.adminCredential) {
      return res.status(400).json({ error: 'No admin passcode configured yet. Claim admin access first.' });
    }
    if (!verifyPassword(passcode, db.adminCredential.passcodeHash, db.adminCredential.passcodeSalt)) {
      return res.status(401).json({ error: 'Invalid administrator passcode.' });
    }
    const token = signSessionToken('admin_root', 'admin');
    res.json({ token });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = getDb();
    const users = db.users.map((u) => toPublicUser(u, db, true));
    const listings = db.bookListings.map((l) => hydrateListing(l, db));
    const reports = db.reports.map((r) => {
      const reporter = db.users.find((u) => u.id === r.reporterId);
      let targetSummary = r.targetId;
      if (r.targetType === 'listing') {
        const lst = db.bookListings.find((l) => l.id === r.targetId);
        const bk = lst ? db.books.find((b) => b.id === lst.bookId) : undefined;
        targetSummary = bk ? `Listing: ${bk.title}` : `Listing (${r.targetId})`;
      } else {
        const usr = db.users.find((u) => u.id === r.targetId);
        targetSummary = usr ? `User: ${usr.name}` : `User (${r.targetId})`;
      }
      return {
        ...r,
        reporter: reporter ? toPublicUser(reporter, db, false) : undefined,
        targetSummary,
      };
    });
    const transactions = [
      ...db.exchangeRequests.map((e) => ({
        id: e.id,
        type: 'Exchange',
        status: e.status,
        createdAt: e.createdAt,
        summary: `Swap between ${db.users.find((u) => u.id === e.requesterId)?.name || 'Reader'} & ${db.users.find((u) => u.id === e.ownerId)?.name || 'Reader'}`,
      })),
      ...db.purchaseOrders.map((o) => ({
        id: o.id,
        type: 'Purchase',
        status: o.status,
        createdAt: o.createdAt,
        summary: `$${(o.totalCents / 100).toFixed(2)} order from ${db.users.find((u) => u.id === o.sellerId)?.name || 'Seller'}`,
      })),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({
      stats: getPlatformStats(db),
      users,
      listings,
      reports,
      transactions,
    });
  });

  app.patch('/api/admin/users/:id/suspend', requireAdmin, (req, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    user.isSuspended = Boolean((req.body as { isSuspended?: boolean }).isSuspended);
    saveDb();
    res.json({ user: toPublicUser(user, db, true) });
  });

  app.delete('/api/admin/listings/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.bookListings.findIndex((l) => l.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Listing not found.' });
    db.bookListings.splice(idx, 1);
    saveDb();
    res.json({ removed: true });
  });

  app.patch('/api/admin/reports/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const report = db.reports.find((r) => r.id === req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found.' });
    const status = (req.body as { status?: 'open' | 'resolved' | 'dismissed' }).status;
    if (status === 'open' || status === 'resolved' || status === 'dismissed') {
      report.status = status;
    }
    saveDb();
    res.json({ report });
  });

  // ======================== VITE / STATIC SERVING ========================
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use('/src/assets', express.static(path.join(distDir, 'src/assets')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BOOKLOOP server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
