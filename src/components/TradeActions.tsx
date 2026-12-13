import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTradeChat } from '../hooks/useTradeChat';
import { bookService } from '../services/bookService';
import { tradeService } from '../services/tradeService';
import type { ListingSummary } from '../types/book';
import type { Trade, TradeItem } from '../types/trade';
import { SAFETY_VERSION } from '../utils/legal';
import { getApiErrorMessage, getNextStep, getPartnerName, getPendingDecisions } from '../utils/trade';
import { LegalAcknowledgment } from './LegalAcknowledgment';
import { TradePartnerListings } from './TradePartnerListings';

const smallButton =
  'cursor-pointer rounded-[6px] border border-solid border-transparent px-3 py-[0.35rem] text-[0.8rem] font-semibold [font-family:inherit] disabled:cursor-not-allowed disabled:opacity-60';
const primarySmall = `${smallButton} bg-qc-dusk text-white`;
const secondarySmall = `${smallButton} !border-[#d0d0d0] bg-white text-[#555]`;

const useTradeRunner = () => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(getApiErrorMessage(err, 'That did not work. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, run };
};

const PRIMARY_LABEL = {
  accept: 'Accept',
  exchange: 'Confirm exchange',
  ready: 'Ready to return',
  complete: 'Books returned',
} as const;

interface TradePrimaryActionProps {
  trade: Trade;
  myId: string;
  /** Confirming an exchange needs extra answers, so it hands off to the trade details instead of acting directly. */
  onNeedDetails?: () => void;
}

// The one button the user can press right now, if any.
export const TradePrimaryAction = ({ trade, myId, onNeedDetails }: TradePrimaryActionProps) => {
  const chat = useTradeChat();
  const { busy, error, run } = useTradeRunner();
  const [safetyAcknowledged, setSafetyAcknowledged] = useState(false);
  const { action } = getNextStep(trade, myId);
  if (!action) return null;

  const needsSafetyAck = action === 'accept';

  const handleClick = () => {
    switch (action) {
      case 'accept':
        return void run(() => chat.acceptTrade(trade.id, SAFETY_VERSION));
      case 'ready':
        return void run(() => chat.markReadyToReturn(trade.id));
      case 'complete':
        return void run(() => chat.markComplete(trade.id));
      case 'exchange':
        return onNeedDetails?.();
    }
  };

  return (
    <>
      {needsSafetyAck && (
        <span className="text-[0.8rem]">
          <LegalAcknowledgment
            id={`safety-ack-${trade.id}`}
            checked={safetyAcknowledged}
            onChange={setSafetyAcknowledged}
            disabled={busy}
          >
            I'll meet in a public place and have read the <Link to="/terms#safety">safety guidelines</Link>.
          </LegalAcknowledgment>
        </span>
      )}
      <button
        type="button"
        className={primarySmall}
        disabled={busy || (needsSafetyAck && !safetyAcknowledged)}
        onClick={handleClick}
      >
        {PRIMARY_LABEL[action]}
        {action === 'exchange' && onNeedDetails ? ' →' : ''}
      </button>
      {error && <span className="text-[0.8rem] text-[#b42318]" role="alert">{error}</span>}
    </>
  );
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
    return <p className="m-0 text-[0.8rem] text-[#777]">{error || 'You have no other available listings to offer.'}</p>;
  }

  return (
    <div>
      <p className="m-0 mb-1 text-[0.8rem] font-semibold text-[#444]">Offer another book</p>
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
    <div className="rounded-[8px] border-0 border-l-4 border-solid border-l-qc-gold bg-[#fff7e6] p-3">
      {given.length > 0 ? (
        <>
          <p className="m-0 mb-2 text-[0.85rem] font-semibold text-[#5c4300]">
            Before you confirm: do you still own a copy of each book you're giving away?
          </p>
          <ul className="m-0 list-none space-y-2 p-0">
            {given.map((item) => (
              <li key={item.listingId} className="flex items-center justify-between gap-3 text-[0.85rem]">
                <span className="min-w-0 [overflow-wrap:anywhere] text-[#333]">{item.title}</span>
                <span className="flex shrink-0 gap-3">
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
                </span>
              </li>
            ))}
          </ul>
          <p className="m-0 mt-2 text-[0.75rem] text-[#8a6d00]">
            Answering No marks the book as a copy you no longer own in your library.
          </p>
        </>
      ) : (
        <p className="m-0 text-[0.85rem] text-[#5c4300]">You aren't giving away any books in this trade.</p>
      )}
      <button
        type="button"
        className={`${primarySmall} mt-3`}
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

interface TradeActionsProps {
  trade: Trade;
  myId: string;
}

// Lets either participant report a trade (for example, a no-show or unsafe meetup) to the site.
const ReportTradeForm = ({ tradeId }: { tradeId: number }) => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reason.trim()) {
      setError('Tell us what happened.');
      return;
    }
    setSending(true);
    setError('');
    try {
      await tradeService.reportTrade(tradeId, reason.trim());
      setSent(true);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not send your report. Please try again.'));
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return <p className="m-0 text-[0.8rem] text-[#4b8f5a]" role="status">Thanks. Your report was sent.</p>;
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="cursor-pointer border-0 bg-transparent p-0 text-[0.8rem] font-semibold text-[#b42318] [font-family:inherit]"
      >
        Report this trade
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2 rounded-[8px] bg-[#fdeef0] p-3">
      <label htmlFor={`report-reason-${tradeId}`} className="text-[0.85rem] font-semibold text-[#444]">
        What happened? *
      </label>
      <textarea
        id={`report-reason-${tradeId}`}
        value={reason}
        maxLength={1000}
        rows={3}
        onChange={(e) => setReason(e.target.value)}
        className="rounded-[6px] border border-solid border-[#d0d0d0] p-2 text-[0.85rem] [font-family:inherit]"
      />
      <p className="m-0 text-[0.75rem] text-[#777]">Reports are kept for safety and legal reasons. Please don't include contact details you don't want stored.</p>
      {error && <p className="m-0 text-[0.8rem] text-[#b42318]" role="alert">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className={primarySmall} disabled={sending}>
          {sending ? 'Sending...' : 'Send report'}
        </button>
        <button type="button" className={secondarySmall} disabled={sending} onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
};

// Everything the user can do on a trade. Shared by the chat window's Trade tab and the Trades page.
export const TradeActions = ({ trade, myId }: TradeActionsProps) => {
  const chat = useTradeChat();
  const { busy, error, run } = useTradeRunner();
  const [showPartnerListings, setShowPartnerListings] = useState(false);
  const partner = getPartnerName(trade, myId);

  const { action } = getNextStep(trade, myId);
  const given = trade.items.filter((item) => item.ownerId === myId);
  const pendingDecisions = getPendingDecisions(trade, myId);
  const canCancel = trade.status === 'Requested' || trade.status === 'Accepted';
  const canDecline = trade.status === 'Requested' && trade.ownerId === myId;

  return (
    <div className="flex flex-col gap-3">
      {trade.status === 'Requested' && trade.requesterId === myId && (
        <OfferPicker trade={trade} onAdd={(listingId) => chat.addOfferedBooks(trade.id, [listingId])} />
      )}

      {action === 'exchange' && (
        <ExchangeForm
          tradeId={trade.id}
          given={given}
          disabled={busy}
          onSubmit={(copies) => void run(() => chat.markExchanged(trade.id, copies))}
        />
      )}

      {(action !== null && action !== 'exchange') || canDecline || canCancel ? (
        <div className="flex flex-wrap gap-2">
          {action !== null && action !== 'exchange' && <TradePrimaryAction trade={trade} myId={myId} />}
          {canDecline && (
            <button type="button" className={secondarySmall} disabled={busy} onClick={() => void run(() => chat.declineTrade(trade.id))}>
              Decline
            </button>
          )}
          {canCancel && (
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
      ) : null}

      {pendingDecisions.length > 0 && (
        <div className="rounded-[8px] bg-[#f0f2ff] p-3">
          <p className="m-0 mb-2 text-[0.85rem] font-semibold text-[#444]">
            {trade.status === 'Complete' ? 'Your books are back. List them again?' : 'Keep these books listed?'}
          </p>
          <ul className="m-0 list-none space-y-2 p-0">
            {pendingDecisions.map((item) => (
              <li key={item.listingId} className="text-[0.85rem]">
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

      {error && <p className="m-0 text-[0.8rem] text-[#b42318]" role="alert">{error}</p>}

      <div>
        <button
          type="button"
          onClick={() => setShowPartnerListings((open) => !open)}
          aria-expanded={showPartnerListings}
          className="cursor-pointer border-0 bg-transparent p-0 text-[0.8rem] font-semibold text-qc-accent [font-family:inherit]"
        >
          {showPartnerListings ? '▾' : '▸'} {partner}'s other listings
        </button>
        {showPartnerListings && (
          <TradePartnerListings
            tradeId={trade.id}
            partnerName={partner}
            tradeListingIds={trade.items.map((item) => item.listingId)}
            refreshKey={trade.updatedAt}
          />
        )}
      </div>

      <ReportTradeForm tradeId={trade.id} />
    </div>
  );
};
