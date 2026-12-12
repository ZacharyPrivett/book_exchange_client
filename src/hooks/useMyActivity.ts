import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { profileService } from '../services/profileService';
import type { PublicUserProfile } from '../types/profile';
import type { Trade } from '../types/trade';
import { formatRating } from '../utils/rating';
import { parseUtc } from '../utils/trade';
import { useTradeChat } from './useTradeChat';

export interface ActivityItem {
  key: string;
  /** Epoch milliseconds. */
  when: number;
  phrase: string;
  /** Page the item links to. */
  to?: string;
  /** Trade whose chat window the item opens. */
  tradeId?: number;
}

const MAX_ITEMS = 30;

const describeTrade = (trade: Trade, userId: string): string => {
  const iRequested = trade.requesterId === userId;
  const partner = iRequested ? trade.ownerName : trade.requesterName;
  const book = `"${trade.items.find((item) => item.side === 'Requested')?.title ?? 'a book'}"`;
  switch (trade.status) {
    case 'Requested':
      return iRequested ? `You requested ${book} from ${partner}` : `${partner} requested ${book} from you`;
    case 'Accepted':
      return `Your trade with ${partner} for ${book} was accepted`;
    case 'Exchanged':
      return `You exchanged books with ${partner}`;
    case 'ReturnInProgress':
      return `Your trade with ${partner} is in the return stage`;
    case 'Complete':
      return `You completed a trade with ${partner} for ${book}`;
    case 'Declined':
      return `Your trade with ${partner} for ${book} was declined`;
    case 'Cancelled':
      return `Your trade with ${partner} for ${book} was cancelled`;
  }
};

/** The caller's own recent listings, reviews and trades, newest first. */
export const useMyActivity = () => {
  const { user } = useAuth();
  const { trades } = useTradeChat();
  const userId = user?.userId ?? '';
  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    profileService
      .getUserProfile(userId)
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load your recent activity. Please try again later.');
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const items = useMemo<ActivityItem[]>(() => {
    const result: ActivityItem[] = [];
    for (const listing of profile?.listings ?? []) {
      result.push({
        key: `listing-${listing.id}`,
        when: parseUtc(listing.createdAt).getTime(),
        phrase: `You listed "${listing.title}" for exchange`,
        to: `/books/${listing.id}`,
      });
    }
    for (const review of profile?.reviews ?? []) {
      result.push({
        key: `review-${review.id}`,
        when: parseUtc(review.createdAt).getTime(),
        phrase: `You reviewed "${review.title}" (${formatRating(review.rating)})`,
        to: `/book/${review.bookCatalogId}`,
      });
    }
    for (const trade of trades) {
      result.push({
        key: `trade-${trade.id}`,
        when: parseUtc(trade.updatedAt ?? trade.createdAt).getTime(),
        phrase: describeTrade(trade, userId),
        tradeId: trade.id,
      });
    }
    return result.sort((a, b) => b.when - a.when).slice(0, MAX_ITEMS);
  }, [profile, trades, userId]);

  return { items, loading: !profile && !error, error };
};
