import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BackLink } from '../components/BackLink';
import { DetailTabs } from '../components/DetailTabs';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useConditions } from '../hooks/useConditions';
import { useListingDetails } from '../hooks/useListingDetails';
import { useTradeChat } from '../hooks/useTradeChat';
import { bookService } from '../services/bookService';
import { getApiErrorMessage } from '../utils/trade';
import { getListingStatusMeta, isListingEditable } from '../utils/listingStatus';
import { backState } from '../utils/navigation';
import {
  bookError,
  bookField,
  factTerm,
  factValue,
  heroError,
  heroGenreTag,
  heroPrimary,
  heroSecondary,
} from '../styles/bookClasses';
import { sanitizeDescriptionHtml } from '../utils/sanitizeHtml';

type Tab = 'listing' | 'about';

const TABS: { id: Tab; label: string }[] = [
  { id: 'listing', label: 'Listing' },
  { id: 'about', label: 'About the book' },
];

const formatListedDate = (dateString: string): string => {
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleDateString();
};

const sectionHeading = 'mx-0 mt-6 mb-2 text-[1.2rem] text-[#333]';
const bodyText = 'text-[#555] whitespace-pre-wrap [overflow-wrap:anywhere]';
const ownerHint = 'mt-2 text-[#666]';
const actionButton =
  'inline-block cursor-pointer whitespace-nowrap rounded-[8px] border-0 bg-transparent bg-qc-dusk px-[1.1rem] py-[0.55rem] font-semibold text-white [transition:translate_0.2s,box-shadow_0.2s] enabled:hover:-translate-y-[2px] enabled:hover:shadow-[0_4px_12px_var(--qc-accent-shadow)] disabled:cursor-not-allowed disabled:opacity-60';
const cancelButton =
  'inline-block cursor-pointer whitespace-nowrap rounded-[8px] border-2 border-solid border-[#e0e0e0] bg-white px-[1.1rem] py-2 font-semibold text-[#555] enabled:hover:border-[#c0c0c0] disabled:cursor-not-allowed disabled:opacity-60';
const editControl =
  'box-border rounded-[8px] border-2 border-solid border-[#e0e0e0] p-[0.65rem] font-normal [font-family:inherit] [font-size:inherit] [line-height:inherit] transition-[border-color_0.3s] focus:border-qc-accent focus:outline-none';
const factGrid = 'm-0 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4 border-0 border-b border-solid border-[#eee] pb-5';

export const ListingDetailsPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { listing, loading, error, applyListingUpdate } = useListingDetails(id);
  const { conditions, error: conditionsError } = useConditions();
  const description = sanitizeDescriptionHtml(listing?.description);
  const statusMeta = listing ? getListingStatusMeta(listing.status) : null;

  const [tab, setTab] = useState<Tab>('listing');
  const [isEditing, setIsEditing] = useState(false);
  const [draftNotes, setDraftNotes] = useState('');
  const [draftConditionId, setDraftConditionId] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [removing, setRemoving] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [requestError, setRequestError] = useState('');
  const { requestTrade } = useTradeChat();

  const handleRequestTrade = async () => {
    if (!listing) return;
    setRequesting(true);
    setRequestError('');
    try {
      await requestTrade(listing.id);
    } catch (err) {
      setRequestError(getApiErrorMessage(err, 'Could not start a trade. Please try again.'));
    } finally {
      setRequesting(false);
    }
  };

  const startEditing = () => {
    if (!listing) return;
    setDraftNotes(listing.notes ?? '');
    const matchingCondition = conditions.find((condition) => condition.name === listing.conditionName);
    setDraftConditionId(matchingCondition ? String(matchingCondition.id) : '');
    setSaveError('');
    setTab('listing');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setSaveError('');
  };

  const handleSave = async () => {
    if (!listing) return;
    setSaving(true);
    setSaveError('');
    try {
      const updated = await bookService.updateListing(String(listing.id), {
        notes: draftNotes.trim() ? draftNotes : null,
        conditionId: draftConditionId ? Number(draftConditionId) : undefined,
      });
      applyListingUpdate(updated);
      setIsEditing(false);
    } catch {
      setSaveError('Could not save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!listing || !window.confirm('Take this listing down? The book stays in your library.')) return;
    setRemoving(true);
    setSaveError('');
    try {
      await bookService.removeListing(String(listing.id));
      navigate(`/book/${listing.catalogId}`);
    } catch {
      setSaveError('Could not take this listing down. Please try again.');
      setRemoving(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-fixed max-md:bg-scroll">
      <Navbar />
      <main className="mx-auto max-w-[1100px] p-8 max-md:p-4">
        <BackLink />
        {loading && <p className="text-white" role="status">Loading listing...</p>}
        {error && <p className={`${heroError} mb-4`} role="alert">{error}</p>}
        {listing && statusMeta && (
          <>
            <section className="mb-6 grid grid-cols-[100px_minmax(0,1fr)] grid-rows-[auto_auto_1fr_auto] gap-x-4 gap-y-3 text-white md:grid-cols-[170px_minmax(0,1fr)_auto] md:grid-rows-[auto_auto_auto_1fr] md:gap-x-8">
              <div className="col-start-1 row-[1/span_3] flex aspect-[2/3] w-full items-center justify-center self-start overflow-hidden rounded-[8px] bg-gradient-to-br from-[#c9b8f0] to-[#5b3d99] text-[2rem] shadow-[0_8px_24px_rgba(0,0,0,0.35)] md:row-[1/span_4] md:text-[3.5rem]">
                {listing.coverImageUrl ? (
                  <img className="block h-full w-full object-cover" src={listing.coverImageUrl} alt={`Cover of ${listing.title}`} />
                ) : (
                  <span aria-label="No cover available">📖</span>
                )}
              </div>

              <div className="col-start-2 row-start-1 min-w-0 md:pt-1">
                <h1 className="m-0 mb-1 text-[1.6rem] leading-[1.15] md:text-[2.4rem]">{listing.title}</h1>
                <p className="m-0 text-[1rem] text-white/90 md:text-[1.15rem]">
                  {listing.authors.length ? listing.authors.join(', ') : 'Unknown author'}
                </p>
              </div>

              <div className="col-start-2 row-start-2 justify-self-start md:col-[3] md:row-start-1 md:justify-self-end md:pt-1">
                <span
                  className={`inline-flex items-center gap-[0.4rem] rounded-full px-4 py-[0.4rem] text-[0.8rem] font-bold tracking-[0.04em] text-white uppercase shadow-[0_2px_8px_rgba(0,0,0,0.15)] before:text-[0.6rem] before:content-['●'] ${statusMeta.className}`}
                >
                  {statusMeta.label}
                </span>
              </div>

              {listing.genres.length > 0 && (
                <ul className="col-start-2 row-start-3 m-0 flex list-none flex-wrap content-start gap-2 p-0 md:col-[2/span_2] md:row-start-2">
                  {listing.genres.map((genre) => <li key={genre} className={heroGenreTag}>{genre}</li>)}
                </ul>
              )}

              <div className="col-[1/span_2] row-start-4 flex flex-wrap items-center gap-3 md:col-[2/span_2] md:row-start-3 md:self-start">
                {!listing.isOwner && (
                  <>
                    <button
                      type="button"
                      className={heroPrimary}
                      onClick={() => void handleRequestTrade()}
                      disabled={requesting || listing.status !== 'Available'}
                    >
                      {requesting ? 'Opening...' : 'Request trade'}
                    </button>
                    {listing.status !== 'Available' && (
                      <span className="text-white/85">This book isn't available for trade right now.</span>
                    )}
                    {requestError && <span className={heroError} role="alert">{requestError}</span>}
                  </>
                )}
                {listing.isOwner && !isEditing && isListingEditable(listing.status) && (
                  <>
                    <button type="button" className={heroPrimary} onClick={startEditing}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className={heroSecondary}
                      onClick={() => void handleRemove()}
                      disabled={removing}
                    >
                      {removing ? 'Taking down...' : 'Take Down Listing'}
                    </button>
                    {saveError && <span className={heroError} role="alert">{saveError}</span>}
                  </>
                )}
                <Link className={heroSecondary} to={`/book/${listing.catalogId}`} state={backState(`/books/${listing.id}`, 'Back to listing')}>
                  Ratings &amp; reviews →
                </Link>
              </div>
            </section>

            <section className="rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5">
              <DetailTabs tabs={TABS} active={tab} onChange={setTab} label="Listing details" />

              <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === 'listing' && (
                  <>
                    <dl className={factGrid}>
                      <div>
                        <dt className={factTerm}>Condition</dt>
                        <dd className={factValue}>
                          <span className="inline-block rounded-full bg-qc-accent-shadow px-[0.6rem] py-[0.2rem] text-[0.85rem] font-semibold text-qc-accent">
                            {listing.conditionName}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className={factTerm}>Listed by</dt>
                        <dd className={factValue}>
                          <Link to={`/users/${listing.ownerId}`} className="text-[inherit] hover:underline">
                            {listing.ownerDisplayName}
                          </Link>
                        </dd>
                      </div>
                      <div>
                        <dt className={factTerm}>Listed on</dt>
                        <dd className={factValue}>{formatListedDate(listing.createdAt)}</dd>
                      </div>
                    </dl>

                    {listing.isOwner && (!isListingEditable(listing.status) || isEditing) && (
                      <div className="mt-6 rounded-[10px] border-0 border-l-4 border-solid border-l-qc-accent bg-[linear-gradient(135deg,rgba(106,51,145,0.06),rgba(226,101,63,0.06))] px-6 py-5">
                        <h2 className="m-0 text-[1.2rem] text-[#333]">Manage Your Listing</h2>

                        {!isListingEditable(listing.status) ? (
                          <p className={ownerHint}>
                            This listing can't be edited while it's involved in a trade.
                          </p>
                        ) : isEditing ? (
                          <form
                            className="mt-4 flex flex-col gap-4"
                            onSubmit={(e) => {
                              e.preventDefault();
                              void handleSave();
                            }}
                          >
                            <label className={bookField}>
                              <span>Notes</span>
                              <textarea
                                className={`${editControl} resize-y`}
                                value={draftNotes}
                                onChange={(e) => setDraftNotes(e.target.value)}
                                rows={4}
                                placeholder="Add notes for people interested in trading..."
                              />
                            </label>
                            <label className={bookField}>
                              <span>Condition</span>
                              <select
                                className={editControl}
                                value={draftConditionId}
                                onChange={(e) => setDraftConditionId(e.target.value)}
                                required
                              >
                                {!draftConditionId && <option value="">Select a condition...</option>}
                                {conditions.map((condition) => (
                                  <option key={condition.id} value={condition.id}>
                                    {condition.name}
                                  </option>
                                ))}
                              </select>
                            </label>
                            {conditionsError && <p className={bookError} role="alert">{conditionsError}</p>}
                            {saveError && <p className={bookError} role="alert">{saveError}</p>}
                            <div className="flex gap-3">
                              <button type="submit" className={actionButton} disabled={saving || !draftConditionId}>
                                {saving ? 'Saving...' : 'Save Changes'}
                              </button>
                              <button
                                type="button"
                                className={cancelButton}
                                onClick={cancelEditing}
                                disabled={saving}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : null}
                      </div>
                    )}

                    <h2 className={sectionHeading}>Owner's notes</h2>
                    <p className={bodyText}>{listing.notes || 'No notes provided.'}</p>
                  </>
                )}

                {tab === 'about' && (
                  <>
                    <dl className={`${factGrid} mb-5`}>
                      <div>
                        <dt className={factTerm}>Publisher</dt>
                        <dd className={factValue}>{listing.publisher || 'Not specified'}</dd>
                      </div>
                      <div>
                        <dt className={factTerm}>Published</dt>
                        <dd className={factValue}>{listing.publishedYear ?? 'Not specified'}</dd>
                      </div>
                      <div>
                        <dt className={factTerm}>Pages</dt>
                        <dd className={factValue}>{listing.pageCount ?? 'Not specified'}</dd>
                      </div>
                    </dl>
                    {description ? (
                      <div className={bodyText} dangerouslySetInnerHTML={{ __html: description }} />
                    ) : (
                      <p className={bodyText}>No description provided.</p>
                    )}
                  </>
                )}
              </div>
            </section>
          </>
        )}
      </main>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
