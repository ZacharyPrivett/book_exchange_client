import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { bookService } from '../services/bookService';
import type { BookDetails } from '../types/book';

interface UseBookDetailsResult {
  book: BookDetails | null;
  loading: boolean;
  error: string | null;
  /** Refetches in the background (keeps showing the current book) e.g. after a review or listing changes. */
  refresh: () => void;
  /** Replaces the cached book without refetching. */
  setBook: (book: BookDetails) => void;
}

type BookResult =
  | { id: string; book: BookDetails; error: null }
  | { id: string; book: null; error: string };

/** Fetches a book's page data (details, average rating, listings, caller's shelf status) by catalog id. */
export const useBookDetails = (id: string): UseBookDetailsResult => {
  const [result, setResult] = useState<BookResult | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    bookService.getBookDetails(id).then(
      (book) => {
        if (active) setResult({ id, book, error: null });
      },
      (err: unknown) => {
        if (!active) return;
        setResult({
          id,
          book: null,
          error: axios.isAxiosError(err) && err.response?.status === 404
            ? 'This book could not be found.'
            : 'Could not load this book. Please try again later.',
        });
      },
    );

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  // Ignore a stale result left over from a previous id while the new request is in flight.
  const current = result?.id === id ? result : null;

  return {
    book: current?.book ?? null,
    loading: current === null,
    error: current?.error ?? null,
    refresh,
    setBook: (book) => setResult({ id, book, error: null }),
  };
};
