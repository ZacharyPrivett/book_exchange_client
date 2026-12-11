import { useCallback, useEffect, useState } from 'react';
import { bookService } from '../services/bookService';

/**
 * The caller's "I own a copy" flag for one library book. The book details response doesn't include it,
 * so it's read from the library. `ownsCopy` is null until known, or when the book isn't in the library.
 */
export const useOwnsCopy = (catalogId: number | undefined, inLibrary: boolean) => {
  const [result, setResult] = useState<{ catalogId: number; value: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (catalogId === undefined || !inLibrary) return;

    let active = true;
    bookService
      .getMyLibrary()
      .then((entries) => {
        const entry = entries.find((e) => e.bookCatalogId === catalogId);
        if (active && entry) setResult({ catalogId, value: entry.ownsCopy });
      })
      .catch(() => {
        if (active) setError('Could not check whether you own a copy.');
      });

    return () => {
      active = false;
    };
  }, [catalogId, inLibrary]);

  const setOwnsCopy = useCallback(
    async (value: boolean) => {
      if (catalogId === undefined) return;
      setSaving(true);
      setError('');
      try {
        const entry = await bookService.setOwnsCopy(catalogId, value);
        setResult({ catalogId, value: entry.ownsCopy });
      } catch {
        setError('Could not update your copy status. Please try again.');
      } finally {
        setSaving(false);
      }
    },
    [catalogId],
  );

  const ownsCopy = inLibrary && result !== null && result.catalogId === catalogId ? result.value : null;

  return { ownsCopy, saving, error, setOwnsCopy };
};
