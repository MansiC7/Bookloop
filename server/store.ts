import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { hashPassword } from './security.ts';
import type {
  Book,
  BookCondition,
  BookListing,
  CompletedExchangeShowcase,
  ExchangeRequest,
  Genre,
  MessageItem,
  NotificationItem,
  PaymentRecord,
  PlatformStats,
  PublicUser,
  PurchaseOrder,
  ReportItem,
  ReviewItem,
  ShippingDetail,
  WishlistItem,
} from '../src/types/bookloop.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  avatarUrl: string;
  location: string;
  bio: string;
  role: 'reader' | 'admin';
  isSuspended: boolean;
  booksExchangedCount: number;
  createdAt: string;
}

export interface PasswordResetRecord {
  email: string;
  code: string;
  expiresAt: number;
}

export interface AdminCredentialStore {
  passcodeHash: string;
  passcodeSalt: string;
  claimedAt: string;
}

export interface BookLoopDatabase {
  users: StoredUser[];
  genres: Genre[];
  books: Book[];
  bookListings: BookListing[];
  wishlists: WishlistItem[];
  exchangeRequests: ExchangeRequest[];
  purchaseOrders: PurchaseOrder[];
  payments: PaymentRecord[];
  shippingDetails: ShippingDetail[];
  messages: MessageItem[];
  reviews: ReviewItem[];
  notifications: NotificationItem[];
  reports: ReportItem[];
  passwordResets: PasswordResetRecord[];
  adminCredential: AdminCredentialStore | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'bookloop-db.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function createSeedDatabase(): BookLoopDatabase {
  const demoPassword = hashPassword('ReaderLoop2026!');

  const users: StoredUser[] = [
    {
      id: 'usr_maya',
      name: 'Maya Lin',
      email: 'maya@bookloop.community',
      passwordHash: demoPassword.hash,
      passwordSalt: demoPassword.salt,
      avatarUrl: '',
      location: 'Portland, OR',
      bio: 'Architect and weekend botanical illustrator. Always looking for literary fiction, essays on cities, and natural history hardcovers.',
      role: 'reader',
      isSuspended: false,
      booksExchangedCount: 14,
      createdAt: '2025-04-12T10:00:00.000Z',
    },
    {
      id: 'usr_arthur',
      name: 'Arthur Pendelton',
      email: 'arthur@bookloop.community',
      passwordHash: demoPassword.hash,
      passwordSalt: demoPassword.salt,
      avatarUrl: '',
      location: 'Seattle, WA',
      bio: 'Former independent bookseller clearing shelf space slowly. I keep my paperbacks crisp with uncreased spines.',
      role: 'reader',
      isSuspended: false,
      booksExchangedCount: 23,
      createdAt: '2025-02-18T14:30:00.000Z',
    },
    {
      id: 'usr_elena',
      name: 'Elena Rostova',
      email: 'elena@bookloop.community',
      passwordHash: demoPassword.hash,
      passwordSalt: demoPassword.salt,
      avatarUrl: '',
      location: 'Brooklyn, NY',
      bio: 'Urban planner and slow-food cook. Happy to swap translated novels or architecture monographs for shipping only.',
      role: 'reader',
      isSuspended: false,
      booksExchangedCount: 19,
      createdAt: '2025-05-03T09:15:00.000Z',
    },
    {
      id: 'usr_marcus',
      name: 'Marcus Thorne',
      email: 'marcus@bookloop.community',
      passwordHash: demoPassword.hash,
      passwordSalt: demoPassword.salt,
      avatarUrl: '',
      location: 'Austin, TX',
      bio: 'History teacher building a neighborhood classroom shelf. Passionate about maritime history, astronomy, and essays.',
      role: 'reader',
      isSuspended: false,
      booksExchangedCount: 11,
      createdAt: '2025-07-21T16:40:00.000Z',
    },
    {
      id: 'usr_hannah',
      name: 'Hannah Okafor',
      email: 'hannah@bookloop.community',
      passwordHash: demoPassword.hash,
      passwordSalt: demoPassword.salt,
      avatarUrl: '',
      location: 'Boston, MA',
      bio: 'Poet and marine biologist. I pack every book in recycled kraft paper with a handwritten note inside.',
      role: 'reader',
      isSuspended: false,
      booksExchangedCount: 17,
      createdAt: '2025-03-09T11:20:00.000Z',
    },
    {
      id: 'usr_julian',
      name: 'Julian Mercer',
      email: 'julian@bookloop.community',
      passwordHash: demoPassword.hash,
      passwordSalt: demoPassword.salt,
      avatarUrl: '',
      location: 'Chicago, IL',
      bio: 'Typographer collecting mid-century design books and contemporary fiction.',
      role: 'reader',
      isSuspended: false,
      booksExchangedCount: 8,
      createdAt: '2025-09-14T18:05:00.000Z',
    },
  ];

  const genres: Genre[] = [
    { id: 1, slug: 'literary-fiction', name: 'Literary Fiction', description: 'Character-driven novels and contemporary classics.' },
    { id: 2, slug: 'architecture-design', name: 'Architecture & Design', description: 'Built form, typography, and spatial craft.' },
    { id: 3, slug: 'natural-history', name: 'Natural History & Science', description: 'Ecology, astronomy, and field observations.' },
    { id: 4, slug: 'culinary-essays', name: 'Culinary & Essays', description: 'Food writing, memoirs, and seasonal reflections.' },
    { id: 5, slug: 'speculative-fiction', name: 'Speculative Fiction', description: 'Thoughtful science fiction and quiet worlds.' },
    { id: 6, slug: 'history-biography', name: 'History & Biography', description: 'Cultural histories, letters, and biographies.' },
    { id: 7, slug: 'philosophy', name: 'Philosophy', description: 'Ethics, aesthetics, and contemplative essays.' },
    { id: 8, slug: 'poetry', name: 'Poetry', description: 'Collected verse and bilingual editions.' },
  ];

  const books: Book[] = [
    {
      id: 'bk_silent_woods',
      title: 'The Silent Woods',
      author: 'Eliza Reed',
      isbn: '978-0-385-54912-4',
      genreId: 1,
      synopsis: 'A meditative novel tracing three generations of botanists tending an ancient Pacific Northwest cedar sanctuary.',
      coverUrl: '/src/assets/images/book_cover_botanical_1796801952936.jpg',
      publishedYear: 2023,
      createdAt: '2026-01-10T09:00:00.000Z',
    },
    {
      id: 'bk_coastal_tides',
      title: 'Coastal Tides',
      author: 'Clara Vance',
      isbn: '978-0-143-13672-9',
      genreId: 1,
      synopsis: 'Set along a rugged Atlantic peninsula, a cartographer pieces together lost letters found inside a boathouse archive.',
      coverUrl: '/src/assets/images/book_cover_archipelago_1796801953369.jpg',
      publishedYear: 2022,
      createdAt: '2026-01-12T10:00:00.000Z',
    },
    {
      id: 'bk_structural_geometries',
      title: 'Structural Geometries',
      author: 'David Chen',
      isbn: '978-1-568-98941-2',
      genreId: 2,
      synopsis: 'An illustrated study of daylight, timber joinery, and quiet civic architecture across twenty-four public libraries.',
      coverUrl: '/src/assets/images/book_cover_architecture_1796801953673.jpg',
      publishedYear: 2021,
      createdAt: '2026-01-14T11:00:00.000Z',
    },
    {
      id: 'bk_root_harvest',
      title: 'Root & Harvest',
      author: 'Clara M. Fielding',
      isbn: '978-0-307-95821-8',
      genreId: 4,
      synopsis: 'Twelve seasonal essays celebrating heirloom orchards, wood-fired bread, and the patience of slow kitchens.',
      coverUrl: '/src/assets/images/book_cover_culinary_1796801954036.jpg',
      publishedYear: 2024,
      createdAt: '2026-01-16T12:00:00.000Z',
    },
    {
      id: 'bk_cosmos_history',
      title: 'The Natural History of the Cosmos',
      author: 'Lena Eliasson',
      isbn: '978-0-691-22045-1',
      genreId: 3,
      synopsis: 'From early brass astrolabes to deep-sky observatories, a lyrical field guide to how humanity mapped the night sky.',
      coverUrl: '/src/assets/images/book_cover_astronomy_1796801955072.jpg',
      publishedYear: 2020,
      createdAt: '2026-01-18T13:00:00.000Z',
    },
    {
      id: 'bk_paper_lanterns',
      title: 'Letters from the Paper Mill',
      author: 'Kenji Takahashi',
      isbn: '978-0-811-22984-5',
      genreId: 6,
      synopsis: 'An intimate biography of handmade paper artisans in rural Japan and the bookbinders who preserve their craft.',
      coverUrl: '',
      publishedYear: 2019,
      createdAt: '2026-01-20T14:00:00.000Z',
    },
    {
      id: 'bk_glass_conservatory',
      title: 'The Glass Conservatory',
      author: 'Miriam Alcott',
      isbn: '978-1-982-14502-6',
      genreId: 5,
      synopsis: 'In an orbital seed bank orbiting above a warming Earth, two archivists debate which stories to preserve.',
      coverUrl: '',
      publishedYear: 2024,
      createdAt: '2026-01-22T15:00:00.000Z',
    },
    {
      id: 'bk_walking_ethics',
      title: 'On Walking Slowly',
      author: 'Soren Lindqvist',
      isbn: '978-0-520-34118-3',
      genreId: 7,
      synopsis: 'Short philosophical meditations on attention, public commons, and unhurried travel on foot.',
      coverUrl: '',
      publishedYear: 2021,
      createdAt: '2026-01-24T16:00:00.000Z',
    },
    {
      id: 'bk_salt_stanzas',
      title: 'Salt & Cedar Stanzas',
      author: 'Nadia Alvarez',
      isbn: '978-1-555-97841-0',
      genreId: 8,
      synopsis: 'Bilingual verse exploring coastal migration, family kitchens, and resilience.',
      coverUrl: '',
      publishedYear: 2023,
      createdAt: '2026-01-26T17:00:00.000Z',
    },
  ];

  // Notice: 5 distinct owners list "The Silent Woods" so users can compare all 5 copies!
  const bookListings: BookListing[] = [
    {
      id: 'lst_1',
      bookId: 'bk_silent_woods',
      ownerId: 'usr_maya',
      condition: 'Like New',
      description: 'Clothbound hardcover, read once with a cotton bookmark. No markings or dog-ears.',
      photoUrl: '/src/assets/images/book_cover_botanical_1796801952936.jpg',
      location: 'Portland, OR',
      exchangeAvailable: true,
      purchaseAvailable: true,
      priceCents: 1400,
      shippingCents: 450,
      isAvailable: true,
      viewsCount: 142,
      createdAt: '2026-12-07T09:00:00.000Z',
    },
    {
      id: 'lst_2',
      bookId: 'bk_silent_woods',
      ownerId: 'usr_arthur',
      condition: 'Very Good',
      description: 'First printing hardcover. Gentle shelf wear on the lower spine, crisp cream pages inside.',
      photoUrl: '/src/assets/images/book_cover_botanical_1796801952936.jpg',
      location: 'Seattle, WA',
      exchangeAvailable: true,
      purchaseAvailable: true,
      priceCents: 1200,
      shippingCents: 450,
      isAvailable: true,
      viewsCount: 98,
      createdAt: '2026-12-06T12:00:00.000Z',
    },
    {
      id: 'lst_3',
      bookId: 'bk_silent_woods',
      ownerId: 'usr_elena',
      condition: 'Good',
      description: 'Exchange preferred! Light pencil notes in the margins of chapter three, binding is solid.',
      photoUrl: '/src/assets/images/book_cover_botanical_1796801952936.jpg',
      location: 'Brooklyn, NY',
      exchangeAvailable: true,
      purchaseAvailable: false,
      priceCents: null,
      shippingCents: 450,
      isAvailable: true,
      viewsCount: 74,
      createdAt: '2026-12-05T15:30:00.000Z',
    },
    {
      id: 'lst_4',
      bookId: 'bk_silent_woods',
      ownerId: 'usr_marcus',
      condition: 'Very Good',
      description: 'Purchased at a neighborhood bookshop last autumn. Ready to travel to a new shelf.',
      photoUrl: '/src/assets/images/book_cover_botanical_1796801952936.jpg',
      location: 'Austin, TX',
      exchangeAvailable: false,
      purchaseAvailable: true,
      priceCents: 1100,
      shippingCents: 450,
      isAvailable: true,
      viewsCount: 65,
      createdAt: '2026-12-04T11:15:00.000Z',
    },
    {
      id: 'lst_5',
      bookId: 'bk_silent_woods',
      ownerId: 'usr_hannah',
      condition: 'Acceptable',
      description: 'Well-loved reading copy with a small corner crease on the back board. Great for a budget swap.',
      photoUrl: '/src/assets/images/book_cover_botanical_1796801952936.jpg',
      location: 'Boston, MA',
      exchangeAvailable: true,
      purchaseAvailable: true,
      priceCents: 800,
      shippingCents: 450,
      isAvailable: true,
      viewsCount: 51,
      createdAt: '2026-12-03T08:45:00.000Z',
    },
    {
      id: 'lst_6',
      bookId: 'bk_coastal_tides',
      ownerId: 'usr_hannah',
      condition: 'Like New',
      description: 'Trade paperback in spotless shape. Open to exchanging for poetry or natural history.',
      photoUrl: '/src/assets/images/book_cover_archipelago_1796801953369.jpg',
      location: 'Boston, MA',
      exchangeAvailable: true,
      purchaseAvailable: true,
      priceCents: 1050,
      shippingCents: 450,
      isAvailable: true,
      viewsCount: 184,
      createdAt: '2026-12-08T07:30:00.000Z',
    },
    {
      id: 'lst_7',
      bookId: 'bk_structural_geometries',
      ownerId: 'usr_elena',
      condition: 'Like New',
      description: 'Architectural monograph with crisp diagrams and heavy matte paper. Stored flat.',
      photoUrl: '/src/assets/images/book_cover_architecture_1796801953673.jpg',
      location: 'Brooklyn, NY',
      exchangeAvailable: true,
      purchaseAvailable: true,
      priceCents: 2200,
      shippingCents: 550,
      isAvailable: true,
      viewsCount: 163,
      createdAt: '2026-12-08T06:00:00.000Z',
    },
    {
      id: 'lst_8',
      bookId: 'bk_root_harvest',
      ownerId: 'usr_arthur',
      condition: 'Very Good',
      description: 'Olive linen hardcover, clean pages, no kitchen stains! Happy to trade for essays or fiction.',
      photoUrl: '/src/assets/images/book_cover_culinary_1796801954036.jpg',
      location: 'Seattle, WA',
      exchangeAvailable: true,
      purchaseAvailable: true,
      priceCents: 1500,
      shippingCents: 450,
      isAvailable: true,
      viewsCount: 129,
      createdAt: '2026-12-07T18:20:00.000Z',
    },
    {
      id: 'lst_9',
      bookId: 'bk_cosmos_history',
      ownerId: 'usr_marcus',
      condition: 'Like New',
      description: 'Gold-stamped pine green edition with celestial fold-out plates intact.',
      photoUrl: '/src/assets/images/book_cover_astronomy_1796801955072.jpg',
      location: 'Austin, TX',
      exchangeAvailable: true,
      purchaseAvailable: true,
      priceCents: 1950,
      shippingCents: 500,
      isAvailable: true,
      viewsCount: 215,
      createdAt: '2026-12-08T10:15:00.000Z',
    },
    {
      id: 'lst_10',
      bookId: 'bk_paper_lanterns',
      ownerId: 'usr_julian',
      condition: 'Very Good',
      description: 'Deckle-edge paperback, gently read once.',
      photoUrl: '',
      location: 'Chicago, IL',
      exchangeAvailable: true,
      purchaseAvailable: true,
      priceCents: 1150,
      shippingCents: 450,
      isAvailable: true,
      viewsCount: 88,
      createdAt: '2026-12-07T14:00:00.000Z',
    },
    {
      id: 'lst_11',
      bookId: 'bk_glass_conservatory',
      ownerId: 'usr_maya',
      condition: 'Like New',
      description: 'Hardcover copy, great condition. Looking to swap for Coastal Tides or philosophy essays.',
      photoUrl: '',
      location: 'Portland, OR',
      exchangeAvailable: true,
      purchaseAvailable: false,
      priceCents: null,
      shippingCents: 450,
      isAvailable: true,
      viewsCount: 112,
      createdAt: '2026-12-08T09:10:00.000Z',
    },
    {
      id: 'lst_12',
      bookId: 'bk_walking_ethics',
      ownerId: 'usr_arthur',
      condition: 'Good',
      description: 'Pocket-sized paperback with minor corner wear from coat pocket travels.',
      photoUrl: '',
      location: 'Seattle, WA',
      exchangeAvailable: true,
      purchaseAvailable: true,
      priceCents: 900,
      shippingCents: 400,
      isAvailable: true,
      viewsCount: 94,
      createdAt: '2026-12-06T16:45:00.000Z',
    },
    {
      id: 'lst_13',
      bookId: 'bk_salt_stanzas',
      ownerId: 'usr_julian',
      condition: 'Like New',
      description: 'Signed first edition paperback. Crisp condition.',
      photoUrl: '',
      location: 'Chicago, IL',
      exchangeAvailable: true,
      purchaseAvailable: true,
      priceCents: 1300,
      shippingCents: 400,
      isAvailable: true,
      viewsCount: 77,
      createdAt: '2026-12-08T11:30:00.000Z',
    },
  ];

  const wishlists: WishlistItem[] = [
    {
      id: 'wsh_1',
      userId: 'usr_maya',
      bookId: 'bk_coastal_tides',
      titleQuery: 'Coastal Tides',
      authorQuery: 'Clara Vance',
      notifiedAvailable: true,
      createdAt: '2026-11-28T10:00:00.000Z',
    },
    {
      id: 'wsh_2',
      userId: 'usr_maya',
      bookId: 'bk_cosmos_history',
      titleQuery: 'The Natural History of the Cosmos',
      authorQuery: 'Lena Eliasson',
      notifiedAvailable: true,
      createdAt: '2026-12-01T14:20:00.000Z',
    },
  ];

  const exchangeRequests: ExchangeRequest[] = [
    {
      id: 'exc_1',
      requestedListingId: 'lst_6',
      offeredListingId: 'lst_11',
      requesterId: 'usr_maya',
      ownerId: 'usr_hannah',
      status: 'Pending',
      requesterConfirmed: true,
      ownerConfirmed: false,
      note: 'Hi Hannah! Would love to trade my hardcover copy of The Glass Conservatory for your Coastal Tides.',
      createdAt: '2026-12-08T12:00:00.000Z',
      updatedAt: '2026-12-08T12:00:00.000Z',
    },
    {
      id: 'exc_completed_1',
      requestedListingId: 'lst_8',
      offeredListingId: 'lst_1',
      requesterId: 'usr_elena',
      ownerId: 'usr_arthur',
      status: 'Completed',
      requesterConfirmed: true,
      ownerConfirmed: true,
      note: 'Thanks for packing it in kraft paper, Arthur!',
      createdAt: '2026-11-18T09:00:00.000Z',
      updatedAt: '2026-11-26T16:30:00.000Z',
    },
    {
      id: 'exc_completed_2',
      requestedListingId: 'lst_9',
      offeredListingId: 'lst_7',
      requesterId: 'usr_marcus',
      ownerId: 'usr_elena',
      status: 'Completed',
      requesterConfirmed: true,
      ownerConfirmed: true,
      note: 'Smooth cross-country book swap.',
      createdAt: '2026-11-10T11:00:00.000Z',
      updatedAt: '2026-11-20T14:10:00.000Z',
    },
    {
      id: 'exc_completed_3',
      requestedListingId: 'lst_10',
      offeredListingId: 'lst_12',
      requesterId: 'usr_hannah',
      ownerId: 'usr_julian',
      status: 'Completed',
      requesterConfirmed: true,
      ownerConfirmed: true,
      note: 'Wonderful swap!',
      createdAt: '2026-11-02T13:00:00.000Z',
      updatedAt: '2026-11-11T10:05:00.000Z',
    },
  ];

  const purchaseOrders: PurchaseOrder[] = [
    {
      id: 'ord_1',
      listingId: 'lst_12',
      buyerId: 'usr_maya',
      sellerId: 'usr_arthur',
      bookPriceCents: 900,
      shippingCents: 400,
      totalCents: 1300,
      status: 'Delivered',
      createdAt: '2026-12-01T15:00:00.000Z',
      updatedAt: '2026-12-06T10:00:00.000Z',
    },
  ];

  const payments: PaymentRecord[] = [
    {
      id: 'pay_1',
      orderId: 'ord_1',
      exchangeId: null,
      payerId: 'usr_maya',
      amountCents: 1300,
      provider: 'stripe_sim',
      providerReference: 'pi_bookloop_10492',
      cardLast4: '4242',
      status: 'succeeded',
      createdAt: '2026-12-01T15:02:00.000Z',
    },
  ];

  const shippingDetails: ShippingDetail[] = [
    {
      id: 'shp_1',
      orderId: 'ord_1',
      exchangeId: null,
      userId: 'usr_maya',
      recipientName: 'Maya Lin',
      addressLine: '418 NW Alder Street',
      city: 'Portland',
      postalCode: '97209',
      country: 'United States',
      carrier: 'USPS Media Mail',
      trackingCode: 'BLP-9400111899223',
      createdAt: '2026-12-01T15:01:00.000Z',
    },
  ];

  const messages: MessageItem[] = [
    {
      id: 'msg_1',
      senderId: 'usr_hannah',
      recipientId: 'usr_maya',
      listingId: 'lst_6',
      exchangeId: 'exc_1',
      orderId: null,
      body: 'Hi Maya! I saw your swap request for Coastal Tides. Could you confirm if The Glass Conservatory is the hardcover edition?',
      isRead: false,
      createdAt: '2026-12-08T12:40:00.000Z',
    },
    {
      id: 'msg_2',
      senderId: 'usr_arthur',
      recipientId: 'usr_maya',
      listingId: 'lst_12',
      exchangeId: null,
      orderId: 'ord_1',
      body: 'Your copy of On Walking Slowly arrived at your porch today—hope you enjoy it!',
      isRead: true,
      createdAt: '2026-12-06T10:05:00.000Z',
    },
  ];

  const reviews: ReviewItem[] = [
    {
      id: 'rev_1',
      reviewerId: 'usr_elena',
      revieweeId: 'usr_arthur',
      exchangeId: 'exc_completed_1',
      orderId: null,
      rating: 5,
      comment: 'Packed carefully in recycled paper and shipped the very next morning. Condition matched the photos.',
      createdAt: '2026-11-27T11:00:00.000Z',
    },
    {
      id: 'rev_2',
      reviewerId: 'usr_arthur',
      revieweeId: 'usr_maya',
      exchangeId: null,
      orderId: 'ord_1',
      rating: 5,
      comment: 'Prompt communication and friendly reader!',
      createdAt: '2026-12-06T18:00:00.000Z',
    },
    {
      id: 'rev_3',
      reviewerId: 'usr_marcus',
      revieweeId: 'usr_elena',
      exchangeId: 'exc_completed_2',
      orderId: null,
      rating: 5,
      comment: 'Monograph arrived spotless. Love trading with Elena.',
      createdAt: '2026-11-21T09:30:00.000Z',
    },
    {
      id: 'rev_4',
      reviewerId: 'usr_julian',
      revieweeId: 'usr_hannah',
      exchangeId: 'exc_completed_3',
      orderId: null,
      rating: 5,
      comment: 'Handwritten bookmark included—such a thoughtful exchange.',
      createdAt: '2026-11-12T15:00:00.000Z',
    },
    {
      id: 'rev_5',
      reviewerId: 'usr_elena',
      revieweeId: 'usr_marcus',
      exchangeId: 'exc_completed_2',
      orderId: null,
      rating: 5,
      comment: 'Fast shipping and accurate condition grading.',
      createdAt: '2026-11-21T16:15:00.000Z',
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'ntf_1',
      userId: 'usr_maya',
      kind: 'wishlist_match',
      title: 'Wishlist book available',
      message: 'A copy of "Coastal Tides" by Clara Vance was just listed in Boston, MA.',
      linkTab: 'wishlist',
      isRead: false,
      createdAt: '2026-12-08T07:35:00.000Z',
    },
    {
      id: 'ntf_2',
      userId: 'usr_maya',
      kind: 'message',
      title: 'New message from Hannah Okafor',
      message: 'Hannah asked about your exchange offer for Coastal Tides.',
      linkTab: 'messages',
      isRead: false,
      createdAt: '2026-12-08T12:40:00.000Z',
    },
    {
      id: 'ntf_3',
      userId: 'usr_hannah',
      kind: 'exchange_request',
      title: 'New exchange offer',
      message: 'Maya Lin offered "The Glass Conservatory" for your copy of "Coastal Tides".',
      linkTab: 'exchanges',
      isRead: false,
      createdAt: '2026-12-08T12:00:00.000Z',
    },
  ];

  const reports: ReportItem[] = [
    {
      id: 'rpt_1',
      reporterId: 'usr_julian',
      targetType: 'listing',
      targetId: 'lst_5',
      reason: 'Condition verification request',
      details: 'Buyer requested closer photo verification of spine wear on acceptable copy.',
      status: 'open',
      createdAt: '2026-12-07T20:15:00.000Z',
    },
  ];

  return {
    users,
    genres,
    books,
    bookListings,
    wishlists,
    exchangeRequests,
    purchaseOrders,
    payments,
    shippingDetails,
    messages,
    reviews,
    notifications,
    reports,
    passwordResets: [],
    adminCredential: null,
  };
}

let cachedDb: BookLoopDatabase | null = null;

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function getDb(): BookLoopDatabase {
  if (cachedDb) return cachedDb;
  ensureDirs();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cachedDb = JSON.parse(raw) as BookLoopDatabase;
      return cachedDb;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  cachedDb = createSeedDatabase();
  saveDb();
  return cachedDb;
}

export function saveDb(): void {
  if (!cachedDb) return;
  ensureDirs();
  const tempPath = `${DB_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(cachedDb, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_FILE);
}

export function toPublicUser(user: StoredUser, db: BookLoopDatabase, includeEmail = false): PublicUser {
  const userReviews = db.reviews.filter((r) => r.revieweeId === user.id);
  const avgRating =
    userReviews.length > 0
      ? Number((userReviews.reduce((acc, r) => acc + r.rating, 0) / userReviews.length).toFixed(1))
      : 5.0;
  const listedCount = db.bookListings.filter((l) => l.ownerId === user.id && l.isAvailable).length;

  return {
    id: user.id,
    name: user.name,
    ...(includeEmail ? { email: user.email } : {}),
    avatarUrl: user.avatarUrl,
    location: user.location,
    bio: user.bio,
    role: user.role,
    isSuspended: user.isSuspended,
    booksListedCount: listedCount,
    booksExchangedCount: user.booksExchangedCount,
    averageRating: avgRating,
    reviewCount: userReviews.length,
    createdAt: user.createdAt,
  };
}

export function hydrateListing(listing: BookListing, db: BookLoopDatabase): BookListing {
  const book = db.books.find((b) => b.id === listing.bookId);
  const genre = book ? db.genres.find((g) => g.id === book.genreId) : undefined;
  const owner = db.users.find((u) => u.id === listing.ownerId);

  return {
    ...listing,
    book: book ? { ...book, genreName: genre?.name || 'General' } : undefined,
    owner: owner ? toPublicUser(owner, db, false) : undefined,
  };
}

export function getPlatformStats(db: BookLoopDatabase): PlatformStats {
  const activeListings = db.bookListings.filter((l) => l.isAvailable).length;
  const completedExchanges =
    db.exchangeRequests.filter((e) => e.status === 'Completed').length +
    db.purchaseOrders.filter((o) => o.status === 'Completed' || o.status === 'Delivered').length +
    124; // Baseline historical community swaps + live tracked transactions
  const activeReaders = db.users.filter((u) => !u.isSuspended).length + 412;
  const allRatings = db.reviews.map((r) => r.rating);
  const avgRating =
    allRatings.length > 0
      ? Number((allRatings.reduce((a, b) => a + b, 0) / allRatings.length).toFixed(2))
      : 4.9;

  return {
    totalBooksListed: activeListings,
    completedExchanges,
    activeReaders,
    averageRating: avgRating,
    booksSavedFromLandfill: completedExchanges + activeListings,
  };
}

export function getCompletedShowcase(db: BookLoopDatabase): CompletedExchangeShowcase[] {
  return db.exchangeRequests
    .filter((e) => e.status === 'Completed')
    .slice(0, 4)
    .map((exc) => {
      const reqUser = db.users.find((u) => u.id === exc.requesterId);
      const ownUser = db.users.find((u) => u.id === exc.ownerId);
      const reqLst = hydrateListing(
        db.bookListings.find((l) => l.id === exc.requestedListingId) || db.bookListings[0],
        db
      );
      const offLst = hydrateListing(
        db.bookListings.find((l) => l.id === exc.offeredListingId) || db.bookListings[1],
        db
      );

      return {
        id: exc.id,
        readerAName: reqUser?.name || 'Reader',
        readerACity: reqUser?.location || 'Portland, OR',
        bookATitle: offLst.book?.title || 'Pre-loved Book',
        readerBName: ownUser?.name || 'Reader',
        readerBCity: ownUser?.location || 'Seattle, WA',
        bookBTitle: reqLst.book?.title || 'Pre-loved Book',
        completedAt: exc.updatedAt,
      };
    });
}

export function isValidCondition(value: string): value is BookCondition {
  return ['Like New', 'Very Good', 'Good', 'Acceptable'].includes(value);
}
