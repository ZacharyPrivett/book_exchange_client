import { createContext } from 'react';
import type { GivenCopyAnswer, Trade, TradeMessage } from '../types/trade';

export interface ChatWindowState {
  tradeId: number;
  minimized: boolean;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface TradeChatContextValue {
  /** The caller's trades, most recently active first. */
  trades: Trade[];
  windows: ChatWindowState[];
  messages: Record<number, TradeMessage[]>;
  unread: Record<number, number>;
  totalUnread: number;
  /** Username of the other participant. */
  partnerNames: Record<number, string>;
  connectionStatus: ConnectionStatus;
  openTrade: (tradeId: number) => void;
  closeTrade: (tradeId: number) => void;
  toggleMinimize: (tradeId: number) => void;
  /** Creates a trade request for a listing (or reopens the pending one) and opens its window. */
  requestTrade: (listingId: number) => Promise<number>;
  sendMessage: (tradeId: number, body: string) => Promise<void>;
  acceptTrade: (tradeId: number) => Promise<void>;
  declineTrade: (tradeId: number) => Promise<void>;
  cancelTrade: (tradeId: number) => Promise<void>;
  addOfferedBooks: (tradeId: number, listingIds: number[]) => Promise<void>;
  markExchanged: (tradeId: number, copies: GivenCopyAnswer[]) => Promise<void>;
  markReadyToReturn: (tradeId: number) => Promise<void>;
  markComplete: (tradeId: number) => Promise<void>;
  /** Keep (list again) or remove one of the caller's listings once the trade has ended. */
  decideOnListing: (tradeId: number, listingId: number, keep: boolean) => Promise<void>;
}

export const TradeChatContext = createContext<TradeChatContextValue | undefined>(undefined);
