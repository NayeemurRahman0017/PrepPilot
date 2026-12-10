import axiosInstance from './axios';

export const questionService = {
  getBySession: (sessionId: string | number) =>
    axiosInstance.get(`/questions/session/${sessionId}`),

  create: (
    sessionId: string | number,
    data: Record<string, unknown>
  ) => axiosInstance.post(`/questions/session/${sessionId}`, data),

  update: (
    id: string | number,
    data: Record<string, unknown>
  ) => axiosInstance.put(`/questions/${id}`, data),

  delete: (id: string | number) =>
    axiosInstance.delete(`/questions/${id}`),

  getById: (id: string | number) =>
    axiosInstance.get(`/questions/${id}`),

  explainConcept: (concept: string) =>
    axiosInstance.post('/questions/explain', { concept }),
};