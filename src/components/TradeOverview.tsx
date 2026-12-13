import type { ReactNode } from 'react';
import type { Trade, TradeItem } from '../types/trade';
import type { TradeStage } from '../utils/trade';
import {
  TRADE_STEPS,
  getPartnerName,
  getPendingStepIndex,
  hasConfirmed,
  hasPartnerConfirmed,
} from '../utils/trade';

// Progress bar for an open trade: finished steps are green, the step it is waiting on is gold.
export const TradeStepper = ({ trade }: { trade: Trade }) => {
  const pending = getPendingStepIndex(trade.status);
  if (pending === null) return null;

  return (
    <ol aria-label="Trade progress" className="m-0 flex list-none items-start p-0">
      {TRADE_STEPS.map((label, index) => {
        const done = index < pending;
        const current = index === pending;
        return (
          <li
            key={label}
            aria-current={current ? 'step' : undefined}
            className={`relative flex-1 text-center text-[0.65rem] font-bold ${
              done ? 'text-[#2f7d4a]' : current ? 'text-qc-indigo' : 'text-[#999]'
            }`}
          >
            {index > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-[7px] -left-1/2 h-[3px] w-full ${index <= pending ? 'bg-[#2f7d4a]' : 'bg-[#ddd]'}`}
              />
            )}
            <span
              aria-hidden="true"
              className={`relative z-[1] mx-auto mb-[3px] block size-4 rounded-full border-[3px] border-solid border-white ${
                done
                  ? 'bg-[#2f7d4a] shadow-[0_0_0_1px_#2f7d4a]'
                  : current
                    ? 'bg-qc-gold shadow-[0_0_0_1px_var(--qc-gold)]'
                    : 'bg-[#ddd] shadow-[0_0_0_1px_#ddd]'
              }`}
            />
            {label}
          </li>
        );
      })}
    </ol>
  );
};

const MiniCover = ({ item }: { item: TradeItem }) => (
  <div className="flex w-[4.5rem] flex-col items-center gap-1 text-center">
    <div className="flex h-[5.25rem] w-[3.5rem] items-center justify-center overflow-hidden rounded-[5px] bg-gradient-to-br from-[#c9b8f0] to-[#5b3d99] text-[1.2rem] shadow-[0_2px_6px_rgba(0,0,0,0.2)]">
      {item.coverImageUrl ? (
        <img src={item.coverImageUrl} alt="" className="block h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">📖</span>
      )}
    </div>
    <span className="line-clamp-2 text-[0.75rem] leading-[1.15] text-[#333] [overflow-wrap:anywhere]">{item.title}</span>
  </div>
);

const BookColumn = ({ label, items }: { label: string; items: TradeItem[] }) => (
  <div className="min-w-0">
    <p className="m-0 mb-1 text-center text-[0.65rem] font-bold tracking-[0.6px] text-[#888] uppercase">{label}</p>
    {items.length === 0 ? (
      <p className="m-0 w-[4.5rem] text-center text-[0.75rem] text-[#999]">Nothing</p>
    ) : (
      <div className="flex flex-wrap justify-center gap-2">
        {items.map((item) => (
          <MiniCover key={item.listingId} item={item} />
        ))}
      </div>
    )}
  </div>
);

// "You get ⇄ You give", with covers.
export const TradeBooks = ({ trade, myId }: { trade: Trade; myId: string }) => (
  <div className="flex items-center justify-center gap-3">
    <BookColumn label="You get" items={trade.items.filter((item) => item.ownerId !== myId)} />
    <span aria-hidden="true" className="text-[1.3rem] text-[#aaa]">⇄</span>
    <BookColumn label="You give" items={trade.items.filter((item) => item.ownerId === myId)} />
  </div>
);

const CHECKLIST: { label: string; stage: TradeStage | null }[] = [
  { label: 'Request sent', stage: null },
  { label: 'Accepted by both', stage: 'Accepted' },
  { label: 'Books handed over', stage: 'Exchanged' },
  { label: 'Ready to return', stage: 'ReadyToReturn' },
  { label: 'Books returned', stage: 'Completed' },
];

const tick = <span className="font-bold text-[#2f7d4a]">✓</span>;

// Index of the checklist row each open status is waiting on.
const CURRENT_ROW: Partial<Record<Trade['status'], number>> = {
  Requested: 1,
  Accepted: 2,
  Exchanged: 3,
  ReturnInProgress: 4,
  Complete: CHECKLIST.length,
};

// Who has signed off each stage, so it's clear what the trade is waiting on.
export const TradeChecklist = ({ trade, myId }: { trade: Trade; myId: string }) => {
  const partner = getPartnerName(trade, myId);
  const mark = (done: boolean): ReactNode => (done ? '✓' : 'waiting');
  const current = CURRENT_ROW[trade.status] ?? 1;
  const closed = trade.status === 'Declined' || trade.status === 'Cancelled';

  return (
    <ul className="m-0 list-none p-0 text-[0.85rem]">
      {CHECKLIST.map(({ label, stage }, index) => {
        let value: ReactNode = <span className="text-[#aaa]">—</span>;
        if (index === 0 || (!closed && index < current)) {
          value = tick;
        } else if (!closed && index === current && stage !== null) {
          value = (
            <span className="font-bold text-[#b7791f]">
              You: {mark(hasConfirmed(trade, myId, stage))} · {partner}: {mark(hasPartnerConfirmed(trade, myId, stage))}
            </span>
          );
        }
        return (
          <li
            key={label}
            className="flex items-baseline justify-between gap-3 border-0 border-t border-solid border-[#f0f0f0] py-[0.4rem] first:border-t-0"
          >
            <span className="text-[#444]">{label}</span>
            <span className="text-right">{value}</span>
          </li>
        );
      })}
    </ul>
  );
};
