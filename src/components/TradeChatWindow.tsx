import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTradeChat } from '../hooks/useTradeChat';
import type { TradeStatus } from '../types/trade';
import { formatMessageTime, getTradeHeading, getTradeStatusLabel } from '../utils/trade';
import { TradeDetailsPanel } from './TradeDetailsPanel';

const STATUS_CHIP: Record<TradeStatus, string> = {
  Requested: 'bg-[#fff3cd] text-[#8a6d00]',
  Accepted: 'bg-[#d9f2e0] text-[#1f6b3a]',
  Exchanged: 'bg-[#e4e0f7] text-[#4b3a9a]',
  ReturnInProgress: 'bg-[#e4e0f7] text-[#4b3a9a]',
  Complete: 'bg-[#e0e0e0] text-[#444]',
  Declined: 'bg-[#fde2e0] text-[#b42318]',
  Cancelled: 'bg-[#fde2e0] text-[#b42318]',
};

const primarySmall =
  'cursor-pointer rounded-[6px] border-0 bg-qc-dusk px-3 py-[0.35rem] text-[0.8rem] font-semibold text-white [font-family:inherit] disabled:cursor-not-allowed disabled:opacity-60';
const headerIconButton =
  'flex size-7 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[1.1rem] leading-none text-white hover:bg-[rgba(255,255,255,0.2)]';

interface TradeChatWindowProps {
  tradeId: number;
  minimized: boolean;
  className?: string;
}

export const TradeChatWindow = ({ tradeId, minimized, className = '' }: TradeChatWindowProps) => {
  const { user } = useAuth();
  const chat = useTradeChat();
  const trade = chat.trades.find((t) => t.id === tradeId);
  const myId = user?.userId ?? '';
  const list = chat.messages[tradeId];
  const messageCount = list?.length ?? 0;
  const unread = chat.unread[tradeId] ?? 0;
  const partnerName = chat.partnerNames[tradeId];

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [showDetails, setShowDetails] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messageCount, minimized, showDetails]);

  const heading = trade ? getTradeHeading(trade, partnerName) : { title: 'Loading trade...', subtitle: '' };

  const handleSend = async (event: FormEvent) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setSendError('');
    try {
      await chat.sendMessage(tradeId, body);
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
    <section className={shell} aria-label={`Trade chat: ${heading.title}`}>
      <header className="flex shrink-0 items-center gap-1 bg-qc-dusk py-1 pr-1 pl-3 text-white">
        <button
          type="button"
          onClick={() => chat.toggleMinimize(tradeId)}
          aria-expanded={!minimized}
          className="flex min-w-0 flex-1 cursor-pointer flex-col items-start border-0 bg-transparent px-0 py-1 text-left text-white [font-family:inherit]"
        >
          <span className="max-w-full truncate text-[0.95rem] font-semibold">
            {heading.title}
            {minimized && unread > 0 && (
              <span className="ml-2 rounded-full bg-qc-accent px-[0.45rem] py-[0.05rem] text-[0.7rem]">{unread}</span>
            )}
          </span>
          {heading.subtitle && (
            <span className="max-w-full truncate text-[0.72rem] opacity-80">{heading.subtitle}</span>
          )}
        </button>
        <button
          type="button"
          className={headerIconButton}
          onClick={() => chat.toggleMinimize(tradeId)}
          aria-label={minimized ? 'Expand chat' : 'Minimize chat'}
        >
          {minimized ? '▴' : '–'}
        </button>
        <button type="button" className={headerIconButton} onClick={() => chat.closeTrade(tradeId)} aria-label="Close chat">
          ×
        </button>
      </header>

      {!minimized && trade && (
        <>
          <div className="shrink-0 border-0 border-b border-solid border-[#eee] bg-[#fafafa] px-3 py-2 text-[0.85rem]">
            <button
              type="button"
              onClick={() => setShowDetails((open) => !open)}
              aria-expanded={showDetails}
              className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent p-0 text-[0.85rem] font-semibold text-[#444] [font-family:inherit]"
            >
              <span className="flex items-center gap-2">
                <span className={`rounded-full px-2 py-[0.1rem] text-[0.7rem] font-bold uppercase ${STATUS_CHIP[trade.status]}`}>
                  {getTradeStatusLabel(trade.status)}
                </span>
                Trade details
              </span>
              <span aria-hidden="true">{showDetails ? '▴' : '▾'}</span>
            </button>

            {showDetails && <TradeDetailsPanel trade={trade} myId={myId} />}
          </div>

          <div ref={listRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 py-3" aria-live="polite">
            {messageCount === 0 && (
              <p className="m-auto text-center text-[0.85rem] text-[#777]">
                Say hello and work out which books to exchange.
              </p>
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
                  <span className="mt-[0.15rem] text-[0.65rem] text-[#999]">
                    {!mine && `${message.senderName} · `}
                    {formatMessageTime(message.sentAt)}
                  </span>
                </div>
              );
            })}
          </div>

          {trade.isReadOnly ? (
            <p className="m-0 shrink-0 border-0 border-t border-solid border-[#eee] bg-[#fafafa] px-3 py-3 text-center text-[0.8rem] text-[#777]">
              This trade is closed. The chat is read-only.
            </p>
          ) : (
            <form
              onSubmit={(e) => void handleSend(e)}
              className="shrink-0 border-0 border-t border-solid border-[#eee] p-2"
            >
              {chat.connectionStatus !== 'connected' && (
                <p className="m-0 mb-1 text-[0.75rem] text-[#8a6d00]" role="status">
                  {chat.connectionStatus === 'disconnected' ? 'Chat is offline.' : 'Connecting to chat...'}
                </p>
              )}
              {sendError && <p className="m-0 mb-1 text-[0.75rem] text-[#b42318]" role="alert">{sendError}</p>}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={2000}
                  placeholder="Type a message..."
                  aria-label="Message"
                  className="box-border min-w-0 flex-1 rounded-full border-2 border-solid border-[#e0e0e0] px-3 py-[0.4rem] text-[0.9rem] [font-family:inherit] focus:border-qc-accent focus:outline-none"
                />
                <button type="submit" className={primarySmall} disabled={sending || !draft.trim()}>
                  Send
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
};
