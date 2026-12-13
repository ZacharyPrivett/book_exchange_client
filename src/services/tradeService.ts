import type { ListingSummary } from '../types/book';
import type {
  AddTradeItemsRequest,
  CreateTradeRequest,
  GivenCopyAnswer,
  RawTrade,
  Trade,
  TradeMessage,
} from '../types/trade';
import { normalizeTrade } from '../utils/trade';
import api from './api';

type TradeAction = 'accept' | 'decline' | 'cancel' | 'ready-to-return' | 'complete';

const postAction = async (id: number, action: TradeAction, body?: object): Promise<Trade> => {
  const response = await api.post<RawTrade>(`/trades/${id}/${action}`, body);
  return normalizeTrade(response.data);
};

export const tradeService = {
  createTrade: async (dto: CreateTradeRequest): Promise<Trade> => {
    const response = await api.post<RawTrade>('/trades', dto);
    return normalizeTrade(response.data);
  },

  getMyTrades: async (): Promise<Trade[]> => {
    const response = await api.get<RawTrade[]>('/trades/mine');
    return response.data.map(normalizeTrade);
  },

  getMessages: async (id: number): Promise<TradeMessage[]> => {
    const response = await api.get<TradeMessage[]>(`/trades/${id}/messages`);
    return response.data;
  },

  /** The other participant's Available listings (only participants of the trade can ask). */
  getPartnerListings: async (id: number): Promise<ListingSummary[]> => {
    const response = await api.get<ListingSummary[]>(`/trades/${id}/partner/listings`);
    return response.data;
  },

  /** Requester only, while the request is still pending. Clears both acceptances. */
  addItems: async (id: number, dto: AddTradeItemsRequest): Promise<Trade> => {
    const response = await api.post<RawTrade>(`/trades/${id}/items`, dto);
    return normalizeTrade(response.data);
  },

  /** Accepting means agreeing to meet, so the caller confirms the safety guidelines (by version). */
  acceptTrade: (id: number, safetyVersion: string) => postAction(id, 'accept', { safetyVersion }),
  declineTrade: (id: number) => postAction(id, 'decline'),
  cancelTrade: (id: number) => postAction(id, 'cancel'),
  markReadyToReturn: (id: number) => postAction(id, 'ready-to-return'),
  markComplete: (id: number) => postAction(id, 'complete'),

  /** Confirms the books changed hands; must answer for every book the caller is giving away. */
  markExchanged: async (id: number, copies: GivenCopyAnswer[]): Promise<Trade> => {
    const response = await api.post<RawTrade>(`/trades/${id}/exchanged`, { copies });
    return normalizeTrade(response.data);
  },

  /** Either participant can report a trade. The backend returns 404 to anyone else. */
  reportTrade: async (id: number, reason: string): Promise<void> => {
    await api.post(`/trades/${id}/report`, { reason });
  },

  /** Keep (list again) or remove a listing after the trade ends. */
  decideOnListing: async (id: number, listingId: number, keep: boolean): Promise<Trade> => {
    const response = await api.post<RawTrade>(`/trades/${id}/listings/${listingId}/decision`, { keep });
    return normalizeTrade(response.data);
  },
};
