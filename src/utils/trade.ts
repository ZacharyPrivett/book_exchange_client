import axios from 'axios';
import {
  LISTING_STATUSES,
  TRADE_ITEM_SIDES,
  TRADE_STATUSES,
  type RawTrade,
  type Trade,
  type TradeItem,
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

export const TRADE_STEPS = ['Request', 'Accepted', 'Swap', 'Return', 'Done'] as const;

/** The step each status is waiting on both parties to complete, or null once the trade is over. */
export const getPendingStepIndex = (status: TradeStatus): number | null => {
  switch (status) {
    case 'Requested':
      return 1;
    case 'Accepted':
      return 2;
    case 'Exchanged':
      return 3;
    case 'ReturnInProgress':
      return 4;
    case 'Complete':
      return TRADE_STEPS.length;
    default:
      return null;
  }
};

export type TradeAction = 'accept' | 'exchange' | 'ready' | 'complete';

export interface NextStep {
  /** What the user should do now, or who the trade is waiting on. */
  message: string;
  /** The action only the user can take right now, if any. */
  action: TradeAction | null;
}

const STAGE_BY_STATUS: Partial<Record<TradeStatus, [TradeStage, TradeAction]>> = {
  Requested: ['Accepted', 'accept'],
  Accepted: ['Exchanged', 'exchange'],
  Exchanged: ['ReadyToReturn', 'ready'],
  ReturnInProgress: ['Completed', 'complete'],
};

const YOUR_TURN: Record<TradeAction, string> = {
  accept: 'Accept to start the trade.',
  exchange: 'Meet up and hand over the books, then confirm.',
  ready: "Finished reading? Confirm you're ready to return the books.",
  complete: "Hand the books back, then confirm they're returned.",
};

const WAITING_ON: Record<TradeAction, string> = {
  accept: 'to accept',
  exchange: 'to confirm the exchange',
  ready: 'to be ready to return',
  complete: 'to confirm the books are back',
};

export const getNextStep = (trade: Trade, userId: string): NextStep => {
  const entry = STAGE_BY_STATUS[trade.status];
  if (entry) {
    const [stage, action] = entry;
    if (!hasConfirmed(trade, userId, stage)) return { message: YOUR_TURN[action], action };
    return { message: `Waiting for ${getPartnerName(trade, userId)} ${WAITING_ON[action]}.`, action: null };
  }
  if (trade.status === 'Complete') return { message: 'Trade complete. Your books are back with their owners.', action: null };
  return {
    message: trade.closedReason ?? (trade.status === 'Declined' ? 'This trade was declined.' : 'This trade was cancelled.'),
    action: null,
  };
};

/** Items the user listed that still need a keep-listed-or-remove choice now the trade has ended. */
export const getPendingDecisions = (trade: Trade, userId: string): TradeItem[] =>
  trade.items.filter(
    (item) =>
      item.ownerId === userId &&
      (trade.status === 'Complete'
        ? item.listingStatus === 'Complete'
        : (trade.status === 'Declined' || trade.status === 'Cancelled') &&
          item.createdOnTheFly &&
          item.listingStatus === 'Private'),
  );

export const needsMyAction = (trade: Trade, userId: string): boolean =>
  getNextStep(trade, userId).action !== null || getPendingDecisions(trade, userId).length > 0;

/** "Circe ⇄ Dune": the book you get, then the books you give. */
export const getSwapSummary = (trade: Trade, userId: string): string => {
  const get = trade.items.filter((i) => i.ownerId !== userId).map((i) => i.title);
  const give = trade.items.filter((i) => i.ownerId === userId).map((i) => i.title);
  const side = (titles: string[]) => (titles.length > 2 ? `${titles[0]} +${titles.length - 1}` : titles.join(', '));
  return give.length > 0 ? `${side(get)} ⇄ ${side(give)}` : side(get);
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
