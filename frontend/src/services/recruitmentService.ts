import axiosInstance from './axios';

export const recruitmentService = {
    getNotifications: (params) => axiosInstance.get('/notifications', { params }),
    markNotificationRead: (id) => axiosInstance.put(`/notifications/${id}/read`),
    markAllNotificationsRead: () => axiosInstance.put('/notifications/read-all'),

    getPosterInterviews: () => axiosInstance.get('/interviews/mine/poster'),
    getCandidateInterviews: () => axiosInstance.get('/interviews/mine/candidate'),
    scheduleInterview: (applicationId, data) => axiosInstance.post(`/interviews/applications/${applicationId}`, data),
    rescheduleInterview: (id, data) => axiosInstance.put(`/interviews/${id}/reschedule`, data),
    cancelInterview: (id) => axiosInstance.put(`/interviews/${id}/cancel`),
};