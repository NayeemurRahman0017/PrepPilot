import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL;

const getApiBaseUrl = (url?: string): string => {
    if (!url) {
        return '/api';
    }

    const normalizedUrl = url.replace(/\/+$/, '');
    return normalizedUrl.replace(/\/api$/i, '') + '/api';
};

const axiosInstance = axios.create({
    baseURL: getApiBaseUrl(API_URL),
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 30000,
});

// Request interceptor
axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor
axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }

        return Promise.reject(error);
    }
);

export default axiosInstance;