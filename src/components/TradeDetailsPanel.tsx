import { useEffect, useState } from 'react';
import { useTradeChat } from '../hooks/useTradeChat';
import { bookService } from '../services/bookService';
import type { ListingSummary } from '../types/book';
import type { Trade, TradeItem } from '../types/trade';
import type { TradeStage } from '../utils/trade';
import { getApiErrorMessage, getPartnerName, hasConfirmed, hasPartnerConfirmed } from '../utils/trade';
import { TradePartnerListings } from './TradePartnerListings';

const smallButton =
  'cursor-pointer rounded-[6px] border-0 px-3 py-[0.35rem] text-[0.8rem] font-semibold [font-family:inherit] disabled:cursor-not-allowed disabled:opacity-60';
const primarySmall = `${smallButton} bg-qc-dusk text-white`;
const secondarySmall = `${smallButton} border border-solid border-[#d0d0d0] bg-white text-[#555]`;
const noteText = 'm-0 mt-2 text-[0.8rem] text-[#555]';

// The stage each trade status is waiting on both parties to sign off.
const STAGE_FOR_STATUS: Partial<Record<Trade['status'], TradeStage>> = {
  Requested: 'Accepted',
  Accepted: 'Exchanged',
  Exchanged: 'ReadyToReturn',
  ReturnInProgress: 'Completed',
};

const STATUS_HINT: Partial<Record<Trade['status'], string>> = {
  Accepted: 'Both accepted. Meet up and hand over the books, then each confirm the exchange.',
  Exchanged: "When you've both finished reading, confirm you're ready to return the books.",
  ReturnInProgress: 'Hand the books back, then each confirm they are returned.',
  Complete: 'All done. Your books are back with you.',
};

// Lets the requester add more of their own available listings to a pending request.
const OfferPicker = ({ trade, onAdd }: { trade: Trade; onAdd: (listingId: number) => Promise<void> }) => {
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [selected, setSelected] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    bookService
      .getMyListings()
      .then((mine) => {
        if (!cancelled) setListings(mine);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load your listings.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const options = listings.filter(
    (l) => l.status === 'Available' && !trade.items.some((i) => i.listingId === l.id),
  );
  const listingId = selected || (options[0] ? String(options[0].id) : '');

  const handleAdd = async () => {
    if (!listingId) return;
    setAdding(true);
    setError('');
    try {
      await onAdd(Number(listingId));
      setSelected('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not add that book.'));
    } finally {
      setAdding(false);
    }
  };

  if (options.length === 0) {
    return <p className="m-0 mt-2 text-[0.8rem] text-[#777]">{error || 'You have no other available listings to offer.'}</p>;
  }

  return (
    <div className="mt-2">
      <div className="flex gap-2">
        <select
          aria-label="Book to offer"
          value={listingId}
          onChange={(e) => setSelected(e.target.value)}
          className="min-w-0 flex-1 rounded-[6px] border border-solid border-[#d0d0d0] px-2 py-1 text-[0.8rem] [font-family:inherit]"
        >
          {options.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
        <button type="button" className={primarySmall} onClick={() => void handleAdd()} disabled={adding}>
          {adding ? 'Adding...' : 'Offer'}
        </button>
      </div>
      <p className="m-0 mt-1 text-[0.75rem] text-[#777]">Changing the books clears both acceptances.</p>
      {error && <p className="m-0 mt-1 text-[0.8rem] text-[#b42318]" role="alert">{error}</p>}
    </div>
  );
};

// Asks, for every book the caller is giving away, whether they still own a copy afterwards.
const ExchangeForm = ({
  tradeId,
  given,
  disabled,
  onSubmit,
}: {
  tradeId: number;
  given: TradeItem[];
  disabled: boolean;
  onSubmit: (copies: { listingId: number; stillOwnsCopy: boolean }[]) => void;
}) => {
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const complete = given.every((item) => item.listingId in answers);

  return (
    <div className="mt-2">
      {given.length > 0 ? (
        <>
          <p className="m-0 mb-1 text-[0.8rem] font-semibold text-[#444]">
            Do you still own a copy of each book you're giving away?
          </p>
          <ul className="m-0 list-none space-y-2 p-0">
            {given.map((item) => (
              <li key={item.listingId} className="text-[0.8rem]">
                <span className="[overflow-wrap:anywhere] text-[#333]">{item.title}</span>
                <div className="mt-[0.1rem] flex gap-3">
                  {[true, false].map((value) => (
                    <label key={String(value)} className="flex cursor-pointer items-center gap-1 text-[#555]">
                      <input
                        type="radio"
                        name={`copy-${tradeId}-${item.listingId}`}
                        checked={answers[item.listingId] === value}
                        onChange={() => setAnswers((prev) => ({ ...prev, [item.listingId]: value }))}
                      />
                      {value ? 'Yes' : 'No'}
                    </label>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <p className="m-0 mt-1 text-[0.75rem] text-[#777]">
            Answering No marks the book as a copy you no longer own in your library.
          </p>
        </>
      ) : (
        <p className="m-0 text-[0.8rem] text-[#555]">You aren't giving away any books in this trade.</p>
      )}
      <button
        type="button"
        className={`${primarySmall} mt-2`}
        disabled={disabled || !complete}
        onClick={() =>
          onSubmit(given.map((item) => ({ listingId: item.listingId, stillOwnsCopy: answers[item.listingId] })))
        }
      >
        Confirm exchange
      </button>
    </div>
  );
};

interface TradeDetailsPanelProps {
  trade: Trade;
  myId: string;
}

export const TradeDetailsPanel = ({ trade, myId }: TradeDetailsPanelProps) => {
  const chat = useTradeChat();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [showPartnerListings, setShowPartnerListings] = useState(false);
  const partner = getPartnerName(trade, myId);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setActionError('');
    try {
      await action();
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'That did not work. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const stage = STAGE_FOR_STATUS[trade.status];
  const iConfirmed = stage ? hasConfirmed(trade, myId, stage) : false;
  const partnerConfirmed = stage ? hasPartnerConfirmed(trade, myId, stage) : false;
  const given = trade.items.filter((item) => item.ownerId === myId);

  // Once a trade ends, the owner of each leftover listing chooses whether to keep it listed.
  const pendingDecisions = trade.items.filter(
    (item) =>
      item.ownerId === myId &&
      (trade.status === 'Complete'
        ? item.listingStatus === 'Complete'
        : (trade.status === 'Declined' || trade.status === 'Cancelled') &&
          item.createdOnTheFly &&
          item.listingStatus === 'Private'),
  );

  return (
    <div className="mt-2 max-h-[220px] overflow-y-auto">
      <ul className="m-0 list-none space-y-1 p-0">
        {trade.items.map((item) => (
          <li key={item.listingId} className="flex items-baseline gap-2">
            <span className="shrink-0 rounded-full bg-[#f0f2ff] px-2 py-[0.05rem] text-[0.7rem] font-semibold text-qc-accent">
              {item.ownerId === myId ? 'Yours' : `${partner}'s`}
            </span>
            <span className="min-w-0 [overflow-wrap:anywhere] text-[#333]">{item.title}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setShowPartnerListings((open) => !open)}
        aria-expanded={showPartnerListings}
        className="mt-2 cursor-pointer border-0 bg-transparent p-0 text-[0.8rem] font-semibold text-qc-accent [font-family:inherit]"
      >
        {showPartnerListings ? '▾' : '▸'} {partner}'s listings
      </button>
      {showPartnerListings && (
        <TradePartnerListings
          tradeId={trade.id}
          partnerName={partner}
          tradeListingIds={trade.items.map((item) => item.listingId)}
          refreshKey={trade.updatedAt}
        />
      )}

      {STATUS_HINT[trade.status] && <p className={noteText}>{STATUS_HINT[trade.status]}</p>}
      {stage && (
        <p className={noteText}>
          You: {iConfirmed ? '✓ done' : 'waiting'} · {partner}: {partnerConfirmed ? '✓ done' : 'waiting'}
        </p>
      )}
      {trade.closedReason && <p className="m-0 mt-2 text-[0.8rem] text-[#b42318]">{trade.closedReason}</p>}

      {trade.status === 'Requested' && trade.requesterId === myId && (
        <OfferPicker trade={trade} onAdd={(listingId) => chat.addOfferedBooks(trade.id, [listingId])} />
      )}

      {trade.status === 'Accepted' && !iConfirmed && (
        <ExchangeForm
          tradeId={trade.id}
          given={given}
          disabled={busy}
          onSubmit={(copies) => void run(() => chat.markExchanged(trade.id, copies))}
        />
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        {trade.status === 'Requested' && !iConfirmed && (
          <button type="button" className={primarySmall} disabled={busy} onClick={() => void run(() => chat.acceptTrade(trade.id))}>
            Accept
          </button>
        )}
        {trade.status === 'Requested' && trade.ownerId === myId && (
          <button type="button" className={secondarySmall} disabled={busy} onClick={() => void run(() => chat.declineTrade(trade.id))}>
            Decline
          </button>
        )}
        {trade.status === 'Exchanged' && !iConfirmed && (
          <button type="button" className={primarySmall} disabled={busy} onClick={() => void run(() => chat.markReadyToReturn(trade.id))}>
            Ready to return
          </button>
        )}
        {trade.status === 'ReturnInProgress' && !iConfirmed && (
          <button type="button" className={primarySmall} disabled={busy} onClick={() => void run(() => chat.markComplete(trade.id))}>
            Books returned
          </button>
        )}
        {(trade.status === 'Requested' || trade.status === 'Accepted') && (
          <button
            type="button"
            className={secondarySmall}
            disabled={busy}
            onClick={() => {
              if (window.confirm('Cancel this trade?')) void run(() => chat.cancelTrade(trade.id));
            }}
          >
            Cancel trade
          </button>
        )}
      </div>

      {pendingDecisions.length > 0 && (
        <div className="mt-3 rounded-[8px] bg-[#f0f2ff] p-2">
          <p className="m-0 mb-1 text-[0.8rem] font-semibold text-[#444]">
            {trade.status === 'Complete' ? 'Your books are back. List them again?' : 'Keep these books listed?'}
          </p>
          <ul className="m-0 list-none space-y-2 p-0">
            {pendingDecisions.map((item) => (
              <li key={item.listingId} className="text-[0.8rem]">
                <span className="[overflow-wrap:anywhere] text-[#333]">{item.title}</span>
                <div className="mt-1 flex gap-2">
                  <button
                    type="button"
                    className={primarySmall}
                    disabled={busy}
                    onClick={() => void run(() => chat.decideOnListing(trade.id, item.listingId, true))}
                  >
                    Keep listed
                  </button>
                  <button
                    type="button"
                    className={secondarySmall}
                    disabled={busy}
                    onClick={() => void run(() => chat.decideOnListing(trade.id, item.listingId, false))}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {actionError && <p className="m-0 mt-2 text-[0.8rem] text-[#b42318]" role="alert">{actionError}</p>}
    </div>
  );
};
