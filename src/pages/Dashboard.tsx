import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/Navbar';
import { OwnsCopyToggle } from '../components/OwnsCopyToggle';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useChatDock } from '../hooks/useChatDock';
import { useFriendRequests } from '../hooks/useFriendRequests';
import { useMessageChat } from '../hooks/useMessageChat';
import { useMyActivity } from '../hooks/useMyActivity';
import { useTradeChat } from '../hooks/useTradeChat';
import { bookService } from '../services/bookService';
import { friendService } from '../services/friendService';
import type { LibraryEntry, ListingSummary } from '../types/book';
import { getShelfStatusLabel } from '../utils/shelfStatus';
import { getBorrowedBooks, isActiveTrade } from '../utils/trade';
import { backState } from '../utils/navigation';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';
const sidebarPanel = 'rounded-[12px] bg-white p-6 shadow-[0_4px_6px_rgba(0,0,0,0.1)]';
const sectionTitle = 'm-0 text-[1.5rem] text-[#333]';
const headerPrimary =
  'cursor-pointer rounded-[8px] border-0 bg-qc-gold px-[1.1rem] py-[0.65rem] font-semibold text-qc-navy [font-family:inherit] [transition:translate_0.2s] hover:-translate-y-[2px] hover:bg-[#ffbb57]';
const headerSecondary =
  'cursor-pointer rounded-[8px] border-[1.5px] border-solid border-white/60 bg-white/15 px-[1.1rem] py-[0.65rem] font-semibold text-white [font-family:inherit] [transition:translate_0.2s] hover:-translate-y-[2px] hover:bg-white/25';
const attentionRow =
  'flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent px-0 py-2 text-left text-[1rem] font-semibold text-[#5c4300] no-underline [font-family:inherit] hover:text-qc-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-qc-accent';
const attentionCount =
  'min-w-6 rounded-full bg-qc-accent px-2 py-[0.05rem] text-center text-[0.8rem] font-bold text-white';
const statRow =
  'flex items-baseline justify-between px-[1.35rem] py-3 text-white no-underline [transition:background_0.2s] hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white';
const libraryAction =
  'cursor-pointer whitespace-nowrap rounded-[8px] border-none bg-qc-accent px-4 py-[0.7rem] font-semibold text-white hover:bg-[var(--qc-accent-dark)]';
const libraryGrid = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4';
const libraryCard =
  'relative flex h-[160px] overflow-hidden rounded-[10px] border border-[#eee] bg-[#fff] no-underline [transition:translate_0.2s,box-shadow_0.2s] hover:-translate-y-[4px] hover:shadow-[0_6px_12px_rgba(0,0,0,0.15)] focus-visible:-translate-y-[4px] focus-visible:shadow-[0_6px_12px_rgba(0,0,0,0.15)] focus-visible:outline-[3px] focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-qc-accent';
const libraryCover =
  'relative flex w-[92px] shrink-0 items-center justify-center overflow-hidden bg-[#f0f2ff] text-[2rem] text-qc-accent [&_img]:absolute [&_img]:inset-0 [&_img]:h-full [&_img]:w-full [&_img]:object-cover';
const libraryCardContent = 'flex min-w-0 flex-1 flex-col p-4';
const borrowedRibbon =
  'absolute inset-x-0 bottom-0 z-[1] bg-[rgba(43,108,176,0.92)] py-[2px] text-center text-[0.7rem] font-bold tracking-[0.5px] text-white uppercase';
const borrowedPill =
  'inline-block whitespace-nowrap rounded-full border-[1.5px] border-solid border-[#9cc7ee] bg-[#e6f0fa] px-[0.7rem] py-[0.2rem] text-[0.78rem] font-bold text-[#2b6cb0]';
const libraryCardTitle = 'm-0 mb-[0.3rem] line-clamp-2 text-[1rem] leading-[1.3] text-[#333]';
const libraryAuthors = 'm-0 line-clamp-1 text-[0.9rem] text-[#666]';
const libraryCardFooter = 'mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-2 text-[0.8rem] text-[#777]';
const listingStatus = 'font-semibold text-[#4b8f5a]';
const libraryMessage = 'p-8 text-center text-[#777]';
const errorMessage = 'p-8 text-center text-[#b42318]';
const dashboardState = backState('/dashboard', 'Back to dashboard');
const activityLink =
  'cursor-pointer border-0 bg-transparent p-0 text-left text-[inherit] [font-family:inherit] hover:underline';

export const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { openLauncher } = useChatDock();
  const tradeChat = useTradeChat();
  const messageChat = useMessageChat();
  const [friendCount, setFriendCount] = useState<number | null>(null);
  const { incoming, friendsVersion } = useFriendRequests();
  const [library, setLibrary] = useState<LibraryEntry[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [libraryError, setLibraryError] = useState('');
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState('');
  const { items: activity, loading: activityLoading, error: activityError } = useMyActivity();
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
  }, []);

  useEffect(() => {
    friendService
      .getFriends()
      .then((friends) => setFriendCount(friends.length))
      .catch(() => undefined);
  }, [friendsVersion]);

  const tradesReady = tradeChat.trades.length > 0 || tradeChat.connectionStatus === 'connected';
  const myId = user?.userId ?? '';
  const borrowed = useMemo(() => getBorrowedBooks(tradeChat.trades, myId), [tradeChat.trades, myId]);
  const borrowedByBook = useMemo(() => new Map(borrowed.map((book) => [book.bookCatalogId, book])), [borrowed]);
  const pendingRequests = tradeChat.trades.filter((t) => t.status === 'Requested' && t.ownerId === myId).length;
  const unreadMessages = messageChat.totalUnread + tradeChat.totalUnread;
  const friendRequestCount = incoming.length;

  const attentionItems = [
    { label: 'Friend requests', count: friendRequestCount, href: '/friends' },
    { label: 'Trade requests', count: pendingRequests, href: '/trades' },
    {
      label: 'Unread messages',
      count: unreadMessages,
      onClick: () => openLauncher(messageChat.totalUnread > 0 ? 'messages' : 'trades'),
    },
  ].filter((item) => item.count > 0) as { label: string; count: number; href?: string; onClick?: () => void }[];

  const stats = [
    { label: 'Books in library', value: libraryLoading || libraryError ? '–' : library.length, href: '#library' },
    { label: 'Books listed', value: listingsLoading || listingsError ? '–' : listings.length, href: '#listings' },
    {
      label: 'Active trades',
      value: tradesReady ? tradeChat.trades.filter(isActiveTrade).length : '–',
      href: '/trades',
    },
    {
      label: 'Completed trades',
      value: tradesReady ? tradeChat.trades.filter((t) => t.status === 'Complete').length : '–',
      href: '/trades',
    },
    { label: 'Friends', value: friendCount ?? '–', href: '/friends' },
  ];

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[1200px] p-8 max-md:p-4">
        <header className="mb-6 flex items-start justify-between gap-4 max-md:flex-col">
          <div>
            <h1 className="m-0 mb-2 text-[2.5rem] leading-[1.15] text-white max-md:text-[1.75rem]">
              Welcome back, {user?.displayName || 'Book Trader'}!
            </h1>
            <p className="m-0 text-[1.1rem] text-white/85">Ready to trade some books today?</p>
          </div>
          <div className="flex gap-3">
            <button type="button" className={headerPrimary} onClick={() => navigate('/books/add')}>
              Add a Book
            </button>
            <button type="button" className={headerSecondary} onClick={() => navigate('/listings')}>
              Find Books
            </button>
          </div>
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)_320px] items-start gap-6 max-lg:grid-cols-1">
          <div className="min-w-0 max-lg:order-2">
        <section id="library" className={`${panel} mb-6 scroll-mt-24`}>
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
                <div
                  key={entry.id}
                  className={`${libraryCard} has-[a:focus-visible]:-translate-y-[4px] has-[a:focus-visible]:shadow-[0_6px_12px_rgba(0,0,0,0.15)] has-[a:focus-visible]:outline-[3px] has-[a:focus-visible]:outline-solid has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-qc-accent`}
                >
                  <div className={libraryCover}>
                    {entry.coverImageUrl ? (
                      <img src={entry.coverImageUrl} alt="" />
                    ) : (
                      <span>📖</span>
                    )}
                    {borrowedByBook.has(entry.bookCatalogId) && <span className={borrowedRibbon}>Borrowed</span>}
                  </div>
                  <div className={libraryCardContent}>
                    <h3 className={libraryCardTitle}>
                      <Link
                        to={`/book/${entry.bookCatalogId}`}
                        state={dashboardState}
                        className="text-[#333] no-underline outline-none after:absolute after:inset-0"
                      >
                        {entry.title}
                      </Link>
                    </h3>
                    <p className={libraryAuthors}>
                      {entry.authors.length > 0 ? entry.authors.join(', ') : 'Unknown author'}
                    </p>
                    <div className={libraryCardFooter}>
                      <span className={listingStatus}>{getShelfStatusLabel(entry.status)}</span>
                      <span className="relative z-[1]">
                        {borrowedByBook.has(entry.bookCatalogId) && !entry.ownsCopy ? (
                          <span
                            className={borrowedPill}
                            title={`Borrowed from ${borrowedByBook.get(entry.bookCatalogId)?.ownerName}. It goes back when the trade is complete.`}
                          >
                            From {borrowedByBook.get(entry.bookCatalogId)?.ownerName}
                          </span>
                        ) : (
                          <OwnsCopyToggle
                            ownsCopy={entry.ownsCopy}
                            disabled={copyUpdatingId === entry.bookCatalogId}
                            onChange={(value) => void handleOwnsCopyChange(entry, value)}
                          />
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            </>
          )}
        </section>

        <section id="listings" className={`${panel} scroll-mt-24`}>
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
                <Link key={listing.id} className={libraryCard} to={`/books/${listing.id}`} state={dashboardState}>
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
          </div>

          <aside className="flex min-w-0 flex-col gap-6 max-lg:order-1">
            {borrowed.length > 0 && (
              <section
                aria-labelledby="borrowed-now"
                className="rounded-[12px] border-0 border-l-[5px] border-solid border-l-[#2b6cb0] bg-[#e6f0fa] px-[1.1rem] py-4 text-[#1e3a5f] shadow-[0_4px_6px_rgba(0,0,0,0.1)]"
              >
                <h2
                  id="borrowed-now"
                  className="m-0 mb-1 text-[0.8rem] font-bold tracking-[0.8px] text-[#2b6cb0] uppercase"
                >
                  Borrowed right now
                </h2>
                <ul className="m-0 list-none p-0">
                  {borrowed.map((book) => (
                    <li
                      key={`${book.tradeId}-${book.bookCatalogId}`}
                      className="flex items-center gap-3 border-0 border-t border-solid border-[#2b6cb0]/25 py-3 first:border-t-0"
                    >
                      <div className="flex h-16 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-gradient-to-br from-[#9cc7ee] to-[#2b6cb0] text-[1.2rem]">
                        {book.coverImageUrl ? (
                          <img src={book.coverImageUrl} alt="" className="block h-full w-full object-cover" />
                        ) : (
                          <span aria-hidden="true">📖</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="m-0 truncate font-semibold">{book.title}</p>
                        <p className="m-0 text-[0.85rem]">
                          From <strong>{book.ownerName}</strong>
                        </p>
                        <p className="m-0 mt-1 flex flex-wrap items-center gap-2">
                          <span className="rounded-[6px] bg-[#fff3cd] px-2 py-[0.05rem] text-[0.75rem] font-bold text-[#8a6d00]">
                            {book.stage === 'ReturnInProgress' ? 'Return in progress' : 'With you'}
                          </span>
                          <button
                            type="button"
                            className="cursor-pointer border-0 bg-transparent p-0 text-[0.8rem] font-bold text-[#2b6cb0] underline [font-family:inherit]"
                            onClick={() => tradeChat.openTrade(book.tradeId)}
                          >
                            Open trade
                          </button>
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {attentionItems.length > 0 && (
              <section
                aria-labelledby="needs-attention"
                className="rounded-[12px] border-0 border-l-[5px] border-solid border-l-qc-gold bg-[#fff7e6] px-[1.1rem] py-4 text-[#5c4300] shadow-[0_4px_6px_rgba(0,0,0,0.1)]"
              >
                <h2
                  id="needs-attention"
                  className="m-0 mb-1 text-[0.8rem] font-bold tracking-[0.8px] text-[#8a6d00] uppercase"
                >
                  Needs your attention
                </h2>
                <ul className="m-0 list-none p-0">
                  {attentionItems.map((item) => (
                    <li key={item.label} className="border-0 border-t border-solid border-qc-gold/35 first:border-t-0">
                      {item.href ? (
                        <Link to={item.href} className={attentionRow}>
                          <span>{item.label}</span>
                          <span className={attentionCount}>{item.count}</span>
                        </Link>
                      ) : (
                        <button type="button" className={attentionRow} onClick={item.onClick}>
                          <span>{item.label}</span>
                          <span className={attentionCount}>{item.count}</span>
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section
              aria-labelledby="at-a-glance"
              className="overflow-hidden rounded-[14px] border border-solid border-white/30 bg-white/15 text-white backdrop-blur-[10px]"
            >
              <h2
                id="at-a-glance"
                className="m-0 px-[1.35rem] pt-4 pb-1 text-[0.8rem] font-semibold tracking-[0.8px] text-white/85 uppercase"
              >
                At a glance
              </h2>
              <ul className="m-0 list-none divide-x-0 divide-y divide-solid divide-white/20 p-0">
                {stats.map((stat) => (
                  <li key={stat.label}>
                    {stat.href.startsWith('#') ? (
                      <a href={stat.href} className={statRow}>
                        <span>{stat.label}</span>
                        <span className="text-[1.6rem] leading-none font-bold">{stat.value}</span>
                      </a>
                    ) : (
                      <Link to={stat.href} className={statRow}>
                        <span>{stat.label}</span>
                        <span className="text-[1.6rem] leading-none font-bold">{stat.value}</span>
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section className={sidebarPanel}>
              <h2 className={`${sectionTitle} mb-4 text-[1.2rem]`}>Your Recent Activity</h2>
              {activityLoading && <p className="py-4 text-center text-[#777]">Loading your activity...</p>}
              {!activityLoading && activityError && (
                <p className="py-4 text-center text-[#b42318]">{activityError}</p>
              )}
              {!activityLoading && !activityError && activity.length === 0 && (
                <p className="py-4 text-center text-[#999]">
                  Nothing yet. List a book or start a trade and it will show up here.
                </p>
              )}
              {!activityLoading && !activityError && activity.length > 0 && (
                <ul className="m-0 max-h-[24rem] list-none overflow-y-auto p-0 pr-2">
                  {activity.map((item) => (
                    <li key={item.key} className="border-0 border-b border-solid border-[#eee] py-3 first:pt-0 last:border-b-0">
                      <p className="m-0 mb-1 text-[0.95rem] text-[#333]">
                        {item.to ? (
                          <Link to={item.to} state={dashboardState} className="text-[inherit] no-underline hover:underline">
                            {item.phrase}
                          </Link>
                        ) : (
                          <button
                            type="button"
                            className={activityLink}
                            onClick={() => item.tradeId !== undefined && tradeChat.openTrade(item.tradeId)}
                          >
                            {item.phrase}
                          </button>
                        )}
                      </p>
                      <p className="m-0 text-[0.8rem] text-[#999]">
                        {new Date(item.when).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
