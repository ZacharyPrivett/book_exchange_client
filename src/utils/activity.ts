import type { FriendActivity } from '../types/profile';

export const describeFriendActivity = (activity: FriendActivity): string => {
  const title = `"${activity.bookTitle}"`;
  switch (activity.type) {
    case 'Listing':
      return `listed ${title} for exchange`;
    case 'Review':
      return `reviewed ${title}`;
    case 'Trade':
      return `received ${title} in a trade`;
    default:
      return `added ${title} to their library`;
  }
};
