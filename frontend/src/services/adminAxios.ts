import axios from 'axios';

const getAdminApiBaseUrl = (url?: string): string => {
    if (!url) {
        return '/api';
    }

    const normalizedUrl = url.replace(/\/+$/, '');
    return normalizedUrl.replace(/\/api$/i, '') + '/api';
};

const adminAxios = axios.create({
    baseURL: getAdminApiBaseUrl(import.meta.env.VITE_API_URL),
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
});

adminAxios.interceptors.request.use((config) => {
    const token = localStorage.getItem('adminToken');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

adminAxios.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminUser');
            if (
                window.location.pathname.startsWith('/admin') &&
                window.location.pathname !== '/admin/login'
            ) {
                window.location.href = '/admin/login';
            }
        }
        return Promise.reject(error);
    }
);

export default adminAxios;
