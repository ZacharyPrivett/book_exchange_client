import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTradeChat } from '../hooks/useTradeChat';
import { getTradeHeading, getTradeStatusLabel } from '../utils/trade';
import { TradeChatWindow } from './TradeChatWindow';

// Messenger-style dock pinned to the bottom-right: open chat windows plus a launcher listing all trades.
export const TradeChatDock = () => {
  const { isAuthenticated } = useAuth();
  const chat = useTradeChat();
  const [listOpen, setListOpen] = useState(false);
  const launcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!listOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !launcherRef.current?.contains(event.target)) {
        setListOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setListOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [listOpen]);

  if (!isAuthenticated) return null;

  return (
    <div className="pointer-events-none fixed right-4 bottom-0 z-[90] flex items-end gap-3 max-sm:right-2">
      {chat.windows.map((w, index) => (
        <TradeChatWindow
          key={w.tradeId}
          tradeId={w.tradeId}
          minimized={w.minimized}
          className={index < chat.windows.length - 1 ? 'max-sm:hidden' : ''}
        />
      ))}

      <div ref={launcherRef} className="pointer-events-auto relative mb-4">
        {listOpen && (
          <div className="absolute right-0 bottom-full mb-2 w-[min(18rem,calc(100vw-1rem))] overflow-hidden rounded-[12px] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.25)]">
            <h2 className="m-0 border-0 border-b border-solid border-[#eee] px-4 py-3 text-[1rem] text-[#333]">Trades</h2>
            {chat.trades.length === 0 ? (
              <p className="m-0 px-4 py-5 text-center text-[0.85rem] text-[#777]">
                No trades yet. Open a listing and choose Request trade.
              </p>
            ) : (
              <ul className="m-0 max-h-[320px] list-none overflow-y-auto p-1">
                {chat.trades.map((trade) => {
                  const heading = getTradeHeading(trade, chat.partnerNames[trade.id]);
                  const unread = chat.unread[trade.id] ?? 0;
                  return (
                    <li key={trade.id}>
                      <button
                        type="button"
                        onClick={() => {
                          chat.openTrade(trade.id);
                          setListOpen(false);
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-[8px] border-0 bg-transparent px-3 py-2 text-left [font-family:inherit] hover:bg-[#f4f3ec]"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.9rem] font-semibold text-[#333]">{heading.title}</span>
                          <span className="block truncate text-[0.75rem] text-[#777]">
                            {heading.subtitle} · {getTradeStatusLabel(trade.status)}
                          </span>
                        </span>
                        {unread > 0 && (
                          <span className="rounded-full bg-qc-accent px-[0.5rem] py-[0.05rem] text-[0.7rem] font-bold text-white">
                            {unread}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={() => setListOpen((open) => !open)}
          aria-expanded={listOpen}
          aria-label={chat.totalUnread > 0 ? `Trades, ${chat.totalUnread} unread` : 'Trades'}
          className="relative flex size-14 cursor-pointer items-center justify-center rounded-full border-0 bg-qc-dusk text-[1.5rem] shadow-[0_4px_12px_rgba(0,0,0,0.3)] [transition:translate_0.2s] hover:-translate-y-[2px]"
        >
          <span aria-hidden="true">💬</span>
          {chat.totalUnread > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-qc-accent px-[0.35rem] py-[0.05rem] text-center text-[0.7rem] font-bold text-white">
              {chat.totalUnread}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
