import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTradeChat } from '../hooks/useTradeChat';
import type { Trade } from '../types/trade';
import {
  TRADE_STATUS_CHIP,
  formatMessageTime,
  getNextStep,
  getSwapSummary,
  getTradeHeading,
  getTradeStatusLabel,
  needsMyAction,
} from '../utils/trade';
import { TradeActions, TradePrimaryAction } from './TradeActions';
import { TradeBooks, TradeChecklist, TradeStepper } from './TradeOverview';

const primarySmall =
  'cursor-pointer rounded-[6px] border-0 bg-qc-dusk px-3 py-[0.35rem] text-[0.8rem] font-semibold text-white [font-family:inherit] disabled:cursor-not-allowed disabled:opacity-60';
const headerIconButton =
  'flex size-7 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[1.1rem] leading-none text-white hover:bg-[rgba(255,255,255,0.2)]';
const tabBase =
  'flex flex-1 cursor-pointer items-center justify-center gap-1 border-0 border-b-[3px] border-solid bg-transparent px-2 py-[0.55rem] text-[0.9rem] font-semibold [font-family:inherit]';

type WindowTab = 'chat' | 'trade';

interface TradeChatWindowProps {
  tradeId: number;
  minimized: boolean;
  className?: string;
}

// Slim bar above the conversation: what the trade is waiting on, plus the one action the user can take.
const StatusBar = ({ trade, myId, onOpenTrade }: { trade: Trade; myId: string; onOpenTrade: () => void }) => {
  const { message, action } = getNextStep(trade, myId);
  return (
    <div
      className={`flex shrink-0 flex-col items-start gap-2 border-0 border-b border-solid px-3 py-2 text-[0.8rem] ${
        action ? 'border-b-[#f4d9a0] bg-[#fff7e6] text-[#5c4300]' : 'border-b-[#eee] bg-[#fafafa] text-[#555]'
      }`}
    >
      <p className="m-0">
        <span
          className={`mr-2 inline-block rounded-full px-2 py-[0.1rem] align-middle text-[0.65rem] font-bold uppercase ${TRADE_STATUS_CHIP[trade.status]}`}
        >
          {getTradeStatusLabel(trade.status)}
        </span>
        {message}
      </p>
      <div className="flex flex-wrap items-center gap-2 empty:hidden">
        <TradePrimaryAction trade={trade} myId={myId} onNeedDetails={onOpenTrade} />
      </div>
    </div>
  );
};

export const TradeChatWindow = ({ tradeId, minimized, className = '' }: TradeChatWindowProps) => {
  const { user } = useAuth();
  const chat = useTradeChat();
  const trade = chat.trades.find((t) => t.id === tradeId);
  const myId = user?.userId ?? '';
  const list = chat.messages[tradeId];
  const messageCount = list?.length ?? 0;
  const unread = chat.unread[tradeId] ?? 0;
  const partnerName = chat.partnerNames[tradeId];

  const [tab, setTab] = useState<WindowTab>('chat');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messageCount, minimized, tab]);

  const heading = trade ? getTradeHeading(trade, partnerName) : { title: 'Loading trade...', subtitle: '' };
  const subtitle = trade ? getSwapSummary(trade, myId) : heading.subtitle;
  const actionNeeded = trade ? needsMyAction(trade, myId) : false;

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
    minimized ? '' : 'h-[min(480px,calc(100vh-5rem))]'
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
            {minimized && (unread > 0 || actionNeeded) && (
              <span className="ml-2 rounded-full bg-qc-accent px-[0.45rem] py-[0.05rem] text-[0.7rem]">
                {unread > 0 ? unread : '!'}
              </span>
            )}
          </span>
          {subtitle && <span className="max-w-full truncate text-[0.72rem] opacity-80">{subtitle}</span>}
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
          <div role="tablist" aria-label="Trade chat" className="flex shrink-0 border-0 border-b-2 border-solid border-[#eee]">
            {(['chat', 'trade'] as const).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`trade-${tradeId}-tab-${id}`}
                aria-selected={tab === id}
                aria-controls={`trade-${tradeId}-panel-${id}`}
                onClick={() => setTab(id)}
                className={`${tabBase} -mb-[2px] ${
                  tab === id ? 'border-b-qc-accent text-qc-accent' : 'border-b-transparent text-[#777] hover:text-qc-accent'
                }`}
              >
                {id === 'chat' ? 'Chat' : 'Trade'}
                {id === 'trade' && actionNeeded && (
                  <span aria-label="Needs your action" className="ml-1 inline-block size-2 rounded-full bg-qc-gold" />
                )}
              </button>
            ))}
          </div>

          {tab === 'chat' ? (
            <div
              role="tabpanel"
              id={`trade-${tradeId}-panel-chat`}
              aria-labelledby={`trade-${tradeId}-tab-chat`}
              className="flex min-h-0 flex-1 flex-col"
            >
              <StatusBar trade={trade} myId={myId} onOpenTrade={() => setTab('trade')} />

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
            </div>
          ) : (
            <div
              role="tabpanel"
              id={`trade-${tradeId}-panel-trade`}
              aria-labelledby={`trade-${tradeId}-tab-trade`}
              className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-3"
            >
              <TradeBooks trade={trade} myId={myId} />
              <TradeStepper trade={trade} />
              <p className="m-0 text-center text-[0.85rem] font-semibold text-[#5c4300]">{getNextStep(trade, myId).message}</p>
              <TradeChecklist trade={trade} myId={myId} />
              <TradeActions trade={trade} myId={myId} />
            </div>
          )}
        </>
      )}
    </section>
  );
};
