export const BOOK_CONDITIONS = [
  'Like New',
  'Very Good',
  'Good',
  'Acceptable',
] as const;

export type BookCondition = (typeof BOOK_CONDITIONS)[number];

export const TRANSACTION_STATUSES = [
  'Pending',
  'Accepted',
  'Payment Pending',
  'Paid',
  'Shipped',
  'Delivered',
  'Completed',
  'Cancelled',
] as const;

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export interface Genre {
  id: number;
  slug: string;
  name: string;
  description: string;
  listingCount?: number;
}

export interface PublicUser {
  id: string;
  name: string;
  email?: string;
  avatarUrl: string;
  location: string;
  bio: string;
  role: 'reader' | 'admin';
  isSuspended: boolean;
  booksListedCount: number;
  booksExchangedCount: number;
  averageRating: number;
  reviewCount: number;
  createdAt: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  genreId: number;
  genreName?: string;
  synopsis: string;
  coverUrl: string;
  publishedYear: number;
  createdAt: string;
}

export interface BookListing {
  id: string;
  bookId: string;
  ownerId: string;
  condition: BookCondition;
  description: string;
  photoUrl: string;
  location: string;
  exchangeAvailable: boolean;
  purchaseAvailable: boolean;
  priceCents: number | null;
  shippingCents: number;
  isAvailable: boolean;
  viewsCount: number;
  createdAt: string;
  book?: Book;
  owner?: PublicUser;
}

export interface WishlistItem {
  id: string;
  userId: string;
  bookId: string | null;
  titleQuery: string;
  authorQuery: string;
  notifiedAvailable: boolean;
  matchedListingCount?: number;
  createdAt: string;
}

export interface ShippingDetail {
  id: string;
  orderId: string | null;
  exchangeId: string | null;
  userId: string;
  recipientName: string;
  addressLine: string;
  city: string;
  postalCode: string;
  country: string;
  carrier: string;
  trackingCode: string;
  createdAt: string;
}

export interface ExchangeRequest {
  id: string;
  requestedListingId: string;
  offeredListingId: string;
  requesterId: string;
  ownerId: string;
  status: TransactionStatus;
  requesterConfirmed: boolean;
  ownerConfirmed: boolean;
  note: string;
  createdAt: string;
  updatedAt: string;
  requestedListing?: BookListing;
  offeredListing?: BookListing;
  requester?: PublicUser;
  owner?: PublicUser;
  shippingDetails?: ShippingDetail[];
}

export interface PaymentRecord {
  id: string;
  orderId: string | null;
  exchangeId: string | null;
  payerId: string;
  amountCents: number;
  provider: string;
  providerReference: string;
  cardLast4: string;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  createdAt: string;
}

export interface PurchaseOrder {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  bookPriceCents: number;
  shippingCents: number;
  totalCents: number;
  status: TransactionStatus;
  createdAt: string;
  updatedAt: string;
  listing?: BookListing;
  buyer?: PublicUser;
  seller?: PublicUser;
  payment?: PaymentRecord | null;
  shipping?: ShippingDetail | null;
}

export interface MessageItem {
  id: string;
  senderId: string;
  recipientId: string;
  listingId: string | null;
  exchangeId: string | null;
  orderId: string | null;
  body: string;
  isRead: boolean;
  createdAt: string;
  sender?: PublicUser;
  recipient?: PublicUser;
  listingTitle?: string;
}

export interface ReviewItem {
  id: string;
  reviewerId: string;
  revieweeId: string;
  exchangeId: string | null;
  orderId: string | null;
  rating: number;
  comment: string;
  createdAt: string;
  reviewer?: PublicUser;
}

export interface NotificationItem {
  id: string;
  userId: string;
  kind: string;
  title: string;
  message: string;
  linkTab: string;
  isRead: boolean;
  createdAt: string;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  targetType: 'listing' | 'user';
  targetId: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
  reporter?: PublicUser;
  targetSummary?: string;
}

export interface PlatformStats {
  totalBooksListed: number;
  completedExchanges: number;
  activeReaders: number;
  averageRating: number;
  booksSavedFromLandfill: number;
}

export interface CompletedExchangeShowcase {
  id: string;
  readerAName: string;
  readerACity: string;
  bookATitle: string;
  readerBName: string;
  readerBCity: string;
  bookBTitle: string;
  completedAt: string;
}
