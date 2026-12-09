import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Heart,
  MessageSquare,
  Package,
  Plus,
  Repeat,
  Settings,
  ShoppingBag,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiRequest, formatDate, formatMoney } from '../lib/api';
import type {
  BookListing,
  ExchangeRequest,
  Genre,
  MessageItem,
  NotificationItem,
  PublicUser,
  PurchaseOrder,
  TransactionStatus,
  WishlistItem,
} from '../types/bookloop';
import { BookCover } from './BookCover';

export type DashboardTab =
  | 'books'
  | 'wishlist'
  | 'exchanges'
  | 'orders'
  | 'active'
  | 'completed'
  | 'messages'
  | 'notifications'
  | 'settings';

interface DashboardPageProps {
  user: PublicUser;
  genres: Genre[];
  activeTab: DashboardTab;
  onChangeTab: (tab: DashboardTab) => void;
  onUserUpdated: (user: PublicUser) => void;
  onOpenAddBook: () => void;
  onOpenEditBook: (listing: BookListing) => void;
  onSelectListing: (listing: BookListing) => void;
  onLogout: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  activeTab,
  onChangeTab,
  onUserUpdated,
  onOpenAddBook,
  onOpenEditBook,
  onLogout,
}) => {
  const [myBooks, setMyBooks] = useState<BookListing[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [exchanges, setExchanges] = useState<ExchangeRequest[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Wishlist add form
  const [wishTitle, setWishTitle] = useState('');
  const [wishAuthor, setWishAuthor] = useState('');

  // Messaging composer
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');
  const [replyText, setReplyText] = useState('');

  // Review modal state
  const [reviewTarget, setReviewTarget] = useState<{
    revieweeId: string;
    revieweeName: string;
    exchangeId?: string;
    orderId?: string;
  } | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  // Settings form
  const [profName, setProfName] = useState(user.name);
  const [profLocation, setProfLocation] = useState(user.location);
  const [profBio, setProfBio] = useState(user.bio);
  const [profAvatar, setProfAvatar] = useState(user.avatarUrl);
  const [profSaved, setProfSaved] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, wRes, eRes, oRes, mRes, nRes] = await Promise.all([
        apiRequest<{ listings: BookListing[] }>('/api/my-books'),
        apiRequest<{ wishlist: WishlistItem[] }>('/api/wishlist'),
        apiRequest<{ exchanges: ExchangeRequest[] }>('/api/exchanges'),
        apiRequest<{ orders: PurchaseOrder[] }>('/api/orders'),
        apiRequest<{ messages: MessageItem[] }>('/api/messages'),
        apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
      ]);
      setMyBooks(bRes.listings);
      setWishlist(wRes.wishlist);
      setExchanges(eRes.exchanges);
      setOrders(oRes.orders);
      setMessages(mRes.messages);
      setNotifications(nRes.notifications);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    setProfName(user.name);
    setProfLocation(user.location);
    setProfBio(user.bio);
    setProfAvatar(user.avatarUrl);
  }, [user]);

  async function deleteListing(id: string) {
    await apiRequest(`/api/listings/${id}`, { method: 'DELETE' });
    setMyBooks((prev) => prev.filter((b) => b.id !== id));
  }

  async function toggleListingAvailability(listing: BookListing) {
    const res = await apiRequest<{ listing: BookListing }>(`/api/listings/${listing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable: !listing.isAvailable }),
    });
    setMyBooks((prev) => prev.map((b) => (b.id === listing.id ? res.listing : b)));
  }

  async function addWishlist(e: React.FormEvent) {
    e.preventDefault();
    if (!wishTitle.trim()) return;
    const res = await apiRequest<{ item: WishlistItem }>('/api/wishlist', {
      method: 'POST',
      body: JSON.stringify({ titleQuery: wishTitle, authorQuery: wishAuthor }),
    });
    setWishlist((prev) => [res.item, ...prev.filter((w) => w.id !== res.item.id)]);
    setWishTitle('');
    setWishAuthor('');
  }

  async function removeWishlist(id: string) {
    await apiRequest(`/api/wishlist/${id}`, { method: 'DELETE' });
    setWishlist((prev) => prev.filter((w) => w.id !== id));
  }

  async function updateExchange(
    id: string,
    payload: { action?: string; status?: TransactionStatus }
  ) {
    await apiRequest(`/api/exchanges/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    await loadAll();
  }

  async function updateOrderStatus(id: string, status: TransactionStatus) {
    await apiRequest(`/api/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadAll();
  }

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPartnerId || !replyText.trim()) return;
    await apiRequest('/api/messages', {
      method: 'POST',
      body: JSON.stringify({
        recipientId: selectedPartnerId,
        body: replyText,
      }),
    });
    setReplyText('');
    await loadAll();
  }

  async function markNotificationsRead() {
    await apiRequest('/api/notifications/read', { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewTarget) return;
    await apiRequest('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({
        revieweeId: reviewTarget.revieweeId,
        exchangeId: reviewTarget.exchangeId,
        orderId: reviewTarget.orderId,
        rating: reviewRating,
        comment: reviewComment,
      }),
    });
    setReviewTarget(null);
    setReviewComment('');
    setReviewSuccess(`Review submitted for ${reviewTarget.revieweeName}.`);
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Read error'));
      reader.readAsDataURL(file);
    });
    const res = await apiRequest<{ url: string }>('/api/uploads', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    });
    setProfAvatar(res.url);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<{ user: PublicUser }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        name: profName,
        location: profLocation,
        bio: profBio,
        avatarUrl: profAvatar,
      }),
    });
    onUserUpdated(res.user);
    setProfSaved('Profile updated.');
  }

  // Group message partners
  const partnerMap = new Map<string, { partner: PublicUser; lastMsg: MessageItem; unread: number }>();
  for (const m of messages) {
    const isIncoming = m.recipientId === user.id;
    const partner = isIncoming ? m.sender : m.recipient;
    if (!partner) continue;
    const prev = partnerMap.get(partner.id);
    const unreadInc = isIncoming && !m.isRead ? 1 : 0;
    partnerMap.set(partner.id, {
      partner,
      lastMsg: m,
      unread: (prev?.unread || 0) + unreadInc,
    });
  }
  const conversations = Array.from(partnerMap.values());
  const activePartnerId = selectedPartnerId || conversations[0]?.partner.id || '';
  const activeThread = messages.filter(
    (m) =>
      (m.senderId === user.id && m.recipientId === activePartnerId) ||
      (m.recipientId === user.id && m.senderId === activePartnerId)
  );

  const activeTransactions = [
    ...exchanges
      .filter((e) => !['Completed', 'Cancelled'].includes(e.status))
      .map((e) => ({
        id: e.id,
        kind: 'Exchange' as const,
        title: `${e.requestedListing?.book?.title || 'Book'} ↔ ${e.offeredListing?.book?.title || 'Book'}`,
        partner: e.requesterId === user.id ? e.owner?.name : e.requester?.name,
        status: e.status,
        updatedAt: e.updatedAt,
      })),
    ...orders
      .filter((o) => !['Completed', 'Cancelled'].includes(o.status))
      .map((o) => ({
        id: o.id,
        kind: 'Purchase' as const,
        title: o.listing?.book?.title || 'Book Order',
        partner: o.buyerId === user.id ? o.seller?.name : o.buyer?.name,
        status: o.status,
        updatedAt: o.updatedAt,
      })),
  ];

  const completedExchanges = exchanges.filter((e) => e.status === 'Completed');
  const unreadNotifCount = notifications.filter((n) => !n.isRead).length;
  const unreadMsgCount = messages.filter((m) => m.recipientId === user.id && !m.isRead).length;

  const navItems: Array<{
    id: DashboardTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    { id: 'books', label: 'My Books', icon: <BookOpen className="w-4 h-4" />, count: myBooks.length },
    { id: 'wishlist', label: 'My Wishlist', icon: <Heart className="w-4 h-4" />, count: wishlist.length },
    { id: 'exchanges', label: 'Exchange Requests', icon: <Repeat className="w-4 h-4" />, count: exchanges.length },
    { id: 'orders', label: 'Purchase Orders', icon: <ShoppingBag className="w-4 h-4" />, count: orders.length },
    { id: 'active', label: 'Active Transactions', icon: <Package className="w-4 h-4" />, count: activeTransactions.length },
    { id: 'completed', label: 'Completed Exchanges', icon: <CheckCircle2 className="w-4 h-4" />, count: completedExchanges.length },
    { id: 'messages', label: 'Messages', icon: <MessageSquare className="w-4 h-4" />, count: unreadMsgCount || undefined },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, count: unreadNotifCount || undefined },
    { id: 'settings', label: 'Account Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8">
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DED6C8]">
        <div className="flex items-center gap-4">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border border-[#DED6C8]"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#1B4332] text-[#FAF7F2] flex items-center justify-center font-serif text-xl font-semibold">
              {user.name.charAt(0)}
            </div>
          )}
          <div>
            <h1 className="font-serif text-2xl font-semibold text-[#1B241E]">{user.name}</h1>
            <p className="text-xs text-[#556158]">
              {user.location}
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{user.averageRating.toFixed(1)}★ rating</span>
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{user.booksExchangedCount} completed loops</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenAddBook}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#2D6A4F] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Book to Shelf</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-lg border border-[#DED6C8] bg-[#F4EFE6] px-4 py-2 text-xs font-medium text-[#1B241E] hover:border-[#1B4332] whitespace-nowrap shrink-0"
          >
            Sign Out
          </button>
        </div>
      </div>

      {reviewSuccess && (
        <div className="mt-4 rounded-lg border border-[#1B4332]/30 bg-[#E6EFEA] px-4 py-3 text-xs text-[#1B4332]">
          {reviewSuccess}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'bg-[#1B4332] text-[#FAF7F2]'
                    : 'text-[#556158] hover:bg-[#EFE9DD] hover:text-[#1B241E]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      activeTab === item.id ? 'text-[#E6EFEA]' : 'text-[#556158]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 min-h-[420px]">
          {loading ? (
            <div className="py-12 text-center text-sm text-[#556158]">Loading your dashboard...</div>
          ) : (
            <>
              {/* MY BOOKS */}
              {activeTab === 'books' && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-serif text-2xl font-semibold text-[#1B241E]">
                      Personal Bookshelf
                    </h2>
                    <span className="text-xs text-[#556158] tabular-nums">
                      {myBooks.length} listed
                    </span>
                  </div>

                  {myBooks.length === 0 ? (
                    <div className="rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-8 text-center">
                      <p className="font-serif text-lg font-medium text-[#1B241E]">
                        Your shelf is empty
                      </p>
                      <p className="mt-1 text-xs text-[#556158]">
                        List books you’ve already read so other readers can propose swaps or buy them.
                      </p>
                      <button
                        type="button"
                        onClick={onOpenAddBook}
                        className="mt-4 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-[#FAF7F2]"
                      >
                        List Your First Book
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {myBooks.map((item) => (
                        <div
                          key={item.id}
                          className="flex gap-4 rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-4"
                        >
                          <BookCover
                            title={item.book?.title || ''}
                            author={item.book?.author || ''}
                            src={item.photoUrl || item.book?.coverUrl}
                            className="w-20 h-28 rounded-lg shrink-0"
                          />
                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <p className="text-[11px] text-[#556158]">
                                {item.condition}
                                <span aria-hidden="true"> · </span>
                                {item.isAvailable ? 'Available' : 'Paused / Traded'}
                              </p>
                              <h3 className="font-serif text-base font-semibold text-[#1B241E] truncate">
                                {item.book?.title}
                              </h3>
                              <p className="text-xs text-[#556158] truncate">{item.book?.author}</p>
                              <p className="mt-1 text-xs font-medium text-[#1B4332] tabular-nums">
                                {item.exchangeAvailable ? 'Exchange' : ''}
                                {item.exchangeAvailable && item.purchaseAvailable ? ' · ' : ''}
                                {item.purchaseAvailable ? formatMoney(item.priceCents) : ''}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 pt-2">
                              <button
                                type="button"
                                onClick={() => onOpenEditBook(item)}
                                className="text-xs font-medium text-[#1B4332] hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleListingAvailability(item)}
                                className="text-xs text-[#556158] hover:text-[#1B241E]"
                              >
                                {item.isAvailable ? 'Pause' : 'Make Available'}
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteListing(item.id)}
                                className="inline-flex items-center gap-1 text-xs text-[#C25E38] hover:underline ml-auto"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* WISHLIST */}
              {activeTab === 'wishlist' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-[#1B241E]">
                      Personal Wishlist
                    </h2>
                    <p className="mt-1 text-xs text-[#556158]">
                      Save books you’re hunting for. We notify you automatically whenever a reader
                      lists a matching title.
                    </p>
                  </div>

                  <form
                    onSubmit={addWishlist}
                    className="flex flex-col sm:flex-row gap-3 rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-4"
                  >
                    <input
                      type="text"
                      required
                      value={wishTitle}
                      onChange={(e) => setWishTitle(e.target.value)}
                      placeholder="Book title you want..."
                      className="flex-1 rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={wishAuthor}
                      onChange={(e) => setWishAuthor(e.target.value)}
                      placeholder="Author (optional)"
                      className="sm:w-48 rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-[#FAF7F2] whitespace-nowrap"
                    >
                      Save to Wishlist
                    </button>
                  </form>

                  <div className="divide-y divide-[#DED6C8] rounded-xl border border-[#DED6C8] bg-white">
                    {wishlist.length === 0 ? (
                      <p className="p-6 text-xs text-[#556158]">No wishlist books saved yet.</p>
                    ) : (
                      wishlist.map((w) => (
                        <div key={w.id} className="p-4 flex items-center justify-between gap-4">
                          <div>
                            <p className="font-serif text-base font-semibold text-[#1B241E]">
                              {w.titleQuery}
                            </p>
                            <p className="text-xs text-[#556158]">
                              {w.authorQuery || 'Any author'}
                              <span aria-hidden="true"> · </span>
                              <span
                                className={
                                  (w.matchedListingCount || 0) > 0
                                    ? 'text-[#1B4332] font-medium'
                                    : ''
                                }
                              >
                                {w.matchedListingCount || 0} available copies on shelves
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeWishlist(w.id)}
                            className="text-xs text-[#C25E38] hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* EXCHANGE REQUESTS */}
              {(activeTab === 'exchanges' || activeTab === 'completed') && (
                <div className="space-y-4">
                  <h2 className="font-serif text-2xl font-semibold text-[#1B241E]">
                    {activeTab === 'completed' ? 'Completed Exchanges' : 'Book Exchange Requests'}
                  </h2>

                  {(activeTab === 'completed' ? completedExchanges : exchanges).length === 0 ? (
                    <div className="rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-8 text-center text-xs text-[#556158]">
                      No exchange requests in this view yet. Browse books to propose a swap!
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {(activeTab === 'completed' ? completedExchanges : exchanges).map((exc) => {
                        const isOwner = exc.ownerId === user.id;
                        const partner = isOwner ? exc.requester : exc.owner;
                        return (
                          <div
                            key={exc.id}
                            className="rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-5 space-y-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DED6C8]">
                              <div className="text-xs text-[#556158]">
                                <span className="font-medium text-[#1B241E]">
                                  {isOwner ? 'Incoming Request' : 'Outgoing Offer'}
                                </span>
                                <span aria-hidden="true"> · </span>
                                <span>with {partner?.name || 'Reader'}</span>
                                <span aria-hidden="true"> · </span>
                                <span>{formatDate(exc.updatedAt)}</span>
                              </div>
                              <span className="text-xs font-semibold text-[#1B4332]">
                                Status: {exc.status}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                              <div className="rounded-lg border border-[#DED6C8] bg-white p-3.5">
                                <p className="text-[#556158]">Requested Book</p>
                                <p className="mt-1 font-serif text-base font-semibold text-[#1B241E]">
                                  {exc.requestedListing?.book?.title}
                                </p>
                                <p className="text-[#556158]">
                                  {exc.requestedListing?.condition} · Owned by {exc.owner?.name}
                                </p>
                              </div>
                              <div className="rounded-lg border border-[#DED6C8] bg-white p-3.5">
                                <p className="text-[#556158]">Offered in Exchange</p>
                                <p className="mt-1 font-serif text-base font-semibold text-[#1B241E]">
                                  {exc.offeredListing?.book?.title}
                                </p>
                                <p className="text-[#556158]">
                                  {exc.offeredListing?.condition} · Offered by {exc.requester?.name}
                                </p>
                              </div>
                            </div>

                            {exc.note && (
                              <p className="text-xs text-[#1B241E] italic">“{exc.note}”</p>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                              <p className="text-[11px] text-[#556158]">
                                Confirmations: Requester{' '}
                                {exc.requesterConfirmed ? 'Confirmed' : 'Pending'} · Owner{' '}
                                {exc.ownerConfirmed ? 'Confirmed' : 'Pending'}
                              </p>

                              <div className="flex flex-wrap items-center gap-2">
                                {isOwner && exc.status === 'Pending' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => updateExchange(exc.id, { action: 'accept' })}
                                      className="rounded-lg bg-[#1B4332] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2]"
                                    >
                                      Accept &amp; Confirm Swap
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateExchange(exc.id, { action: 'reject' })}
                                      className="rounded-lg border border-[#C25E38]/40 px-3.5 py-1.5 text-xs font-medium text-[#C25E38]"
                                    >
                                      Decline
                                    </button>
                                  </>
                                )}
                                {exc.status === 'Accepted' && (
                                  <button
                                    type="button"
                                    onClick={() => updateExchange(exc.id, { status: 'Shipped' })}
                                    className="rounded-lg bg-[#1B4332] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2]"
                                  >
                                    Mark Shipped
                                  </button>
                                )}
                                {exc.status === 'Shipped' && (
                                  <button
                                    type="button"
                                    onClick={() => updateExchange(exc.id, { status: 'Delivered' })}
                                    className="rounded-lg bg-[#1B4332] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2]"
                                  >
                                    Mark Delivered
                                  </button>
                                )}
                                {exc.status === 'Delivered' && (
                                  <button
                                    type="button"
                                    onClick={() => updateExchange(exc.id, { status: 'Completed' })}
                                    className="rounded-lg bg-[#1B4332] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2]"
                                  >
                                    Complete Exchange
                                  </button>
                                )}
                                {exc.status === 'Completed' && partner && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewTarget({
                                        revieweeId: partner.id,
                                        revieweeName: partner.name,
                                        exchangeId: exc.id,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#1B4332] px-3 py-1.5 text-xs font-medium text-[#1B4332]"
                                  >
                                    <Star className="w-3.5 h-3.5" />
                                    <span>Rate {partner.name}</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* PURCHASE ORDERS */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  <h2 className="font-serif text-2xl font-semibold text-[#1B241E]">
                    Purchase Orders
                  </h2>
                  {orders.length === 0 ? (
                    <div className="rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-8 text-center text-xs text-[#556158]">
                      No purchase orders yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((ord) => {
                        const isBuyer = ord.buyerId === user.id;
                        const partner = isBuyer ? ord.seller : ord.buyer;
                        return (
                          <div
                            key={ord.id}
                            className="rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-5 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DED6C8]">
                              <div className="text-xs text-[#556158]">
                                <span className="font-medium text-[#1B241E]">
                                  {isBuyer ? 'Purchased' : 'Sold'}
                                </span>
                                <span aria-hidden="true"> · </span>
                                <span>
                                  {isBuyer ? `from ${ord.seller?.name}` : `to ${ord.buyer?.name}`}
                                </span>
                                <span aria-hidden="true"> · </span>
                                <span className="font-mono">{ord.shipping?.trackingCode}</span>
                              </div>
                              <span className="text-xs font-semibold text-[#1B4332]">
                                Status: {ord.status}
                              </span>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <h3 className="font-serif text-lg font-semibold text-[#1B241E]">
                                  {ord.listing?.book?.title}
                                </h3>
                                <p className="text-xs text-[#556158] tabular-nums">
                                  Book {formatMoney(ord.bookPriceCents)} + Shipping{' '}
                                  {formatMoney(ord.shippingCents)} = Total{' '}
                                  <strong className="text-[#1B241E]">
                                    {formatMoney(ord.totalCents)}
                                  </strong>
                                  {ord.payment?.cardLast4 ? ` · Card •••• ${ord.payment.cardLast4}` : ''}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {!isBuyer && ord.status === 'Paid' && (
                                  <button
                                    type="button"
                                    onClick={() => updateOrderStatus(ord.id, 'Shipped')}
                                    className="rounded-lg bg-[#1B4332] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2]"
                                  >
                                    Mark Shipped
                                  </button>
                                )}
                                {ord.status === 'Shipped' && (
                                  <button
                                    type="button"
                                    onClick={() => updateOrderStatus(ord.id, 'Delivered')}
                                    className="rounded-lg bg-[#1B4332] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2]"
                                  >
                                    Confirm Delivery
                                  </button>
                                )}
                                {ord.status === 'Delivered' && (
                                  <button
                                    type="button"
                                    onClick={() => updateOrderStatus(ord.id, 'Completed')}
                                    className="rounded-lg bg-[#1B4332] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2]"
                                  >
                                    Complete Order
                                  </button>
                                )}
                                {(ord.status === 'Delivered' || ord.status === 'Completed') &&
                                  partner && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setReviewTarget({
                                          revieweeId: partner.id,
                                          revieweeName: partner.name,
                                          orderId: ord.id,
                                        })
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg border border-[#1B4332] px-3 py-1.5 text-xs font-medium text-[#1B4332]"
                                    >
                                      <Star className="w-3.5 h-3.5" />
                                      <span>Rate {partner.name}</span>
                                    </button>
                                  )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ACTIVE TRANSACTIONS SUMMARY */}
              {activeTab === 'active' && (
                <div className="space-y-4">
                  <h2 className="font-serif text-2xl font-semibold text-[#1B241E]">
                    Active Transactions
                  </h2>
                  {activeTransactions.length === 0 ? (
                    <div className="rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-8 text-center text-xs text-[#556158]">
                      All caught up—no in-flight swaps or deliveries right now.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#DED6C8] rounded-xl border border-[#DED6C8] bg-white">
                      {activeTransactions.map((tx) => (
                        <div key={tx.id} className="p-4 flex items-center justify-between gap-4">
                          <div>
                            <p className="text-xs text-[#556158]">
                              {tx.kind} with {tx.partner}
                            </p>
                            <p className="font-serif text-base font-semibold text-[#1B241E]">
                              {tx.title}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onChangeTab(tx.kind === 'Exchange' ? 'exchanges' : 'orders')
                            }
                            className="text-xs font-medium text-[#1B4332] hover:underline"
                          >
                            {tx.status} → Manage
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* MESSAGES */}
              {activeTab === 'messages' && (
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#1B241E] mb-4">
                    Private Messages
                  </h2>
                  {conversations.length === 0 ? (
                    <div className="rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-8 text-center text-xs text-[#556158]">
                      No messages yet. Open any book listing to message its owner about condition or
                      shipping.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-12 rounded-xl border border-[#DED6C8] bg-white overflow-hidden min-h-[380px]">
                      <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#DED6C8] bg-[#F4EFE6] divide-y divide-[#DED6C8]">
                        {conversations.map(({ partner, lastMsg, unread }) => (
                          <button
                            key={partner.id}
                            type="button"
                            onClick={async () => {
                              setSelectedPartnerId(partner.id);
                              await apiRequest('/api/messages/read', {
                                method: 'PATCH',
                                body: JSON.stringify({ partnerId: partner.id }),
                              });
                              loadAll();
                            }}
                            className={`w-full text-left p-3.5 transition-colors ${
                              activePartnerId === partner.id ? 'bg-white' : 'hover:bg-white/60'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[#1B241E]">{partner.name}</span>
                              {unread > 0 && (
                                <span className="font-mono text-[11px] text-[#C25E38]">
                                  {unread} new
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[#556158] truncate">{lastMsg.body}</p>
                          </button>
                        ))}
                      </div>

                      <div className="md:col-span-8 flex flex-col justify-between p-4">
                        <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
                          {activeThread.map((msg) => {
                            const isMine = msg.senderId === user.id;
                            return (
                              <div
                                key={msg.id}
                                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                              >
                                <div
                                  className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                                    isMine
                                      ? 'bg-[#1B4332] text-[#FAF7F2]'
                                      : 'bg-[#F4EFE6] text-[#1B241E]'
                                  }`}
                                >
                                  {msg.listingTitle && (
                                    <p className="text-[10px] opacity-75 mb-1">
                                      Re: {msg.listingTitle}
                                    </p>
                                  )}
                                  <p>{msg.body}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <form onSubmit={sendReply} className="mt-4 pt-3 border-t border-[#DED6C8] flex gap-2">
                          <input
                            type="text"
                            required
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Write a message about shipping or book condition..."
                            className="flex-1 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2 text-xs focus:border-[#1B4332] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-[#FAF7F2]"
                          >
                            Send
                          </button>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* NOTIFICATIONS */}
              {activeTab === 'notifications' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl font-semibold text-[#1B241E]">
                      Notifications
                    </h2>
                    {unreadNotifCount > 0 && (
                      <button
                        type="button"
                        onClick={markNotificationsRead}
                        className="text-xs font-medium text-[#1B4332] hover:underline"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-[#DED6C8] rounded-xl border border-[#DED6C8] bg-white">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-xs text-[#556158]">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-4 flex items-start justify-between gap-4 ${
                            n.isRead ? '' : 'bg-[#E6EFEA]/40'
                          }`}
                        >
                          <div>
                            <p className="text-xs font-semibold text-[#1B241E]">{n.title}</p>
                            <p className="mt-0.5 text-xs text-[#556158]">{n.message}</p>
                          </div>
                          <span className="text-[11px] text-[#556158] whitespace-nowrap">
                            {formatDate(n.createdAt)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* ACCOUNT SETTINGS */}
              {activeTab === 'settings' && (
                <form
                  onSubmit={saveProfile}
                  className="rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-6 space-y-4"
                >
                  <h2 className="font-serif text-2xl font-semibold text-[#1B241E]">
                    Account &amp; Profile Settings
                  </h2>
                  {profSaved && (
                    <div className="rounded-lg bg-[#E6EFEA] px-3.5 py-2 text-xs text-[#1B4332]">
                      {profSaved}
                    </div>
                  )}
                  <div className="flex items-center gap-4">
                    {profAvatar ? (
                      <img
                        src={profAvatar}
                        alt={profName}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-full object-cover border border-[#DED6C8]"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-[#1B4332] text-[#FAF7F2] flex items-center justify-center font-serif text-xl font-semibold">
                        {profName.charAt(0)}
                      </div>
                    )}
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED6C8] bg-white px-3 py-1.5 text-xs font-medium text-[#1B4332] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Profile Photo</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#1B241E] mb-1">
                        Display Name
                      </label>
                      <input
                        type="text"
                        required
                        value={profName}
                        onChange={(e) => setProfName(e.target.value)}
                        className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#1B241E] mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        required
                        value={profLocation}
                        onChange={(e) => setProfLocation(e.target.value)}
                        className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1B241E] mb-1">
                      Short Biography
                    </label>
                    <textarea
                      rows={3}
                      value={profBio}
                      onChange={(e) => setProfBio(e.target.value)}
                      className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-xs font-medium text-[#FAF7F2]"
                  >
                    Save Profile
                  </button>
                </form>
              )}
            </>
          )}
        </main>
      </div>

      {/* Review Modal */}
      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={submitReview}
            className="w-full max-w-md rounded-2xl bg-[#FAF7F2] border border-[#DED6C8] p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-serif text-xl font-semibold text-[#1B241E]">
              Rate {reviewTarget.revieweeName}
            </h3>
            <div>
              <label className="block text-xs font-medium text-[#1B241E] mb-1">Rating</label>
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
              >
                <option value={5}>5 — Excellent reader &amp; packaging</option>
                <option value={4}>4 — Very Good experience</option>
                <option value={3}>3 — Good overall</option>
                <option value={2}>2 — Below expectations</option>
                <option value={1}>1 — Poor experience</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1B241E] mb-1">Short Review</label>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share how the book condition and communication were..."
                className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 text-xs text-[#556158]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-[#FAF7F2]"
              >
                Publish Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
