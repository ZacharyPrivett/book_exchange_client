import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { tradeService } from '../services/tradeService';
import type { ListingSummary } from '../types/book';

interface TradePartnerListingsProps {
  tradeId: number;
  partnerName: string;
  /** Listings already part of the trade. */
  tradeListingIds: number[];
  /** Changes whenever the trade does, so the list is refetched. */
  refreshKey: string | null;
}

// The other participant's active listings, so both sides can see what else is up for trade.
export const TradePartnerListings = ({ tradeId, partnerName, tradeListingIds, refreshKey }: TradePartnerListingsProps) => {
  const [listings, setListings] = useState<ListingSummary[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    tradeService
      .getPartnerListings(tradeId)
      .then((data) => {
        if (active) {
          setListings(data);
          setError('');
        }
      })
      .catch(() => {
        if (active) setError(`Could not load ${partnerName}'s listings.`);
      });
    return () => {
      active = false;
    };
  }, [tradeId, partnerName, refreshKey]);

  if (error) return <p className="m-0 mt-2 text-[0.8rem] text-[#b42318]" role="alert">{error}</p>;
  if (!listings) return <p className="m-0 mt-2 text-[0.8rem] text-[#777]">Loading...</p>;
  if (listings.length === 0) {
    return <p className="m-0 mt-2 text-[0.8rem] text-[#777]">{partnerName} has no other books up for trade.</p>;
  }

  return (
    <ul className="m-0 mt-2 list-none space-y-1 p-0">
      {listings.map((listing) => (
        <li key={listing.id} className="text-[0.8rem]">
          <Link to={`/books/${listing.id}`} className="font-semibold text-qc-accent [overflow-wrap:anywhere]">
            {listing.title}
          </Link>
          <span className="text-[#777]">
            {listing.authors.length > 0 ? ` · ${listing.authors.join(', ')}` : ''} · {listing.conditionName}
          </span>
          {tradeListingIds.includes(listing.id) && (
            <span className="ml-1 rounded-full bg-[#f0f2ff] px-2 py-[0.05rem] text-[0.7rem] font-semibold text-qc-accent">
              In this trade
            </span>
          )}
        </li>
      ))}
    </ul>
  );
};
