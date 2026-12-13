import { useState } from 'react';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { TradeActions } from '../components/TradeActions';
import { TradeBooks, TradeStepper } from '../components/TradeOverview';
import { useAuth } from '../contexts/AuthContext';
import { useTradeChat } from '../hooks/useTradeChat';
import type { Trade } from '../types/trade';
import { bookEmpty, bookError, bookMeta, btnSecondary, bookStackList } from '../styles/bookClasses';
import {
  TRADE_STATUS_CHIP,
  getNextStep,
  getTradeStatusLabel,
  isActiveTrade,
  needsMyAction,
  parseUtc,
} from '../utils/trade';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';

const formatDate = (value: string): string => parseUtc(value).toLocaleDateString([], { dateStyle: 'medium' });

const TradeCard = ({ trade, myId }: { trade: Trade; myId: string }) => {
  const chat = useTradeChat();
  const partnerName = chat.partnerNames[trade.id];
  const unread = chat.unread[trade.id] ?? 0;
  const yourTurn = needsMyAction(trade, myId);

  return (
    <li className="rounded-[12px] border border-solid border-[#eee] p-4 max-md:p-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="m-0 text-[1.2rem] text-[#333]">{partnerName}</h3>
        <span className={`rounded-full px-2 py-[0.1rem] text-[0.7rem] font-bold uppercase ${TRADE_STATUS_CHIP[trade.status]}`}>
          {getTradeStatusLabel(trade.status)}
        </span>
        {yourTurn && (
          <span className="rounded-full bg-qc-gold px-2 py-[0.1rem] text-[0.7rem] font-bold text-qc-navy uppercase">
            Your turn
          </span>
        )}
        <span className={`${bookMeta} m-0 ml-auto`}>Started {formatDate(trade.createdAt)}</span>
      </div>

      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-6 gap-y-4 max-md:grid-cols-1">
        <TradeBooks trade={trade} myId={myId} />
        <TradeStepper trade={trade} />
      </div>

      <p
        className={`mt-4 mb-0 rounded-[8px] border-0 border-l-4 border-solid px-3 py-2 text-[0.9rem] ${
          yourTurn
            ? 'border-l-qc-gold bg-[#fff7e6] font-semibold text-[#5c4300]'
            : 'border-l-[#ddd] bg-[#fafafa] text-[#555]'
        }`}
      >
        {getNextStep(trade, myId).message}
      </p>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <TradeActions trade={trade} myId={myId} />
        </div>
        <button type="button" className={btnSecondary} onClick={() => chat.openTrade(trade.id)}>
          Open chat{unread > 0 ? ` (${unread} new)` : ''}
        </button>
      </div>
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
                <TradeCard key={trade.id} trade={trade} myId={myId} />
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
                  <TradeCard key={trade.id} trade={trade} myId={myId} />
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
