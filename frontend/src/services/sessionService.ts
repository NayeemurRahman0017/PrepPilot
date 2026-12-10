import axiosInstance from './axios';

export const sessionService = {
  getAll: () => axiosInstance.get('/sessions'),

  getById: (id: string | number) =>
    axiosInstance.get(`/sessions/${id}`),

  create: (data: Record<string, unknown>) =>
    axiosInstance.post('/sessions', data),

  update: (
    id: string | number,
    data: Record<string, unknown>
  ) => axiosInstance.put(`/sessions/${id}`, data),

  delete: (id: string | number) =>
    axiosInstance.delete(`/sessions/${id}`),

  generateQuestions: (id: string | number) =>
    axiosInstance.post(
      `/sessions/${id}/generate-questions`,
      undefined,
      { timeout: 70000 }
    ),
};