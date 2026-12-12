import axios from 'axios';
import {
  LISTING_STATUSES,
  TRADE_ITEM_SIDES,
  TRADE_STATUSES,
  type RawTrade,
  type Trade,
  type TradeStatus,
} from '../types/trade';

const toName = <T extends string>(names: readonly T[], value: T | number): T =>
  typeof value === 'number' ? names[value] : value;

export const normalizeTrade = (raw: RawTrade): Trade => ({
  ...raw,
  status: toName(TRADE_STATUSES, raw.status),
  items: raw.items.map((item) => ({
    ...item,
    side: toName(TRADE_ITEM_SIDES, item.side),
    listingStatus: toName(LISTING_STATUSES, item.listingStatus),
  })),
});

const STATUS_LABELS: Record<TradeStatus, string> = {
  Requested: 'Requested',
  Accepted: 'Accepted',
  Exchanged: 'Exchanged',
  Complete: 'Complete',
  Declined: 'Declined',
  Cancelled: 'Cancelled',
  ReturnInProgress: 'Returning',
};

export const getTradeStatusLabel = (status: TradeStatus): string => STATUS_LABELS[status];

export const TRADE_STATUS_CHIP: Record<TradeStatus, string> = {
  Requested: 'bg-[#fff3cd] text-[#8a6d00]',
  Accepted: 'bg-[#d9f2e0] text-[#1f6b3a]',
  Exchanged: 'bg-[#e4e0f7] text-[#4b3a9a]',
  ReturnInProgress: 'bg-[#e4e0f7] text-[#4b3a9a]',
  Complete: 'bg-[#e0e0e0] text-[#444]',
  Declined: 'bg-[#fde2e0] text-[#b42318]',
  Cancelled: 'bg-[#fde2e0] text-[#b42318]',
};

const FINISHED_STATUSES: readonly TradeStatus[] = ['Complete', 'Declined', 'Cancelled'];

export const isActiveTrade = (trade: Trade): boolean => !FINISHED_STATUSES.includes(trade.status);

export interface BorrowedBook {
  tradeId: number;
  bookCatalogId: number;
  title: string;
  coverImageUrl: string | null;
  /** Who the book belongs to. */
  ownerName: string;
  /** Exchanged: the user is reading it. ReturnInProgress: both sides are sending the books back. */
  stage: 'Exchanged' | 'ReturnInProgress';
}

// A book is in the user's hands from the moment both sides confirm the exchange until the trade completes.
export const getBorrowedBooks = (trades: Trade[], userId: string): BorrowedBook[] =>
  trades.flatMap((trade) =>
    trade.status === 'Exchanged' || trade.status === 'ReturnInProgress'
      ? trade.items
          .filter((item) => item.ownerId !== userId)
          .map((item) => ({
            tradeId: trade.id,
            bookCatalogId: item.bookCatalogId,
            title: item.title,
            coverImageUrl: item.coverImageUrl,
            ownerName: getPartnerName(trade, userId),
            stage: trade.status as BorrowedBook['stage'],
          }))
      : [],
  );

// The other participant's username, taken from the trade itself.
export const getPartnerName = (trade: Trade, userId: string): string =>
  trade.requesterId === userId ? trade.ownerName : trade.requesterName;

// The partner's name is the heading; the requested book's title is the subtitle.
export const getTradeHeading = (trade: Trade, partnerName?: string): { title: string; subtitle: string } => {
  const bookTitle = trade.items.find((item) => item.side === 'Requested')?.title ?? 'Book trade';
  return partnerName
    ? { title: partnerName, subtitle: bookTitle }
    : { title: bookTitle, subtitle: 'Trade chat' };
};

export type TradeStage = 'Accepted' | 'Exchanged' | 'ReadyToReturn' | 'Completed';

// Each stage is signed off separately by both parties.
const stageTimestamps = (trade: Trade, stage: TradeStage): [requester: string | null, owner: string | null] => {
  switch (stage) {
    case 'Accepted':
      return [trade.requesterAcceptedAt, trade.ownerAcceptedAt];
    case 'Exchanged':
      return [trade.requesterExchangedAt, trade.ownerExchangedAt];
    case 'ReadyToReturn':
      return [trade.requesterReadyToReturnAt, trade.ownerReadyToReturnAt];
    case 'Completed':
      return [trade.requesterCompletedAt, trade.ownerCompletedAt];
  }
};

export const hasConfirmed = (trade: Trade, userId: string, stage: TradeStage): boolean => {
  const [requesterAt, ownerAt] = stageTimestamps(trade, stage);
  return (trade.requesterId === userId ? requesterAt : ownerAt) !== null;
};

export const hasPartnerConfirmed = (trade: Trade, userId: string, stage: TradeStage): boolean => {
  const [requesterAt, ownerAt] = stageTimestamps(trade, stage);
  return (trade.requesterId === userId ? ownerAt : requesterAt) !== null;
};

// The API returns timestamps without a time zone marker, so treat them as UTC explicitly.
export const parseUtc = (value: string): Date =>
  new Date(/(Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`);

export const formatMessageTime = (value: string): string => {
  const date = parseUtc(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

// Endpoints return plain strings for validation failures (BadRequest/Conflict).
export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (typeof data === 'string' && data.length > 0) return data;
    if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string') {
      return data.message;
    }
  }
  return fallback;
};
