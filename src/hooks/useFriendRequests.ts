import { useContext } from 'react';
import { FriendRequestContext } from '../contexts/friendRequestContext';

export const useFriendRequests = () => {
  const context = useContext(FriendRequestContext);
  if (!context) {
    throw new Error('useFriendRequests must be used within FriendRequestProvider');
  }
  return context;
};
