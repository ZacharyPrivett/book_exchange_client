import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { DockTab } from '../contexts/chatDockContext';
import { useChatDock } from '../hooks/useChatDock';
import { useMessageChat } from '../hooks/useMessageChat';
import { useTradeChat } from '../hooks/useTradeChat';
import { getTradeHeading, getTradeStatusLabel } from '../utils/trade';
import { MessageChatWindow } from './MessageChatWindow';
import { TradeChatWindow } from './TradeChatWindow';

const rowButton =
  'flex w-full cursor-pointer items-center gap-2 rounded-[8px] border-0 bg-transparent px-3 py-2 text-left [font-family:inherit] hover:bg-[#f4f3ec]';
const unreadBadge = 'rounded-full bg-qc-accent px-[0.5rem] py-[0.05rem] text-[0.7rem] font-bold text-white';
const emptyText = 'm-0 px-4 py-5 text-center text-[0.85rem] text-[#777]';

const TabButton = ({
  tab,
  active,
  count,
  onSelect,
  children,
}: {
  tab: DockTab;
  active: boolean;
  count: number;
  onSelect: (tab: DockTab) => void;
  children: string;
}) => (
  <button
    type="button"
    role="tab"
    id={`chat-tab-${tab}`}
    aria-selected={active}
    aria-controls="chat-tabpanel"
    onClick={() => onSelect(tab)}
    className={`flex flex-1 cursor-pointer items-center justify-center gap-2 border-0 border-b-2 border-solid bg-transparent px-3 py-3 text-[0.95rem] font-semibold [font-family:inherit] ${
      active ? 'border-b-qc-accent text-qc-accent' : 'border-b-transparent text-[#555] hover:text-[#333]'
    }`}
  >
    {children}
    {count > 0 && <span className={unreadBadge}>{count}</span>}
  </button>
);

// Messenger-style dock pinned to the bottom-right: open chat windows plus a launcher with Messages and Trades tabs.
export const ChatDock = () => {
  const { isAuthenticated } = useAuth();
  const dock = useChatDock();
  const tradeChat = useTradeChat();
  const messageChat = useMessageChat();
  const launcherRef = useRef<HTMLDivElement>(null);
  const { launcherOpen, closeLauncher } = dock;

  useEffect(() => {
    if (!launcherOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !launcherRef.current?.contains(event.target)) {
        closeLauncher();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLauncher();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [launcherOpen, closeLauncher]);

  if (!isAuthenticated) return null;

  const totalUnread = tradeChat.totalUnread + messageChat.totalUnread;

  return (
    <div className="pointer-events-none fixed right-4 bottom-0 z-[90] flex items-end gap-3 max-sm:right-2">
      {dock.windows.map((w, index) => {
        const className = index < dock.windows.length - 1 ? 'max-sm:hidden' : '';
        return w.kind === 'trade' ? (
          <TradeChatWindow key={`trade-${w.tradeId}`} tradeId={w.tradeId} minimized={w.minimized} className={className} />
        ) : (
          <MessageChatWindow key={`dm-${w.userId}`} otherUserId={w.userId} minimized={w.minimized} className={className} />
        );
      })}

      <div ref={launcherRef} className="pointer-events-auto relative mb-4">
        {launcherOpen && (
          <div className="absolute right-0 bottom-full mb-2 w-[min(20rem,calc(100vw-1rem))] overflow-hidden rounded-[12px] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.25)]">
            <div role="tablist" aria-label="Chats" className="flex border-0 border-b border-solid border-[#eee]">
              <TabButton tab="messages" active={dock.tab === 'messages'} count={messageChat.totalUnread} onSelect={dock.setTab}>
                Messages
              </TabButton>
              <TabButton tab="trades" active={dock.tab === 'trades'} count={tradeChat.totalUnread} onSelect={dock.setTab}>
                Trades
              </TabButton>
            </div>

            <div id="chat-tabpanel" role="tabpanel" aria-labelledby={`chat-tab-${dock.tab}`}>
              {dock.tab === 'messages' ? (
                <>
                  {messageChat.conversationsError && (
                    <p className="m-0 px-4 py-5 text-center text-[0.85rem] text-[#b42318]">{messageChat.conversationsError}</p>
                  )}
                  {!messageChat.conversationsError && messageChat.conversations.length === 0 && (
                    <p className={emptyText}>No conversations yet. Message a friend from their profile.</p>
                  )}
                  {messageChat.conversations.length > 0 && (
                    <ul className="m-0 max-h-[320px] list-none overflow-y-auto p-1">
                      {messageChat.conversations.map((conversation) => (
                        <li key={conversation.otherUserId}>
                          <button
                            type="button"
                            onClick={() => {
                              messageChat.openConversation(conversation.otherUserId);
                              closeLauncher();
                            }}
                            className={rowButton}
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[0.9rem] font-semibold text-[#333]">
                                {conversation.displayName}
                              </span>
                              <span className="block truncate text-[0.75rem] text-[#777]">{conversation.lastMessage}</span>
                            </span>
                            {conversation.unreadCount > 0 && <span className={unreadBadge}>{conversation.unreadCount}</span>}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <>
                  {tradeChat.trades.length === 0 ? (
                    <p className={emptyText}>No trades yet. Open a listing and choose Request trade.</p>
                  ) : (
                    <ul className="m-0 max-h-[320px] list-none overflow-y-auto p-1">
                      {tradeChat.trades.map((trade) => {
                        const heading = getTradeHeading(trade, tradeChat.partnerNames[trade.id]);
                        const unread = tradeChat.unread[trade.id] ?? 0;
                        return (
                          <li key={trade.id}>
                            <button
                              type="button"
                              onClick={() => {
                                tradeChat.openTrade(trade.id);
                                closeLauncher();
                              }}
                              className={rowButton}
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[0.9rem] font-semibold text-[#333]">{heading.title}</span>
                                <span className="block truncate text-[0.75rem] text-[#777]">
                                  {heading.subtitle} · {getTradeStatusLabel(trade.status)}
                                </span>
                              </span>
                              {unread > 0 && <span className={unreadBadge}>{unread}</span>}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <Link
                    to="/trades"
                    onClick={closeLauncher}
                    className="block border-0 border-t border-solid border-[#eee] px-4 py-3 text-center text-[0.85rem] font-semibold text-qc-navy no-underline hover:bg-[#f4f3ec]"
                  >
                    View all trades
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={dock.toggleLauncher}
          aria-expanded={launcherOpen}
          aria-label={totalUnread > 0 ? `Messages and trades, ${totalUnread} unread` : 'Messages and trades'}
          className="relative flex size-14 cursor-pointer items-center justify-center rounded-full border-0 bg-qc-dusk text-[1.5rem] shadow-[0_4px_12px_rgba(0,0,0,0.3)] [transition:translate_0.2s] hover:-translate-y-[2px]"
        >
          <span aria-hidden="true">💬</span>
          {totalUnread > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-qc-accent px-[0.35rem] py-[0.05rem] text-center text-[0.7rem] font-bold text-white">
              {totalUnread}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
