import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { friendService } from '../services/friendService';
import type { FriendRequest, FriendRequests } from '../types/profile';
import { parseUtc } from '../utils/trade';
import { useAuth } from './AuthContext';
import { FriendRequestContext } from './friendRequestContext';
import type { FriendRequestContextValue } from './friendRequestContext';

// The API has no push channel for friend requests, so they're polled.
const POLL_INTERVAL_MS = 30_000;

const seenKey = (userId: string) => `qc.seenFriendRequests.${userId}`;

const readSeen = (userId: string): Set<number> => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(seenKey(userId)) ?? '[]');
    return new Set(Array.isArray(parsed) ? parsed.filter((id): id is number => typeof id === 'number') : []);
  } catch {
    return new Set();
  }
};

const writeSeen = (userId: string, ids: Set<number>) => {
  try {
    localStorage.setItem(seenKey(userId), JSON.stringify([...ids]));
  } catch {
    // Storage can be unavailable (private mode); the pop-up just reappears next visit.
  }
};

export const FriendRequestProvider = ({ children }: { children: ReactNode }) => {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated ? (user?.userId ?? null) : null;

  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [friendsVersion, setFriendsVersion] = useState(0);
  // Bumped when the seen list changes, since it lives in localStorage rather than state.
  const [seenTick, setSeenTick] = useState(0);

  const applyRequests = useCallback(
    (requests: FriendRequests) => {
      if (!userId) return;
      setIncoming(requests.incoming);
      // Forget requests that no longer exist so the stored list doesn't grow forever.
      const ids = new Set(requests.incoming.map((r) => r.id));
      const seen = readSeen(userId);
      const kept = new Set([...seen].filter((id) => ids.has(id)));
      if (kept.size !== seen.size) writeSeen(userId, kept);
    },
    [userId],
  );

  const refresh = useCallback(
    () =>
      friendService
        .getFriendRequests()
        .then(applyRequests)
        // The next poll will try again.
        .catch(() => undefined),
    [applyRequests],
  );

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    const load = () =>
      friendService
        .getFriendRequests()
        .then((requests) => {
          if (!cancelled) applyRequests(requests);
        })
        .catch(() => undefined);

    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, POLL_INTERVAL_MS);
    const handleFocus = () => void load();
    window.addEventListener('focus', handleFocus);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', handleFocus);
      setIncoming([]);
    };
  }, [userId, applyRequests]);

  const toastRequest = useMemo(() => {
    if (!userId) return null;
    void seenTick;
    const seen = readSeen(userId);
    const unseen = incoming.filter((request) => !seen.has(request.id));
    unseen.sort((a, b) => parseUtc(b.createdAt).getTime() - parseUtc(a.createdAt).getTime());
    return unseen[0] ?? null;
  }, [incoming, userId, seenTick]);

  const dismissToast = useCallback(
    (requestId: number) => {
      if (!userId) return;
      const seen = readSeen(userId);
      seen.add(requestId);
      writeSeen(userId, seen);
      setSeenTick((tick) => tick + 1);
    },
    [userId],
  );

  const accept = useCallback(
    async (requestId: number) => {
      await friendService.acceptFriendRequest(requestId);
      setFriendsVersion((version) => version + 1);
      await refresh();
    },
    [refresh],
  );

  const decline = useCallback(
    async (requestId: number) => {
      await friendService.deleteFriendRequest(requestId);
      await refresh();
    },
    [refresh],
  );

  const value = useMemo<FriendRequestContextValue>(
    () => ({ incoming, toastRequest, friendsVersion, refresh, dismissToast, accept, decline }),
    [incoming, toastRequest, friendsVersion, refresh, dismissToast, accept, decline],
  );

  return <FriendRequestContext.Provider value={value}>{children}</FriendRequestContext.Provider>;
};
