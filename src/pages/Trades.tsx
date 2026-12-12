import { useState } from 'react';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useAuth } from '../contexts/AuthContext';
import { useTradeChat } from '../hooks/useTradeChat';
import type { Trade } from '../types/trade';
import { bookEmpty, bookError, bookMeta, btnPrimary, bookStackList } from '../styles/bookClasses';
import { TRADE_STATUS_CHIP, getTradeStatusLabel, isActiveTrade, parseUtc } from '../utils/trade';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';

const formatDate = (value: string): string => parseUtc(value).toLocaleDateString([], { dateStyle: 'medium' });

const TradeRow = ({ trade, myId }: { trade: Trade; myId: string }) => {
  const chat = useTradeChat();
  const iRequested = trade.requesterId === myId;
  const partnerName = chat.partnerNames[trade.id];
  const requestedTitles = trade.items.filter((item) => item.side === 'Requested').map((item) => item.title);
  const offeredTitles = trade.items.filter((item) => item.side === 'Offered').map((item) => item.title);
  const unread = chat.unread[trade.id] ?? 0;

  return (
    <li className="flex items-center gap-4 rounded-[10px] border border-solid border-[#eee] p-4 max-md:flex-col max-md:items-stretch">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="m-0 text-[1.1rem] text-[#333]">{partnerName}</h3>
          <span className={`rounded-full px-2 py-[0.1rem] text-[0.7rem] font-bold uppercase ${TRADE_STATUS_CHIP[trade.status]}`}>
            {getTradeStatusLabel(trade.status)}
          </span>
          {unread > 0 && (
            <span className="rounded-full bg-qc-accent px-2 py-[0.1rem] text-[0.7rem] font-bold text-white">
              {unread} new
            </span>
          )}
        </div>
        <p className={bookMeta}>
          {iRequested ? 'You requested' : 'Requested from you'}: {requestedTitles.join(', ') || 'a book'}
        </p>
        <p className={bookMeta}>
          {iRequested ? 'You offered' : 'They offered'}: {offeredTitles.join(', ') || 'no books yet'}
        </p>
        <p className={bookMeta}>Started {formatDate(trade.createdAt)}</p>
      </div>
      <button type="button" className={btnPrimary} onClick={() => chat.openTrade(trade.id)}>
        Open chat &amp; details
      </button>
    </li>
  );
};

export const Trades = () => {
  const { user } = useAuth();
  const chat = useTradeChat();
  const [showHistory, setShowHistory] = useState(false);
  const myId = user?.userId ?? '';

  const activeTrades = chat.trades.filter(isActiveTrade);
  const pastTrades = chat.trades.filter((trade) => !isActiveTrade(trade));
  const loading = chat.trades.length === 0 && chat.connectionStatus === 'connecting';
  const offline = chat.trades.length === 0 && chat.connectionStatus === 'disconnected';

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[900px] p-8 max-md:p-4">
        <section className={`${panel} mb-8`}>
          <div className="mb-6 flex items-start justify-between gap-4 max-md:flex-col">
            <div>
              <h1 className="m-0 mb-2 text-[2rem] text-[#333] max-md:text-[1.5rem]">Trades 🔄</h1>
              <p className="m-0 text-[1.1rem] text-[#666]">Your trades in progress.</p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-[0.95rem] font-semibold text-[#444]">
              <input
                type="checkbox"
                checked={showHistory}
                onChange={(event) => setShowHistory(event.target.checked)}
                className="size-4 accent-qc-accent"
              />
              Show history
            </label>
          </div>

          {loading && <p className={bookEmpty}>Loading trades...</p>}
          {offline && <p className={bookError}>Could not load your trades. Please try again later.</p>}
          {!loading && !offline && activeTrades.length === 0 && (
            <p className={bookEmpty}>No active trades. Find a book you like and choose Request trade.</p>
          )}
          {activeTrades.length > 0 && (
            <ul className={bookStackList}>
              {activeTrades.map((trade) => (
                <TradeRow key={trade.id} trade={trade} myId={myId} />
              ))}
            </ul>
          )}
        </section>

        {showHistory && (
          <section className={panel}>
            <h2 className="m-0 mb-4 text-[1.5rem] text-[#333]">History</h2>
            {pastTrades.length === 0 ? (
              <p className={bookEmpty}>No completed, declined, or cancelled trades yet.</p>
            ) : (
              <ul className={bookStackList}>
                {pastTrades.map((trade) => (
                  <TradeRow key={trade.id} trade={trade} myId={myId} />
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
