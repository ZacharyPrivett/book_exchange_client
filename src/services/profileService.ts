import type { UpdateUserProfileRequest, UserProfile } from '../types/profile';
import api from './api';

export const profileService = {
  getMyProfile: async (): Promise<UserProfile> => {
    const response = await api.get<UserProfile>('/users/me');
    return response.data;
  },

  updateMyProfile: async (data: UpdateUserProfileRequest): Promise<UserProfile> => {
    const response = await api.put<UserProfile>('/users/me', data);
    return response.data;
  },
};
