import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { bookService } from '../services/bookService';
import type { ListingSummary } from '../types/book';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)]';
const message = 'p-8 text-center text-[#777]';

export const BrowseBooks = () => {
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    bookService
      .getAllListings()
      .then(setListings)
      .catch(() => setListingsError('Could not load listings. Please try again later.'))
      .finally(() => setListingsLoading(false));
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredListings = normalizedQuery
    ? listings.filter(
        (listing) =>
          listing.title.toLowerCase().includes(normalizedQuery) ||
          listing.authors.some((author) => author.toLowerCase().includes(normalizedQuery))
      )
    : listings;

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[1200px] p-8 max-md:p-4">
        <section className={`${panel} mb-8`}>
          <h1 className="m-0 mb-2 text-[2rem] text-[#333] max-md:text-[1.5rem]">Browse Books 🔍</h1>
          <p className="text-[1.1rem] text-[#666]">Discover books available for exchange in the Queen City.</p>
          <div className="mt-5 flex gap-3 max-md:flex-col">
            <input
              className="box-border flex-1 rounded-[8px] border-2 border-[#e0e0e0] p-3 text-[1rem] [transition:border-color_0.3s] focus:border-qc-accent focus:outline-none"
              type="text"
              placeholder="Search listings by title or author..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </section>

        <section className={panel}>
          <div className="mb-6 flex items-start justify-between gap-4 max-md:flex-col">
            <div>
              <h2 className="m-0 mb-[0.35rem] text-[1.5rem] text-[#333]">All Listings</h2>
              <p className="text-[#666]">Every book our community has listed for exchange.</p>
            </div>
          </div>

          {listingsLoading && <p className={message}>Loading listings...</p>}
          {!listingsLoading && listingsError && <p className="p-8 text-center text-[#b42318]">{listingsError}</p>}
          {!listingsLoading && !listingsError && listings.length === 0 && (
            <div className={message}>
              <span className="text-[2rem]">📚</span>
              <p className="mt-2 mb-4">No books have been listed yet.</p>
            </div>
          )}
          {!listingsLoading && !listingsError && listings.length > 0 && filteredListings.length === 0 && (
            <div className={message}>
              <span className="text-[2rem]">🔍</span>
              <p className="mt-2 mb-4">No books match your search.</p>
              <button
                className="cursor-pointer whitespace-nowrap rounded-[8px] border-none bg-qc-accent px-4 py-[0.7rem] font-semibold text-white hover:bg-[var(--qc-accent-dark)]"
                onClick={() => setQuery('')}
              >
                Clear search
              </button>
            </div>
          )}
          {!listingsLoading && !listingsError && filteredListings.length > 0 && (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
              {filteredListings.map((listing) => (
                <Link
                  key={listing.id}
                  className="flex min-h-[150px] overflow-hidden rounded-[10px] border border-[#eee] bg-[#fff] no-underline [transition:translate_0.2s,box-shadow_0.2s] hover:-translate-y-[4px] hover:shadow-[0_6px_12px_rgba(0,0,0,0.15)] focus-visible:-translate-y-[4px] focus-visible:shadow-[0_6px_12px_rgba(0,0,0,0.15)] focus-visible:outline-[3px] focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-qc-accent"
                  to={`/books/${listing.id}`}
                >
                  <div className="flex w-[92px] shrink-0 items-center justify-center bg-[#f0f2ff] text-[2rem] text-qc-accent [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
                    {listing.coverImageUrl ? (
                      <img src={listing.coverImageUrl} alt={`Cover of ${listing.title}`} />
                    ) : (
                      <span>📖</span>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col p-4">
                    <h3 className="m-0 mb-[0.4rem] truncate text-[1rem] text-[#333]">{listing.title}</h3>
                    <p className="text-[0.9rem] text-[#666]">
                      {listing.authors.length > 0 ? listing.authors.join(', ') : 'Unknown author'}
                    </p>
                    <div className="mt-auto flex justify-between gap-2 pt-4 text-[0.8rem] text-[#777]">
                      <span>{listing.conditionName}</span>
                      <span className="font-semibold text-[#4b8f5a]">{listing.status}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
