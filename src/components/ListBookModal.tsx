import React, { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { BOOK_CONDITIONS, type BookCondition, type BookListing, type Genre } from '../types/bookloop';

interface ListBookModalProps {
  genres: Genre[];
  userLocation: string;
  editingListing?: BookListing | null;
  onClose: () => void;
  onSaved: () => void;
}

const CURATED_COVERS = [
  {
    label: 'Botanical Hardcover',
    url: '/src/assets/images/book_cover_botanical_1796801952936.jpg',
  },
  {
    label: 'Coastal Paperback',
    url: '/src/assets/images/book_cover_archipelago_1796801953369.jpg',
  },
  {
    label: 'Architecture Monograph',
    url: '/src/assets/images/book_cover_architecture_1796801953673.jpg',
  },
  {
    label: 'Culinary Essays',
    url: '/src/assets/images/book_cover_culinary_1796801954036.jpg',
  },
  {
    label: 'Cosmos Linen',
    url: '/src/assets/images/book_cover_astronomy_1796801955072.jpg',
  },
  {
    label: 'Typographic Cloth Cover',
    url: '',
  },
];

export const ListBookModal: React.FC<ListBookModalProps> = ({
  genres,
  userLocation,
  editingListing = null,
  onClose,
  onSaved,
}) => {
  const [title, setTitle] = useState(editingListing?.book?.title || '');
  const [author, setAuthor] = useState(editingListing?.book?.author || '');
  const [isbn, setIsbn] = useState(editingListing?.book?.isbn || '');
  const [genreId, setGenreId] = useState<number>(
    editingListing?.book?.genreId || genres[0]?.id || 1
  );
  const [condition, setCondition] = useState<BookCondition>(
    editingListing?.condition || 'Very Good'
  );
  const [description, setDescription] = useState(editingListing?.description || '');
  const [location, setLocation] = useState(editingListing?.location || userLocation || 'Portland, OR');
  const [exchangeAvailable, setExchangeAvailable] = useState(
    editingListing ? editingListing.exchangeAvailable : true
  );
  const [purchaseAvailable, setPurchaseAvailable] = useState(
    editingListing ? editingListing.purchaseAvailable : true
  );
  const [priceDollars, setPriceDollars] = useState(
    editingListing?.priceCents ? String((editingListing.priceCents / 100).toFixed(2)) : '12.00'
  );
  const [photoUrl, setPhotoUrl] = useState(editingListing?.photoUrl || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be smaller than 2 MB.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });
      const res = await apiRequest<{ url: string }>('/api/uploads', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      setPhotoUrl(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!exchangeAvailable && !purchaseAvailable) {
      setError('Enable at least one option: Book Exchange or Direct Purchase.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      if (editingListing) {
        await apiRequest(`/api/listings/${editingListing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            condition,
            description,
            location,
            exchangeAvailable,
            purchaseAvailable,
            priceDollars: purchaseAvailable ? Number(priceDollars) : null,
            photoUrl,
          }),
        });
      } else {
        await apiRequest('/api/listings', {
          method: 'POST',
          body: JSON.stringify({
            title,
            author,
            isbn,
            genreId,
            condition,
            description,
            location,
            exchangeAvailable,
            purchaseAvailable,
            priceDollars: purchaseAvailable ? Number(priceDollars) : null,
            photoUrl,
          }),
        });
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save book listing.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingListing ? 'Edit book listing' : 'List a book'}
    >
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#FAF7F2] border border-[#DED6C8] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DED6C8]">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1B241E]">
              {editingListing ? 'Edit Book Listing' : 'Add a Book to Your Shelf'}
            </h2>
            <p className="mt-1 text-xs text-[#556158]">
              Share clear condition notes so fellow readers know what to expect.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#556158] hover:bg-[#EFE9DD]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-[#C25E38]/40 bg-[#F7EAE4] px-3.5 py-2.5 text-xs text-[#7D351B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {!editingListing && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#1B241E] mb-1">
                    Book Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. The Silent Woods"
                    className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1B241E] mb-1">Author</label>
                  <input
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="e.g. Eliza Reed"
                    className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#1B241E] mb-1">
                    ISBN (optional, groups matching editions)
                  </label>
                  <input
                    type="text"
                    value={isbn}
                    onChange={(e) => setIsbn(e.target.value)}
                    placeholder="978-0-385-54912-4"
                    className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm font-mono focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1B241E] mb-1">Genre</label>
                  <select
                    value={genreId}
                    onChange={(e) => setGenreId(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                  >
                    {genres.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#1B241E] mb-1">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as BookCondition)}
                className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
              >
                {BOOK_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1B241E] mb-1">
                Location (City, State)
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1B241E] mb-1">
              Condition Notes &amp; Description
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe spine wear, edition type, annotations, or what genres you'd love to swap for..."
              className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          {/* Photo upload or cover selector */}
          <div className="rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#1B241E]">Book Photograph</span>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED6C8] bg-white px-3 py-1.5 text-xs font-medium text-[#1B4332] cursor-pointer hover:border-[#1B4332]">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Photo (PNG/JPG)'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {CURATED_COVERS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setPhotoUrl(preset.url)}
                  className={`px-2.5 py-1.5 text-[11px] rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                    photoUrl === preset.url
                      ? 'border-[#1B4332] bg-[#E6EFEA] text-[#1B4332] font-medium'
                      : 'border-[#DED6C8] bg-white text-[#556158]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {photoUrl && (
              <div className="flex items-center gap-3 pt-1">
                <img
                  src={photoUrl}
                  alt="Selected book preview"
                  referrerPolicy="no-referrer"
                  className="w-12 h-16 rounded object-cover border border-[#DED6C8]"
                />
                <span className="text-xs text-[#556158]">Cover photo attached</span>
              </div>
            )}
          </div>

          {/* Availability options */}
          <div className="rounded-xl border border-[#DED6C8] bg-[#F4EFE6] p-4 space-y-3">
            <p className="text-xs font-medium text-[#1B241E]">Availability Options</p>
            <label className="flex items-center gap-2.5 text-sm text-[#1B241E] cursor-pointer">
              <input
                type="checkbox"
                checked={exchangeAvailable}
                onChange={(e) => setExchangeAvailable(e.target.checked)}
                className="accent-[#1B4332] w-4 h-4"
              />
              <span>Available for Book Exchange (readers pay shipping only)</span>
            </label>

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2.5 text-sm text-[#1B241E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={purchaseAvailable}
                  onChange={(e) => setPurchaseAvailable(e.target.checked)}
                  className="accent-[#1B4332] w-4 h-4"
                />
                <span>Available for Purchase</span>
              </label>

              {purchaseAvailable && (
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[#556158]">Price ($)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.50"
                    required
                    value={priceDollars}
                    onChange={(e) => setPriceDollars(e.target.value)}
                    className="w-24 rounded-lg border border-[#DED6C8] bg-white px-2.5 py-1.5 text-sm font-mono tabular-nums"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-[#556158] hover:text-[#1B241E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#2D6A4F] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingListing ? 'Save Changes' : 'Publish to Shelf'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
