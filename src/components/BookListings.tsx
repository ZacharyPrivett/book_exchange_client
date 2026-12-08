import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useConditions } from '../hooks/useConditions';
import { bookService } from '../services/bookService';
import type { BookListing } from '../types/book';

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleDateString();
};

interface BookListingsProps {
  catalogId: number;
  listings: BookListing[];
  /** Only books in the caller's library can be listed for trade. */
  inLibrary: boolean;
  onListed: () => void;
}

/** Copies of this book people are trading or giving away, plus a form to list one of your own. */
export const BookListings = ({ catalogId, listings, inLibrary, onListed }: BookListingsProps) => {
  const { conditions, error: conditionsError } = useConditions();
  const [showForm, setShowForm] = useState(false);
  const [conditionChoice, setConditionChoice] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const hasOwnListing = listings.some((listing) => listing.isOwner);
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
    <div className="book-listings">
      {listings.length === 0 ? (
        <p className="book-empty">Nobody is trading or giving away this book right now.</p>
      ) : (
        <ul className="book-listing-list">
          {listings.map((listing) => (
            <li key={listing.id} className="book-listing-item">
              <div>
                <span className="book-condition-badge">{listing.conditionName}</span>{' '}
                <strong>{listing.ownerDisplayName}</strong>
                {listing.isOwner && <span className="book-you-badge">You</span>}
                <p className="book-listing-meta">Listed {formatDate(listing.createdAt)}</p>
                {listing.notes && <p className="book-listing-notes">{listing.notes}</p>}
              </div>
              <Link className="book-btn-secondary" to={`/books/${listing.id}`}>
                View listing
              </Link>
            </li>
          ))}
        </ul>
      )}

      {!hasOwnListing && !showForm && inLibrary && (
        <button type="button" className="book-btn-primary" onClick={() => setShowForm(true)}>
          List a copy for trade
        </button>
      )}

      {!hasOwnListing && !inLibrary && (
        <p className="book-empty">Add this book to your library to list a copy for trade.</p>
      )}

      {showForm && (
        <form className="book-form" onSubmit={(e) => void handleSubmit(e)}>
          <label className="book-field">
            <span>Condition</span>
            <select value={conditionId} onChange={(e) => setConditionChoice(e.target.value)} required>
              {conditions.map((condition) => (
                <option key={condition.id} value={condition.id}>
                  {condition.name}
                </option>
              ))}
            </select>
          </label>
          <label className="book-field">
            <span>Notes (optional)</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Any extra details about this copy..."
            />
          </label>
          {conditionsError && <p className="book-error" role="alert">{conditionsError}</p>}
          {error && <p className="book-error" role="alert">{error}</p>}
          <div className="book-form-actions">
            <button type="submit" className="book-btn-primary" disabled={submitting || !conditionId}>
              {submitting ? 'Listing...' : 'List for trade'}
            </button>
            <button
              type="button"
              className="book-btn-secondary"
              onClick={() => setShowForm(false)}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
