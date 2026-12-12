// Enum names in the same order as the backend enums, so a numeric value (what SignalR sends)
// can be mapped back to its name (what REST sends).
export const TRADE_STATUSES = [
  'Requested',
  'Accepted',
  'Exchanged',
  'Complete',
  'Declined',
  'Cancelled',
  'ReturnInProgress',
] as const;
export type TradeStatus = (typeof TRADE_STATUSES)[number];

export const TRADE_ITEM_SIDES = ['Requested', 'Offered'] as const;
export type TradeItemSide = (typeof TRADE_ITEM_SIDES)[number];

export const LISTING_STATUSES = [
  'Available',
  'InTrade',
  'Exchanged',
  'Removed',
  'Complete',
  'Private',
  'ReturnInProgress',
] as const;
export type TradeListingStatus = (typeof LISTING_STATUSES)[number];

// Matches BookExchange.Api.Trades.Dtos.TradeItemDto
export interface TradeItem {
  listingId: number;
  title: string;
  ownerId: string;
  side: TradeItemSide;
  createdOnTheFly: boolean;
  listingStatus: TradeListingStatus;
  bookCatalogId: number;
  coverImageUrl: string | null;
}

// Matches BookExchange.Api.Trades.Dtos.TradeDetailsDto
export interface Trade {
  id: number;
  status: TradeStatus;
  requesterId: string;
  ownerId: string;
  requesterName: string;
  ownerName: string;
  isReadOnly: boolean;
  createdAt: string;
  updatedAt: string | null;
  requesterAcceptedAt: string | null;
  ownerAcceptedAt: string | null;
  requesterExchangedAt: string | null;
  ownerExchangedAt: string | null;
  requesterReadyToReturnAt: string | null;
  ownerReadyToReturnAt: string | null;
  requesterCompletedAt: string | null;
  ownerCompletedAt: string | null;
  closedReason: string | null;
  items: TradeItem[];
}

// The same DTO before normalizing: SignalR serializes enums as numbers, REST as names.
export type RawTrade = Omit<Trade, 'status' | 'items'> & {
  status: TradeStatus | number;
  items: Array<
    Omit<TradeItem, 'side' | 'listingStatus'> & {
      side: TradeItemSide | number;
      listingStatus: TradeListingStatus | number;
    }
  >;
};

// Matches BookExchange.Api.Trades.Dtos.TradeMessageDto
export interface TradeMessage {
  id: number;
  tradeId: number;
  senderId: string;
  senderName: string;
  body: string;
  sentAt: string;
}

// Matches BookExchange.Api.Trades.Dtos.NewTradeBookDto
export interface NewTradeBook {
  catalogId: number;
  conditionId: number;
  notes?: string | null;
}

// Matches BookExchange.Api.Trades.Dtos.CreateTradeDto
export interface CreateTradeRequest {
  listingId: number;
  offeredListingIds?: number[];
  newBooks?: NewTradeBook[];
}

// Matches BookExchange.Api.Trades.Dtos.AddTradeItemsDto
export interface AddTradeItemsRequest {
  offeredListingIds?: number[];
  newBooks?: NewTradeBook[];
}

// Matches BookExchange.Api.Trades.Dtos.GivenCopyAnswerDto
export interface GivenCopyAnswer {
  listingId: number;
  stillOwnsCopy: boolean;
}

// Matches BookExchange.Api.Trades.Dtos.MarkExchangedDto
export interface MarkExchangedRequest {
  copies: GivenCopyAnswer[];
}
