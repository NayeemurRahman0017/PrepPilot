import axiosInstance from './axios';

export const roadmapService = {
  getAll: () => axiosInstance.get('/roadmaps'),

  getById: (id: string | number) =>
    axiosInstance.get(`/roadmaps/${id}`),

  generate: (data: Record<string, unknown>) =>
    axiosInstance.post('/roadmaps', data),

  updateProgress: (
    id: string | number,
    completedItems: unknown[]
  ) =>
    axiosInstance.put(`/roadmaps/${id}/progress`, {
      completedItems,
    }),

  delete: (id: string | number) =>
    axiosInstance.delete(`/roadmaps/${id}`),
};