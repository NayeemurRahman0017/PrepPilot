import axiosInstance from './axios';

export const authService = {
    register: (data) => axiosInstance.post('/auth/register', data),
    login: (data) => axiosInstance.post('/auth/login', data),
    exchangeSession: (data = {}) => axiosInstance.post('/auth/token', data),
    logout: () => axiosInstance.post('/auth/logout'),
    getProfile: () => axiosInstance.get('/auth/profile'),
    updateProfile: (data) => axiosInstance.put('/auth/profile', data),
    updatePassword: (data) => axiosInstance.put('/auth/password', data),
    updateProfileImage: (image) => axiosInstance.put('/auth/profile/image', { image }),
    getUserStats: () => axiosInstance.get('/auth/stats'),
    deleteAccount: (password) => axiosInstance.delete('/auth/account', { data: { password } }),
};