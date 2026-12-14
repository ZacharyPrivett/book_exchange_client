import type { AcceptLegalRequest, LegalStatus } from '../types/legal';
import api from './api';

export const legalService = {
  getStatus: async (): Promise<LegalStatus> => {
    const response = await api.get<LegalStatus>('/legal/status');
    return response.data;
  },

  accept: async (request: AcceptLegalRequest): Promise<LegalStatus> => {
    const response = await api.post<LegalStatus>('/legal/accept', request);
    return response.data;
  },
};
