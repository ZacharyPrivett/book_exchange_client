import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { AxiosError } from 'axios';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useFriendRequests } from '../hooks/useFriendRequests';
import { friendService } from '../services/friendService';
import type { FriendActivity, FriendRequest, FriendRequests, UserSearchResult } from '../types/profile';
import { describeFriendActivity } from '../utils/activity';
import { parseUtc } from '../utils/trade';
import { bookEmpty, bookError, bookMeta, btnPrimary, btnSecondary } from '../styles/bookClasses';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';
const personLink = 'font-semibold text-qc-navy no-underline hover:underline';

type Tab = 'friends' | 'requests' | 'activity' | 'followers' | 'following';
type Person = UserSearchResult | FriendRequest;

interface FriendsData {
  friends: UserSearchResult[];
  requests: FriendRequests;
  /** Null when the activity feed failed to load. */
  activity: FriendActivity[] | null;
  followers: UserSearchResult[];
  following: UserSearchResult[];
}

const tabs: { id: Tab; label: string }[] = [
  { id: 'friends', label: 'Friends' },
  { id: 'requests', label: 'Requests' },
  { id: 'activity', label: 'Activity' },
  { id: 'followers', label: 'Followers' },
  { id: 'following', label: 'Following' },
];

export const Friends = () => {
  const { refresh: refreshFriendRequests } = useFriendRequests();
  const [tab, setTab] = useState<Tab>('friends');
  const [data, setData] = useState<FriendsData | null>(null);
  const [loadError, setLoadError] = useState('');
  // Bumped after an action so the lists reload. The previous lists stay visible until the new ones arrive.
  const [refreshKey, setRefreshKey] = useState(0);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      friendService.getFriends(),
      friendService.getFriendRequests(),
      friendService.getFriendActivity().catch(() => null),
      friendService.getFollowers(),
      friendService.getFollowing(),
    ])
      .then(([friends, requests, activity, followers, following]) => {
        if (!cancelled) {
          setData({ friends, requests, activity, followers, following });
          setLoadError('');
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError('Could not load your connections. Please try again later.');
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const runAction = async (action: () => Promise<void>, failure: string) => {
    setActionBusy(true);
    setActionError('');
    try {
      await action();
      setRefreshKey((key) => key + 1);
      void refreshFriendRequests();
    } catch (err) {
      setActionError((err as AxiosError<{ message?: string }>).response?.data?.message ?? failure);
    } finally {
      setActionBusy(false);
    }
  };

  const renderPeople = <T extends Person>(people: T[], emptyText: string, renderActions?: (person: T) => ReactNode) => {
    if (people.length === 0) return <p className={bookEmpty}>{emptyText}</p>;
    return (
      <ul className="m-0 list-none p-0">
        {people.map((person) => (
          <li key={person.userId} className="mb-3 flex items-center justify-between gap-4">
            <Link to={`/users/${person.userId}`} className={personLink}>
              {person.displayName}
            </Link>
            {renderActions && <div className="flex gap-2">{renderActions(person)}</div>}
          </li>
        ))}
      </ul>
    );
  };

  const renderTabContent = (current: FriendsData) => {
    switch (tab) {
      case 'friends':
        return renderPeople(current.friends, "You don't have any friends yet. Find members to connect with.", (person) => (
          <button
            type="button"
            className={btnSecondary}
            disabled={actionBusy}
            onClick={() => {
              if (window.confirm(`Remove ${person.displayName} from your friends?`)) {
                runAction(() => friendService.unfriend(person.userId), 'Could not remove this friend.');
              }
            }}
          >
            Unfriend
          </button>
        ));
      case 'requests':
        return (
          <>
            <h3 className="m-0 mb-3 text-[1.1rem] text-[#333]">Incoming</h3>
            {renderPeople(current.requests.incoming, 'No incoming requests.', (person) => (
              <>
                <button
                  type="button"
                  className={btnPrimary}
                  disabled={actionBusy}
                  onClick={() => runAction(() => friendService.acceptFriendRequest(person.id), 'Could not accept the request.')}
                >
                  Accept
                </button>
                <button
                  type="button"
                  className={btnSecondary}
                  disabled={actionBusy}
                  onClick={() => runAction(() => friendService.deleteFriendRequest(person.id), 'Could not decline the request.')}
                >
                  Decline
                </button>
              </>
            ))}
            <h3 className="m-0 mb-3 mt-6 text-[1.1rem] text-[#333]">Sent</h3>
            {renderPeople(current.requests.outgoing, 'No pending requests you have sent.', (person) => (
              <button
                type="button"
                className={btnSecondary}
                disabled={actionBusy}
                onClick={() => runAction(() => friendService.deleteFriendRequest(person.id), 'Could not cancel the request.')}
              >
                Cancel
              </button>
            ))}
          </>
        );
      case 'activity':
        if (current.activity === null) {
          return <p className={bookError}>Could not load friend activity. Please try again later.</p>;
        }
        if (current.activity.length === 0) {
          return <p className={bookEmpty}>No recent activity from your friends yet.</p>;
        }
        return (
          <ul className="m-0 max-h-[32rem] list-none overflow-y-auto p-0 pr-2">
            {current.activity.map((activity, index) => (
              <li
                key={`${activity.type}-${activity.userId}-${activity.bookCatalogId}-${index}`}
                className="border-0 border-b border-solid border-[#eee] py-3 first:pt-0 last:border-b-0"
              >
                <p className="m-0 mb-1 text-[0.95rem] text-[#333]">
                  <Link to={`/users/${activity.userId}`} className={personLink}>
                    {activity.displayName}
                  </Link>{' '}
                  {describeFriendActivity(activity)}
                </p>
                {activity.detail && <p className="m-0 mb-1 text-[0.85rem] text-[#666]">{activity.detail}</p>}
                <p className="m-0 text-[0.8rem] text-[#999]">{parseUtc(activity.occurredAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        );
      case 'followers':
        return renderPeople(current.followers, 'No one follows you yet.');
      case 'following':
        return renderPeople(current.following, "You aren't following anyone yet.", (person) => (
          <button
            type="button"
            className={btnSecondary}
            disabled={actionBusy}
            onClick={() => runAction(() => friendService.unfollow(person.userId), 'Could not unfollow this member.')}
          >
            Unfollow
          </button>
        ));
    }
  };

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[800px] p-8 max-md:p-4">
        <section className={`${panel} mb-8`}>
          <h1 className="m-0 mb-4 text-[2rem] text-[#333] max-md:text-[1.5rem]">Friends</h1>
          <div role="tablist" className="flex flex-wrap gap-2">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={tab === item.id ? btnPrimary : btnSecondary}
                onClick={() => {
                  setTab(item.id);
                  setActionError('');
                }}
              >
                {item.label}
                {data && item.id === 'requests' && data.requests.incoming.length > 0 && ` (${data.requests.incoming.length})`}
              </button>
            ))}
          </div>
        </section>

        <section className={panel}>
          {actionError && <p className={`${bookError} mb-4`} role="alert">{actionError}</p>}
          {loadError && <p className={bookError} role="alert">{loadError}</p>}
          {!loadError && !data && <p className={bookMeta}>Loading...</p>}
          {!loadError && data && renderTabContent(data)}
        </section>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
