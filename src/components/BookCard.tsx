import React from 'react';
import type { BookListing } from '../types/bookloop';
import { BookCover } from './BookCover';
import { formatMoney } from '../lib/api';

interface BookCardProps {
  listing: BookListing;
  copyCount?: number;
  onSelect: (listing: BookListing) => void;
}

export const BookCard: React.FC<BookCardProps> = ({ listing, copyCount, onSelect }) => {
  const title = listing.book?.title || 'Untitled Book';
  const author = listing.book?.author || 'Unknown Author';
  const cover = listing.photoUrl || listing.book?.coverUrl || '';

  const availabilityLabel =
    listing.exchangeAvailable && listing.purchaseAvailable
      ? `Exchange or ${formatMoney(listing.priceCents)}`
      : listing.exchangeAvailable
        ? 'Exchange only'
        : `Buy ${formatMoney(listing.priceCents)}`;

  return (
    <button
      type="button"
      onClick={() => onSelect(listing)}
      className="group text-left flex flex-col rounded-xl bg-[#F4EFE6] border border-[#DED6C8] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1B4332]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
    >
      <BookCover
        title={title}
        author={author}
        genreName={listing.book?.genreName}
        src={cover}
        className="w-full aspect-[3/4]"
      />

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <p className="text-xs text-[#556158] truncate">
            {listing.book?.genreName || 'General'}
            <span aria-hidden="true"> · </span>
            {listing.condition}
          </p>
          <h3 className="mt-1 font-serif text-[17px] font-semibold leading-snug text-[#1B241E] line-clamp-1">
            {title}
          </h3>
          <p className="text-sm text-[#556158] truncate">{author}</p>
        </div>

        <div className="pt-2.5 border-t border-[#DED6C8]/80 flex items-center justify-between gap-2 text-xs">
          <span className="text-[#556158] truncate">
            {listing.owner?.name || 'Reader'}
            <span aria-hidden="true"> · </span>
            {listing.location}
          </span>
          <span className="font-medium text-[#1B4332] tabular-nums whitespace-nowrap shrink-0">
            {availabilityLabel}
          </span>
        </div>

        {copyCount && copyCount > 1 && (
          <p className="text-[11px] font-medium text-[#C25E38] tabular-nums">
            {copyCount} community copies available to compare
          </p>
        )}
      </div>
    </button>
  );
};
