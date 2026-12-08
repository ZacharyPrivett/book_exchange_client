import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { bookService } from '../services/bookService';
import type { Review } from '../types/book';
import { formatRating } from '../utils/rating';

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleDateString();
};

interface BookReviewsProps {
  catalogId: number;
  /** Called after a review is created, edited, or deleted so the book's average rating can refresh. */
  onChanged: () => void;
}

/** Reviews tab: lists everyone's reviews and lets the user write, edit, or delete their own (one per book). */
export const BookReviews = ({ catalogId, onChanged }: BookReviewsProps) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const myReview = reviews.find((review) => review.isOwner);

  useEffect(() => {
    let active = true;

    bookService.getReviews(catalogId).then(
      (data) => {
        if (!active) return;
        setReviews(data);
        setLoadError('');
        setLoading(false);
      },
      () => {
        if (!active) return;
        setLoadError('Could not load reviews. Please try again later.');
        setLoading(false);
      },
    );

    return () => {
      active = false;
    };
  }, [catalogId, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const startEditing = (review?: Review) => {
    setRating(review ? String(review.rating) : '');
    setReviewText(review?.reviewText ?? '');
    setFormError('');
    setEditing(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const value = Number(rating);
    if (rating === '' || Number.isNaN(value) || value < 0 || value > 10) {
      setFormError('Enter a rating between 0 and 10.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    const rounded = Math.round(value * 10) / 10;
    try {
      if (myReview) {
        await bookService.updateReview(catalogId, myReview.id, {
          rating: rounded,
          // The API treats null as "leave unchanged", so send '' to clear the text.
          reviewText: reviewText.trim(),
        });
      } else {
        await bookService.createReview(catalogId, {
          rating: rounded,
          reviewText: reviewText.trim() || null,
        });
      }
      setEditing(false);
      reload();
      onChanged();
    } catch {
      setFormError('Could not save your review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!myReview || !window.confirm('Delete your review?')) return;
    setSubmitting(true);
    setFormError('');
    try {
      await bookService.deleteReview(catalogId, myReview.id);
      reload();
      onChanged();
    } catch {
      setFormError('Could not delete your review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="book-reviews">
      {!editing && !myReview && (
        <button type="button" className="book-btn-primary" onClick={() => startEditing()}>
          Write a review
        </button>
      )}

      {editing && (
        <form className="book-form" onSubmit={(e) => void handleSubmit(e)}>
          <label className="book-field">
            <span>Rating (0 – 10)</span>
            <input
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              required
            />
          </label>
          <label className="book-field">
            <span>Review (optional)</span>
            <textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              rows={4}
              placeholder="What did you think of this book?"
            />
          </label>
          {formError && <p className="book-error" role="alert">{formError}</p>}
          <div className="book-form-actions">
            <button type="submit" className="book-btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : myReview ? 'Save review' : 'Post review'}
            </button>
            <button
              type="button"
              className="book-btn-secondary"
              onClick={() => setEditing(false)}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!editing && formError && <p className="book-error" role="alert">{formError}</p>}

      {loading && <p role="status">Loading reviews...</p>}
      {loadError && <p className="book-error" role="alert">{loadError}</p>}
      {!loading && !loadError && reviews.length === 0 && (
        <p className="book-empty">No reviews yet. Be the first to review this book!</p>
      )}

      <ul className="book-review-list">
        {reviews.map((review) => (
          <li key={review.id} className="book-review-item">
            <div className="book-review-header">
              <strong>{review.reviewerDisplayName}</strong>
              {review.isOwner && <span className="book-you-badge">You</span>}
              <span className="book-review-rating">★ {formatRating(review.rating)}</span>
            </div>
            <p className="book-listing-meta">
              {formatDate(review.createdAt)}
              {review.updatedAt && ' (edited)'}
            </p>
            {review.reviewText && <p className="book-review-text">{review.reviewText}</p>}
            {review.isOwner && !editing && (
              <div className="book-form-actions">
                <button type="button" className="book-btn-secondary" onClick={() => startEditing(review)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="book-btn-secondary"
                  onClick={() => void handleDelete()}
                  disabled={submitting}
                >
                  Delete
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};
