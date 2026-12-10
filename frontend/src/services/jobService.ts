import axiosInstance from './axios';

export const jobService = {
    search: (params) => axiosInstance.get('/jobs/search', { params }),
    getPlatformJobs: (params) => axiosInstance.get('/jobs/platform', { params }),
    searchWithMatch: (data) => axiosInstance.post('/jobs/search-with-match', data),
    getJobDetails: (jobId) => axiosInstance.get(`/jobs/${jobId}`),
    getMatchReport: (jobId, resumeId) => axiosInstance.post(`/jobs/${jobId}/match`, { resumeId }),
    matchDescription: (data) => axiosInstance.post('/jobs/match-description', data),

    saveJob: (data) => axiosInstance.post('/jobs/saved', data),
    getSavedJobs: () => axiosInstance.get('/jobs/saved/list'),
    removeSavedJob: (id) => axiosInstance.delete(`/jobs/saved/${id}`),

    createApplication: (data) => axiosInstance.post('/jobs/applications', data),
    getApplications: () => axiosInstance.get('/jobs/applications/list'),
    updateApplicationStatus: (id, data) => axiosInstance.put(`/jobs/applications/${id}/status`, data),
    deleteApplication: (id) => axiosInstance.delete(`/jobs/applications/${id}`),

    createInternalJob: (data) => axiosInstance.post('/jobs', data),
    getMyJobs: () => axiosInstance.get('/jobs/mine/list'),
    getMyJobApplicants: (jobId, params) => axiosInstance.get(`/jobs/mine/${jobId}/applications`, { params }),
    updateMyJob: (id, data) => axiosInstance.put(`/jobs/mine/${id}`, data),
    deleteMyJob: (id) => axiosInstance.delete(`/jobs/mine/${id}`),
};