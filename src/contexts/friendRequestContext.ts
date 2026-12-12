import { createContext } from 'react';
import type { FriendRequest } from '../types/profile';

export interface FriendRequestContextValue {
  /** Friend requests other people have sent the caller. */
  incoming: FriendRequest[];
  /** Newest incoming request the user hasn't dismissed yet, shown as a pop-up. */
  toastRequest: FriendRequest | null;
  /** Bumped when a request is accepted so friend counts elsewhere can reload. */
  friendsVersion: number;
  refresh: () => Promise<void>;
  dismissToast: (requestId: number) => void;
  accept: (requestId: number) => Promise<void>;
  decline: (requestId: number) => Promise<void>;
}

export const FriendRequestContext = createContext<FriendRequestContextValue | undefined>(undefined);
