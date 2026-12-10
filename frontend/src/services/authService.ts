import axiosInstance from './axios';

export const authService = {
  register: (data: Record<string, unknown>) =>
    axiosInstance.post('/auth/register', data),

  login: (data: Record<string, unknown>) =>
    axiosInstance.post('/auth/login', data),

  logout: () => axiosInstance.post('/auth/logout'),

  getProfile: () => axiosInstance.get('/auth/profile'),

  updateProfile: (data: Record<string, unknown>) =>
    axiosInstance.put('/auth/profile', data),

  updatePassword: (data: Record<string, unknown>) =>
    axiosInstance.put('/auth/password', data),

  updateProfileImage: (image: string) =>
    axiosInstance.put('/auth/profile/image', { image }),

  getUserStats: () => axiosInstance.get('/auth/stats'),

  deleteAccount: (password: string) =>
    axiosInstance.delete('/auth/account', { data: { password } }),
};