import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Trash2, UserX } from 'lucide-react';
import { apiRequest, formatDate, getAdminToken, setAdminToken } from '../lib/api';
import type { BookListing, PlatformStats, PublicUser, ReportItem } from '../types/bookloop';

interface AdminOverview {
  stats: PlatformStats;
  users: PublicUser[];
  listings: BookListing[];
  reports: ReportItem[];
  transactions: Array<{
    id: string;
    type: string;
    status: string;
    createdAt: string;
    summary: string;
  }>;
}

export const AdminPage: React.FC = () => {
  const [isClaimed, setIsClaimed] = useState<boolean | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(getAdminToken()));
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<'reports' | 'users' | 'listings' | 'transactions'>('reports');

  const loadOverview = useCallback(async () => {
    try {
      const data = await apiRequest<AdminOverview>('/api/admin/overview', {}, true);
      setOverview(data);
      setIsAuthenticated(true);
    } catch {
      setIsAuthenticated(false);
    }
  }, []);

  useEffect(() => {
    apiRequest<{ isClaimed: boolean }>('/api/admin/status').then((res) => {
      setIsClaimed(res.isClaimed);
    });
    if (getAdminToken()) {
      loadOverview();
    }
  }, [loadOverview]);

  async function handleAdminAuth(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const endpoint = isClaimed ? '/api/admin/login' : '/api/admin/claim';
      const res = await apiRequest<{ token: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      setAdminToken(res.token);
      setPasscode('');
      setIsClaimed(true);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  }

  async function toggleSuspend(user: PublicUser) {
    await apiRequest(
      `/api/admin/users/${user.id}/suspend`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isSuspended: !user.isSuspended }),
      },
      true
    );
    await loadOverview();
  }

  async function removeListing(id: string) {
    await apiRequest(`/api/admin/listings/${id}`, { method: 'DELETE' }, true);
    await loadOverview();
  }

  async function resolveReport(id: string, status: 'resolved' | 'dismissed') {
    await apiRequest(
      `/api/admin/reports/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      true
    );
    await loadOverview();
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-[#DED6C8] bg-[#F4EFE6] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#1B4332]">
            <ShieldCheck className="w-5 h-5" />
            <h1 className="font-serif text-2xl font-semibold text-[#1B241E]">
              {isClaimed === false ? 'Claim Administrator Access' : 'Administrator Desk'}
            </h1>
          </div>
          <p className="text-xs leading-relaxed text-[#556158]">
            {isClaimed === false
              ? 'First-run setup: choose an administrator passcode (8+ characters) to claim the moderation desk. It will be hashed on the server.'
              : 'Enter the administrator passcode to review reported listings, manage users, and monitor platform transactions.'}
          </p>

          {error && (
            <div className="rounded-lg border border-[#C25E38]/40 bg-[#F7EAE4] px-3.5 py-2.5 text-xs text-[#7D351B]">
              {error}
            </div>
          )}

          <form onSubmit={handleAdminAuth} className="space-y-3">
            <input
              type="password"
              required
              minLength={8}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={isClaimed === false ? 'Create admin passcode (8+ chars)' : 'Enter admin passcode'}
              className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-medium text-[#FAF7F2]"
            >
              {isClaimed === false ? 'Claim Admin Access' : 'Unlock Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DED6C8]">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#1B241E]">
            BOOKLOOP Moderator &amp; Admin Panel
          </h1>
          <p className="mt-1 text-xs text-[#556158]">
            Review reported content, monitor swaps and purchases, and keep community accounts safe.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAdminToken(null);
            setIsAuthenticated(false);
          }}
          className="rounded-lg border border-[#DED6C8] bg-[#F4EFE6] px-4 py-2 text-xs font-medium text-[#1B241E]"
        >
          Lock Admin Panel
        </button>
      </div>

      {overview && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#DED6C8] rounded-xl border border-[#DED6C8] bg-[#F4EFE6]">
            <div className="p-5">
              <p className="font-serif text-2xl font-semibold text-[#1B4332] tabular-nums">
                {overview.users.length}
              </p>
              <p className="text-xs text-[#556158]">Registered Accounts</p>
            </div>
            <div className="p-5">
              <p className="font-serif text-2xl font-semibold text-[#1B4332] tabular-nums">
                {overview.listings.length}
              </p>
              <p className="text-xs text-[#556158]">Active &amp; Archived Listings</p>
            </div>
            <div className="p-5">
              <p className="font-serif text-2xl font-semibold text-[#1B4332] tabular-nums">
                {overview.transactions.length}
              </p>
              <p className="text-xs text-[#556158]">Tracked Transactions</p>
            </div>
            <div className="p-5">
              <p className="font-serif text-2xl font-semibold text-[#C25E38] tabular-nums">
                {overview.reports.filter((r) => r.status === 'open').length}
              </p>
              <p className="text-xs text-[#556158]">Open Reports</p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#E9E1D4] rounded-lg w-fit">
            {(['reports', 'users', 'listings', 'transactions'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap ${
                  tab === t ? 'bg-[#FAF7F2] text-[#1B241E] shadow-xs' : 'text-[#556158]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === 'reports' && (
            <div className="divide-y divide-[#DED6C8] rounded-xl border border-[#DED6C8] bg-white">
              {overview.reports.length === 0 ? (
                <p className="p-6 text-xs text-[#556158]">No reports submitted.</p>
              ) : (
                overview.reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-[#556158]">
                        {rep.targetSummary}
                        <span aria-hidden="true"> · </span>
                        Reported by {rep.reporter?.name || 'User'}
                        <span aria-hidden="true"> · </span>
                        Status: <strong className="text-[#1B241E]">{rep.status}</strong>
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#1B241E]">{rep.reason}</p>
                      <p className="mt-0.5 text-xs text-[#556158]">{rep.details}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {rep.targetType === 'listing' && rep.status === 'open' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await removeListing(rep.targetId).catch(() => {});
                            await resolveReport(rep.id, 'resolved');
                          }}
                          className="rounded-lg bg-[#C25E38] px-3 py-1.5 text-xs font-medium text-white"
                        >
                          Remove Listing &amp; Resolve
                        </button>
                      )}
                      {rep.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => resolveReport(rep.id, 'dismissed')}
                          className="rounded-lg border border-[#DED6C8] px-3 py-1.5 text-xs text-[#556158]"
                        >
                          Dismiss
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="overflow-x-auto rounded-xl border border-[#DED6C8] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F4EFE6] text-[#556158] border-b border-[#DED6C8]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Reader</th>
                    <th className="py-3 px-4 font-medium">Location</th>
                    <th className="py-3 px-4 font-medium">Listed</th>
                    <th className="py-3 px-4 font-medium">Rating</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DED6C8]">
                  {overview.users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-4 font-medium text-[#1B241E]">
                        {u.name}
                        <span className="block text-[11px] text-[#556158]">{u.email}</span>
                      </td>
                      <td className="py-3 px-4 text-[#556158]">{u.location}</td>
                      <td className="py-3 px-4 tabular-nums">{u.booksListedCount}</td>
                      <td className="py-3 px-4 tabular-nums">{u.averageRating.toFixed(1)}★</td>
                      <td className="py-3 px-4">
                        {u.isSuspended ? (
                          <span className="text-[#C25E38] font-medium">Suspended</span>
                        ) : (
                          <span className="text-[#1B4332] font-medium">Active</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => toggleSuspend(u)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#C25E38] hover:underline"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>{u.isSuspended ? 'Reinstate' : 'Suspend'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'listings' && (
            <div className="overflow-x-auto rounded-xl border border-[#DED6C8] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F4EFE6] text-[#556158] border-b border-[#DED6C8]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Book Title</th>
                    <th className="py-3 px-4 font-medium">Owner</th>
                    <th className="py-3 px-4 font-medium">Condition</th>
                    <th className="py-3 px-4 font-medium">Availability</th>
                    <th className="py-3 px-4 font-medium text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DED6C8]">
                  {overview.listings.map((l) => (
                    <tr key={l.id}>
                      <td className="py-3 px-4 font-medium text-[#1B241E]">{l.book?.title}</td>
                      <td className="py-3 px-4 text-[#556158]">{l.owner?.name}</td>
                      <td className="py-3 px-4">{l.condition}</td>
                      <td className="py-3 px-4">{l.isAvailable ? 'Available' : 'Completed/Paused'}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => removeListing(l.id)}
                          className="inline-flex items-center gap-1 text-xs text-[#C25E38] hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'transactions' && (
            <div className="divide-y divide-[#DED6C8] rounded-xl border border-[#DED6C8] bg-white">
              {overview.transactions.map((tx) => (
                <div key={tx.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-[#1B241E]">
                      {tx.type} · {tx.summary}
                    </p>
                    <p className="text-[#556158]">{formatDate(tx.createdAt)}</p>
                  </div>
                  <span className="font-medium text-[#1B4332]">{tx.status}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
