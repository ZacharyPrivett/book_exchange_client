import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useMessageChat } from '../hooks/useMessageChat';
import { formatMessageTime } from '../utils/trade';

const primarySmall =
  'cursor-pointer rounded-[6px] border-0 bg-qc-dusk px-3 py-[0.35rem] text-[0.8rem] font-semibold text-white [font-family:inherit] disabled:cursor-not-allowed disabled:opacity-60';
const headerIconButton =
  'flex size-7 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[1.1rem] leading-none text-white hover:bg-[rgba(255,255,255,0.2)]';

interface MessageChatWindowProps {
  otherUserId: string;
  minimized: boolean;
  className?: string;
}

export const MessageChatWindow = ({ otherUserId, minimized, className = '' }: MessageChatWindowProps) => {
  const { user } = useAuth();
  const chat = useMessageChat();
  const myId = user?.userId ?? '';
  const list = chat.threads[otherUserId];
  const messageCount = list?.length ?? 0;
  const unread = chat.unread[otherUserId] ?? 0;
  const partner = chat.partners[otherUserId];
  const title = partner?.displayName || (partner?.error ? 'Conversation' : 'Loading...');
  const canSend = partner?.canMessage === true && chat.connectionStatus === 'connected';

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messageCount, minimized]);

  const handleSend = async (event: FormEvent) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setSendError('');
    try {
      await chat.sendMessage(otherUserId, body);
      setDraft('');
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not send your message.');
    } finally {
      setSending(false);
    }
  };

  const shell = `pointer-events-auto flex w-[min(328px,calc(100vw-1rem))] flex-col overflow-hidden rounded-t-[12px] bg-white shadow-[0_0_14px_rgba(0,0,0,0.3)] ${
    minimized ? '' : 'h-[min(440px,calc(100vh-5rem))]'
  } ${className}`;

  return (
    <section className={shell} aria-label={`Conversation: ${title}`}>
      <header className="flex shrink-0 items-center gap-1 bg-qc-dusk py-1 pr-1 pl-3 text-white">
        <button
          type="button"
          onClick={() => chat.toggleMinimize(otherUserId)}
          aria-expanded={!minimized}
          className="flex min-w-0 flex-1 cursor-pointer flex-col items-start border-0 bg-transparent px-0 py-1 text-left text-white [font-family:inherit]"
        >
          <span className="max-w-full truncate text-[0.95rem] font-semibold">
            {title}
            {minimized && unread > 0 && (
              <span className="ml-2 rounded-full bg-qc-accent px-[0.45rem] py-[0.05rem] text-[0.7rem]">{unread}</span>
            )}
          </span>
        </button>
        <button
          type="button"
          className={headerIconButton}
          onClick={() => chat.toggleMinimize(otherUserId)}
          aria-label={minimized ? 'Expand chat' : 'Minimize chat'}
        >
          {minimized ? '▴' : '–'}
        </button>
        <button
          type="button"
          className={headerIconButton}
          onClick={() => chat.closeConversation(otherUserId)}
          aria-label="Close chat"
        >
          ×
        </button>
      </header>

      {!minimized && (
        <>
          <div className="shrink-0 border-0 border-b border-solid border-[#eee] bg-[#fafafa] px-3 py-2 text-[0.8rem]">
            <Link to={`/users/${otherUserId}`} className="font-semibold text-qc-navy">
              View profile
            </Link>
          </div>

          <div ref={listRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 py-3" aria-live="polite">
            {partner?.error && <p className="m-0 text-[0.85rem] text-[#b42318]">{partner.error}</p>}
            {chat.historyFailed[otherUserId] && (
              <p className="m-0 text-[0.85rem] text-[#b42318]">
                Could not load this conversation.{' '}
                <button
                  type="button"
                  onClick={() => chat.openConversation(otherUserId)}
                  className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-qc-navy underline [font-family:inherit]"
                >
                  Retry
                </button>
              </p>
            )}
            {!list && !chat.historyFailed[otherUserId] && (
              <p className="m-auto text-center text-[0.85rem] text-[#777]">Loading messages...</p>
            )}
            {list && messageCount === 0 && (
              <p className="m-auto text-center text-[0.85rem] text-[#777]">No messages yet. Say hello!</p>
            )}
            {list?.map((message) => {
              const mine = message.senderId === myId;
              return (
                <div key={message.id} className={`flex max-w-[85%] flex-col ${mine ? 'items-end self-end' : 'items-start self-start'}`}>
                  <p
                    className={`m-0 rounded-[16px] px-3 py-[0.45rem] text-[0.9rem] whitespace-pre-wrap [overflow-wrap:anywhere] ${
                      mine ? 'bg-qc-dusk text-white' : 'bg-[#f0f2ff] text-[#333]'
                    }`}
                  >
                    {message.body}
                  </p>
                  <span className="mt-[0.15rem] text-[0.65rem] text-[#999]">{formatMessageTime(message.createdAt)}</span>
                </div>
              );
            })}
          </div>

          <form onSubmit={(e) => void handleSend(e)} className="shrink-0 border-0 border-t border-solid border-[#eee] p-2">
            {partner?.canMessage === false && (
              <p className="m-0 mb-1 text-[0.75rem] text-[#777]">This user isn't accepting messages from you right now.</p>
            )}
            {chat.connectionStatus !== 'connected' && (
              <p className="m-0 mb-1 text-[0.75rem] text-[#8a6d00]" role="status">
                {chat.connectionStatus === 'disconnected' ? 'Messaging is offline.' : 'Connecting to messaging...'}
              </p>
            )}
            {sendError && <p className="m-0 mb-1 text-[0.75rem] text-[#b42318]" role="alert">{sendError}</p>}
            <div className="flex gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setSendError('');
                }}
                maxLength={2000}
                disabled={!canSend}
                placeholder="Type a message..."
                aria-label="Message"
                className="box-border min-w-0 flex-1 rounded-full border-2 border-solid border-[#e0e0e0] px-3 py-[0.4rem] text-[0.9rem] [font-family:inherit] focus:border-qc-accent focus:outline-none disabled:bg-[#f5f5f5]"
              />
              <button type="submit" className={primarySmall} disabled={!canSend || sending || !draft.trim()}>
                Send
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );
};
