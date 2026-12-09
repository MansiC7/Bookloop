import React, { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { BOOK_CONDITIONS, type BookListing, type Genre } from '../types/bookloop';
import { BookCard } from './BookCard';

interface ExplorePageProps {
  genres: Genre[];
  initialGenreId?: number | null;
  onSelectListing: (listing: BookListing) => void;
}

export const ExplorePage: React.FC<ExplorePageProps> = ({
  genres,
  initialGenreId = null,
  onSelectListing,
}) => {
  const [query, setQuery] = useState('');
  const [genreId, setGenreId] = useState<string>(initialGenreId ? String(initialGenreId) : '');
  const [condition, setCondition] = useState('');
  const [location, setLocation] = useState('');
  const [mode, setMode] = useState<'all' | 'exchange' | 'purchase'>('all');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState<'newest' | 'popular' | 'price_asc'>('newest');
  const [listings, setListings] = useState<BookListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (initialGenreId) {
      setGenreId(String(initialGenreId));
    }
  }, [initialGenreId]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (genreId) params.set('genreId', genreId);
    if (condition) params.set('condition', condition);
    if (location.trim()) params.set('location', location.trim());
    if (mode === 'exchange') params.set('exchangeOnly', 'true');
    if (mode === 'purchase') params.set('purchaseOnly', 'true');
    if (maxPrice) params.set('maxPrice', maxPrice);
    params.set('sort', sort);

    setLoading(true);
    setFetchError('');
    apiRequest<{ listings?: BookListing[] }>(`/api/listings?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => {
        setListings(Array.isArray(res?.listings) ? res.listings : []);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setFetchError(err instanceof Error ? err.message : 'Unable to load book listings.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [query, genreId, condition, location, mode, maxPrice, sort, reloadKey]);

  const safeListings = Array.isArray(listings) ? listings : [];

  // Count copies per bookId so users immediately see multi-owner availability
  const copyCounts = safeListings.reduce<Record<string, number>>((acc, item) => {
    acc[item.bookId] = (acc[item.bookId] || 0) + 1;
    return acc;
  }, {});

  function resetFilters() {
    setQuery('');
    setGenreId('');
    setCondition('');
    setLocation('');
    setMode('all');
    setMaxPrice('');
    setSort('newest');
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DED6C8]">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1B241E]">
            Explore Community Shelves
          </h1>
          <p className="mt-1.5 text-sm text-[#556158]">
            Search by title, author, ISBN, or keyword. Compare multiple copies across readers.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E9E1D4] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setMode('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'all' ? 'bg-[#FAF7F2] text-[#1B241E] shadow-xs' : 'text-[#556158]'
            }`}
          >
            All Copies
          </button>
          <button
            type="button"
            onClick={() => setMode('exchange')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'exchange' ? 'bg-[#FAF7F2] text-[#1B241E] shadow-xs' : 'text-[#556158]'
            }`}
          >
            Exchange Available
          </button>
          <button
            type="button"
            onClick={() => setMode('purchase')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'purchase' ? 'bg-[#FAF7F2] text-[#1B241E] shadow-xs' : 'text-[#556158]'
            }`}
          >
            Buy Now
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="mt-6 rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#556158] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Title, author, ISBN (e.g. 978-0-385...), or keyword..."
              className="w-full rounded-lg border border-[#DED6C8] bg-white pl-9 pr-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by genre"
              value={genreId}
              onChange={(e) => setGenreId(e.target.value)}
              className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
            >
              <option value="">All Genres</option>
              {genres.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by book condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
            >
              <option value="">Any Condition</option>
              {BOOK_CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort results"
              value={sort}
              onChange={(e) => setSort(e.target.value as 'newest' | 'popular' | 'price_asc')}
              className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
            >
              <option value="newest">Newest Listed</option>
              <option value="popular">Most Popular</option>
              <option value="price_asc">Price: Low to High</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <div className="flex items-center gap-1.5 text-xs text-[#556158]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Refine:</span>
          </div>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g. Portland, NY)"
            className="w-48 rounded-lg border border-[#DED6C8] bg-white px-3 py-1.5 text-xs focus:border-[#1B4332] focus:outline-none"
          />
          <input
            type="number"
            min="1"
            step="1"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max price ($)"
            className="w-32 rounded-lg border border-[#DED6C8] bg-white px-3 py-1.5 text-xs tabular-nums focus:border-[#1B4332] focus:outline-none"
          />

          {(query || genreId || condition || location || mode !== 'all' || maxPrice) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C25E38] hover:underline ml-auto"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Header */}
      <div className="mt-6 flex items-center justify-between text-xs text-[#556158]">
        <p className="tabular-nums">
          {loading ? 'Searching community shelves...' : `${safeListings.length} listings found`}
        </p>
        <p>Click any book to inspect photos or compare all copies of that title.</p>
      </div>

      {fetchError && (
        <div className="mt-6 rounded-xl border border-[#C25E38]/40 bg-[#F7EAE4] p-5 flex items-center justify-between gap-4">
          <p className="text-xs text-[#7D351B]">{fetchError}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="rounded-lg bg-[#1B4332] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] whitespace-nowrap"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-[390px] rounded-xl border border-[#DED6C8] bg-[#F4EFE6] animate-pulse"
            />
          ))}
        </div>
      ) : safeListings.length === 0 && !fetchError ? (
        <div className="mt-10 rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-10 text-center">
          <p className="font-serif text-xl font-semibold text-[#1B241E]">
            No matching copies found on shelves right now
          </p>
          <p className="mt-2 text-sm text-[#556158]">
            Try widening your search filters or add this title to your Wishlist so we notify you
            when a reader lists it.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-lg bg-[#1B4332] px-5 py-2 text-xs font-medium text-[#FAF7F2]"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {safeListings.map((listing) => (
            <BookCard
              key={listing.id}
              listing={listing}
              copyCount={copyCounts[listing.bookId]}
              onSelect={onSelectListing}
            />
          ))}
        </div>
      )}
    </div>
  );
};
