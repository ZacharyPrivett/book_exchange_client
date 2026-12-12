import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr';
import type { HubConnection } from '@microsoft/signalr';
import type { AxiosError } from 'axios';
import { useChatDock } from '../hooks/useChatDock';
import { API_BASE_URL } from '../services/api';
import { messageService } from '../services/messageService';
import { profileService } from '../services/profileService';
import type { Conversation, DirectMessage } from '../types/messages';
import type { PublicUserProfile } from '../types/profile';
import { useAuth } from './AuthContext';
import { MessageChatContext } from './messageChatContext';
import type { MessageChatContextValue, PartnerInfo } from './messageChatContext';
import type { ConnectionStatus } from './tradeChatContext';

const mergeMessages = (existing: DirectMessage[], incoming: DirectMessage[]): DirectMessage[] => {
  const byId = new Map<number, DirectMessage>();
  for (const message of [...existing, ...incoming]) {
    byId.set(message.id, message);
  }
  return [...byId.values()].sort((a, b) => a.id - b.id);
};

// SignalR wraps server-side HubExceptions: "An unexpected error occurred ... HubException: <message>".
const getHubErrorMessage = (error: unknown): string => {
  const text = error instanceof Error ? error.message : '';
  const marker = 'HubException: ';
  const index = text.indexOf(marker);
  return index >= 0 ? text.slice(index + marker.length) : 'Could not send your message. Please try again.';
};

interface ProfileEntry {
  profile: PublicUserProfile | null;
  error: string;
}

export const MessageChatProvider = ({ children }: { children: ReactNode }) => {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated ? (user?.userId ?? null) : null;
  const { windows: dockWindows, openWindow, closeWindow, toggleMinimize: toggleDockMinimize } = useChatDock();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationsError, setConversationsError] = useState('');
  const [threads, setThreads] = useState<Record<string, DirectMessage[]>>({});
  const [historyFailed, setHistoryFailed] = useState<Record<string, boolean>>({});
  const [profiles, setProfiles] = useState<Record<string, ProfileEntry>>({});
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');

  const connectionRef = useRef<HubConnection | null>(null);
  const historyLoadedRef = useRef(new Set<string>());
  const profileRequestedRef = useRef(new Set<string>());
  // Mirrors of state for the long-lived SignalR handlers, which would otherwise read stale values.
  const expandedIdsRef = useRef(new Set<string>());
  const openIdsRef = useRef<string[]>([]);
  const unreadRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const dmWindows = dockWindows.flatMap((w) => (w.kind === 'dm' ? [w] : []));
    expandedIdsRef.current = new Set(dmWindows.filter((w) => !w.minimized).map((w) => w.userId));
    openIdsRef.current = dmWindows.map((w) => w.userId);
  }, [dockWindows]);

  const unread = useMemo(
    () => Object.fromEntries(conversations.map((c) => [c.otherUserId, c.unreadCount])),
    [conversations],
  );

  useEffect(() => {
    unreadRef.current = unread;
  }, [unread]);

  const loadConversations = useCallback(
    () =>
      messageService
        .getConversations()
        .then((data) => {
          setConversations(data);
          setConversationsError('');
        })
        .catch(() => setConversationsError('Could not load your conversations.')),
    [],
  );

  const markRead = useCallback(
    (otherId: string) => messageService.markRead(otherId).then(loadConversations).catch(() => undefined),
    [loadConversations],
  );

  const loadHistory = useCallback(
    (otherId: string) => {
      historyLoadedRef.current.add(otherId);
      setHistoryFailed((prev) => (prev[otherId] ? { ...prev, [otherId]: false } : prev));
      messageService
        .getHistory(otherId)
        .then((history) => {
          setThreads((prev) => ({ ...prev, [otherId]: mergeMessages(prev[otherId] ?? [], history) }));
          void markRead(otherId);
        })
        .catch(() => {
          historyLoadedRef.current.delete(otherId);
          setHistoryFailed((prev) => ({ ...prev, [otherId]: true }));
        });
    },
    [markRead],
  );

  const loadProfile = useCallback((otherId: string) => {
    if (profileRequestedRef.current.has(otherId)) return;
    profileRequestedRef.current.add(otherId);
    profileService
      .getUserProfile(otherId)
      .then((profile) => setProfiles((prev) => ({ ...prev, [otherId]: { profile, error: '' } })))
      .catch((err: AxiosError) => {
        profileRequestedRef.current.delete(otherId);
        setProfiles((prev) => ({
          ...prev,
          [otherId]: {
            profile: null,
            error: err.response?.status === 404 ? 'This user could not be found.' : 'Could not load this user.',
          },
        }));
      });
  }, []);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    const connection = new HubConnectionBuilder()
      .withUrl(`${API_BASE_URL}/hubs/messages`, {
        accessTokenFactory: () => localStorage.getItem('accessToken') ?? '',
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();
    connectionRef.current = connection;
    const historyLoaded = historyLoadedRef.current;
    const profileRequested = profileRequestedRef.current;

    connection.on('ReceiveDirectMessage', (message: DirectMessage) => {
      const otherId = message.senderId === userId ? message.recipientId : message.senderId;
      setThreads((prev) => (prev[otherId] ? { ...prev, [otherId]: mergeMessages(prev[otherId], [message]) } : prev));
      if (message.senderId !== userId && expandedIdsRef.current.has(otherId)) {
        // The window is already on screen, so mark it read instead of counting it as unread.
        void markRead(otherId);
      } else {
        void loadConversations();
      }
    });

    connection.onreconnecting(() => setConnectionStatus('reconnecting'));
    connection.onreconnected(() => {
      setConnectionStatus('connected');
      // Messages sent while disconnected are missing from open threads, so reload them.
      historyLoaded.clear();
      openIdsRef.current.forEach(loadHistory);
      void loadConversations();
    });
    connection.onclose(() => {
      if (!cancelled) setConnectionStatus('disconnected');
    });

    void loadConversations();
    connection
      .start()
      .then(() => {
        if (!cancelled) setConnectionStatus('connected');
      })
      .catch(() => {
        if (!cancelled) setConnectionStatus('disconnected');
      });

    return () => {
      cancelled = true;
      connectionRef.current = null;
      historyLoaded.clear();
      profileRequested.clear();
      void connection.stop();
      setConversations([]);
      setConversationsError('');
      setThreads({});
      setHistoryFailed({});
      setProfiles({});
      setConnectionStatus('connecting');
    };
  }, [userId, loadConversations, loadHistory, markRead]);

  const openConversation = useCallback(
    (otherId: string) => {
      openWindow({ kind: 'dm', userId: otherId });
      loadProfile(otherId);
      if (!historyLoadedRef.current.has(otherId)) {
        loadHistory(otherId);
      } else if ((unreadRef.current[otherId] ?? 0) > 0) {
        void markRead(otherId);
      }
    },
    [openWindow, loadProfile, loadHistory, markRead],
  );

  const closeConversation = useCallback((otherId: string) => closeWindow({ kind: 'dm', userId: otherId }), [closeWindow]);

  const toggleMinimize = useCallback(
    (otherId: string) => {
      const expanding = !expandedIdsRef.current.has(otherId);
      toggleDockMinimize({ kind: 'dm', userId: otherId });
      if (expanding && (unreadRef.current[otherId] ?? 0) > 0) void markRead(otherId);
    },
    [toggleDockMinimize, markRead],
  );

  const sendMessage = useCallback(async (otherId: string, body: string) => {
    const connection = connectionRef.current;
    if (!connection || connection.state !== HubConnectionState.Connected) {
      throw new Error('You are offline. Reconnecting...');
    }
    try {
      // The server echoes the message back to every open tab, so it appears through ReceiveDirectMessage.
      await connection.invoke('SendMessage', otherId, body);
    } catch (error) {
      throw new Error(getHubErrorMessage(error), { cause: error });
    }
  }, []);

  const partners = useMemo(() => {
    const result: Record<string, PartnerInfo> = {};
    for (const conversation of conversations) {
      result[conversation.otherUserId] = { displayName: conversation.displayName, canMessage: null, error: '' };
    }
    for (const [otherId, entry] of Object.entries(profiles)) {
      result[otherId] = {
        displayName: entry.profile?.displayName ?? result[otherId]?.displayName ?? '',
        canMessage: entry.profile?.relationship.canMessage ?? null,
        error: entry.error,
      };
    }
    return result;
  }, [conversations, profiles]);

  const totalUnread = useMemo(() => Object.values(unread).reduce((sum, n) => sum + n, 0), [unread]);

  const value = useMemo<MessageChatContextValue>(
    () => ({
      conversations,
      conversationsError,
      threads,
      historyFailed,
      partners,
      unread,
      totalUnread,
      connectionStatus,
      openConversation,
      closeConversation,
      toggleMinimize,
      sendMessage,
    }),
    [
      conversations,
      conversationsError,
      threads,
      historyFailed,
      partners,
      unread,
      totalUnread,
      connectionStatus,
      openConversation,
      closeConversation,
      toggleMinimize,
      sendMessage,
    ],
  );

  return <MessageChatContext.Provider value={value}>{children}</MessageChatContext.Provider>;
};
