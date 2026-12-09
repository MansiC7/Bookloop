import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Flag,
  MapPin,
  MessageSquare,
  Repeat,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import { apiRequest, formatMoney } from '../lib/api';
import type { BookListing, PublicUser, ReviewItem } from '../types/bookloop';
import { BookCover } from './BookCover';

interface BookDetailModalProps {
  listingId: string;
  currentUser: PublicUser | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onOpenOwnerProfile: (userId: string) => void;
  onTransactionCreated: (targetTab: 'exchanges' | 'orders' | 'messages' | 'wishlist') => void;
}

export const BookDetailModal: React.FC<BookDetailModalProps> = ({
  listingId,
  currentUser,
  onClose,
  onRequireAuth,
  onOpenOwnerProfile,
  onTransactionCreated,
}) => {
  const [activeId, setActiveId] = useState(listingId);
  const [listing, setListing] = useState<BookListing | null>(null);
  const [allCopies, setAllCopies] = useState<BookListing[]>([]);
  const [ownerReviews, setOwnerReviews] = useState<ReviewItem[]>([]);
  const [myShelf, setMyShelf] = useState<BookListing[]>([]);
  const [loading, setLoading] = useState(true);

  const [panel, setPanel] = useState<'none' | 'exchange' | 'purchase' | 'message' | 'report'>('none');
  const [offeredListingId, setOfferedListingId] = useState('');
  const [exchangeNote, setExchangeNote] = useState('');
  const [recipientName, setRecipientName] = useState(currentUser?.name || '');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState(currentUser?.location || '');
  const [postalCode, setPostalCode] = useState('');
  const [cardLast4Input, setCardLast4Input] = useState('4242');
  const [messageBody, setMessageBody] = useState('');
  const [reportReason, setReportReason] = useState('Misleading condition description');
  const [reportDetails, setReportDetails] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [wishSaved, setWishSaved] = useState(false);

  useEffect(() => {
    setLoading(true);
    setFeedback('');
    setError('');
    setPanel('none');
    apiRequest<{
      listing: BookListing;
      allCopiesForBook: BookListing[];
      ownerReviews: ReviewItem[];
    }>(`/api/listings/${activeId}`)
      .then((res) => {
        setListing(res.listing);
        setAllCopies(res.allCopiesForBook);
        setOwnerReviews(res.ownerReviews);
      })
      .finally(() => setLoading(false));
  }, [activeId]);

  useEffect(() => {
    if (!currentUser) {
      setMyShelf([]);
      return;
    }
    setRecipientName(currentUser.name);
    setCity(currentUser.location);
    apiRequest<{ listings: BookListing[] }>('/api/my-books')
      .then((res) => {
        const available = res.listings.filter((l) => l.isAvailable);
        setMyShelf(available);
        if (available[0]) setOfferedListingId(available[0].id);
      })
      .catch(() => {});
  }, [currentUser]);

  async function handleSaveWishlist() {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!listing?.book) return;
    await apiRequest('/api/wishlist', {
      method: 'POST',
      body: JSON.stringify({
        bookId: listing.book.id,
        titleQuery: listing.book.title,
        authorQuery: listing.book.author,
      }),
    });
    setWishSaved(true);
  }

  async function handleExchangeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!listing || !offeredListingId) return;
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/exchanges', {
        method: 'POST',
        body: JSON.stringify({
          requestedListingId: listing.id,
          offeredListingId,
          note: exchangeNote,
          shippingAddress: addressLine
            ? { recipientName, addressLine, city, postalCode }
            : undefined,
        }),
      });
      onTransactionCreated('exchanges');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send exchange request.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePurchaseSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!listing) return;
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing.id,
          shippingAddress: { recipientName, addressLine, city, postalCode },
          cardLast4: cardLast4Input.slice(-4),
        }),
      });
      onTransactionCreated('orders');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Purchase failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMessageSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!listing?.owner || !messageBody.trim()) return;
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          recipientId: listing.owner.id,
          listingId: listing.id,
          body: messageBody,
        }),
      });
      setMessageBody('');
      setPanel('none');
      setFeedback(`Message sent to ${listing.owner.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!listing) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'listing',
          targetId: listing.id,
          reason: reportReason,
          details: reportDetails,
        }),
      });
      setPanel('none');
      setFeedback('Report submitted for moderator review.');
    } finally {
      setSubmitting(false);
    }
  }

  const isOwnListing = Boolean(currentUser && listing && currentUser.id === listing.ownerId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Book listing details"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#FAF7F2] border border-[#DED6C8] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#DED6C8] bg-[#FAF7F2]/95 px-6 py-4 backdrop-blur-xs">
          <p className="text-xs font-medium text-[#556158]">
            {listing?.book?.genreName || 'Book Details'}
            {listing?.book?.isbn ? (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-mono">ISBN {listing.book.isbn}</span>
              </>
            ) : null}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close book detail view"
            className="p-2 rounded-lg text-[#556158] hover:bg-[#EFE9DD] hover:text-[#1B241E]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading || !listing ? (
          <div className="p-12 text-center text-sm text-[#556158]">Loading book details...</div>
        ) : (
          <div className="p-6 space-y-8">
            {feedback && (
              <div className="rounded-lg border border-[#1B4332]/30 bg-[#E6EFEA] px-4 py-3 text-xs text-[#1B4332]">
                {feedback}
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-[#C25E38]/40 bg-[#F7EAE4] px-4 py-3 text-xs text-[#7D351B]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
              <div className="md:col-span-5">
                <BookCover
                  title={listing.book?.title || ''}
                  author={listing.book?.author || ''}
                  genreName={listing.book?.genreName}
                  src={listing.photoUrl || listing.book?.coverUrl}
                  className="w-full aspect-[3/4] rounded-xl border border-[#DED6C8]"
                />
              </div>

              <div className="md:col-span-7 flex flex-col justify-between gap-6">
                <div>
                  <p className="text-xs font-medium text-[#C25E38]">
                    Condition: {listing.condition}
                    <span aria-hidden="true"> · </span>
                    {listing.location}
                  </p>
                  <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1B241E]">
                    {listing.book?.title}
                  </h2>
                  <p className="mt-1 text-base text-[#556158]">by {listing.book?.author}</p>

                  <p className="mt-4 text-sm leading-relaxed text-[#1B241E]">
                    {listing.description}
                  </p>
                  {listing.book?.synopsis && (
                    <p className="mt-3 text-xs leading-relaxed text-[#556158]">
                      About this book: {listing.book.synopsis}
                    </p>
                  )}

                  {/* Owner bar */}
                  {listing.owner && (
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-3.5">
                      <button
                        type="button"
                        onClick={() => onOpenOwnerProfile(listing.owner!.id)}
                        className="flex items-center gap-3 text-left group"
                      >
                        <div className="w-10 h-10 rounded-full bg-[#1B4332] text-[#FAF7F2] flex items-center justify-center font-serif text-base font-semibold">
                          {listing.owner.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#1B241E] group-hover:underline">
                            {listing.owner.name}
                          </p>
                          <p className="text-xs text-[#556158] flex items-center gap-1.5">
                            <MapPin className="w-3 h-3" />
                            <span>{listing.owner.location}</span>
                            <span aria-hidden="true">·</span>
                            <Star className="w-3 h-3 fill-[#C25E38] text-[#C25E38]" />
                            <span className="tabular-nums">
                              {listing.owner.averageRating.toFixed(1)} ({listing.owner.reviewCount})
                            </span>
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2">
                        {!isOwnListing && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!currentUser) return onRequireAuth();
                              setPanel(panel === 'message' ? 'none' : 'message');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED6C8] bg-white px-3 py-1.5 text-xs font-medium text-[#1B241E] hover:border-[#1B4332]"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Message</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleSaveWishlist}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED6C8] bg-white px-3 py-1.5 text-xs font-medium text-[#1B241E] hover:border-[#1B4332]"
                        >
                          {wishSaved ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#1B4332]" />
                              <span>Saved</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-3.5 h-3.5" />
                              <span>Wishlist</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary Transaction Actions */}
                <div className="pt-4 border-t border-[#DED6C8] space-y-3">
                  {isOwnListing ? (
                    <p className="text-xs text-[#556158]">
                      This copy is on your personal bookshelf. Manage or edit it from your
                      Dashboard.
                    </p>
                  ) : !listing.isAvailable ? (
                    <p className="text-sm font-medium text-[#C25E38]">
                      This copy is currently reserved or completed.
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      {listing.exchangeAvailable && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!currentUser) return onRequireAuth();
                            setPanel(panel === 'exchange' ? 'none' : 'exchange');
                          }}
                          className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-5 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#2D6A4F] transition-colors"
                        >
                          <Repeat className="w-4 h-4" />
                          <span>Request Exchange (Shipping Only)</span>
                        </button>
                      )}

                      {listing.purchaseAvailable && listing.priceCents !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!currentUser) return onRequireAuth();
                            setPanel(panel === 'purchase' ? 'none' : 'purchase');
                          }}
                          className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 rounded-lg border border-[#1B4332] bg-[#F4EFE6] px-5 py-3 text-sm font-medium text-[#1B4332] hover:bg-[#E9E1D4] transition-colors tabular-nums"
                        >
                          <ShoppingBag className="w-4 h-4" />
                          <span>Buy Copy · {formatMoney(listing.priceCents)}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {!isOwnListing && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUser) return onRequireAuth();
                          setPanel(panel === 'report' ? 'none' : 'report');
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-[#556158] hover:text-[#C25E38]"
                      >
                        <Flag className="w-3 h-3" />
                        <span>Report listing</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* OPTION A: EXCHANGE WORKFLOW PANEL */}
            {panel === 'exchange' && (
              <form
                onSubmit={handleExchangeSubmit}
                className="rounded-xl border border-[#1B4332]/30 bg-[#F4EFE6] p-5 space-y-4"
              >
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#1B241E]">
                    Propose a Book Exchange
                  </h3>
                  <p className="mt-1 text-xs text-[#556158]">
                    Select a book from your own shelf to offer {listing.owner?.name}. Both readers
                    confirm before the swap becomes active, and each covers their own postage.
                  </p>
                </div>

                {myShelf.length === 0 ? (
                  <div className="rounded-lg border border-[#DED6C8] bg-white p-4 text-xs text-[#556158]">
                    You do not have any available books on your shelf yet. Add a book to your
                    shelf first to propose an exchange, or purchase this copy directly.
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-[#1B241E] mb-1">
                        Select Book from Your Shelf to Offer
                      </label>
                      <select
                        required
                        value={offeredListingId}
                        onChange={(e) => setOfferedListingId(e.target.value)}
                        className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
                      >
                        {myShelf.map((mine) => (
                          <option key={mine.id} value={mine.id}>
                            {mine.book?.title} by {mine.book?.author} ({mine.condition})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="Your recipient name"
                        className="rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={addressLine}
                        onChange={(e) => setAddressLine(e.target.value)}
                        placeholder="Shipping street address (optional now)"
                        className="rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="City, State"
                        className="rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="Postal / ZIP code"
                        className="rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-xs font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#1B241E] mb-1">
                        Note to {listing.owner?.name}
                      </label>
                      <textarea
                        rows={2}
                        value={exchangeNote}
                        onChange={(e) => setExchangeNote(e.target.value)}
                        placeholder="Say hello and mention when you can ship..."
                        className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPanel('none')}
                        className="px-4 py-2 text-xs text-[#556158]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-lg bg-[#1B4332] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#2D6A4F]"
                      >
                        {submitting ? 'Sending...' : 'Send Exchange Request'}
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}

            {/* OPTION B: PURCHASE CHECKOUT PANEL */}
            {panel === 'purchase' && listing.priceCents !== null && (
              <form
                onSubmit={handlePurchaseSubmit}
                className="rounded-xl border border-[#1B4332]/30 bg-[#F4EFE6] p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#DED6C8]">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#1B241E]">
                      Purchase Summary
                    </h3>
                    <p className="text-xs text-[#556158]">
                      Transparent owner pricing + USPS Media Mail shipping.
                    </p>
                  </div>
                  <div className="text-right text-xs space-y-0.5 tabular-nums">
                    <p className="text-[#556158]">
                      Book Price: <strong className="text-[#1B241E]">{formatMoney(listing.priceCents)}</strong>
                    </p>
                    <p className="text-[#556158]">
                      Shipping: <strong className="text-[#1B241E]">{formatMoney(listing.shippingCents)}</strong>
                    </p>
                    <p className="text-sm font-semibold text-[#1B4332]">
                      Total: {formatMoney(listing.priceCents + listing.shippingCents)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#1B241E] mb-1">
                      Recipient Name
                    </label>
                    <input
                      type="text"
                      required
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1B241E] mb-1">
                      Street Address
                    </label>
                    <input
                      type="text"
                      required
                      value={addressLine}
                      onChange={(e) => setAddressLine(e.target.value)}
                      placeholder="123 Maple Street"
                      className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1B241E] mb-1">City</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1B241E] mb-1">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="97209"
                      className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-[#DED6C8] bg-white p-3.5">
                  <label className="block text-xs font-medium text-[#1B241E] mb-1">
                    Checkout Authorization (Last 4 digits reference — tokenized, raw card data is never stored)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    pattern="[0-9]{4}"
                    required
                    value={cardLast4Input}
                    onChange={(e) => setCardLast4Input(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="w-32 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1.5 text-sm font-mono tabular-nums"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPanel('none')}
                    className="px-4 py-2 text-xs text-[#556158]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#2D6A4F] tabular-nums"
                  >
                    {submitting
                      ? 'Processing...'
                      : `Confirm & Pay ${formatMoney(listing.priceCents + listing.shippingCents)}`}
                  </button>
                </div>
              </form>
            )}

            {/* MESSAGE OWNER PANEL */}
            {panel === 'message' && listing.owner && (
              <form
                onSubmit={handleMessageSubmit}
                className="rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-5 space-y-3"
              >
                <h3 className="font-serif text-lg font-semibold text-[#1B241E]">
                  Message {listing.owner.name}
                </h3>
                <textarea
                  rows={3}
                  required
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder={`Ask about ${listing.book?.title}'s condition, binding, or shipping timing...`}
                  className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPanel('none')}
                    className="px-3 py-1.5 text-xs text-[#556158]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-[#FAF7F2]"
                  >
                    Send Message
                  </button>
                </div>
              </form>
            )}

            {/* REPORT LISTING PANEL */}
            {panel === 'report' && (
              <form
                onSubmit={handleReportSubmit}
                className="rounded-xl border border-[#C25E38]/40 bg-[#F7EAE4] p-5 space-y-3"
              >
                <h3 className="font-serif text-lg font-semibold text-[#1B241E]">
                  Report Inappropriate Listing
                </h3>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-xs"
                >
                  <option>Misleading condition description</option>
                  <option>Counterfeit or damaged beyond acceptable</option>
                  <option>Prohibited content</option>
                  <option>Suspected spam or scam</option>
                </select>
                <textarea
                  rows={2}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide details for our community moderators..."
                  className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPanel('none')}
                    className="px-3 py-1.5 text-xs text-[#556158]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-[#C25E38] px-4 py-2 text-xs font-medium text-white"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}

            {/* MULTI-OWNER COPY COMPARISON TABLE */}
            {allCopies.length > 1 && (
              <div className="pt-4 border-t border-[#DED6C8]">
                <h3 className="font-serif text-xl font-semibold text-[#1B241E]">
                  Compare All {allCopies.length} Community Copies of “{listing.book?.title}”
                </h3>
                <p className="mt-1 text-xs text-[#556158]">
                  Different readers own this title across different cities and conditions. Select any
                  row to view that copy.
                </p>

                <div className="mt-4 overflow-x-auto rounded-xl border border-[#DED6C8]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F4EFE6] text-[#556158] border-b border-[#DED6C8]">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">Owner</th>
                        <th className="py-2.5 px-3 font-medium">Location</th>
                        <th className="py-2.5 px-3 font-medium">Condition</th>
                        <th className="py-2.5 px-3 font-medium">Options</th>
                        <th className="py-2.5 px-3 font-medium text-right">Price</th>
                        <th className="py-2.5 px-3 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DED6C8] bg-white">
                      {allCopies.map((copy) => {
                        const selected = copy.id === listing.id;
                        return (
                          <tr
                            key={copy.id}
                            className={selected ? 'bg-[#E6EFEA]/60' : 'hover:bg-[#FAF7F2]'}
                          >
                            <td className="py-2.5 px-3 font-medium text-[#1B241E]">
                              {copy.owner?.name}
                              <span className="ml-1.5 text-[#556158] tabular-nums">
                                ({copy.owner?.averageRating.toFixed(1)}★)
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-[#556158]">{copy.location}</td>
                            <td className="py-2.5 px-3 text-[#1B241E]">{copy.condition}</td>
                            <td className="py-2.5 px-3 text-[#556158]">
                              {copy.exchangeAvailable && copy.purchaseAvailable
                                ? 'Exchange / Buy'
                                : copy.exchangeAvailable
                                  ? 'Exchange Only'
                                  : 'Buy Only'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1B241E]">
                              {copy.purchaseAvailable ? formatMoney(copy.priceCents) : 'Swap'}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {selected ? (
                                <span className="font-medium text-[#1B4332]">Viewing</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setActiveId(copy.id)}
                                  className="font-medium text-[#1B4332] hover:underline"
                                >
                                  Inspect Copy
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Owner reviews preview */}
            {ownerReviews.length > 0 && (
              <div className="pt-4 border-t border-[#DED6C8]">
                <h3 className="font-serif text-lg font-semibold text-[#1B241E]">
                  Recent Reviews for {listing.owner?.name}
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ownerReviews.slice(0, 4).map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-lg border border-[#DED6C8] bg-white p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between text-[#556158]">
                        <span className="font-medium text-[#1B241E]">
                          {rev.reviewer?.name || 'Reader'}
                        </span>
                        <span className="tabular-nums text-[#C25E38]">{rev.rating}/5 ★</span>
                      </div>
                      <p className="mt-1.5 text-[#1B241E] leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
