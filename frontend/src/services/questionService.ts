import axiosInstance from './axios';

export const questionService = {
    getBySession: (sessionId) =>
        axiosInstance.get(`/questions/session/${sessionId}`),

    create: (sessionId, data) =>
        axiosInstance.post(`/questions/session/${sessionId}`, data),

    update: (id, data) =>
        axiosInstance.put(`/questions/${id}`, data),

    delete: (id) =>
        axiosInstance.delete(`/questions/${id}`),

    getById: (id) =>
        axiosInstance.get(`/questions/${id}`),

    explainConcept: (concept) =>
        axiosInstance.post('/questions/explain', { concept }),
};