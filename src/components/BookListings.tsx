import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useConditions } from '../hooks/useConditions';
import { bookService } from '../services/bookService';
import type { BookListing } from '../types/book';
import { backState } from '../utils/navigation';
import {
  bookEmpty,
  bookError,
  bookField,
  bookFieldControl,
  bookForm,
  bookFormActions,
  bookMeta,
  bookNotes,
  bookStackList,
  bookTextarea,
  bookYouBadge,
  btnPrimary,
  btnSecondary,
} from '../styles/bookClasses';

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleDateString();
};

interface BookListingsProps {
  catalogId: number;
  listings: BookListing[];
  /** Only books in the caller's library can be listed for trade. */
  inLibrary: boolean;
  /** Listing also requires owning a copy; null while that's still unknown. */
  ownsCopy: boolean | null;
  onListed: () => void;
}

/** Copies of this book people are trading or giving away, plus a form to list one of your own. */
export const BookListings = ({ catalogId, listings, inLibrary, ownsCopy, onListed }: BookListingsProps) => {
  const { conditions, error: conditionsError } = useConditions();
  const [showForm, setShowForm] = useState(false);
  const [conditionChoice, setConditionChoice] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const hasOwnListing = listings.some((listing) => listing.isOwner);
  const canList = inLibrary && ownsCopy === true;
  // Default to the first condition until the user picks one.
  const conditionId = conditionChoice || (conditions.length > 0 ? String(conditions[0].id) : '');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!conditionId) return;
    setSubmitting(true);
    setError('');
    try {
      await bookService.createListing({
        catalogId,
        conditionId: Number(conditionId),
        notes: notes.trim() || undefined,
      });
      setNotes('');
      setShowForm(false);
      onListed();
    } catch {
      setError('Could not list this book. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {!hasOwnListing && !showForm && canList && (
        <div className="mb-5">
          <button type="button" className={btnPrimary} onClick={() => setShowForm(true)}>
            List a copy for trade
          </button>
        </div>
      )}

      {!hasOwnListing && !inLibrary && (
        <p className={bookEmpty}>Add this book to your library to list a copy for trade.</p>
      )}

      {!hasOwnListing && inLibrary && ownsCopy === false && (
        <p className={bookEmpty}>Mark your copy as Owned above to list this book for trade.</p>
      )}

      {showForm && canList && (
        <form className={bookForm} onSubmit={(e) => void handleSubmit(e)}>
          <label className={bookField}>
            <span>Condition</span>
            <select
              className={bookFieldControl}
              value={conditionId}
              onChange={(e) => setConditionChoice(e.target.value)}
              required
            >
              {conditions.map((condition) => (
                <option key={condition.id} value={condition.id}>
                  {condition.name}
                </option>
              ))}
            </select>
          </label>
          <label className={bookField}>
            <span>Notes (optional)</span>
            <textarea
              className={bookTextarea}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Any extra details about this copy..."
            />
          </label>
          {conditionsError && <p className={bookError} role="alert">{conditionsError}</p>}
          {error && <p className={bookError} role="alert">{error}</p>}
          <div className={bookFormActions}>
            <button type="submit" className={btnPrimary} disabled={submitting || !conditionId}>
              {submitting ? 'Listing...' : 'List for trade'}
            </button>
            <button
              type="button"
              className={btnSecondary}
              onClick={() => setShowForm(false)}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {listings.length === 0 ? (
        <p className={bookEmpty}>Nobody is trading or giving away this book right now.</p>
      ) : (
        <ul className={bookStackList}>
          {listings.map((listing) => (
            <li
              key={listing.id}
              className="flex items-center justify-between gap-4 rounded-[10px] bg-[#f0f2ff] px-5 py-4 max-md:flex-col max-md:items-start"
            >
              <div>
                <span className="inline-block rounded-full bg-qc-accent-shadow px-[0.6rem] py-[0.2rem] text-[0.85rem] font-semibold text-qc-accent">
                  {listing.conditionName}
                </span>{' '}
                <strong>
                  <Link to={`/users/${listing.ownerId}`} className="text-[inherit] hover:underline">
                    {listing.ownerDisplayName}
                  </Link>
                </strong>
                {listing.isOwner && <span className={bookYouBadge}>You</span>}
                <p className={bookMeta}>Listed {formatDate(listing.createdAt)}</p>
                {listing.notes && <p className={bookNotes}>{listing.notes}</p>}
              </div>
              <Link className={btnSecondary} to={`/books/${listing.id}`} state={backState(`/book/${catalogId}`, 'Back to book')}>
                View listing
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
