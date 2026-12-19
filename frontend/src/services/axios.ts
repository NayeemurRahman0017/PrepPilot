import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL;

const getApiBaseUrl = (url) => {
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

export default axiosInstance;