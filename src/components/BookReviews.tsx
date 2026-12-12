import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { bookService } from '../services/bookService';
import type { Review } from '../types/book';
import { formatRating } from '../utils/rating';
import {
  bookError,
  bookField,
  bookFieldControl,
  bookForm,
  bookFormActions,
  bookEmpty,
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
    <div>
      {!editing && !myReview && (
        <div className="mb-5">
          <button type="button" className={btnPrimary} onClick={() => startEditing()}>
            Write a review
          </button>
        </div>
      )}

      {editing && (
        <form className={bookForm} onSubmit={(e) => void handleSubmit(e)}>
          <label className={bookField}>
            <span>Rating (0 – 10)</span>
            <input
              className={`${bookFieldControl} max-w-[10rem]`}
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              required
            />
          </label>
          <label className={bookField}>
            <span>Review (optional)</span>
            <textarea
              className={bookTextarea}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              rows={4}
              placeholder="What did you think of this book?"
            />
          </label>
          {formError && <p className={bookError} role="alert">{formError}</p>}
          <div className={bookFormActions}>
            <button type="submit" className={btnPrimary} disabled={submitting}>
              {submitting ? 'Saving...' : myReview ? 'Save review' : 'Post review'}
            </button>
            <button
              type="button"
              className={btnSecondary}
              onClick={() => setEditing(false)}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!editing && formError && <p className={bookError} role="alert">{formError}</p>}

      {loading && <p role="status">Loading reviews...</p>}
      {loadError && <p className={bookError} role="alert">{loadError}</p>}
      {!loading && !loadError && reviews.length === 0 && (
        <p className={bookEmpty}>No reviews yet. Be the first to review this book!</p>
      )}

      <ul className={bookStackList}>
        {reviews.map((review) => (
          <li key={review.id} className="rounded-[10px] bg-[#f0f2ff] px-5 py-4">
            <div className="flex items-center gap-1">
              <strong>
                <Link to={`/users/${review.reviewerId}`} className="text-[inherit] hover:underline">
                  {review.reviewerDisplayName}
                </Link>
              </strong>
              {review.isOwner && <span className={bookYouBadge}>You</span>}
              <span className="ml-auto font-bold text-[#b7791f]">★ {formatRating(review.rating)}</span>
            </div>
            <p className={bookMeta}>
              {formatDate(review.createdAt)}
              {review.updatedAt && ' (edited)'}
            </p>
            {review.reviewText && <p className={bookNotes}>{review.reviewText}</p>}
            {review.isOwner && !editing && (
              <div className={bookFormActions}>
                <button type="button" className={btnSecondary} onClick={() => startEditing(review)}>
                  Edit
                </button>
                <button
                  type="button"
                  className={btnSecondary}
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
