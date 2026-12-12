import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useConditions } from '../hooks/useConditions';
import { useListingDetails } from '../hooks/useListingDetails';
import { useTradeChat } from '../hooks/useTradeChat';
import { bookService } from '../services/bookService';
import { getApiErrorMessage } from '../utils/trade';
import { getListingStatusMeta, isListingEditable } from '../utils/listingStatus';
import { bookError, bookField } from '../styles/bookClasses';
import { sanitizeDescriptionHtml } from '../utils/sanitizeHtml';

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
const factTerm = 'text-[0.9rem] text-[#666]';
const factValue = 'mx-0 mt-1 mb-0 text-[#333] [overflow-wrap:anywhere]';
const editControl =
  'box-border rounded-[8px] border-2 border-solid border-[#e0e0e0] p-[0.65rem] font-normal [font-family:inherit] [font-size:inherit] [line-height:inherit] transition-[border-color_0.3s] focus:border-qc-accent focus:outline-none';

export const ListingDetailsPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { listing, loading, error, applyListingUpdate } = useListingDetails(id);
  const { conditions, error: conditionsError } = useConditions();
  const description = sanitizeDescriptionHtml(listing?.description);
  const statusMeta = listing ? getListingStatusMeta(listing.status) : null;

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
      <main className="mx-auto max-w-[1200px] p-8 max-md:p-4">
        <Link className="mb-4 inline-block font-semibold text-white" to="/books">← Back to browse</Link>
        <section className="relative overflow-hidden rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] before:absolute before:inset-x-0 before:top-0 before:h-[6px] before:bg-qc-dusk before:content-[''] max-md:p-6">
          {loading && <p role="status">Loading listing...</p>}
          {error && <p className={bookError} role="alert">{error}</p>}
          {listing && statusMeta && (
            <div className="grid grid-cols-[minmax(160px,250px)_minmax(0,1fr)] gap-8 max-md:grid-cols-1">
              <div className="flex flex-col gap-3 self-start">
              <div className="flex min-h-[300px] items-center justify-center overflow-hidden rounded-[10px] bg-[#f0f2ff] text-[4rem] [&_img]:block [&_img]:h-auto [&_img]:w-full max-md:min-h-[250px] max-md:w-[min(100%,250px)]">
                {listing.coverImageUrl ? (
                  <img src={listing.coverImageUrl} alt={`Cover of ${listing.title}`} />
                ) : (
                  <span aria-label="No cover available">📖</span>
                )}
              </div>
              {listing.isOwner && !isEditing && isListingEditable(listing.status) && (
                <>
                  <button type="button" className={`${actionButton} w-full`} onClick={startEditing}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className={`${cancelButton} w-full`}
                    onClick={() => void handleRemove()}
                    disabled={removing}
                  >
                    {removing ? 'Taking down...' : 'Take Down Listing'}
                  </button>
                  {saveError && <p className={bookError} role="alert">{saveError}</p>}
                </>
              )}
              </div>
              <div>
                <span
                  className={`mb-3 inline-flex items-center gap-[0.4rem] rounded-full px-4 py-[0.4rem] text-[0.8rem] font-bold tracking-[0.04em] text-white uppercase shadow-[0_2px_8px_rgba(0,0,0,0.15)] before:text-[0.6rem] before:content-['●'] ${statusMeta.className}`}
                >
                  {statusMeta.label}
                </span>
                <h1 className="m-0 mb-[0.4rem] text-[#333]">{listing.title}</h1>
                <p className="m-0 mb-2 text-[#666]">
                  {listing.authors.length ? listing.authors.join(', ') : 'Unknown author'}
                </p>
                <div className="mb-6 flex flex-wrap items-center gap-3">
                  {!listing.isOwner && (
                    <>
                      <button
                        type="button"
                        className={actionButton}
                        onClick={() => void handleRequestTrade()}
                        disabled={requesting || listing.status !== 'Available'}
                      >
                        {requesting ? 'Opening...' : 'Request trade'}
                      </button>
                      {listing.status !== 'Available' && (
                        <span className={ownerHint}>This book isn't available for trade right now.</span>
                      )}
                      {requestError && <span className={bookError} role="alert">{requestError}</span>}
                    </>
                  )}
                </div>
                <Link className="mb-6 inline-block font-semibold text-qc-accent" to={`/book/${listing.catalogId}`}>
                  View book page, ratings &amp; reviews →
                </Link>
                <dl className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4">
                  <div><dt className={factTerm}>Genres</dt><dd className={factValue}>{listing.genres.length ? listing.genres.join(', ') : 'Not specified'}</dd></div>
                  <div><dt className={factTerm}>Publisher</dt><dd className={factValue}>{listing.publisher || 'Not specified'}</dd></div>
                  <div><dt className={factTerm}>Published year</dt><dd className={factValue}>{listing.publishedYear ?? 'Not specified'}</dd></div>
                  <div><dt className={factTerm}>Pages</dt><dd className={factValue}>{listing.pageCount ?? 'Not specified'}</dd></div>
                  <div><dt className={factTerm}>Condition</dt><dd className={factValue}><span className="inline-block rounded-full bg-qc-accent-shadow px-[0.6rem] py-[0.2rem] text-[0.85rem] font-semibold text-qc-accent">{listing.conditionName}</span></dd></div>
                  <div><dt className={factTerm}>Listed by</dt><dd className={factValue}><Link to={`/users/${listing.ownerId}`} className="text-[inherit] hover:underline">{listing.ownerDisplayName}</Link></dd></div>
                  <div><dt className={factTerm}>Listed on</dt><dd className={factValue}>{formatListedDate(listing.createdAt)}</dd></div>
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

                <h2 className={sectionHeading}>Description</h2>
                {description ? (
                  <div className={bodyText} dangerouslySetInnerHTML={{ __html: description }} />
                ) : (
                  <p className={bodyText}>No description provided.</p>
                )}
                <h2 className={sectionHeading}>Owner's notes</h2>
                <p className={bodyText}>{listing.notes || 'No notes provided.'}</p>
              </div>
            </div>
          )}
        </section>
      </main>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
