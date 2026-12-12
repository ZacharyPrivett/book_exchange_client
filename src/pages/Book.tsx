import { useState } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { BookListings } from '../components/BookListings';
import { BookReviews } from '../components/BookReviews';
import { BackLink } from '../components/BackLink';
import { DetailTabs } from '../components/DetailTabs';
import { OwnsCopyToggle } from '../components/OwnsCopyToggle';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { ShelfStatusPicker } from '../components/ShelfStatusPicker';
import { useBookDetails } from '../hooks/useBookDetails';
import { useOwnsCopy } from '../hooks/useOwnsCopy';
import { bookService } from '../services/bookService';
import type { ShelfStatus } from '../types/book';
import { formatRating } from '../utils/rating';
import { sanitizeDescriptionHtml } from '../utils/sanitizeHtml';
import { factTerm, factValue, heroError, heroGenreTag } from '../styles/bookClasses';

type Tab = 'about' | 'listings' | 'reviews';

const bodyText = 'whitespace-pre-wrap text-[#555] [overflow-wrap:anywhere]';

export const Book = () => {
  const { catalogId = '' } = useParams();
  const { book, loading, error, refresh, setBook } = useBookDetails(catalogId);
  const inLibrary = book?.myShelfStatus != null;
  const copy = useOwnsCopy(book?.catalogId, inLibrary);
  const [tab, setTab] = useState<Tab>('listings');
  const [shelfError, setShelfError] = useState('');
  const [shelfSaving, setShelfSaving] = useState(false);
  const description = sanitizeDescriptionHtml(book?.description);

  const handleShelfChange = async (value: ShelfStatus | null) => {
    if (!book) return;
    setShelfSaving(true);
    setShelfError('');
    try {
      if (value === null) {
        await bookService.removeFromLibrary(book.catalogId);
        setBook({ ...book, myShelfStatus: null });
      } else {
        const entry = await bookService.setShelfStatus(book.catalogId, value);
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

  const tabs: { id: Tab; label: string }[] = book
    ? [
        { id: 'about', label: 'About' },
        { id: 'listings', label: `Listings (${book.listings.length})` },
        { id: 'reviews', label: `Reviews (${book.reviewCount})` },
      ]
    : [];

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-fixed max-md:bg-scroll">
      <Navbar />
      <main className="mx-auto max-w-[1100px] p-8 max-md:p-4">
        <BackLink />
        {loading && <p className="text-white" role="status">Loading book...</p>}
        {error && <p className={`${heroError} mb-4`} role="alert">{error}</p>}
        {book && (
          <>
            <section className="mb-6 grid grid-cols-[100px_minmax(0,1fr)] grid-rows-[auto_auto_1fr_auto_auto] gap-x-4 gap-y-3 text-white md:grid-cols-[170px_minmax(0,1fr)_auto] md:grid-rows-[auto_auto_auto_auto_1fr] md:gap-x-8">
              <div className="col-start-1 row-[1/span_3] flex aspect-[2/3] w-full items-center justify-center self-start overflow-hidden rounded-[8px] bg-gradient-to-br from-[#c9b8f0] to-[#5b3d99] text-[2rem] shadow-[0_8px_24px_rgba(0,0,0,0.35)] md:row-[1/span_5] md:text-[3.5rem]">
                {book.coverImageUrl ? (
                  <img className="block h-full w-full object-cover" src={book.coverImageUrl} alt={`Cover of ${book.title}`} />
                ) : (
                  <span aria-label="No cover available">📖</span>
                )}
              </div>

              <div className="col-start-2 row-start-1 min-w-0 md:pt-1">
                <h1 className="m-0 mb-1 text-[1.6rem] leading-[1.15] md:text-[2.4rem]">{book.title}</h1>
                <p className="m-0 text-[1rem] text-white/90 md:text-[1.15rem]">
                  {book.authors.length ? book.authors.join(', ') : 'Unknown author'}
                </p>
              </div>

              <p className="col-start-2 row-start-2 m-0 text-[1rem] md:col-[2/span_2] md:text-[1.1rem]" aria-label="User rating">
                {book.averageRating === null ? (
                  <span className="text-white/80">No ratings yet</span>
                ) : (
                  <>
                    <span className="font-bold text-[#ffd27a]">★ {formatRating(book.averageRating)}</span>
                    <span className="text-white/85">
                      {' '}({book.reviewCount} {book.reviewCount === 1 ? 'review' : 'reviews'})
                    </span>
                  </>
                )}
              </p>

              <ul className="col-start-2 row-start-3 m-0 flex list-none flex-wrap content-start gap-2 p-0 md:col-[2/span_2]">
                {book.genres.map((genre) => <li key={genre} className={heroGenreTag}>{genre}</li>)}
              </ul>

              <div className="col-[1/span_2] row-start-4 flex flex-col gap-2 md:col-[3] md:row-start-1 md:pt-1">
                <ShelfStatusPicker
                  value={book.myShelfStatus}
                  disabled={shelfSaving}
                  onChange={(value) => void handleShelfChange(value)}
                />
                {shelfError && <p className={heroError} role="alert">{shelfError}</p>}
              </div>

              {(copy.ownsCopy !== null || copy.error) && (
                <div className="col-[1/span_2] row-start-5 flex flex-col items-start gap-2 md:col-[2/span_2] md:row-start-4">
                  {copy.ownsCopy !== null && (
                    <OwnsCopyToggle
                      ownsCopy={copy.ownsCopy}
                      disabled={copy.saving}
                      onChange={(value) => void copy.setOwnsCopy(value)}
                    />
                  )}
                  {copy.error && <p className={heroError} role="alert">{copy.error}</p>}
                </div>
              )}
            </section>

            <section className="rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5">
              <DetailTabs tabs={tabs} active={tab} onChange={setTab} label="Book details" />

              <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === 'about' && (
                  <>
                    <dl className="m-0 mb-5 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4 border-0 border-b border-solid border-[#eee] pb-5">
                      <div>
                        <dt className={factTerm}>Publisher</dt>
                        <dd className={factValue}>{book.publisher || 'Not specified'}</dd>
                      </div>
                      <div>
                        <dt className={factTerm}>Published</dt>
                        <dd className={factValue}>{book.publishedYear ?? 'Not specified'}</dd>
                      </div>
                      <div>
                        <dt className={factTerm}>Pages</dt>
                        <dd className={factValue}>{book.pageCount ?? 'Not specified'}</dd>
                      </div>
                    </dl>
                    {description ? (
                      <div className={bodyText} dangerouslySetInnerHTML={{ __html: description }} />
                    ) : (
                      <p className={bodyText}>No description provided.</p>
                    )}
                  </>
                )}
                {tab === 'listings' && (
                  <BookListings
                    catalogId={book.catalogId}
                    listings={book.listings}
                    inLibrary={inLibrary}
                    ownsCopy={copy.ownsCopy}
                    onListed={refresh}
                  />
                )}
                {tab === 'reviews' && <BookReviews catalogId={book.catalogId} onChanged={refresh} />}
              </div>
            </section>
          </>
        )}
      </main>
      <SkylinePhotoCredit fixed />
    </div>
  );
};

export default Book;
