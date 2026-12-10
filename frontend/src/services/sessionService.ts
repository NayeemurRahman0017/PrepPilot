import axiosInstance from './axios';

export const sessionService = {
    getAll: () => axiosInstance.get('/sessions'),
    getById: (id) => axiosInstance.get(`/sessions/${id}`),
    create: (data) => axiosInstance.post('/sessions', data),
    update: (id, data) => axiosInstance.put(`/sessions/${id}`, data),
    delete: (id) => axiosInstance.delete(`/sessions/${id}`),
    generateQuestions: (id) =>
        axiosInstance.post(`/sessions/${id}/generate-questions`, undefined, { timeout: 70000 }),
};