import axiosInstance from './axios';

export const resumeService = {
    getAll: () => axiosInstance.get('/resumes'),
    getById: (id) => axiosInstance.get(`/resumes/${id}`),
    create: (data) => axiosInstance.post('/resumes', data),
    update: (id, data) => axiosInstance.put(`/resumes/${id}`, data),
    delete: (id) => axiosInstance.delete(`/resumes/${id}`),
    restore: (id) => axiosInstance.post(`/resumes/${id}/restore`),
    analyze: (id) => axiosInstance.post(`/resumes/${id}/analyze`),
    analyzeUpload: (file) => {
        const formData = new FormData();
        formData.append('resume', file);
        return axiosInstance.post('/resumes/analyze-upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },
    getAdvancedSuggestions: (id) => axiosInstance.post(`/resumes/${id}/advanced-suggestions`),
};