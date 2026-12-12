import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useFriendRequests } from '../hooks/useFriendRequests';

const toastButton =
  'cursor-pointer rounded-[8px] border-0 px-[0.9rem] py-[0.35rem] text-[0.85rem] font-bold [font-family:inherit] disabled:cursor-not-allowed disabled:opacity-60';

// Pops up in the top-right when someone sends the user a friend request. Dismissing it remembers the request as seen.
export const FriendRequestToast = () => {
  const { isAuthenticated } = useAuth();
  const { toastRequest, dismissToast, accept, decline } = useFriendRequests();
  const { pathname } = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // The Friends page already lists requests with actions.
  if (!isAuthenticated || !toastRequest || pathname === '/friends') return null;

  const run = async (action: () => Promise<void>, failure: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch {
      setError(failure);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-10 left-4 z-[95] w-[min(21rem,calc(100vw-2rem))] rounded-[12px] border-0 border-l-[5px] border-solid border-l-qc-accent bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.4)] max-md:bottom-24"
    >
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => dismissToast(toastRequest.id)}
        className="absolute top-2 right-3 cursor-pointer border-0 bg-transparent p-0 text-[1.3rem] leading-none text-[#999] hover:text-[#555]"
      >
        ×
      </button>
      <div className="flex items-center gap-3 pr-5">
        {toastRequest.avatarUrl ? (
          <img src={toastRequest.avatarUrl} alt="" className="size-10 shrink-0 rounded-full object-cover" />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-qc-dusk font-semibold text-white"
          >
            {toastRequest.displayName.charAt(0).toUpperCase()}
          </span>
        )}
        <p className="m-0 text-[0.95rem] text-[#333]">
          <strong>{toastRequest.displayName}</strong> sent you a friend request
        </p>
      </div>
      {error && <p className="m-0 mt-2 text-[0.85rem] text-[#b42318]" role="alert">{error}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(() => accept(toastRequest.id), 'Could not accept the request.')}
          className={`${toastButton} bg-qc-dusk text-white`}
        >
          Accept
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(() => decline(toastRequest.id), 'Could not decline the request.')}
          className={`${toastButton} border-2 border-solid border-[#e0e0e0] bg-white text-[#555]`}
        >
          Decline
        </button>
        <Link
          to="/friends"
          onClick={() => dismissToast(toastRequest.id)}
          className="text-[0.85rem] font-bold text-qc-accent no-underline hover:underline"
        >
          View
        </Link>
      </div>
    </div>
  );
};
