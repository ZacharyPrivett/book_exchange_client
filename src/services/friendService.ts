import type { FriendActivity, FriendRequests, UserSearchResult } from '../types/profile';
import api from './api';

export const friendService = {
  getFriends: async (): Promise<UserSearchResult[]> => {
    const response = await api.get<UserSearchResult[]>('/friends');
    return response.data;
  },

  // Recent listings, reviews, and library updates from friends, newest first.
  getFriendActivity: async (): Promise<FriendActivity[]> => {
    const response = await api.get<FriendActivity[]>('/friends/activity');
    return response.data;
  },

  getFriendRequests: async (): Promise<FriendRequests> => {
    const response = await api.get<FriendRequests>('/friends/requests');
    return response.data;
  },

  sendFriendRequest: async (userId: string): Promise<void> => {
    await api.post(`/friends/requests/${userId}`);
  },

  acceptFriendRequest: async (requestId: number): Promise<void> => {
    await api.post(`/friends/requests/${requestId}/accept`);
  },

  // Declines an incoming request or cancels an outgoing one.
  deleteFriendRequest: async (requestId: number): Promise<void> => {
    await api.delete(`/friends/requests/${requestId}`);
  },

  unfriend: async (userId: string): Promise<void> => {
    await api.delete(`/friends/${userId}`);
  },

  getFollowers: async (): Promise<UserSearchResult[]> => {
    const response = await api.get<UserSearchResult[]>('/follows/followers');
    return response.data;
  },

  getFollowing: async (): Promise<UserSearchResult[]> => {
    const response = await api.get<UserSearchResult[]>('/follows/following');
    return response.data;
  },

  follow: async (userId: string): Promise<void> => {
    await api.put(`/follows/${userId}`);
  },

  unfollow: async (userId: string): Promise<void> => {
    await api.delete(`/follows/${userId}`);
  },
};
