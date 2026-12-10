import axiosInstance from './axios';

type RequestData = Record<string, unknown>;
type QueryParams = Record<string, unknown>;
type Id = string | number;

export const recruitmentService = {
  getNotifications: (params: QueryParams) =>
    axiosInstance.get('/notifications', { params }),

  markNotificationRead: (id: Id) =>
    axiosInstance.put(`/notifications/${id}/read`),

  markAllNotificationsRead: () =>
    axiosInstance.put('/notifications/read-all'),

  getPosterInterviews: () =>
    axiosInstance.get('/interviews/mine/poster'),

  getCandidateInterviews: () =>
    axiosInstance.get('/interviews/mine/candidate'),

  scheduleInterview: (applicationId: Id, data: RequestData) =>
    axiosInstance.post(`/interviews/applications/${applicationId}`, data),

  rescheduleInterview: (id: Id, data: RequestData) =>
    axiosInstance.put(`/interviews/${id}/reschedule`, data),

  cancelInterview: (id: Id) =>
    axiosInstance.put(`/interviews/${id}/cancel`),
};