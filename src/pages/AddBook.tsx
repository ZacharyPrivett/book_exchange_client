import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { bookService } from '../services/bookService';
import { BookSearchResultSource } from '../types/book';
import type { BookSearchResult, Condition, LibraryEntry, ShelfStatus } from '../types/book';
import { SHELF_STATUS_OPTIONS } from '../utils/shelfStatus';

const card = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)]';

const btnBase =
  'cursor-pointer whitespace-nowrap rounded-[8px] border-0 px-6 py-3 text-base font-semibold transition-all duration-300';
const btnPrimary = `${btnBase} bg-qc-dusk text-white enabled:hover:-translate-y-[2px] enabled:hover:shadow-[0_4px_12px_var(--qc-accent-shadow)] disabled:cursor-not-allowed disabled:opacity-60`;
const btnSecondary = `${btnBase} bg-[#f0f0f5] text-[#333] enabled:hover:bg-[#e5e5ee]`;

const resultCover =
  'flex h-[80px] w-[56px] shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-[#f0f0f5] [&_img]:h-full [&_img]:w-full [&_img]:object-cover';
const resultPlaceholder = 'text-[1.75rem]';
const resultInfo = 'min-w-0 flex-1';
const resultTitle = 'm-0 mb-1 text-[1.1rem] text-[#333]';
const resultAuthors = 'm-0 mb-[0.35rem] text-[0.9rem] text-[#666]';
const linkButton =
  'cursor-pointer border-0 bg-transparent p-0 text-[0.95rem] text-qc-accent transition-colors duration-300 [font-family:inherit] hover:text-[var(--qc-accent-dark)] hover:underline';
const backLink = 'mb-6 inline-block';

const formGroup = 'mb-5';
const formLabel = 'mb-2 block text-[0.95rem] font-medium text-[#555]';
const formControl =
  'box-border w-full rounded-[8px] border-2 border-solid border-[#e0e0e0] p-3 text-base [font-family:inherit] transition-[border-color_0.3s] focus:border-qc-accent focus:outline-none';
const formRow = 'grid grid-cols-[1fr_1fr] gap-4 max-[600px]:grid-cols-1';
const formError =
  'mb-4 rounded-[8px] border-0 border-l-4 border-solid border-[#c33] bg-[#fdecea] p-3 text-[0.9rem] text-[#c33]';

type Step = 'search' | 'confirm' | 'manual' | 'success';

interface CompletedAdd {
  entry: LibraryEntry;
  listed: boolean;
  listError: boolean;
  /** Listing was skipped because the library entry isn't marked as an owned copy. */
  notOwned: boolean;
}

const sourceLabel = (source: BookSearchResultSource) => {
  switch (source) {
    case BookSearchResultSource.Local:
      return 'In Catalog';
    case BookSearchResultSource.Manual:
      return 'Manually Added';
    case BookSearchResultSource.GoogleBooks:
    default:
      return 'Google Books';
  }
};

interface ShelfAndListingFieldsProps {
  idPrefix: string;
  shelfStatus: ShelfStatus;
  onShelfStatusChange: (status: ShelfStatus) => void;
  listForTrade: boolean;
  onListForTradeChange: (value: boolean) => void;
  conditions: Condition[];
  conditionId: string;
  onConditionIdChange: (id: string) => void;
  notes: string;
  onNotesChange: (notes: string) => void;
}

// Shelf status always applies; condition/notes only show (and are only sent) when the user
// opts to list a copy for trade.
const ShelfAndListingFields = ({
  idPrefix,
  shelfStatus,
  onShelfStatusChange,
  listForTrade,
  onListForTradeChange,
  conditions,
  conditionId,
  onConditionIdChange,
  notes,
  onNotesChange,
}: ShelfAndListingFieldsProps) => (
  <>
    <div className={formGroup}>
      <label className={formLabel} htmlFor={`${idPrefix}ShelfStatus`}>
        Shelf status
      </label>
      <select
        id={`${idPrefix}ShelfStatus`}
        className={formControl}
        value={shelfStatus}
        onChange={(e) => onShelfStatusChange(e.target.value as ShelfStatus)}
      >
        {SHELF_STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>

    <div className={formGroup}>
      <label className={formLabel} htmlFor={`${idPrefix}ListForTrade`}>
        <input
          id={`${idPrefix}ListForTrade`}
          className={formControl}
          type="checkbox"
          checked={listForTrade}
          onChange={(e) => onListForTradeChange(e.target.checked)}
        />{' '}
        Also list a copy of this book for trade
      </label>
    </div>

    {listForTrade && (
      <>
        <div className={formGroup}>
          <label className={formLabel} htmlFor={`${idPrefix}Condition`}>
            Condition
          </label>
          <select
            id={`${idPrefix}Condition`}
            className={formControl}
            value={conditionId}
            onChange={(e) => onConditionIdChange(e.target.value)}
            required
          >
            {conditions.map((condition) => (
              <option key={condition.id} value={condition.id}>
                {condition.name}
              </option>
            ))}
          </select>
        </div>

        <div className={formGroup}>
          <label className={formLabel} htmlFor={`${idPrefix}Notes`}>
            Listing notes (optional)
          </label>
          <textarea
            id={`${idPrefix}Notes`}
            className={formControl}
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="Any extra details about this copy..."
            rows={3}
          />
        </div>
      </>
    )}
  </>
);

export const AddBook = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>('search');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [conditions, setConditions] = useState<Condition[]>([]);
  const [conditionsError, setConditionsError] = useState('');

  const [selectedResult, setSelectedResult] = useState<BookSearchResult | null>(null);
  const [conditionId, setConditionId] = useState('');
  const [notes, setNotes] = useState('');
  const [shelfStatus, setShelfStatus] = useState<ShelfStatus>('Read');
  const [listForTrade, setListForTrade] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [completed, setCompleted] = useState<CompletedAdd | null>(null);

  // Manual entry form state
  const [manualTitle, setManualTitle] = useState('');
  const [manualAuthors, setManualAuthors] = useState('');
  const [manualGenres, setManualGenres] = useState('');
  const [manualPublisher, setManualPublisher] = useState('');
  const [manualPublishedYear, setManualPublishedYear] = useState('');
  const [manualPageCount, setManualPageCount] = useState('');
  const [manualCoverImageUrl, setManualCoverImageUrl] = useState('');
  const [manualDescription, setManualDescription] = useState('');
  const [manualIsbn10, setManualIsbn10] = useState('');
  const [manualIsbn13, setManualIsbn13] = useState('');
  const [manualFormError, setManualFormError] = useState('');

  useEffect(() => {
    bookService
      .getConditions()
      .then((data) => {
        setConditions(data);
        if (data.length > 0) {
          setConditionId(String(data[0].id));
        }
      })
      .catch(() => setConditionsError('Could not load book conditions. Please try again later.'));
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setSearching(true);
    setSearchError('');
    try {
      const data = await bookService.searchBooks(query.trim());
      setResults(data);
      setHasSearched(true);
    } catch {
      setSearchError('Something went wrong while searching. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectResult = (result: BookSearchResult) => {
    setSelectedResult(result);
    setSubmitError('');
    setStep('confirm');
  };

  const handleStartManualEntry = () => {
    setManualTitle(query);
    setManualFormError('');
    setStep('manual');
  };

  const handleBackToSearch = () => {
    setSelectedResult(null);
    setSubmitError('');
    setManualFormError('');
    setStep('search');
  };

  // Adding to the library never creates a listing; listing for trade is an explicit, optional
  // second step so a failure there doesn't lose the library entry that was already saved.
  const finishAdd = async (entry: LibraryEntry) => {
    let listed = false;
    let listError = false;
    // A book already in the library but not marked as an owned copy can't be listed.
    const notOwned = listForTrade && !entry.ownsCopy;
    if (listForTrade && !notOwned) {
      try {
        await bookService.createListing({
          catalogId: entry.bookCatalogId,
          conditionId: Number(conditionId),
          notes: notes.trim() || undefined,
        });
        listed = true;
      } catch {
        listError = true;
      }
    }
    setCompleted({ entry, listed, listError, notOwned });
    setStep('success');
  };

  const handleConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResult || (listForTrade && !conditionId)) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const entry = await bookService.addToLibrary({
        catalogId: selectedResult.catalogId ?? undefined,
        // Backend rejects requests that include both; only send googleBooksId
        // when there's no catalogId.
        googleBooksId: selectedResult.catalogId ? undefined : selectedResult.googleBooksId ?? undefined,
        status: shelfStatus,
      });
      await finishAdd(entry);
    } catch {
      setSubmitError('Could not add this book to your library. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!manualTitle.trim() || !manualAuthors.trim()) {
      setManualFormError('Title and at least one author are required.');
      return;
    }
    if (listForTrade && !conditionId) {
      setManualFormError('Please select a condition.');
      return;
    }

    setSubmitting(true);
    setManualFormError('');
    try {
      const entry = await bookService.addManualBookToLibrary({
        title: manualTitle.trim(),
        authors: manualAuthors.split(',').map((a) => a.trim()).filter(Boolean),
        genres: manualGenres
          ? manualGenres.split(',').map((g) => g.trim()).filter(Boolean)
          : undefined,
        publisher: manualPublisher.trim() || undefined,
        publishedYear: manualPublishedYear ? Number(manualPublishedYear) : undefined,
        pageCount: manualPageCount ? Number(manualPageCount) : undefined,
        coverImageUrl: manualCoverImageUrl.trim() || undefined,
        description: manualDescription.trim() || undefined,
        isbn10: manualIsbn10.trim() || undefined,
        isbn13: manualIsbn13.trim() || undefined,
        status: shelfStatus,
      });
      await finishAdd(entry);
    } catch {
      setManualFormError('Could not add this book to your library. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddAnother = () => {
    setStep('search');
    setQuery('');
    setResults([]);
    setHasSearched(false);
    setSelectedResult(null);
    setNotes('');
    setShelfStatus('Read');
    setListForTrade(false);
    setCompleted(null);
    setManualTitle('');
    setManualAuthors('');
    setManualGenres('');
    setManualPublisher('');
    setManualPublishedYear('');
    setManualPageCount('');
    setManualCoverImageUrl('');
    setManualDescription('');
    setManualIsbn10('');
    setManualIsbn13('');
  };

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-[600px]:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[800px] p-8 max-[600px]:p-4">
        <section className={`${card} mb-8`}>
          <h1 className="m-0 mb-2 text-[2rem] text-[#333]">Add a Book to Your Library 📚</h1>
          <p className="m-0 text-[1.1rem] text-[#666]">Search for a book to add it to your library, or add it manually if we can't find it.</p>
        </section>

        {step === 'search' && (
          <section className={card}>
            <form className="mb-6 flex gap-3 max-[600px]:flex-col" onSubmit={handleSearch}>
              <input
                type="text"
                className="box-border flex-1 rounded-[8px] border-2 border-solid border-[#e0e0e0] p-3 text-base transition-[border-color_0.3s] focus:border-qc-accent focus:outline-none"
                placeholder="Search by title, author, genre, or ISBN..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={searching}
              />
              <button type="submit" className={btnPrimary} disabled={searching || !query.trim()}>
                {searching ? 'Searching...' : 'Search'}
              </button>
            </form>

            {searchError && <p className={formError}>{searchError}</p>}

            {hasSearched && !searching && (
              <div>
                {results.length > 0 ? (
                  <ul className="m-0 mb-6 list-none p-0">
                    {results.map((result, index) => (
                      <li
                        key={result.catalogId ?? result.googleBooksId ?? index}
                        className="mb-3 flex items-center gap-4 rounded-[8px] border border-solid border-[#eee] p-4 transition-[background] duration-200 hover:bg-[#f9f9f9] max-[600px]:flex-wrap"
                      >
                        <div className={resultCover}>
                          {result.coverImageUrl ? (
                            <img src={result.coverImageUrl} alt={result.title} />
                          ) : (
                            <div className={resultPlaceholder}>📖</div>
                          )}
                        </div>
                        <div className={resultInfo}>
                          <h3 className={resultTitle}>{result.title}</h3>
                          <p className={resultAuthors}>
                            {result.authors.length > 0 ? result.authors.join(', ') : 'Unknown author'}
                          </p>
                          <span className="inline-block rounded-[999px] bg-[#ede9fe] px-[0.6rem] py-[0.2rem] text-[0.75rem] font-semibold text-qc-accent">{sourceLabel(result.source)}</span>
                        </div>
                        <button className={btnSecondary} onClick={() => handleSelectResult(result)}>
                          Select
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mb-4 text-[#666]">No matches found for "{query}".</p>
                )}

                <button className={linkButton} onClick={handleStartManualEntry}>
                  Can't find your book? Add it manually
                </button>
              </div>
            )}
          </section>
        )}

        {step === 'confirm' && selectedResult && (
          <section className={card}>
            <button className={`${linkButton} ${backLink}`} onClick={handleBackToSearch}>
              ← Back to search
            </button>

            <div className="mb-6 flex items-center gap-4 border-0 border-b border-solid border-[#eee] pb-6">
              <div className={resultCover}>
                {selectedResult.coverImageUrl ? (
                  <img src={selectedResult.coverImageUrl} alt={selectedResult.title} />
                ) : (
                  <div className={resultPlaceholder}>📖</div>
                )}
              </div>
              <div className={resultInfo}>
                <h3 className={resultTitle}>{selectedResult.title}</h3>
                <p className={resultAuthors}>
                  {selectedResult.authors.length > 0 ? selectedResult.authors.join(', ') : 'Unknown author'}
                </p>
                {selectedResult.publisher && <p className="mt-1 mb-0 text-[0.85rem] text-[#999]">{selectedResult.publisher}</p>}
              </div>
            </div>

            <form onSubmit={handleConfirmSubmit}>
              {conditionsError && listForTrade && <p className={formError}>{conditionsError}</p>}

              <ShelfAndListingFields
                idPrefix="confirm"
                shelfStatus={shelfStatus}
                onShelfStatusChange={setShelfStatus}
                listForTrade={listForTrade}
                onListForTradeChange={setListForTrade}
                conditions={conditions}
                conditionId={conditionId}
                onConditionIdChange={setConditionId}
                notes={notes}
                onNotesChange={setNotes}
              />

              {submitError && <p className={formError}>{submitError}</p>}

              <button type="submit" className={btnPrimary} disabled={submitting || (listForTrade && !conditionId)}>
                {submitting ? 'Adding...' : 'Add to My Library'}
              </button>
            </form>
          </section>
        )}

        {step === 'manual' && (
          <section className={card}>
            <button className={`${linkButton} ${backLink}`} onClick={handleBackToSearch}>
              ← Back to search
            </button>

            <h2>Add This Book Manually</h2>
            <form onSubmit={handleManualSubmit}>
              <div className={formGroup}>
                <label className={formLabel} htmlFor="manualTitle">Title *</label>
                <input
                  id="manualTitle"
                  className={formControl}
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  required
                />
              </div>

              <div className={formGroup}>
                <label className={formLabel} htmlFor="manualAuthors">Author(s) * (comma-separated)</label>
                <input
                  id="manualAuthors"
                  className={formControl}
                  type="text"
                  value={manualAuthors}
                  onChange={(e) => setManualAuthors(e.target.value)}
                  placeholder="e.g. Brandon Sanderson"
                  required
                />
              </div>

              <div className={formRow}>
                <div className={formGroup}>
                  <label className={formLabel} htmlFor="manualGenres">Genre(s) (comma-separated)</label>
                  <input
                    id="manualGenres"
                    className={formControl}
                    type="text"
                    value={manualGenres}
                    onChange={(e) => setManualGenres(e.target.value)}
                    placeholder="e.g. Fantasy, Adventure"
                  />
                </div>
                <div className={formGroup}>
                  <label className={formLabel} htmlFor="manualPublisher">Publisher</label>
                  <input
                    id="manualPublisher"
                    className={formControl}
                    type="text"
                    value={manualPublisher}
                    onChange={(e) => setManualPublisher(e.target.value)}
                  />
                </div>
              </div>

              <div className={formRow}>
                <div className={formGroup}>
                  <label className={formLabel} htmlFor="manualPublishedYear">Published Year</label>
                  <input
                    id="manualPublishedYear"
                    className={formControl}
                    type="number"
                    value={manualPublishedYear}
                    onChange={(e) => setManualPublishedYear(e.target.value)}
                  />
                </div>
                <div className={formGroup}>
                  <label className={formLabel} htmlFor="manualPageCount">Page Count</label>
                  <input
                    id="manualPageCount"
                    className={formControl}
                    type="number"
                    value={manualPageCount}
                    onChange={(e) => setManualPageCount(e.target.value)}
                  />
                </div>
              </div>

              <div className={formRow}>
                <div className={formGroup}>
                  <label className={formLabel} htmlFor="manualIsbn10">ISBN-10</label>
                  <input
                    id="manualIsbn10"
                    className={formControl}
                    type="text"
                    value={manualIsbn10}
                    onChange={(e) => setManualIsbn10(e.target.value)}
                  />
                </div>
                <div className={formGroup}>
                  <label className={formLabel} htmlFor="manualIsbn13">ISBN-13</label>
                  <input
                    id="manualIsbn13"
                    className={formControl}
                    type="text"
                    value={manualIsbn13}
                    onChange={(e) => setManualIsbn13(e.target.value)}
                  />
                </div>
              </div>

              <div className={formGroup}>
                <label className={formLabel} htmlFor="manualCoverImageUrl">Cover Image URL</label>
                <input
                  id="manualCoverImageUrl"
                  className={formControl}
                  type="text"
                  value={manualCoverImageUrl}
                  onChange={(e) => setManualCoverImageUrl(e.target.value)}
                />
              </div>

              <div className={formGroup}>
                <label className={formLabel} htmlFor="manualDescription">Description</label>
                <textarea
                  id="manualDescription"
                  className={formControl}
                  value={manualDescription}
                  onChange={(e) => setManualDescription(e.target.value)}
                  rows={3}
                />
              </div>

              {conditionsError && listForTrade && <p className={formError}>{conditionsError}</p>}

              <ShelfAndListingFields
                idPrefix="manual"
                shelfStatus={shelfStatus}
                onShelfStatusChange={setShelfStatus}
                listForTrade={listForTrade}
                onListForTradeChange={setListForTrade}
                conditions={conditions}
                conditionId={conditionId}
                onConditionIdChange={setConditionId}
                notes={notes}
                onNotesChange={setNotes}
              />

              {manualFormError && <p className={formError}>{manualFormError}</p>}

              <button type="submit" className={btnPrimary} disabled={submitting}>
                {submitting ? 'Adding...' : 'Add to My Library'}
              </button>
            </form>
          </section>
        )}

        {step === 'success' && completed && (
          <section className={`${card} text-center`}>
            <div className="mb-4 text-[3rem]">✅</div>
            <h2 className="m-0 mb-2 text-[#333]">"{completed.entry.title}" was added to your library!</h2>
            <p className="mb-6 text-[#666]">
              {completed.listed
                ? 'A copy is now listed for trade.'
                : 'It is on your shelf only — it is not listed for trade.'}
            </p>
            {completed.notOwned && (
              <p className="mb-6 rounded-[8px] border-0 border-l-4 border-solid border-[#c33] bg-[#fdecea] p-3 text-[0.9rem] text-[#666]">
                This book is in your library as a copy you don't own, so it wasn't listed. Mark your copy as Owned on the book's page to list it.
              </p>
            )}
            {completed.listError && (
              // Matches the original look: `.success-card p` out-specifies `.form-error`, so this error renders grey with a 1.5rem bottom margin.
              <p className="mb-6 rounded-[8px] border-0 border-l-4 border-solid border-[#c33] bg-[#fdecea] p-3 text-[0.9rem] text-[#666]">
                We couldn't list it for trade. You can list it from the book's page.
              </p>
            )}
            <div className="flex justify-center gap-4 max-[600px]:flex-col">
              <button className={btnPrimary} onClick={handleAddAnother}>
                Add Another Book
              </button>
              <button className={btnSecondary} onClick={() => navigate(`/book/${completed.entry.bookCatalogId}`)}>
                View Book
              </button>
              <button className={btnSecondary} onClick={() => navigate('/dashboard')}>
                Back to Dashboard
              </button>
            </div>
          </section>
        )}
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};

export default AddBook;
