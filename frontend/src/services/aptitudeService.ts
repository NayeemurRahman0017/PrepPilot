import axiosInstance from './axios';

export const aptitudeService = {
  generate: (data: Record<string, unknown>) =>
    axiosInstance.post('/aptitude/generate', data, { timeout: 65000 }),

  submit: (data: Record<string, unknown>) =>
    axiosInstance.post('/aptitude/submit', data, { timeout: 40000 }),

  getResults: (id: string | number) =>
    axiosInstance.get(`/aptitude/${id}/results`),

  getHistory: () => axiosInstance.get('/aptitude/history'),

  delete: (id: string | number) =>
    axiosInstance.delete(`/aptitude/${id}`),
};