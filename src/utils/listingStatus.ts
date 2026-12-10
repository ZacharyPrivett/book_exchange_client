interface StatusMeta {
  label: string;
  className: string;
}

// Display metadata for every status name the API can return for a listing (see
// BookExchange.Api.Books.Entities.ListingStatus on the backend). Falls back gracefully for
// any value the API returns that isn't in this list (see getListingStatusMeta).
const LISTING_STATUS_META: Record<string, StatusMeta> = {
  Available: {
    label: 'Available for Trade',
    className: 'bg-[linear-gradient(135deg,#2f9e44,#51cf66)]',
  },
  Pending: {
    label: 'Trade Pending',
    className: 'bg-[linear-gradient(135deg,#e8970f,var(--qc-gold))]',
  },
  Exchanged: {
    label: 'Already Exchanged',
    className: 'bg-[linear-gradient(135deg,var(--qc-indigo),var(--qc-purple))]',
  },
  Removed: {
    label: 'Not Available',
    className: 'bg-[linear-gradient(135deg,#6b7280,#9ca3af)]',
  },
  Returned: {
    label: 'Returned',
    className: 'bg-[linear-gradient(135deg,var(--qc-coral),var(--qc-magenta))]',
  },
  Private: {
    label: 'Private Listing',
    className: 'bg-[linear-gradient(135deg,var(--qc-navy),var(--qc-indigo))]',
  },
};

export const getListingStatusMeta = (status: string): StatusMeta =>
  LISTING_STATUS_META[status] ?? { label: status, className: 'bg-[#9ca3af]' };

/** The API only lets owners edit (PATCH) or take down (DELETE) Available listings; the other
 * statuses are driven by the trade lifecycle. */
export const isListingEditable = (status: string): boolean => status === 'Available';
