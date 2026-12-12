import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { bookService } from '../services/bookService';
import { friendService } from '../services/friendService';
import type { LibraryEntry, ListingSummary } from '../types/book';
import type { FriendActivity } from '../types/profile';
import { getShelfStatusLabel } from '../utils/shelfStatus';
import { parseUtc } from '../utils/trade';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)]';
const sectionTitle = 'm-0 text-[1.5rem] text-[#333]';
const actionButton =
  'flex items-center justify-center gap-2 rounded-[8px] border-none bg-qc-dusk px-6 py-4 font-semibold text-white cursor-pointer [transition:all_0.3s] hover:-translate-y-[2px] hover:shadow-[0_4px_12px_var(--qc-accent-shadow)]';
const libraryAction =
  'cursor-pointer whitespace-nowrap rounded-[8px] border-none bg-qc-accent px-4 py-[0.7rem] font-semibold text-white hover:bg-[var(--qc-accent-dark)]';
const libraryGrid = 'grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4';
const libraryCard =
  'flex min-h-[150px] overflow-hidden rounded-[10px] border border-[#eee] bg-[#fff] no-underline [transition:translate_0.2s,box-shadow_0.2s] hover:-translate-y-[4px] hover:shadow-[0_6px_12px_rgba(0,0,0,0.15)] focus-visible:-translate-y-[4px] focus-visible:shadow-[0_6px_12px_rgba(0,0,0,0.15)] focus-visible:outline-[3px] focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-qc-accent';
const libraryCover =
  'flex w-[92px] shrink-0 items-center justify-center bg-[#f0f2ff] text-[2rem] text-qc-accent [&_img]:h-full [&_img]:w-full [&_img]:object-cover';
const libraryCardContent = 'flex min-w-0 flex-1 flex-col p-4';
const libraryCardTitle = 'm-0 mb-[0.4rem] truncate text-[1rem] text-[#333]';
const libraryAuthors = 'text-[0.9rem] text-[#666]';
const libraryCardFooter = 'mt-auto flex justify-between gap-2 pt-4 text-[0.8rem] text-[#777]';
const listingStatus = 'font-semibold text-[#4b8f5a]';
const libraryMessage = 'p-8 text-center text-[#777]';
const errorMessage = 'p-8 text-center text-[#b42318]';

const describeFriendActivity = (activity: FriendActivity): { icon: string; phrase: string } => {
  const title = `"${activity.bookTitle}"`;
  switch (activity.type) {
    case 'Listing':
      return { icon: '📖', phrase: `listed ${title} for exchange` };
    case 'Review':
      return { icon: '⭐', phrase: `reviewed ${title}` };
    case 'Trade':
      return { icon: '🔄', phrase: `received ${title} in a trade` };
    default:
      return { icon: '📚', phrase: `added ${title} to their library` };
  }
};

export const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [library, setLibrary] = useState<LibraryEntry[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [libraryError, setLibraryError] = useState('');
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState('');
  const [friendActivity, setFriendActivity] = useState<FriendActivity[]>([]);
  const [friendActivityLoading, setFriendActivityLoading] = useState(true);
  const [friendActivityError, setFriendActivityError] = useState('');
  const [copyUpdatingId, setCopyUpdatingId] = useState<number | null>(null);
  const [copyError, setCopyError] = useState('');

  const handleOwnsCopyChange = async (entry: LibraryEntry, ownsCopy: boolean) => {
    setCopyUpdatingId(entry.bookCatalogId);
    setCopyError('');
    try {
      const updated = await bookService.setOwnsCopy(entry.bookCatalogId, ownsCopy);
      setLibrary((current) => current.map((e) => (e.id === updated.id ? updated : e)));
    } catch {
      setCopyError(`Could not update "${entry.title}". Please try again.`);
    } finally {
      setCopyUpdatingId(null);
    }
  };

  useEffect(() => {
    bookService
      .getMyLibrary()
      .then(setLibrary)
      .catch(() => setLibraryError('Could not load your library. Please try again later.'))
      .finally(() => setLibraryLoading(false));

    bookService
      .getMyListings()
      .then(setListings)
      .catch(() => setListingsError('Could not load your listings. Please try again later.'))
      .finally(() => setListingsLoading(false));

    friendService
      .getFriendActivity()
      .then(setFriendActivity)
      .catch(() => setFriendActivityError('Could not load friend activity. Please try again later.'))
      .finally(() => setFriendActivityLoading(false));
  }, []);

  const stats = [
    { icon: '📚', label: 'Books in Library', value: library.length },
    { icon: '📖', label: 'Books Listed', value: listings.length },
    { icon: '🔄', label: 'Exchanges Made', value: 8 },
    { icon: '👥', label: 'Active Connections', value: 24 },
    { icon: '⭐', label: 'Rating', value: '4.8' },
  ];

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[1200px] p-8 max-md:p-4">
        <section className={`${panel} mb-8`}>
          <h1 className="m-0 mb-2 text-[2rem] text-[#333] max-md:text-[1.5rem]">
            Welcome back, {user?.displayName || 'Book Trader'}! 👋
          </h1>
          <p className="text-[1.1rem] text-[#666]">Ready to trade some books today?</p>
        </section>

        <section className="mb-8 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-6 max-md:grid-cols-1">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="rounded-[12px] bg-white p-6 shadow-[0_4px_6px_rgba(0,0,0,0.1)] [transition:translate_0.2s] hover:-translate-y-[4px] hover:shadow-[0_6px_12px_rgba(0,0,0,0.15)]"
            >
              <div className="mb-2 text-[2.5rem]">{stat.icon}</div>
              <h3 className="m-0 mb-2 text-[0.9rem] tracking-[0.5px] text-[#666] uppercase">{stat.label}</h3>
              <p className="m-0 text-[2rem] font-bold text-qc-accent">{stat.value}</p>
            </div>
          ))}
        </section>

        <section className={`${panel} mb-8`}>
          <h2 className={`${sectionTitle} mb-6`}>Quick Actions</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4 max-md:grid-cols-1">
            <button className={actionButton} onClick={() => navigate('/books/add')}>
              <span className="text-[1.2rem]">➕</span>
              Add a Book
            </button>
            <button className={actionButton} onClick={() => navigate('/books')}>
              <span className="text-[1.2rem]">🔍</span>
              Browse Books
            </button>
            <button className={actionButton} onClick={() => navigate('/messages')}>
              <span className="text-[1.2rem]">💬</span>
              Messages
            </button>
            <button className={actionButton}>
              <span className="text-[1.2rem]">⚙️</span>
              Settings
            </button>
          </div>
        </section>

        <section className={`${panel} mb-8`}>
          <div className="mb-6 flex items-start justify-between gap-4 max-md:flex-col">
            <div>
              <h2 className={`${sectionTitle} mb-[0.35rem]`}>Your Library</h2>
              <p className="text-[#666]">Books you've read, are reading, or want to read.</p>
            </div>
            <button className={libraryAction} onClick={() => navigate('/books/add')}>
              Add a Book
            </button>
          </div>

          {libraryLoading && <p className={libraryMessage}>Loading your library...</p>}
          {!libraryLoading && libraryError && <p className={errorMessage}>{libraryError}</p>}
          {!libraryLoading && !libraryError && library.length === 0 && (
            <div className={libraryMessage}>
              <span className="text-[2rem]">📚</span>
              <p className="mt-2 mb-4">Your library is empty.</p>
              <button className={libraryAction} onClick={() => navigate('/books/add')}>
                Add your first book
              </button>
            </div>
          )}
          {!libraryLoading && !libraryError && library.length > 0 && (
            <>
            {copyError && <p className="mb-4 text-[#b42318]" role="alert">{copyError}</p>}
            <div className={libraryGrid}>
              {library.map((entry) => (
                <div key={entry.id} className="flex flex-col gap-2">
                  <Link className={libraryCard} to={`/book/${entry.bookCatalogId}`}>
                    <div className={libraryCover}>
                      {entry.coverImageUrl ? (
                        <img src={entry.coverImageUrl} alt={`Cover of ${entry.title}`} />
                      ) : (
                        <span>📖</span>
                      )}
                    </div>
                    <div className={libraryCardContent}>
                      <h3 className={libraryCardTitle}>{entry.title}</h3>
                      <p className={libraryAuthors}>
                        {entry.authors.length > 0 ? entry.authors.join(', ') : 'Unknown author'}
                      </p>
                      <div className={libraryCardFooter}>
                        <span className={listingStatus}>{getShelfStatusLabel(entry.status)}</span>
                      </div>
                    </div>
                  </Link>
                  <label className="flex cursor-pointer items-center gap-2 px-1 text-[0.85rem] text-[#555]">
                    <input
                      type="checkbox"
                      checked={entry.ownsCopy}
                      disabled={copyUpdatingId === entry.bookCatalogId}
                      onChange={(e) => void handleOwnsCopyChange(entry, e.target.checked)}
                    />
                    I own a copy
                  </label>
                </div>
              ))}
            </div>
            </>
          )}
        </section>

        <section className={`${panel} mb-8`}>
          <div className="mb-6 flex items-start justify-between gap-4 max-md:flex-col">
            <div>
              <h2 className={`${sectionTitle} mb-[0.35rem]`}>Your Listings</h2>
              <p className="text-[#666]">Copies you've put up for exchange.</p>
            </div>
          </div>

          {listingsLoading && <p className={libraryMessage}>Loading your listings...</p>}
          {!listingsLoading && listingsError && <p className={errorMessage}>{listingsError}</p>}
          {!listingsLoading && !listingsError && listings.length === 0 && (
            <div className={libraryMessage}>
              <span className="text-[2rem]">🔄</span>
              <p className="mt-2 mb-4">You haven't listed any books for exchange. Open a book in your library to list a copy.</p>
            </div>
          )}
          {!listingsLoading && !listingsError && listings.length > 0 && (
            <div className={libraryGrid}>
              {listings.map((listing) => (
                <Link key={listing.id} className={libraryCard} to={`/books/${listing.id}`}>
                  <div className={libraryCover}>
                    {listing.coverImageUrl ? (
                      <img src={listing.coverImageUrl} alt={`Cover of ${listing.title}`} />
                    ) : (
                      <span>📖</span>
                    )}
                  </div>
                  <div className={libraryCardContent}>
                    <h3 className={libraryCardTitle}>{listing.title}</h3>
                    <p className={libraryAuthors}>
                      {listing.authors.length > 0 ? listing.authors.join(', ') : 'Unknown author'}
                    </p>
                    <div className={libraryCardFooter}>
                      <span>{listing.conditionName}</span>
                      <span className={listingStatus}>{listing.status}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className={panel}>
          <h2 className={`${sectionTitle} mb-6`}>Friend Activity</h2>
          {friendActivityLoading && <p className={libraryMessage}>Loading friend activity...</p>}
          {!friendActivityLoading && friendActivityError && <p className={errorMessage}>{friendActivityError}</p>}
          {!friendActivityLoading && !friendActivityError && friendActivity.length === 0 && (
            <p className="p-8 text-center text-[#999]">No recent activity from your friends yet.</p>
          )}
          {!friendActivityLoading && !friendActivityError && friendActivity.length > 0 && (
            <ul className="m-0 list-none p-0">
              {friendActivity.map((activity, index) => {
                const { icon, phrase } = describeFriendActivity(activity);
                return (
                  <li
                    key={`${activity.type}-${activity.userId}-${activity.bookCatalogId}-${index}`}
                    className="flex items-center gap-4 border-b border-[#eee] p-4 last:border-b-0 [transition:background_0.2s] hover:bg-[#f9f9f9]"
                  >
                    <span className="shrink-0 text-[1.5rem]">{icon}</span>
                    <div className="flex-1">
                      <p className="m-0 mb-1 text-[0.95rem] text-[#333]">
                        <Link to={`/users/${activity.userId}`} className="font-semibold text-qc-navy no-underline hover:underline">
                          {activity.displayName}
                        </Link>{' '}
                        {phrase}
                      </p>
                      {activity.detail && <p className="m-0 mb-1 text-[0.85rem] text-[#666]">{activity.detail}</p>}
                      <p className="m-0 text-[0.85rem] text-[#999]">{parseUtc(activity.occurredAt).toLocaleString()}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
