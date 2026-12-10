import axiosInstance from './axios';

export const aptitudeService = {
  generate: (data) => axiosInstance.post('/aptitude/generate', data, { timeout: 65000 }),
  submit: (data) => axiosInstance.post('/aptitude/submit', data, { timeout: 40000 }),
  getResults: (id) => axiosInstance.get(`/aptitude/${id}/results`),
  getHistory: () => axiosInstance.get('/aptitude/history'),
  delete: (id) => axiosInstance.delete(`/aptitude/${id}`),
};