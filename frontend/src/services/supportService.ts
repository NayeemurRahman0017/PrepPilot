import axiosInstance from './axios';

export const supportService = {
    getTickets: () => axiosInstance.get('/support'),
    createTicket: (data) => axiosInstance.post('/support', data),
    replyToTicket: (id, message) => axiosInstance.post(`/support/${id}/replies`, { message }),
};
