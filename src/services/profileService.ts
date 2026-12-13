import type {
  BlockedUser,
  PublicUserProfile,
  UpdateUserPrivacySettingsRequest,
  UpdateUserProfileRequest,
  UserPrivacySettings,
  UserProfile,
  UserSearchResult,
} from '../types/profile';
import api from './api';

export const profileService = {
  getUserProfile: async (userId: string, previewAsOthers = false): Promise<PublicUserProfile> => {
    const response = await api.get<PublicUserProfile>(`/users/${userId}`, {
      params: previewAsOthers ? { previewAsOthers: true } : undefined,
    });
    return response.data;
  },

  searchUsers: async (query: string): Promise<UserSearchResult[]> => {
    const response = await api.get<UserSearchResult[]>('/users/search', { params: { q: query } });
    return response.data;
  },

  getPrivacySettings: async (): Promise<UserPrivacySettings> => {
    const response = await api.get<UserPrivacySettings>('/users/me/privacy');
    return response.data;
  },

  updatePrivacySettings: async (data: UpdateUserPrivacySettingsRequest): Promise<UserPrivacySettings> => {
    const response = await api.put<UserPrivacySettings>('/users/me/privacy', data);
    return response.data;
  },

  getMyProfile: async (): Promise<UserProfile> => {
    const response = await api.get<UserProfile>('/users/me');
    return response.data;
  },

  updateMyProfile: async (data: UpdateUserProfileRequest): Promise<UserProfile> => {
    const response = await api.put<UserProfile>('/users/me', data);
    return response.data;
  },

  /** Password accounts send `password`; Google/Microsoft-only accounts send `confirmation: 'DELETE'`. */
  deleteMyAccount: async (credentials: { password?: string; confirmation?: string }): Promise<void> => {
    await api.delete('/users/me', { data: credentials });
  },

  getBlockedUsers: async (): Promise<BlockedUser[]> => {
    const response = await api.get<BlockedUser[]>('/users/blocks');
    return response.data;
  },

  blockUser: async (userId: string): Promise<void> => {
    await api.post(`/users/blocks/${userId}`);
  },

  unblockUser: async (userId: string): Promise<void> => {
    await api.delete(`/users/blocks/${userId}`);
  },
};
