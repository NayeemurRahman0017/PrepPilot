import axiosInstance from './axios';

export const roadmapService = {
    getAll: () => axiosInstance.get('/roadmaps'),
    getById: (id) => axiosInstance.get(`/roadmaps/${id}`),
    generate: (data) => axiosInstance.post('/roadmaps', data),
    updateProgress: (id, completedItems) =>
        axiosInstance.put(`/roadmaps/${id}/progress`, { completedItems }),
    delete: (id) => axiosInstance.delete(`/roadmaps/${id}`),
};