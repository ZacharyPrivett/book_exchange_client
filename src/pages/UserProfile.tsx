import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { AxiosError } from 'axios';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useMessageChat } from '../hooks/useMessageChat';
import { backState } from '../utils/navigation';
import { friendService } from '../services/friendService';
import { profileService } from '../services/profileService';
import type { PublicUserProfile } from '../types/profile';
import { bookEmpty, bookError, bookMeta, btnPrimary, btnSecondary } from '../styles/bookClasses';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';
const sectionTitle = 'm-0 mb-4 text-[1.4rem] text-[#333]';
const itemLink = 'font-semibold text-qc-navy no-underline hover:underline';
const hiddenNotice = 'italic text-[#777]';

const SectionPanel = ({ title, hidden, children }: { title: string; hidden: boolean; children: ReactNode }) => (
  <section className={`${panel} mb-8`}>
    <h2 className={sectionTitle}>{title}</h2>
    {hidden ? <p className={hiddenNotice}>This section is private.</p> : children}
  </section>
);

export const UserProfile = () => {
  const { userId } = useParams<{ userId: string }>();
  const { openConversation } = useMessageChat();
  const navigate = useNavigate();
  const profileState = backState(`/users/${userId}`, 'Back to profile');
  const [previewAsOthers, setPreviewAsOthers] = useState(false);
  // Bumped after a friend or follow action to refetch. The old profile stays visible until the new one arrives.
  const [refreshKey, setRefreshKey] = useState(0);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  // Results are tagged with the userId and preview mode they belong to so a stale response never shows for another view.
  const [result, setResult] = useState<{ userId: string; previewAsOthers: boolean; profile: PublicUserProfile | null; error: string } | null>(null);
  const current = result && result.userId === userId && result.previewAsOthers === previewAsOthers ? result : null;
  const loading = !current;
  const profile = current?.profile ?? null;
  const error = current?.error ?? '';

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    profileService
      .getUserProfile(userId, previewAsOthers)
      .then((data) => {
        if (!cancelled) setResult({ userId, previewAsOthers, profile: data, error: '' });
      })
      .catch((err: AxiosError) => {
        if (cancelled) return;
        setResult({
          userId,
          previewAsOthers,
          profile: null,
          error:
            err.response?.status === 404
              ? 'This user could not be found.'
              : 'Could not load this profile. Please try again later.',
        });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, previewAsOthers, refreshKey]);

  const runRelationshipAction = async (action: () => Promise<void>, failure: string) => {
    setActionBusy(true);
    setActionError('');
    try {
      await action();
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setActionError((err as AxiosError<{ message?: string }>).response?.data?.message ?? failure);
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[900px] p-8 max-md:p-4">
        {loading && <p className={`${panel} mb-8 text-[#777]`}>Loading profile...</p>}
        {!loading && error && <p className={`${panel} mb-8 ${bookError}`}>{error}</p>}

        {!loading && !error && profile && (
          <>
            <section className={`${panel} mb-8`}>
              <div className="flex items-center gap-6 max-md:flex-col max-md:text-center">
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="" className="h-24 w-24 rounded-full object-cover" />
                ) : (
                  <div aria-hidden="true" className="flex h-24 w-24 items-center justify-center rounded-full bg-qc-dusk text-3xl font-semibold text-white">
                    {profile.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1">
                  <h1 className="m-0 text-[2rem] text-[#333] max-md:text-[1.5rem]">{profile.displayName}</h1>
                  {profile.bio && <p className="mt-2 text-[#555]">{profile.bio}</p>}
                </div>
                {profile.isSelf && (
                  <div className="flex flex-col items-end gap-2 max-md:items-center">
                    <Link to="/profile" className="font-semibold text-qc-navy">Edit profile</Link>
                    <button
                      type="button"
                      className={btnSecondary}
                      aria-pressed={previewAsOthers}
                      onClick={() => setPreviewAsOthers((value) => !value)}
                    >
                      {previewAsOthers ? 'Back to my view' : 'Show what others see'}
                    </button>
                  </div>
                )}
                {!profile.isSelf && (
                  <div className="flex flex-col items-end gap-2 max-md:items-center">
                    {profile.relationship.canMessage && (
                      <button type="button" className={btnPrimary} onClick={() => openConversation(profile.userId)}>
                        Message
                      </button>
                    )}
                    {profile.relationship.friendStatus === 'Friends' && (
                      <p className="m-0 font-semibold text-qc-navy">Friends</p>
                    )}
                    {profile.relationship.friendStatus === 'None' && (
                      <button
                        type="button"
                        className={btnPrimary}
                        disabled={actionBusy}
                        onClick={() => runRelationshipAction(() => friendService.sendFriendRequest(profile.userId), 'Could not send the friend request.')}
                      >
                        Add friend
                      </button>
                    )}
                    {profile.relationship.friendStatus === 'OutgoingRequest' && profile.relationship.friendRequestId !== null && (
                      <button
                        type="button"
                        className={btnSecondary}
                        disabled={actionBusy}
                        onClick={() => runRelationshipAction(() => friendService.deleteFriendRequest(profile.relationship.friendRequestId!), 'Could not cancel the request.')}
                      >
                        Cancel request
                      </button>
                    )}
                    {profile.relationship.friendStatus === 'IncomingRequest' && profile.relationship.friendRequestId !== null && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className={btnPrimary}
                          disabled={actionBusy}
                          onClick={() => runRelationshipAction(() => friendService.acceptFriendRequest(profile.relationship.friendRequestId!), 'Could not accept the request.')}
                        >
                          Accept request
                        </button>
                        <button
                          type="button"
                          className={btnSecondary}
                          disabled={actionBusy}
                          onClick={() => runRelationshipAction(() => friendService.deleteFriendRequest(profile.relationship.friendRequestId!), 'Could not decline the request.')}
                        >
                          Decline
                        </button>
                      </div>
                    )}
                    {profile.relationship.friendStatus === 'Friends' && (
                      <button
                        type="button"
                        className={btnSecondary}
                        disabled={actionBusy}
                        onClick={() => {
                          if (window.confirm(`Remove ${profile.displayName} from your friends?`)) {
                            runRelationshipAction(() => friendService.unfriend(profile.userId), 'Could not remove this friend.');
                          }
                        }}
                      >
                        Unfriend
                      </button>
                    )}
                    <button
                      type="button"
                      className={btnSecondary}
                      disabled={actionBusy}
                      onClick={() =>
                        runRelationshipAction(
                          () => (profile.relationship.isFollowing ? friendService.unfollow(profile.userId) : friendService.follow(profile.userId)),
                          'Could not update your follow.',
                        )
                      }
                    >
                      {profile.relationship.isFollowing ? 'Unfollow' : 'Follow'}
                    </button>
                    {profile.relationship.followsYou && <p className={bookMeta}>Follows you</p>}
                    <button
                      type="button"
                      className={btnSecondary}
                      disabled={actionBusy}
                      onClick={() => {
                        if (!window.confirm(`Block ${profile.displayName}? They won't be able to see your profile or message you, and any pending trades between you will be cancelled.`)) return;
                        // A blocked profile returns 404, so leave this page rather than refetching it.
                        void runRelationshipAction(async () => {
                          await profileService.blockUser(profile.userId);
                          navigate('/friends', { replace: true });
                        }, 'Could not block this user.');
                      }}
                    >
                      Block
                    </button>
                    {actionError && <p className={`${bookError} m-0`} role="alert">{actionError}</p>}
                  </div>
                )}
              </div>
              {profile.isSelf && previewAsOthers && (
                <p className="mt-4 mb-0 rounded-[8px] bg-[#f4f3ec] p-3 text-[#555]" role="status">
                  Previewing your profile as other users see it. Sections you have set to "Only me" appear as private.
                </p>
              )}
            </section>

            <SectionPanel title="Library" hidden={profile.library === null}>
              {profile.library && profile.library.length === 0 && <p className={bookEmpty}>No books in library yet.</p>}
              {profile.library && profile.library.length > 0 && (
                <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 max-md:grid-cols-1">
                  {profile.library.map((item) => (
                    <li key={item.bookCatalogId}>
                      <Link to={`/book/${item.bookCatalogId}`} state={profileState} className={itemLink}>{item.title}</Link>
                      <p className={bookMeta}>
                        {item.authors.join(', ')} · {item.status}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionPanel>

            <SectionPanel title="Listings" hidden={profile.listings === null}>
              {profile.listings && profile.listings.length === 0 && <p className={bookEmpty}>No active listings.</p>}
              {profile.listings && profile.listings.length > 0 && (
                <ul className="m-0 list-none p-0">
                  {profile.listings.map((listing) => (
                    <li key={listing.id} className="mb-3">
                      <Link to={`/books/${listing.id}`} state={profileState} className={itemLink}>{listing.title}</Link>
                      <p className={bookMeta}>Condition: {listing.conditionName}</p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionPanel>

            {!profile.isSelf && (
              <SectionPanel title="Mutual friends" hidden={profile.mutualFriends === null}>
                {profile.mutualFriends && profile.mutualFriends.length === 0 && <p className={bookEmpty}>No mutual friends yet.</p>}
                {profile.mutualFriends && profile.mutualFriends.length > 0 && (
                  <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
                    {profile.mutualFriends.map((friend) => (
                      <li key={friend.userId}>
                        <Link to={`/users/${friend.userId}`} className={itemLink}>{friend.displayName}</Link>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionPanel>
            )}

            <SectionPanel title="Reviews" hidden={profile.reviews === null}>
              {profile.reviews && profile.reviews.length === 0 && <p className={bookEmpty}>No reviews yet.</p>}
              {profile.reviews && profile.reviews.length > 0 && (
                <ul className="m-0 list-none p-0">
                  {profile.reviews.map((review) => (
                    <li key={review.id} className="mb-4">
                      <Link to={`/book/${review.bookCatalogId}`} state={profileState} className={itemLink}>{review.title}</Link>
                      <p className={bookMeta}>Rating: {review.rating}/5</p>
                      {review.reviewText && <p className="mt-1 text-[#444]">{review.reviewText}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </SectionPanel>
          </>
        )}
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
