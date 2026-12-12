import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { profileService } from '../services/profileService';
import type { UserSearchResult } from '../types/profile';
import { bookEmpty, bookError, bookField, bookFieldControl } from '../styles/bookClasses';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';
const MIN_QUERY_LENGTH = 2;

export const UserSearch = () => {
  const [query, setQuery] = useState('');
  // Outcomes are tagged with the query they answer, so stale or in-flight results are never shown for the current text.
  const [outcome, setOutcome] = useState<{ query: string; results: UserSearchResult[]; error: string } | null>(null);
  const trimmed = query.trim();
  const isSearchable = trimmed.length >= MIN_QUERY_LENGTH;
  const current = outcome?.query === trimmed ? outcome : null;
  const loading = isSearchable && !current;
  const results = isSearchable ? current?.results ?? [] : [];
  const error = isSearchable ? current?.error ?? '' : '';

  useEffect(() => {
    if (trimmed.length < MIN_QUERY_LENGTH) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      profileService
        .searchUsers(trimmed)
        .then((data) => {
          if (!cancelled) setOutcome({ query: trimmed, results: data, error: '' });
        })
        .catch(() => {
          if (!cancelled) setOutcome({ query: trimmed, results: [], error: 'Search failed. Please try again.' });
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmed]);

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[800px] p-8 max-md:p-4">
        <section className={`${panel} mb-8`}>
          <h1 className="m-0 mb-2 text-[2rem] text-[#333] max-md:text-[1.5rem]">Find members</h1>
          <div className={bookField}>
            <label htmlFor="user-search">Search by username</label>
            <input
              id="user-search"
              type="search"
              className={bookFieldControl}
              value={query}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
              placeholder={`Type at least ${MIN_QUERY_LENGTH} characters`}
              autoComplete="off"
            />
          </div>
        </section>

        <section className={panel}>
          {error && <p className={bookError} role="alert">{error}</p>}
          {!error && trimmed.length < MIN_QUERY_LENGTH && <p className={bookEmpty}>Enter a username to search.</p>}
          {!error && trimmed.length >= MIN_QUERY_LENGTH && loading && <p className={bookEmpty}>Searching...</p>}
          {!error && trimmed.length >= MIN_QUERY_LENGTH && !loading && results.length === 0 && (
            <p className={bookEmpty}>No members found.</p>
          )}
          {results.length > 0 && (
            <ul className="m-0 list-none p-0">
              {results.map((user) => (
                <li key={user.userId} className="mb-3">
                  <Link to={`/users/${user.userId}`} className="font-semibold text-qc-navy no-underline hover:underline">
                    {user.displayName}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
