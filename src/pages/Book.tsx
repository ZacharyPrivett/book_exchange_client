import { useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { BookListings } from '../components/BookListings';
import { BookReviews } from '../components/BookReviews';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useBookDetails } from '../hooks/useBookDetails';
import { useOwnsCopy } from '../hooks/useOwnsCopy';
import { bookService } from '../services/bookService';
import type { ShelfStatus } from '../types/book';
import { formatRating } from '../utils/rating';
import { sanitizeDescriptionHtml } from '../utils/sanitizeHtml';
import { SHELF_STATUS_OPTIONS } from '../utils/shelfStatus';
import { bookError, bookFieldControl } from '../styles/bookClasses';

type Tab = 'listings' | 'reviews';

const NOT_IN_LIBRARY = '';

const ratingMuted = 'text-[0.95rem] text-[#666]';
const factTerm = 'text-[0.9rem] text-[#666]';
const factValue = 'mx-0 mt-1 mb-0 text-[#333] [overflow-wrap:anywhere]';
const bodyText = 'whitespace-pre-wrap text-[#555] [overflow-wrap:anywhere]';
const tabBase =
  'cursor-pointer border-0 border-b-[3px] border-solid bg-transparent px-[1.2rem] py-[0.6rem] -mb-[2px] font-semibold [font-family:inherit] [font-size:inherit] [line-height:inherit]';
const tabIdle = `${tabBase} border-b-transparent text-[#666] hover:text-qc-accent`;
const tabActive = `${tabBase} border-b-qc-accent text-qc-accent`;

export const Book = () => {
  const { catalogId = '' } = useParams();
  const { book, loading, error, refresh, setBook } = useBookDetails(catalogId);
  const inLibrary = book?.myShelfStatus != null;
  const copy = useOwnsCopy(book?.catalogId, inLibrary);
  const [tab, setTab] = useState<Tab>('listings');
  const [shelfError, setShelfError] = useState('');
  const [shelfSaving, setShelfSaving] = useState(false);
  const description = sanitizeDescriptionHtml(book?.description);

  const handleShelfChange = async (value: string) => {
    if (!book) return;
    setShelfSaving(true);
    setShelfError('');
    try {
      if (value === NOT_IN_LIBRARY) {
        await bookService.removeFromLibrary(book.catalogId);
        setBook({ ...book, myShelfStatus: null });
      } else {
        const entry = await bookService.setShelfStatus(book.catalogId, value as ShelfStatus);
        setBook({ ...book, myShelfStatus: entry.status });
      }
    } catch (err) {
      setShelfError(
        axios.isAxiosError(err) && err.response?.status === 409 && typeof err.response.data === 'string'
          ? err.response.data
          : 'Could not update your library. Please try again.',
      );
    } finally {
      setShelfSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-fixed max-md:bg-scroll">
      <Navbar />
      <main className="mx-auto max-w-[1200px] p-8 max-md:p-4">
        <Link className="mb-4 inline-block font-semibold text-white" to="/books">← Back to browse</Link>
        <section className="relative overflow-hidden rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-6 before:absolute before:inset-x-0 before:top-0 before:h-[6px] before:bg-qc-dusk before:content-['']">
          {loading && <p role="status">Loading book...</p>}
          {error && <p className={bookError} role="alert">{error}</p>}
          {book && (
            <>
              <div className="grid grid-cols-[minmax(160px,250px)_minmax(0,1fr)] gap-8 max-md:grid-cols-1">
                <div className="flex min-h-[300px] items-center justify-center self-start overflow-hidden rounded-[10px] bg-[#f0f2ff] text-[4rem] max-md:min-h-[250px] max-md:w-[min(100%,250px)]">
                  {book.coverImageUrl ? (
                    <img className="block h-auto w-full" src={book.coverImageUrl} alt={`Cover of ${book.title}`} />
                  ) : (
                    <span aria-label="No cover available">📖</span>
                  )}
                </div>
                <div>
                  <h1 className="m-0 mb-[0.4rem] text-[#333]">{book.title}</h1>
                  <p className="mt-0 mb-3 text-[#666]">
                    {book.authors.length ? book.authors.join(', ') : 'Unknown author'}
                  </p>

                  <p className="mt-0 mb-4 text-[1.1rem]" aria-label="User rating">
                    {book.averageRating === null ? (
                      <span className={ratingMuted}>No ratings yet</span>
                    ) : (
                      <>
                        <span className="font-bold text-[#b7791f]">★ {formatRating(book.averageRating)}</span>
                        <span className={ratingMuted}>
                          {' '}({book.reviewCount} {book.reviewCount === 1 ? 'review' : 'reviews'})
                        </span>
                      </>
                    )}
                  </p>

                  <label className="mb-4 inline-flex items-center gap-[0.6rem] text-[0.9rem] font-semibold text-[#444]">
                    <span>My library</span>
                    <select
                      className={bookFieldControl}
                      value={book.myShelfStatus ?? NOT_IN_LIBRARY}
                      onChange={(e) => void handleShelfChange(e.target.value)}
                      disabled={shelfSaving}
                    >
                      <option value={NOT_IN_LIBRARY}>Not in my library</option>
                      {SHELF_STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  {shelfError && <p className={bookError} role="alert">{shelfError}</p>}

                  {copy.ownsCopy !== null && (
                    <label className="mb-4 flex cursor-pointer items-center gap-2 text-[0.9rem] font-semibold text-[#444]">
                      <input
                        type="checkbox"
                        checked={copy.ownsCopy}
                        disabled={copy.saving}
                        onChange={(e) => void copy.setOwnsCopy(e.target.checked)}
                      />
                      I own a copy
                    </label>
                  )}
                  {copy.error && <p className={bookError} role="alert">{copy.error}</p>}

                  <dl className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4">
                    <div><dt className={factTerm}>Genres</dt><dd className={factValue}>{book.genres.length ? book.genres.join(', ') : 'Not specified'}</dd></div>
                    <div><dt className={factTerm}>Publisher</dt><dd className={factValue}>{book.publisher || 'Not specified'}</dd></div>
                    <div><dt className={factTerm}>Published year</dt><dd className={factValue}>{book.publishedYear ?? 'Not specified'}</dd></div>
                    <div><dt className={factTerm}>Pages</dt><dd className={factValue}>{book.pageCount ?? 'Not specified'}</dd></div>
                  </dl>

                  <h2 className="mt-6 mb-2 text-[1.2rem] text-[#333]">Description</h2>
                  {description ? (
                    <div className={bodyText} dangerouslySetInnerHTML={{ __html: description }} />
                  ) : (
                    <p className={bodyText}>No description provided.</p>
                  )}
                </div>
              </div>

              <div className="mt-8 mb-5 flex gap-1 border-0 border-b-2 border-solid border-[#e0e0e0]" role="tablist" aria-label="Book details">
                <button
                  type="button"
                  role="tab"
                  id="tab-listings"
                  aria-selected={tab === 'listings'}
                  aria-controls="panel-listings"
                  className={tab === 'listings' ? tabActive : tabIdle}
                  onClick={() => setTab('listings')}
                >
                  Listings ({book.listings.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  id="tab-reviews"
                  aria-selected={tab === 'reviews'}
                  aria-controls="panel-reviews"
                  className={tab === 'reviews' ? tabActive : tabIdle}
                  onClick={() => setTab('reviews')}
                >
                  Reviews ({book.reviewCount})
                </button>
              </div>

              {tab === 'listings' ? (
                <div role="tabpanel" id="panel-listings" aria-labelledby="tab-listings">
                  <BookListings
                    catalogId={book.catalogId}
                    listings={book.listings}
                    inLibrary={inLibrary}
                    ownsCopy={copy.ownsCopy}
                    onListed={refresh}
                  />
                </div>
              ) : (
                <div role="tabpanel" id="panel-reviews" aria-labelledby="tab-reviews">
                  <BookReviews catalogId={book.catalogId} onChanged={refresh} />
                </div>
              )}
            </>
          )}
        </section>
      </main>
      <SkylinePhotoCredit fixed />
    </div>
  );
};

export default Book;
