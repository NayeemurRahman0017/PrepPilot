import axiosInstance from './axios';

type RequestData = Record<string, unknown>;
type QueryParams = Record<string, unknown>;
type Id = string | number;

export const jobService = {
  search: (params: QueryParams) =>
    axiosInstance.get('/jobs/search', { params }),

  getPlatformJobs: (params: QueryParams) =>
    axiosInstance.get('/jobs/platform', { params }),

  searchWithMatch: (data: RequestData) =>
    axiosInstance.post('/jobs/search-with-match', data),

  getJobDetails: (jobId: Id) =>
    axiosInstance.get(`/jobs/${jobId}`),

  getMatchReport: (jobId: Id, resumeId: Id) =>
    axiosInstance.post(`/jobs/${jobId}/match`, { resumeId }),

  matchDescription: (data: RequestData) =>
    axiosInstance.post('/jobs/match-description', data),

  saveJob: (data: RequestData) =>
    axiosInstance.post('/jobs/saved', data),

  getSavedJobs: () =>
    axiosInstance.get('/jobs/saved/list'),

  removeSavedJob: (id: Id) =>
    axiosInstance.delete(`/jobs/saved/${id}`),

  createApplication: (data: RequestData) =>
    axiosInstance.post('/jobs/applications', data),

  getApplications: () =>
    axiosInstance.get('/jobs/applications/list'),

  updateApplicationStatus: (id: Id, data: RequestData) =>
    axiosInstance.put(`/jobs/applications/${id}/status`, data),

  deleteApplication: (id: Id) =>
    axiosInstance.delete(`/jobs/applications/${id}`),

  createInternalJob: (data: RequestData) =>
    axiosInstance.post('/jobs', data),

  getMyJobs: () =>
    axiosInstance.get('/jobs/mine/list'),

  getMyJobApplicants: (jobId: Id, params: QueryParams) =>
    axiosInstance.get(`/jobs/mine/${jobId}/applications`, { params }),

  updateMyJob: (id: Id, data: RequestData) =>
    axiosInstance.put(`/jobs/mine/${id}`, data),

  deleteMyJob: (id: Id) =>
    axiosInstance.delete(`/jobs/mine/${id}`),
};