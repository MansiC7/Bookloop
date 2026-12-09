import { useCallback, useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { apiRequest, setReaderToken } from './lib/api';
import type {
  BookListing,
  CompletedExchangeShowcase,
  Genre,
  PlatformStats,
  PublicUser,
} from './types/bookloop';
import { HomePage } from './components/HomePage';
import { ExplorePage } from './components/ExplorePage';
import { DashboardPage, type DashboardTab } from './components/DashboardPage';
import { AdminPage } from './components/AdminPage';
import { AuthModal } from './components/AuthModal';
import { ListBookModal } from './components/ListBookModal';
import { BookDetailModal } from './components/BookDetailModal';
import { ReaderProfileModal } from './components/ReaderProfileModal';

type ActiveView = 'home' | 'explore' | 'dashboard' | 'admin';

interface HomePayload {
  recentListings: BookListing[];
  popularListings: BookListing[];
  genres: Genre[];
  completedExchanges: CompletedExchangeShowcase[];
  stats: PlatformStats;
  testimonials: Array<{
    id: string;
    rating: number;
    comment: string;
    reviewerName: string;
    reviewerCity: string;
    partnerName: string;
  }>;
}

export default function App() {
  const [view, setView] = useState<ActiveView>('home');
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('books');
  const [exploreGenreId, setExploreGenreId] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);
  const [homeData, setHomeData] = useState<HomePayload | null>(null);
  const [loadingHome, setLoadingHome] = useState(true);
  const [homeError, setHomeError] = useState('');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [listModalOpen, setListModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<BookListing | null>(null);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [profileModalUserId, setProfileModalUserId] = useState<string | null>(null);

  const refreshHome = useCallback(async () => {
    setHomeError('');
    try {
      const data = await apiRequest<HomePayload>('/api/home');
      setHomeData({
        recentListings: Array.isArray(data?.recentListings) ? data.recentListings : [],
        popularListings: Array.isArray(data?.popularListings) ? data.popularListings : [],
        genres: Array.isArray(data?.genres) ? data.genres : [],
        completedExchanges: Array.isArray(data?.completedExchanges) ? data.completedExchanges : [],
        stats: data?.stats || null,
        testimonials: Array.isArray(data?.testimonials) ? data.testimonials : [],
      });
    } catch (err) {
      setHomeError(err instanceof Error ? err.message : 'Could not load BOOKLOOP shelves.');
    } finally {
      setLoadingHome(false);
    }
  }, []);

  useEffect(() => {
    refreshHome();
  }, [refreshHome]);

  function handleNavigate(nextView: ActiveView, nextDashTab?: DashboardTab) {
    setMobileMenuOpen(false);
    if (nextView === 'dashboard') {
      if (!currentUser) {
        setAuthModalOpen(true);
        return;
      }
      if (nextDashTab) setDashboardTab(nextDashTab);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenExplore(genreId?: number) {
    setExploreGenreId(genreId ?? null);
    setView('explore');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenListBook() {
    setMobileMenuOpen(false);
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    setEditingListing(null);
    setListModalOpen(true);
  }

  function handleAuthSuccess(token: string, user: PublicUser) {
    setReaderToken(token);
    setCurrentUser(user);
    setAuthModalOpen(false);
  }

  function handleLogout() {
    setReaderToken(null);
    setCurrentUser(null);
    setView('home');
  }

  const genres = homeData?.genres || [];

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1B241E]">
      {/* Top Bar: 1-row, 3-zone contract */}
      <header className="sticky top-0 z-40 border-b border-[#DED6C8] bg-[#FAF7F2]/95 backdrop-blur-xs">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="font-serif text-2xl font-semibold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1B4332]"
          >
            BOOKLOOP
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#556158]">
            <button
              type="button"
              onClick={() => handleOpenExplore()}
              className={`hover:text-[#1B241E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                view === 'explore' ? 'text-[#1B4332] font-semibold' : ''
              }`}
            >
              Explore Books
            </button>
            <button
              type="button"
              onClick={() => {
                setView('home');
                setTimeout(() => {
                  document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
                }, 60);
              }}
              className="hover:text-[#1B241E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('dashboard', 'books')}
              className={`hover:text-[#1B241E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                view === 'dashboard' && dashboardTab !== 'messages'
                  ? 'text-[#1B4332] font-semibold'
                  : ''
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('dashboard', 'messages')}
              className={`hover:text-[#1B241E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                view === 'dashboard' && dashboardTab === 'messages'
                  ? 'text-[#1B4332] font-semibold'
                  : ''
              }`}
            >
              Messages
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className={`hover:text-[#1B241E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                view === 'admin' ? 'text-[#1B4332] font-semibold' : ''
              }`}
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => {
                if (currentUser) {
                  handleNavigate('dashboard', 'settings');
                } else {
                  setAuthModalOpen(true);
                }
              }}
              className="hover:text-[#1B241E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 max-w-[140px] truncate"
            >
              {currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleOpenListBook}
              className="rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#2D6A4F] transition-colors whitespace-nowrap shrink-0"
            >
              List a Book
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-[#1B241E] hover:bg-[#EFE9DD]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#DED6C8] bg-[#FAF7F2] px-4 py-3 space-y-2 text-sm font-medium">
            <button
              type="button"
              onClick={() => handleOpenExplore()}
              className="block w-full text-left py-2 text-[#1B241E]"
            >
              Explore Books
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('dashboard', 'books')}
              className="block w-full text-left py-2 text-[#1B241E]"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('dashboard', 'messages')}
              className="block w-full text-left py-2 text-[#1B241E]"
            >
              Messages
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="block w-full text-left py-2 text-[#1B241E]"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (currentUser) handleNavigate('dashboard', 'settings');
                else setAuthModalOpen(true);
              }}
              className="block w-full text-left py-2 text-[#1B4332]"
            >
              {currentUser ? `Account (${currentUser.name})` : 'Sign In / Register'}
            </button>
          </div>
        )}
      </header>

      {/* Main Route Content */}
      {view === 'home' && (
        <>
          {loadingHome ? (
            <div className="mx-auto max-w-[1200px] px-4 py-20 text-center text-sm text-[#556158]">
              Loading BOOKLOOP shelves...
            </div>
          ) : homeError || !homeData ? (
            <div className="mx-auto max-w-md px-4 py-20 text-center space-y-4">
              <p className="text-sm text-[#7D351B]">
                {homeError || 'Unable to connect to BOOKLOOP right now.'}
              </p>
              <button
                type="button"
                onClick={refreshHome}
                className="rounded-lg bg-[#1B4332] px-5 py-2 text-xs font-medium text-[#FAF7F2]"
              >
                Retry
              </button>
            </div>
          ) : (
            <HomePage
              recentListings={homeData.recentListings}
              popularListings={homeData.popularListings}
              genres={homeData.genres}
              completedExchanges={homeData.completedExchanges}
              stats={homeData.stats}
              testimonials={homeData.testimonials}
              onExplore={handleOpenExplore}
              onListBook={handleOpenListBook}
              onSelectListing={(l) => setSelectedListingId(l.id)}
              onNavigate={(t) => handleNavigate(t)}
            />
          )}
        </>
      )}

      {view === 'explore' && (
        <ExplorePage
          genres={genres}
          initialGenreId={exploreGenreId}
          onSelectListing={(l) => setSelectedListingId(l.id)}
        />
      )}

      {view === 'dashboard' && currentUser && (
        <DashboardPage
          user={currentUser}
          genres={genres}
          activeTab={dashboardTab}
          onChangeTab={setDashboardTab}
          onUserUpdated={setCurrentUser}
          onOpenAddBook={handleOpenListBook}
          onOpenEditBook={(listing) => {
            setEditingListing(listing);
            setListModalOpen(true);
          }}
          onSelectListing={(l) => setSelectedListingId(l.id)}
          onLogout={handleLogout}
        />
      )}

      {view === 'admin' && <AdminPage />}

      {/* Modals */}
      {authModalOpen && (
        <AuthModal
          onClose={() => setAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
        />
      )}

      {listModalOpen && currentUser && (
        <ListBookModal
          genres={genres}
          userLocation={currentUser.location}
          editingListing={editingListing}
          onClose={() => {
            setListModalOpen(false);
            setEditingListing(null);
          }}
          onSaved={() => {
            setListModalOpen(false);
            setEditingListing(null);
            refreshHome();
            setView('dashboard');
            setDashboardTab('books');
          }}
        />
      )}

      {selectedListingId && (
        <BookDetailModal
          listingId={selectedListingId}
          currentUser={currentUser}
          onClose={() => setSelectedListingId(null)}
          onRequireAuth={() => setAuthModalOpen(true)}
          onOpenOwnerProfile={(uid) => setProfileModalUserId(uid)}
          onTransactionCreated={(targetTab) => {
            setSelectedListingId(null);
            refreshHome();
            setView('dashboard');
            setDashboardTab(targetTab);
          }}
        />
      )}

      {profileModalUserId && (
        <ReaderProfileModal
          userId={profileModalUserId}
          currentUser={currentUser}
          onClose={() => setProfileModalUserId(null)}
          onSelectListing={(l) => setSelectedListingId(l.id)}
          onRequireAuth={() => setAuthModalOpen(true)}
        />
      )}
    </div>
  );
}
