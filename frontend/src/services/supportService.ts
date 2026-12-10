import axiosInstance from './axios';

type RequestData = Record<string, unknown>;
type Id = string | number;

export const supportService = {
  getTickets: () =>
    axiosInstance.get('/support'),

  createTicket: (data: RequestData) =>
    axiosInstance.post('/support', data),

  replyToTicket: (id: Id, message: string) =>
    axiosInstance.post(`/support/${id}/replies`, { message }),
};