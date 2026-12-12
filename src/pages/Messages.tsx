import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { AxiosError } from 'axios';
import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr';
import type { HubConnection } from '@microsoft/signalr';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../services/api';
import { messageService } from '../services/messageService';
import { profileService } from '../services/profileService';
import type { Conversation, DirectMessage } from '../types/messages';
import type { PublicUserProfile } from '../types/profile';
import { parseUtc } from '../utils/trade';
import { bookEmpty, bookError, bookMeta, btnPrimary } from '../styles/bookClasses';

const panel = 'rounded-[12px] bg-white p-6 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-4';
const MAX_MESSAGE_LENGTH = 2000;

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

const formatTime = (value: string): string =>
  parseUtc(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export const Messages = () => {
  const { userId: partnerId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const viewerId = user?.userId ?? null;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationsError, setConversationsError] = useState('');
  // Thread and errors are tagged with the partner they belong to so a stale response never shows for another conversation.
  const [thread, setThread] = useState<{ userId: string; messages: DirectMessage[] } | null>(null);
  const [historyError, setHistoryError] = useState<{ userId: string; message: string } | null>(null);
  const [partner, setPartner] = useState<{ userId: string; profile: PublicUserProfile | null; error: string } | null>(null);
  const [connected, setConnected] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const connectionRef = useRef<HubConnection | null>(null);
  const openPartnerIdRef = useRef<string | undefined>(partnerId);
  const endOfThreadRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    openPartnerIdRef.current = partnerId;
  }, [partnerId]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!viewerId) return;

    const connection = new HubConnectionBuilder()
      .withUrl(`${API_BASE_URL}/hubs/messages`, {
        accessTokenFactory: () => localStorage.getItem('accessToken') ?? '',
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();
    connectionRef.current = connection;

    connection.on('ReceiveDirectMessage', (message: DirectMessage) => {
      const otherId = message.senderId === viewerId ? message.recipientId : message.senderId;
      setThread((prev) =>
        prev && prev.userId === otherId ? { userId: otherId, messages: mergeMessages(prev.messages, [message]) } : prev,
      );
      if (message.senderId !== viewerId && openPartnerIdRef.current === otherId) {
        // The open thread is already on screen, so mark it read instead of counting it as unread.
        void messageService.markRead(otherId).then(loadConversations).catch(() => undefined);
      } else {
        void loadConversations();
      }
    });

    connection.onreconnecting(() => setConnected(false));
    connection.onreconnected(() => {
      setConnected(true);
      // Messages sent while disconnected are missing from the open thread, so reload it.
      setReloadKey((key) => key + 1);
      void loadConversations();
    });
    connection.onclose(() => setConnected(false));

    connection
      .start()
      .then(() => setConnected(true))
      .catch(() => setConnected(false));

    return () => {
      connectionRef.current = null;
      void connection.stop();
    };
  }, [viewerId, loadConversations]);

  useEffect(() => {
    if (!partnerId) return;
    let cancelled = false;

    profileService
      .getUserProfile(partnerId)
      .then((profile) => {
        if (!cancelled) setPartner({ userId: partnerId, profile, error: '' });
      })
      .catch((err: AxiosError) => {
        if (cancelled) return;
        setPartner({
          userId: partnerId,
          profile: null,
          error: err.response?.status === 404 ? 'This user could not be found.' : 'Could not load this user.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [partnerId]);

  useEffect(() => {
    if (!partnerId) return;
    let cancelled = false;

    messageService
      .getHistory(partnerId)
      .then((messages) => {
        if (cancelled) return;
        setThread({ userId: partnerId, messages });
        setHistoryError(null);
        void messageService
          .markRead(partnerId)
          .then(() => {
            if (!cancelled) void loadConversations();
          })
          .catch(() => undefined);
      })
      .catch(() => {
        if (!cancelled) setHistoryError({ userId: partnerId, message: 'Could not load this conversation.' });
      });

    return () => {
      cancelled = true;
    };
  }, [partnerId, reloadKey, loadConversations]);

  const activePartner = partner?.userId === partnerId ? partner : null;
  const activeMessages = thread && thread.userId === partnerId ? thread.messages : null;
  const activeHistoryError = historyError && historyError.userId === partnerId ? historyError.message : '';
  const messageCount = activeMessages?.length ?? 0;
  const canMessage = activePartner?.profile?.relationship.canMessage ?? false;
  const canSend = canMessage && connected && !sending;

  useEffect(() => {
    endOfThreadRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messageCount]);

  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const connection = connectionRef.current;
    const body = draft.trim();
    if (!partnerId || !body) return;
    if (!connection || connection.state !== HubConnectionState.Connected) {
      setSendError('You are offline. Reconnecting...');
      return;
    }

    setSending(true);
    setSendError('');
    try {
      // The server echoes the message back to every open tab, so it appears through ReceiveDirectMessage.
      await connection.invoke('SendMessage', partnerId, body);
      setDraft('');
    } catch (error) {
      setSendError(getHubErrorMessage(error));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto grid max-w-[1100px] grid-cols-[320px_1fr] items-start gap-6 p-8 max-md:grid-cols-1 max-md:p-4">
        <section className={`${panel} self-start`}>
          <h1 className="m-0 mb-4 text-[1.5rem] text-[#333]">Messages</h1>
          {conversationsError && <p className={bookError}>{conversationsError}</p>}
          {!conversationsError && conversations.length === 0 && (
            <p className={bookEmpty}>No conversations yet. Message a friend from their profile.</p>
          )}
          <ul className="m-0 list-none p-0">
            {conversations.map((conversation) => (
              <li key={conversation.otherUserId}>
                <Link
                  to={`/messages/${conversation.otherUserId}`}
                  className={`flex items-center gap-3 rounded-[8px] p-3 text-[#333] no-underline hover:bg-[#f5f5f5] ${
                    conversation.otherUserId === partnerId ? 'bg-[#f0f2ff]' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="m-0 truncate font-semibold">{conversation.displayName}</p>
                    <p className="m-0 truncate text-[0.9rem] text-[#666]">{conversation.lastMessage}</p>
                  </div>
                  {conversation.unreadCount > 0 && (
                    <span className="rounded-full bg-qc-accent px-2 text-[0.8rem] font-semibold text-white">
                      {conversation.unreadCount}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${panel} flex min-h-[460px] flex-col`}>
          {!partnerId && <p className={bookEmpty}>Select a conversation to read your messages.</p>}

          {partnerId && (
            <>
              <div className="mb-4 flex items-center justify-between gap-4 border-b border-[#eee] pb-4">
                <h2 className="m-0 text-[1.3rem] text-[#333]">
                  {activePartner?.profile?.displayName ?? (activePartner?.error ? 'Conversation' : 'Loading...')}
                </h2>
                <Link to={`/users/${partnerId}`} className="font-semibold text-qc-navy">
                  View profile
                </Link>
              </div>

              {activePartner?.error && <p className={bookError}>{activePartner.error}</p>}
              {activeHistoryError && <p className={bookError}>{activeHistoryError}</p>}
              {!activeMessages && !activeHistoryError && <p className={bookEmpty}>Loading messages...</p>}
              {activeMessages && activeMessages.length === 0 && <p className={bookEmpty}>No messages yet. Say hello!</p>}

              <div className="mb-4 flex flex-1 flex-col gap-2 overflow-y-auto">
                {activeMessages?.map((message) => {
                  const mine = message.senderId === viewerId;
                  return (
                    <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] rounded-[12px] px-3 py-2 ${mine ? 'bg-qc-dusk text-white' : 'bg-[#f0f2f5] text-[#333]'}`}>
                        <p className="m-0 break-words whitespace-pre-wrap">{message.body}</p>
                        <p className={`m-0 mt-1 text-[0.75rem] ${mine ? 'text-white/80' : 'text-[#777]'}`}>
                          {formatTime(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={endOfThreadRef} />
              </div>

              <form onSubmit={handleSend} className="flex flex-col gap-2 border-t border-[#eee] pt-4">
                {activePartner?.profile && !canMessage && (
                  <p className={bookMeta}>This user isn't accepting messages from you right now.</p>
                )}
                {!connected && <p className={bookMeta}>Connecting to messaging...</p>}
                {sendError && <p className={`${bookError} m-0`} role="alert">{sendError}</p>}
                <div className="flex gap-2">
                  <textarea
                    aria-label="Message"
                    className="min-h-[60px] flex-1 rounded-[8px] border border-[#ddd] p-2"
                    value={draft}
                    maxLength={MAX_MESSAGE_LENGTH}
                    onChange={(event) => {
                      setDraft(event.target.value);
                      setSendError('');
                    }}
                    disabled={!canSend}
                    placeholder="Write a message..."
                  />
                  <button type="submit" className={btnPrimary} disabled={!canSend || !draft.trim()}>
                    {sending ? 'Sending...' : 'Send'}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
