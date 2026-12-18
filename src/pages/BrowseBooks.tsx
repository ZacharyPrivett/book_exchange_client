import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useAuth } from '../contexts/AuthContext';
import { useConditions } from '../hooks/useConditions';
import { bookService } from '../services/bookService';
import { friendService } from '../services/friendService';
import type { ListingSummary } from '../types/book';
import { parseUtc } from '../utils/trade';

type SortKey = 'newest' | 'title' | 'author';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'author', label: 'Author A–Z' },
];

const panel = 'rounded-[12px] bg-white p-6 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-4';
const filterHeading = 'm-0 mb-2 text-[0.75rem] font-bold tracking-[0.8px] text-[#888] uppercase';
const filterGroup = 'border-0 border-t border-solid border-[#f0f0f0] py-3 first:border-t-0 first:pt-0 last:pb-0';
const checkboxRow = 'flex cursor-pointer items-center gap-2 py-1 text-[0.95rem] text-[#333]';
const message = 'p-8 text-center text-[#777]';
const linkButton =
  'cursor-pointer border-0 bg-transparent p-0 text-[0.85rem] font-semibold text-qc-accent underline [font-family:inherit]';

const MAX_GENRES = 8;

const toggle = (set: Set<string>, value: string): Set<string> => {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
};

const compareText = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' });

export const BrowseBooks = () => {
  const { user } = useAuth();
  const myId = user?.userId ?? '';
  const { conditions } = useConditions();
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState('');
  const [friendIds, setFriendIds] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [selectedConditions, setSelectedConditions] = useState<Set<string>>(new Set());
  const [selectedGenres, setSelectedGenres] = useState<Set<string>>(new Set());
  const [friendsOnly, setFriendsOnly] = useState(false);
  const [showAllGenres, setShowAllGenres] = useState(false);
  const [sort, setSort] = useState<SortKey>('newest');

  useEffect(() => {
    bookService
      .getAllListings()
      .then(setListings)
      .catch(() => setListingsError('Could not load listings. Please try again later.'))
      .finally(() => setListingsLoading(false));

    friendService
      .getFriends()
      .then((friends) => setFriendIds(new Set(friends.map((friend) => friend.userId))))
      .catch(() => undefined);
  }, []);

  // The API already leaves out the caller's own listings; this guards against an older API.
  const othersListings = useMemo(() => listings.filter((listing) => listing.ownerId !== myId), [listings, myId]);

  // Most common genres first, so the short list shows the useful ones.
  const genres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const listing of othersListings) {
      for (const genre of listing.genres ?? []) counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || compareText(a[0], b[0])).map(([genre]) => genre);
  }, [othersListings]);

  const results = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = othersListings.filter(
      (listing) =>
        (!normalizedQuery ||
          listing.title.toLowerCase().includes(normalizedQuery) ||
          listing.authors.some((author) => author.toLowerCase().includes(normalizedQuery))) &&
        (selectedConditions.size === 0 || selectedConditions.has(listing.conditionName)) &&
        (selectedGenres.size === 0 || (listing.genres ?? []).some((genre) => selectedGenres.has(genre))) &&
        (!friendsOnly || friendIds.has(listing.ownerId)),
    );
    return filtered.sort((a, b) => {
      if (sort === 'title') return compareText(a.title, b.title);
      if (sort === 'author') return compareText(a.authors[0] ?? '', b.authors[0] ?? '');
      return parseUtc(b.createdAt).getTime() - parseUtc(a.createdAt).getTime();
    });
  }, [othersListings, query, selectedConditions, selectedGenres, friendsOnly, friendIds, sort]);

  const filtersActive = query.trim() !== '' || selectedConditions.size > 0 || selectedGenres.size > 0 || friendsOnly;
  const clearFilters = () => {
    setQuery('');
    setSelectedConditions(new Set());
    setSelectedGenres(new Set());
    setFriendsOnly(false);
  };
  const visibleGenres = showAllGenres ? genres : genres.slice(0, MAX_GENRES);

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[1200px] p-8 max-md:p-4">
        <header className="mb-6 text-white">
          <h1 className="m-0 text-[2.4rem] leading-[1.15] max-md:text-[1.8rem]">Find Books</h1>
          <p className="m-0 mt-1 mb-4 text-white/85">Discover books available for exchange in the Queen City.</p>
          <label className="flex items-center gap-3 rounded-full bg-white px-5 py-3 shadow-[0_6px_18px_rgba(0,0,0,0.3)] focus-within:outline-[3px] focus-within:outline-solid focus-within:outline-qc-gold">
            <span aria-hidden="true">🔍</span>
            <span className="sr-only">Search listings</span>
            <input
              type="search"
              className="min-w-0 flex-1 border-0 bg-transparent text-[1rem] text-[#333] [font-family:inherit] placeholder:text-[#999] focus:outline-none"
              placeholder="Search by title or author..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </header>

        <div className="grid grid-cols-[240px_minmax(0,1fr)] items-start gap-6 max-md:grid-cols-1">
          <aside className={panel} aria-label="Filters">
            <div className={filterGroup}>
              <h2 className={filterHeading}>Condition</h2>
              {conditions.map((condition) => (
                <label key={condition.id} className={checkboxRow}>
                  <input
                    type="checkbox"
                    className="size-4 accent-qc-indigo"
                    checked={selectedConditions.has(condition.name)}
                    onChange={() => setSelectedConditions((current) => toggle(current, condition.name))}
                  />
                  {condition.name}
                </label>
              ))}
            </div>

            <div className={filterGroup}>
              <h2 className={filterHeading}>Show</h2>
              <label className={checkboxRow}>
                <input
                  type="checkbox"
                  className="size-4 accent-qc-indigo"
                  checked={friendsOnly}
                  onChange={(e) => setFriendsOnly(e.target.checked)}
                />
                Friends' books only
              </label>
            </div>

            {genres.length > 0 && (
              <div className={filterGroup}>
                <h2 className={filterHeading}>Genre</h2>
                {visibleGenres.map((genre) => (
                  <label key={genre} className={checkboxRow}>
                    <input
                      type="checkbox"
                      className="size-4 accent-qc-indigo"
                      checked={selectedGenres.has(genre)}
                      onChange={() => setSelectedGenres((current) => toggle(current, genre))}
                    />
                    <span className="[overflow-wrap:anywhere]">{genre}</span>
                  </label>
                ))}
                {genres.length > MAX_GENRES && (
                  <button type="button" className={`${linkButton} mt-1`} onClick={() => setShowAllGenres((all) => !all)}>
                    {showAllGenres ? 'Show fewer' : `Show all ${genres.length}`}
                  </button>
                )}
              </div>
            )}

            {filtersActive && (
              <div className={filterGroup}>
                <button type="button" className={linkButton} onClick={clearFilters}>
                  Clear all filters
                </button>
              </div>
            )}
          </aside>

          <section className={panel} aria-label="Results">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3 text-[0.9rem] text-[#777]">
              <span role="status">
                {listingsLoading ? 'Loading...' : `${results.length} ${results.length === 1 ? 'book' : 'books'}`}
              </span>
              <label className="flex items-center gap-2">
                Sort
                <select
                  className="rounded-[8px] border-2 border-solid border-[#e0e0e0] bg-white px-2 py-1 text-[0.9rem] text-[#333] [font-family:inherit]"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {listingsLoading && <p className={message}>Loading listings...</p>}
            {!listingsLoading && listingsError && <p className="p-8 text-center text-[#b42318]">{listingsError}</p>}
            {!listingsLoading && !listingsError && othersListings.length === 0 && (
              <p className={message}>No books have been listed by other members yet.</p>
            )}
            {!listingsLoading && !listingsError && othersListings.length > 0 && results.length === 0 && (
              <div className={message}>
                <p className="m-0 mb-3">No books match your search.</p>
                <button type="button" className={linkButton} onClick={clearFilters}>
                  Clear all filters
                </button>
              </div>
            )}

            {results.length > 0 && (
              <ul className="m-0 list-none p-0">
                {results.map((listing) => {
                  const fromFriend = friendIds.has(listing.ownerId);
                  return (
                    <li
                      key={listing.id}
                      className="relative flex items-center gap-4 border-0 border-t border-solid border-[#f0f0f0] py-4 first:border-t-0 first:pt-2 max-sm:flex-wrap"
                    >
                      <div className="flex h-[5.5rem] w-[3.75rem] shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-gradient-to-br from-[#c9b8f0] to-[#5b3d99] text-[1.4rem] shadow-[0_3px_8px_rgba(0,0,0,0.18)]">
                        {listing.coverImageUrl ? (
                          <img src={listing.coverImageUrl} alt="" className="block h-full w-full object-cover" />
                        ) : (
                          <span aria-hidden="true">📖</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="m-0 text-[1.05rem] leading-[1.25] text-[#333]">
                          <Link
                            to={`/books/${listing.id}`}
                            className="text-inherit no-underline outline-none after:absolute after:inset-0 hover:underline focus-visible:underline"
                          >
                            {listing.title}
                          </Link>
                        </h3>
                        <p className="m-0 truncate text-[0.9rem] text-[#666]">
                          {listing.authors.length > 0 ? listing.authors.join(', ') : 'Unknown author'}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          {fromFriend && (
                            <span className="rounded-full bg-[#fff3cd] px-2 py-[0.1rem] text-[0.75rem] font-bold text-[#8a6d00]">
                              👥 Friend · {listing.ownerDisplayName}
                            </span>
                          )}
                          {(listing.genres ?? []).slice(0, 2).map((genre) => (
                            <span key={genre} className="text-[0.75rem] text-[#999]">
                              {genre}
                            </span>
                          ))}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-qc-accent-shadow px-[0.65rem] py-[0.15rem] text-[0.8rem] font-semibold text-qc-accent">
                        {listing.conditionName}
                      </span>
                      <span
                        aria-hidden="true"
                        className="shrink-0 rounded-[8px] border-2 border-solid border-[#e0e0e0] bg-white px-3 py-[0.3rem] text-[0.85rem] font-semibold text-[#555] max-sm:hidden"
                      >
                        View
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
