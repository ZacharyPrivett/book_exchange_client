interface StatusMeta {
  label: string;
  className: string;
}

// Display metadata for every status name the API can return for a listing (see
// BookExchange.Api.Books.Entities.ListingStatus on the backend). Falls back gracefully for
// any value the API returns that isn't in this list (see getListingStatusMeta).
const LISTING_STATUS_META: Record<string, StatusMeta> = {
  Available: { label: 'Available for Trade', className: 'status-available' },
  Pending: { label: 'Trade Pending', className: 'status-pending' },
  Exchanged: { label: 'Already Exchanged', className: 'status-exchanged' },
  Removed: { label: 'Not Available', className: 'status-removed' },
  Returned: { label: 'Returned', className: 'status-returned' },
  Private: { label: 'Private Listing', className: 'status-private' },
};

export const getListingStatusMeta = (status: string): StatusMeta =>
  LISTING_STATUS_META[status] ?? { label: status, className: 'status-unknown' };

/** The API only lets owners edit (PATCH) or take down (DELETE) Available listings; the other
 * statuses are driven by the trade lifecycle. */
export const isListingEditable = (status: string): boolean => status === 'Available';
