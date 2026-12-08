import { useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { BookListings } from '../components/BookListings';
import { BookReviews } from '../components/BookReviews';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useBookDetails } from '../hooks/useBookDetails';
import { bookService } from '../services/bookService';
import type { ShelfStatus } from '../types/book';
import { formatRating } from '../utils/rating';
import { sanitizeDescriptionHtml } from '../utils/sanitizeHtml';
import { SHELF_STATUS_OPTIONS } from '../utils/shelfStatus';
import './Book.css';

type Tab = 'listings' | 'reviews';

const NOT_IN_LIBRARY = '';

export const Book = () => {
  const { catalogId = '' } = useParams();
  const { book, loading, error, refresh, setBook } = useBookDetails(catalogId);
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
    <div className="book-page">
      <Navbar />
      <main className="book-container">
        <Link className="book-back" to="/books">← Back to browse</Link>
        <section className="book-panel">
          {loading && <p role="status">Loading book...</p>}
          {error && <p className="book-error" role="alert">{error}</p>}
          {book && (
            <>
              <div className="book-layout">
                <div className="book-cover">
                  {book.coverImageUrl ? (
                    <img src={book.coverImageUrl} alt={`Cover of ${book.title}`} />
                  ) : (
                    <span aria-label="No cover available">📖</span>
                  )}
                </div>
                <div className="book-content">
                  <h1>{book.title}</h1>
                  <p className="book-authors">
                    {book.authors.length ? book.authors.join(', ') : 'Unknown author'}
                  </p>

                  <p className="book-rating" aria-label="User rating">
                    {book.averageRating === null ? (
                      <span className="book-rating-none">No ratings yet</span>
                    ) : (
                      <>
                        <span className="book-rating-value">★ {formatRating(book.averageRating)}</span>
                        <span className="book-rating-count">
                          {' '}({book.reviewCount} {book.reviewCount === 1 ? 'review' : 'reviews'})
                        </span>
                      </>
                    )}
                  </p>

                  <label className="book-shelf">
                    <span>My library</span>
                    <select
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
                  {shelfError && <p className="book-error" role="alert">{shelfError}</p>}

                  <dl className="book-facts">
                    <div><dt>Genres</dt><dd>{book.genres.length ? book.genres.join(', ') : 'Not specified'}</dd></div>
                    <div><dt>Publisher</dt><dd>{book.publisher || 'Not specified'}</dd></div>
                    <div><dt>Published year</dt><dd>{book.publishedYear ?? 'Not specified'}</dd></div>
                    <div><dt>Pages</dt><dd>{book.pageCount ?? 'Not specified'}</dd></div>
                  </dl>

                  <h2>Description</h2>
                  {description ? (
                    <div className="book-text" dangerouslySetInnerHTML={{ __html: description }} />
                  ) : (
                    <p className="book-text">No description provided.</p>
                  )}
                </div>
              </div>

              <div className="book-tabs" role="tablist" aria-label="Book details">
                <button
                  type="button"
                  role="tab"
                  id="tab-listings"
                  aria-selected={tab === 'listings'}
                  aria-controls="panel-listings"
                  className={`book-tab ${tab === 'listings' ? 'book-tab-active' : ''}`}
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
                  className={`book-tab ${tab === 'reviews' ? 'book-tab-active' : ''}`}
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
                    inLibrary={book.myShelfStatus !== null}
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
