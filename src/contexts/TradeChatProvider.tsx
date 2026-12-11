import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr';
import type { HubConnection } from '@microsoft/signalr';
import axios from 'axios';
import { API_BASE_URL } from '../services/api';
import { tradeService } from '../services/tradeService';
import type { GivenCopyAnswer, RawTrade, Trade, TradeMessage } from '../types/trade';
import { getPartnerName, normalizeTrade, parseUtc } from '../utils/trade';
import { useAuth } from './AuthContext';
import { TradeChatContext } from './tradeChatContext';
import type { ChatWindowState, ConnectionStatus, TradeChatContextValue } from './tradeChatContext';

const MAX_WINDOWS = 3;

const mergeMessages = (
  all: Record<number, TradeMessage[]>,
  tradeId: number,
  incoming: TradeMessage[],
): Record<number, TradeMessage[]> => {
  const byId = new Map<number, TradeMessage>();
  for (const message of [...(all[tradeId] ?? []), ...incoming]) {
    byId.set(message.id, message);
  }
  const merged = [...byId.values()].sort((a, b) => a.id - b.id);
  return { ...all, [tradeId]: merged };
};

// SignalR wraps server-side HubExceptions: "An unexpected error occurred ... HubException: <message>".
const getHubErrorMessage = (error: unknown): string => {
  const text = error instanceof Error ? error.message : '';
  const marker = 'HubException: ';
  const index = text.indexOf(marker);
  return index >= 0 ? text.slice(index + marker.length) : 'Could not send your message. Please try again.';
};

const activityTime = (trade: Trade): number => parseUtc(trade.updatedAt ?? trade.createdAt).getTime();

export const TradeChatProvider = ({ children }: { children: ReactNode }) => {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated ? (user?.userId ?? null) : null;

  const [tradesById, setTradesById] = useState<Record<number, Trade>>({});
  const [messages, setMessages] = useState<Record<number, TradeMessage[]>>({});
  const [windows, setWindows] = useState<ChatWindowState[]>([]);
  const [unread, setUnread] = useState<Record<number, number>>({});
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');

  const connectionRef = useRef<HubConnection | null>(null);
  const joinedRef = useRef(new Set<number>());
  const historyLoadedRef = useRef(new Set<number>());
  // Mirrors of state for the long-lived SignalR handlers, which would otherwise read stale values.
  const knownTradeIdsRef = useRef(new Set<number>());
  const expandedIdsRef = useRef(new Set<number>());
  const openIdsRef = useRef<number[]>([]);

  useEffect(() => {
    expandedIdsRef.current = new Set(windows.filter((w) => !w.minimized).map((w) => w.tradeId));
    openIdsRef.current = windows.map((w) => w.tradeId);
  }, [windows]);

  useEffect(() => {
    knownTradeIdsRef.current = new Set(Object.keys(tradesById).map(Number));
  }, [tradesById]);

  const joinTrade = useCallback(async (tradeId: number) => {
    const connection = connectionRef.current;
    if (!connection || connection.state !== HubConnectionState.Connected || joinedRef.current.has(tradeId)) {
      return;
    }
    joinedRef.current.add(tradeId);
    try {
      await connection.invoke('JoinTrade', tradeId);
    } catch {
      joinedRef.current.delete(tradeId);
    }
  }, []);

  const ingestTrade = useCallback((trade: Trade) => {
    setTradesById((prev) => ({ ...prev, [trade.id]: trade }));
  }, []);

  const loadHistory = useCallback((tradeId: number) => {
    historyLoadedRef.current.add(tradeId);
    tradeService
      .getMessages(tradeId)
      .then((history) => setMessages((prev) => mergeMessages(prev, tradeId, history)))
      .catch(() => historyLoadedRef.current.delete(tradeId));
  }, []);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    const connection = new HubConnectionBuilder()
      .withUrl(`${API_BASE_URL}/hubs/trades`, {
        accessTokenFactory: () => localStorage.getItem('accessToken') ?? '',
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();
    connectionRef.current = connection;
    const joined = joinedRef.current;
    const historyLoaded = historyLoadedRef.current;

    // Loads every trade and joins its chat group so messages arrive even while its window is closed.
    const syncTrades = async () => {
      try {
        const mine = await tradeService.getMyTrades();
        if (cancelled) return;
        setTradesById(Object.fromEntries(mine.map((trade) => [trade.id, trade])));
        await Promise.all(mine.map((trade) => joinTrade(trade.id)));
      } catch {
        // Trades will load on the next reconnect or trade update.
      }
    };

    connection.on('ReceiveMessage', (message: TradeMessage) => {
      setMessages((prev) => mergeMessages(prev, message.tradeId, [message]));
      if (message.senderId !== userId && !expandedIdsRef.current.has(message.tradeId)) {
        setUnread((prev) => ({ ...prev, [message.tradeId]: (prev[message.tradeId] ?? 0) + 1 }));
      }
    });

    connection.on('TradeUpdated', (raw: RawTrade) => {
      const trade = normalizeTrade(raw);
      const isNewRequestForMe =
        !knownTradeIdsRef.current.has(trade.id) &&
        trade.ownerId === userId &&
        !expandedIdsRef.current.has(trade.id);
      setTradesById((prev) => ({ ...prev, [trade.id]: trade }));
      if (isNewRequestForMe) {
        setUnread((prev) => ({ ...prev, [trade.id]: (prev[trade.id] ?? 0) + 1 }));
      }
      void joinTrade(trade.id);
    });

    connection.onreconnecting(() => setConnectionStatus('reconnecting'));
    connection.onreconnected(() => {
      setConnectionStatus('connected');
      // Group memberships don't survive a reconnect, and messages may have been missed meanwhile.
      joined.clear();
      historyLoaded.clear();
      void syncTrades();
      openIdsRef.current.forEach(loadHistory);
    });
    connection.onclose(() => {
      if (!cancelled) setConnectionStatus('disconnected');
    });

    connection
      .start()
      .then(() => {
        if (cancelled) return;
        setConnectionStatus('connected');
        return syncTrades();
      })
      .catch(() => {
        if (!cancelled) setConnectionStatus('disconnected');
      });

    return () => {
      cancelled = true;
      connectionRef.current = null;
      joined.clear();
      historyLoaded.clear();
      void connection.stop();
      setTradesById({});
      setMessages({});
      setWindows([]);
      setUnread({});
      setConnectionStatus('connecting');
    };
  }, [userId, joinTrade, loadHistory]);

  const openTrade = useCallback(
    (tradeId: number) => {
      setWindows((prev) => {
        if (prev.some((w) => w.tradeId === tradeId)) {
          return prev.map((w) => (w.tradeId === tradeId ? { ...w, minimized: false } : w));
        }
        return [...prev, { tradeId, minimized: false }].slice(-MAX_WINDOWS);
      });
      setUnread((prev) => (prev[tradeId] ? { ...prev, [tradeId]: 0 } : prev));
      if (!historyLoadedRef.current.has(tradeId)) {
        loadHistory(tradeId);
      }
    },
    [loadHistory],
  );

  const closeTrade = useCallback((tradeId: number) => {
    setWindows((prev) => prev.filter((w) => w.tradeId !== tradeId));
  }, []);

  const toggleMinimize = useCallback((tradeId: number) => {
    setWindows((prev) => prev.map((w) => (w.tradeId === tradeId ? { ...w, minimized: !w.minimized } : w)));
    setUnread((prev) => (prev[tradeId] ? { ...prev, [tradeId]: 0 } : prev));
  }, []);

  const requestTrade = useCallback(
    async (listingId: number) => {
      let trade: Trade | undefined;
      try {
        trade = await tradeService.createTrade({ listingId });
      } catch (error) {
        if (!axios.isAxiosError(error) || error.response?.status !== 409) throw error;
        // Conflict: either a request for this book is already pending (reopen it) or the book is unavailable.
        // A pending request on someone else's listing can only be the caller's own.
        const mine = await tradeService.getMyTrades();
        trade = mine.find(
          (t) =>
            t.status === 'Requested' &&
            t.items.some((i) => i.side === 'Requested' && i.listingId === listingId),
        );
        if (!trade) throw error;
      }

      ingestTrade(trade);
      void joinTrade(trade.id);
      openTrade(trade.id);
      return trade.id;
    },
    [ingestTrade, joinTrade, openTrade],
  );

  const sendMessage = useCallback(async (tradeId: number, body: string) => {
    const connection = connectionRef.current;
    if (!connection || connection.state !== HubConnectionState.Connected) {
      throw new Error('Chat is reconnecting. Try again in a moment.');
    }
    try {
      await connection.invoke('SendMessage', tradeId, body);
    } catch (error) {
      throw new Error(getHubErrorMessage(error), { cause: error });
    }
  }, []);

  const acceptTrade = useCallback(
    async (tradeId: number) => ingestTrade(await tradeService.acceptTrade(tradeId)),
    [ingestTrade],
  );
  const declineTrade = useCallback(
    async (tradeId: number) => ingestTrade(await tradeService.declineTrade(tradeId)),
    [ingestTrade],
  );
  const cancelTrade = useCallback(
    async (tradeId: number) => ingestTrade(await tradeService.cancelTrade(tradeId)),
    [ingestTrade],
  );
  const addOfferedBooks = useCallback(
    async (tradeId: number, listingIds: number[]) =>
      ingestTrade(await tradeService.addItems(tradeId, { offeredListingIds: listingIds })),
    [ingestTrade],
  );
  const markExchanged = useCallback(
    async (tradeId: number, copies: GivenCopyAnswer[]) =>
      ingestTrade(await tradeService.markExchanged(tradeId, copies)),
    [ingestTrade],
  );
  const markReadyToReturn = useCallback(
    async (tradeId: number) => ingestTrade(await tradeService.markReadyToReturn(tradeId)),
    [ingestTrade],
  );
  const markComplete = useCallback(
    async (tradeId: number) => ingestTrade(await tradeService.markComplete(tradeId)),
    [ingestTrade],
  );
  const decideOnListing = useCallback(
    async (tradeId: number, listingId: number, keep: boolean) =>
      ingestTrade(await tradeService.decideOnListing(tradeId, listingId, keep)),
    [ingestTrade],
  );

  const trades = useMemo(
    () => Object.values(tradesById).sort((a, b) => activityTime(b) - activityTime(a)),
    [tradesById],
  );

  const partnerNames = useMemo(() => {
    const names: Record<number, string> = {};
    if (userId) {
      for (const trade of trades) names[trade.id] = getPartnerName(trade, userId);
    }
    return names;
  }, [trades, userId]);

  const totalUnread = useMemo(() => Object.values(unread).reduce((sum, n) => sum + n, 0), [unread]);

  const value = useMemo<TradeChatContextValue>(
    () => ({
      trades,
      windows,
      messages,
      unread,
      totalUnread,
      partnerNames,
      connectionStatus,
      openTrade,
      closeTrade,
      toggleMinimize,
      requestTrade,
      sendMessage,
      acceptTrade,
      declineTrade,
      cancelTrade,
      addOfferedBooks,
      markExchanged,
      markReadyToReturn,
      markComplete,
      decideOnListing,
    }),
    [
      trades,
      windows,
      messages,
      unread,
      totalUnread,
      partnerNames,
      connectionStatus,
      openTrade,
      closeTrade,
      toggleMinimize,
      requestTrade,
      sendMessage,
      acceptTrade,
      declineTrade,
      cancelTrade,
      addOfferedBooks,
      markExchanged,
      markReadyToReturn,
      markComplete,
      decideOnListing,
    ],
  );

  return <TradeChatContext.Provider value={value}>{children}</TradeChatContext.Provider>;
};
