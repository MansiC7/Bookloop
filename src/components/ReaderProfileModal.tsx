import React, { useEffect, useState } from 'react';
import { MapPin, Star, X, BookOpen, Flag } from 'lucide-react';
import { apiRequest, formatDate } from '../lib/api';
import type { BookListing, PublicUser, ReviewItem } from '../types/bookloop';
import { BookCover } from './BookCover';

interface ReaderProfileModalProps {
  userId: string;
  currentUser: PublicUser | null;
  onClose: () => void;
  onSelectListing: (listing: BookListing) => void;
  onRequireAuth: () => void;
}

export const ReaderProfileModal: React.FC<ReaderProfileModalProps> = ({
  userId,
  currentUser,
  onClose,
  onSelectListing,
  onRequireAuth,
}) => {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [listings, setListings] = useState<BookListing[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Suspicious account activity');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ user: PublicUser; listings: BookListing[]; reviews: ReviewItem[] }>(
      `/api/users/${userId}`
    )
      .then((res) => {
        setUser(res.user);
        setListings(res.listings);
        setReviews(res.reviews);
      })
      .finally(() => setLoading(false));
  }, [userId]);

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    await apiRequest('/api/reports', {
      method: 'POST',
      body: JSON.stringify({
        targetType: 'user',
        targetId: userId,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    setReportSent(true);
    setReportOpen(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Reader profile"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FAF7F2] border border-[#DED6C8] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-serif text-xl font-semibold text-[#1B241E]">Reader Profile</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reader profile"
            className="p-2 rounded-lg text-[#556158] hover:bg-[#EFE9DD]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading || !user ? (
          <div className="py-12 text-center text-sm text-[#556158]">Loading profile...</div>
        ) : (
          <div className="mt-4 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DED6C8]">
              <div className="flex items-center gap-4">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-full object-cover border border-[#DED6C8]"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-[#1B4332] text-[#FAF7F2] flex items-center justify-center font-serif text-2xl font-semibold">
                    {user.name.charAt(0)}
                  </div>
                )}
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-[#1B241E]">{user.name}</h3>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-[#556158]">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{user.location}</span>
                    <span aria-hidden="true">·</span>
                    <span>Member since {formatDate(user.createdAt)}</span>
                  </p>
                </div>
              </div>

              {currentUser?.id !== user.id && (
                <button
                  type="button"
                  onClick={() => setReportOpen(!reportOpen)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#556158] hover:text-[#C25E38]"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report Account</span>
                </button>
              )}
            </div>

            {reportSent && (
              <div className="rounded-lg bg-[#E6EFEA] px-3.5 py-2.5 text-xs text-[#1B4332]">
                Report submitted to community moderators. Thank you for keeping BOOKLOOP trustworthy.
              </div>
            )}

            {reportOpen && (
              <form
                onSubmit={submitReport}
                className="rounded-xl bg-[#F4EFE6] border border-[#DED6C8] p-4 space-y-3"
              >
                <p className="text-xs font-semibold text-[#1B241E]">Report {user.name}</p>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-xs"
                >
                  <option>Suspicious account activity</option>
                  <option>Unresponsive during active exchange</option>
                  <option>Inappropriate messages</option>
                </select>
                <textarea
                  rows={2}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share brief context for our moderators..."
                  className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="px-3 py-1.5 text-xs text-[#556158]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#C25E38] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}

            <p className="text-sm leading-relaxed text-[#1B241E]">{user.bio}</p>

            <div className="grid grid-cols-3 gap-4 rounded-xl bg-[#F4EFE6] border border-[#DED6C8] p-4 text-center">
              <div>
                <p className="font-serif text-xl font-semibold text-[#1B4332] tabular-nums">
                  {user.booksListedCount}
                </p>
                <p className="text-xs text-[#556158]">Books Listed</p>
              </div>
              <div>
                <p className="font-serif text-xl font-semibold text-[#1B4332] tabular-nums">
                  {user.booksExchangedCount}
                </p>
                <p className="text-xs text-[#556158]">Books Exchanged</p>
              </div>
              <div>
                <p className="font-serif text-xl font-semibold text-[#1B4332] tabular-nums flex items-center justify-center gap-1">
                  <Star className="w-4 h-4 fill-[#C25E38] text-[#C25E38]" />
                  {user.averageRating.toFixed(1)}
                </p>
                <p className="text-xs text-[#556158] tabular-nums">
                  {user.reviewCount} {user.reviewCount === 1 ? 'Review' : 'Reviews'}
                </p>
              </div>
            </div>

            <div>
              <h4 className="font-serif text-lg font-semibold text-[#1B241E] mb-3 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#1B4332]" />
                <span>On {user.name.split(' ')[0]}’s Shelf ({listings.length})</span>
              </h4>
              {listings.length === 0 ? (
                <p className="text-xs text-[#556158]">No active listings at the moment.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {listings.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectListing(item);
                      }}
                      className="text-left rounded-lg border border-[#DED6C8] bg-[#F4EFE6] overflow-hidden hover:border-[#1B4332]"
                    >
                      <BookCover
                        title={item.book?.title || ''}
                        author={item.book?.author || ''}
                        src={item.photoUrl || item.book?.coverUrl}
                        className="w-full aspect-[3/4]"
                      />
                      <div className="p-2.5">
                        <p className="font-serif text-sm font-medium text-[#1B241E] truncate">
                          {item.book?.title}
                        </p>
                        <p className="text-[11px] text-[#556158] truncate">{item.condition}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {reviews.length > 0 && (
              <div>
                <h4 className="font-serif text-lg font-semibold text-[#1B241E] mb-3">
                  Community Reviews
                </h4>
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-[#DED6C8] bg-white p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs text-[#556158]">
                        <span className="font-medium text-[#1B241E]">
                          {rev.reviewer?.name || 'Fellow Reader'}
                        </span>
                        <span className="tabular-nums">{rev.rating}/5 stars</span>
                      </div>
                      <p className="mt-1.5 text-sm text-[#1B241E]">{rev.comment}</p>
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
