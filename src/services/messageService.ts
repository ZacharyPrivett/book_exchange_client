import type { Conversation, DirectMessage } from '../types/messages';
import api from './api';

export const messageService = {
  getConversations: async (): Promise<Conversation[]> => {
    const response = await api.get<Conversation[]>('/messages/conversations');
    return response.data;
  },

  // Returns the most recent messages, oldest first.
  getHistory: async (userId: string): Promise<DirectMessage[]> => {
    const response = await api.get<DirectMessage[]>(`/messages/${userId}`);
    return response.data;
  },

  markRead: async (userId: string): Promise<void> => {
    await api.post(`/messages/${userId}/read`);
  },
};
