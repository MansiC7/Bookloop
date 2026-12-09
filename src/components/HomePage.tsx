import React, { useState } from 'react';
import { ArrowRight, BookOpen, Repeat, Sparkles, Star } from 'lucide-react';
import type {
  BookListing,
  CompletedExchangeShowcase,
  Genre,
  PlatformStats,
} from '../types/bookloop';
import { BookCard } from './BookCard';

interface HomePageProps {
  recentListings: BookListing[];
  popularListings: BookListing[];
  genres: Genre[];
  completedExchanges: CompletedExchangeShowcase[];
  stats: PlatformStats | null;
  testimonials: Array<{
    id: string;
    rating: number;
    comment: string;
    reviewerName: string;
    reviewerCity: string;
    partnerName: string;
  }>;
  onExplore: (genreId?: number) => void;
  onListBook: () => void;
  onSelectListing: (listing: BookListing) => void;
  onNavigate: (tab: 'home' | 'explore' | 'dashboard' | 'admin') => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  recentListings,
  popularListings,
  genres,
  completedExchanges,
  stats,
  testimonials,
  onExplore,
  onListBook,
  onSelectListing,
  onNavigate,
}) => {
  const [shelfTab, setShelfTab] = useState<'recent' | 'popular'>('recent');
  const activeShelf = shelfTab === 'recent' ? recentListings : popularListings;

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-8 pb-12 lg:pt-12 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-2">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#C25E38]">
              One book. Many readers. Endless stories.
            </p>
            <h1 className="mt-4 font-serif text-[clamp(2.25rem,4vw,3.5rem)] font-semibold leading-[1.08] tracking-tight text-[#1B241E]">
              Your next favourite book is already on someone’s shelf.
            </h1>
            <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#556158] max-w-[54ch]">
              Discover pre-loved books, exchange stories and connect with readers. Give your books
              a new home without spending a fortune.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onExplore()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#2D6A4F] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Books</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onListBook}
                className="inline-flex items-center gap-2 rounded-lg border border-[#1B4332]/30 bg-[#F4EFE6] px-6 py-3 text-sm font-medium text-[#1B4332] hover:border-[#1B4332] hover:bg-[#EFE9DD] transition-colors whitespace-nowrap shrink-0"
              >
                <span>List Your Books</span>
              </button>
            </div>

            <p className="mt-6 text-xs text-[#556158]">
              Pay only shipping when swapping books
              <span aria-hidden="true"> · </span>
              Direct owner pricing when buying
              <span aria-hidden="true"> · </span>
              Verified reader ratings
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-[#DED6C8] bg-[#EFE9DD]">
              <img
                src="/src/assets/images/hero_reading_nook_1796801953623.jpg"
                alt="Sunlit community bookshop reading table with stacked pre-loved books and forest green ceramic mug"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* 7. COMMUNITY STATISTICS (Full-width strip directly below hero split) */}
        {stats && (
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#DED6C8] rounded-xl border border-[#DED6C8] bg-[#F4EFE6]">
            <div className="px-6 py-5">
              <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B4332] tabular-nums">
                {stats.totalBooksListed}
              </p>
              <p className="mt-1 text-xs text-[#556158]">Books ready on shelves</p>
            </div>
            <div className="px-6 py-5">
              <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B4332] tabular-nums">
                {stats.completedExchanges}
              </p>
              <p className="mt-1 text-xs text-[#556158]">Completed community swaps</p>
            </div>
            <div className="px-6 py-5">
              <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B4332] tabular-nums">
                {stats.activeReaders}
              </p>
              <p className="mt-1 text-xs text-[#556158]">Active readers sharing</p>
            </div>
            <div className="px-6 py-5">
              <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B4332] tabular-nums">
                {stats.averageRating.toFixed(1)} / 5.0
              </p>
              <p className="mt-1 text-xs text-[#556158]">Average reader trust rating</p>
            </div>
          </div>
        )}
      </section>

      {/* 2 & 3. RECENTLY ADDED & POPULAR BOOKS */}
      <section className="border-t border-[#DED6C8] bg-[#F4EFE6]/55 py-14">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B241E]">
                {shelfTab === 'recent' ? 'Recently Added Books' : 'Popular Books This Week'}
              </h2>
              <p className="mt-1.5 text-sm text-[#556158]">
                Compare multiple copies of the same title across reader locations and conditions.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1 p-1 bg-[#E9E1D4] rounded-lg">
                <button
                  type="button"
                  onClick={() => setShelfTab('recent')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    shelfTab === 'recent'
                      ? 'bg-[#FAF7F2] text-[#1B241E] shadow-xs'
                      : 'text-[#556158] hover:text-[#1B241E]'
                  }`}
                >
                  Recently Added
                </button>
                <button
                  type="button"
                  onClick={() => setShelfTab('popular')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    shelfTab === 'popular'
                      ? 'bg-[#FAF7F2] text-[#1B241E] shadow-xs'
                      : 'text-[#556158] hover:text-[#1B241E]'
                  }`}
                >
                  Popular Reads
                </button>
              </div>
              <button
                type="button"
                onClick={() => onExplore()}
                className="text-xs font-medium text-[#1B4332] hover:underline whitespace-nowrap shrink-0"
              >
                Browse all
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {activeShelf.slice(0, 8).map((listing) => (
              <BookCard key={listing.id} listing={listing} onSelect={onSelectListing} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. BROWSE BY GENRE */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B241E]">
              Browse by Genre
            </h2>
            <p className="mt-1.5 text-sm text-[#556158]">
              Jump directly to curated shelves across fiction, design, ecology, and poetry.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {genres.map((genre) => (
            <button
              key={genre.id}
              type="button"
              onClick={() => onExplore(genre.id)}
              className="group text-left rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-5 transition-colors hover:border-[#1B4332] hover:bg-[#F4EFE6]"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-lg font-semibold text-[#1B241E] group-hover:text-[#1B4332]">
                  {genre.name}
                </h3>
                <span className="text-xs font-mono text-[#556158] tabular-nums">
                  {genre.listingCount ?? 0}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#556158]">{genre.description}</p>
            </button>
          ))}
        </div>
      </section>

      {/* 5. HOW BOOKLOOP WORKS */}
      <section
        id="how-it-works"
        className="border-t border-b border-[#DED6C8] bg-[#1B4332] text-[#FAF7F2] py-14"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#FAF7F2]">
              How BookLoop Works
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#E6EFEA]/85 leading-relaxed">
              Every book carries more than one reading. Swap directly with another reader for
              shipping cost alone, or buy pre-loved editions at fair community prices.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="border-t border-[#FAF7F2]/25 pt-5">
              <div className="flex items-center gap-2 text-xs font-mono text-[#E09F7D]">
                <BookOpen className="w-4 h-4" />
                <span>01. List Your Shelf</span>
              </div>
              <h3 className="mt-3 font-serif text-xl font-semibold text-[#FAF7F2]">
                Share books you’ve finished
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#E6EFEA]/80">
                Add ISBN, condition notes, and photos in under a minute. Choose whether each copy is
                open for swaps, direct purchase, or both.
              </p>
            </div>

            <div className="border-t border-[#FAF7F2]/25 pt-5">
              <div className="flex items-center gap-2 text-xs font-mono text-[#E09F7D]">
                <Repeat className="w-4 h-4" />
                <span>02. Propose Exchange or Buy</span>
              </div>
              <h3 className="mt-3 font-serif text-xl font-semibold text-[#FAF7F2]">
                Pay only shipping on swaps
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#E6EFEA]/80">
                Offer a book from your own shelf for an exchange—both readers confirm and cover
                their own postage. No suitable swap? Buy outright with transparent price + shipping.
              </p>
            </div>

            <div className="border-t border-[#FAF7F2]/25 pt-5">
              <div className="flex items-center gap-2 text-xs font-mono text-[#E09F7D]">
                <Sparkles className="w-4 h-4" />
                <span>03. Connect &amp; Pass Stories On</span>
              </div>
              <h3 className="mt-3 font-serif text-xl font-semibold text-[#FAF7F2]">
                Message, track, and rate
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#E6EFEA]/80">
                Coordinate packing in private messages, update delivery tracking, and leave trusted
                reader reviews after every completed loop.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6 & 8. RECENTLY COMPLETED EXCHANGES + TESTIMONIALS */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6">
            <h2 className="font-serif text-2xl font-semibold text-[#1B241E]">
              Recently Completed Exchanges
            </h2>
            <p className="mt-1.5 text-sm text-[#556158]">
              Real reader-to-reader swaps completed across the neighborhood network.
            </p>

            <div className="mt-6 divide-y divide-[#DED6C8] rounded-xl border border-[#DED6C8] bg-[#F4EFE6]">
              {completedExchanges.map((item) => (
                <div key={item.id} className="p-4 sm:p-5 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#556158]">
                    <span>
                      {item.readerAName} ({item.readerACity})
                      <span aria-hidden="true"> ↔ </span>
                      {item.readerBName} ({item.readerBCity})
                    </span>
                    <span className="text-[#1B4332] font-medium whitespace-nowrap">Completed</span>
                  </div>
                  <p className="font-serif text-base font-medium text-[#1B241E]">
                    {item.bookATitle}
                    <span className="mx-2 text-[#C25E38]" aria-hidden="true">
                      ⇄
                    </span>
                    {item.bookBTitle}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <h2 className="font-serif text-2xl font-semibold text-[#1B241E]">
              Trusted by Community Readers
            </h2>
            <p className="mt-1.5 text-sm text-[#556158]">
              Verified reviews shared immediately after completed book loops.
            </p>

            <div className="mt-6 space-y-4">
              {testimonials.map((t) => (
                <blockquote
                  key={t.id}
                  className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#556158]">
                    <span className="font-medium text-[#1B241E]">
                      {t.reviewerName}
                      <span aria-hidden="true"> · </span>
                      {t.reviewerCity}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#C25E38] tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#C25E38]" />
                      {t.rating}.0
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#1B241E]">“{t.comment}”</p>
                </blockquote>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. FOOTER */}
      <footer className="border-t border-[#DED6C8] bg-[#F4EFE6] py-10">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-serif text-xl font-semibold text-[#1B4332]">BOOKLOOP</p>
            <p className="mt-1 text-xs text-[#556158]">
              One book. Many readers. Endless stories. Sustainable second-hand book circulation.
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#556158]">
            <button type="button" onClick={() => onExplore()} className="hover:text-[#1B241E]">
              Explore Books
            </button>
            <button type="button" onClick={onListBook} className="hover:text-[#1B241E]">
              List Your Books
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="hover:text-[#1B241E]"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:text-[#1B241E]"
            >
              Moderator Desk
            </button>
          </nav>
        </div>
      </footer>
    </div>
  );
};
