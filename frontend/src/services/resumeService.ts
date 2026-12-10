import axiosInstance from './axios';

type RequestData = Record<string, unknown>;
type Id = string | number;

export const resumeService = {
  getAll: () =>
    axiosInstance.get('/resumes'),

  getById: (id: Id) =>
    axiosInstance.get(`/resumes/${id}`),

  create: (data: RequestData) =>
    axiosInstance.post('/resumes', data),

  update: (id: Id, data: RequestData) =>
    axiosInstance.put(`/resumes/${id}`, data),

  delete: (id: Id) =>
    axiosInstance.delete(`/resumes/${id}`),

  restore: (id: Id) =>
    axiosInstance.post(`/resumes/${id}/restore`),

  analyze: (id: Id) =>
    axiosInstance.post(`/resumes/${id}/analyze`),

  analyzeUpload: (file: File) => {
    const formData = new FormData();
    formData.append('resume', file);

    return axiosInstance.post('/resumes/analyze-upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getAdvancedSuggestions: (id: Id) =>
    axiosInstance.post(`/resumes/${id}/advanced-suggestions`),
};
