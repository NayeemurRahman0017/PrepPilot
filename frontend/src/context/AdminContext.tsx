import {
    createContext,
    useState,
    useContext,
    useEffect,
} from 'react';

import type { ReactNode } from 'react';
import axios from 'axios';

import type {
    AxiosInstance,
    AxiosError,
    InternalAxiosRequestConfig,
} from 'axios';

export interface AdminUser {
    _id?: string;
    id?: string;
    name?: string;
    email?: string;
    role?: string;
    [key: string]: unknown;
}

interface AdminCredentials {
    email: string;
    password: string;
}

interface AdminContextValue {
    admin: AdminUser | null;
    loading: boolean;
    login: (
        credentials: AdminCredentials
    ) => Promise<
        | { success: true }
        | { success: false; error: string }
    >;
    logout: () => Promise<void>;
    adminAxios: AxiosInstance;
}

interface AdminProviderProps {
    children: ReactNode;
}

interface AdminAuthResponse {
    token: string;
    admin: AdminUser;
}

interface ApiErrorResponse {
    message?: string;
}

const AdminContext = createContext<AdminContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useAdmin = (): AdminContextValue => {
    const context = useContext(AdminContext);

    if (!context) {
        throw new Error('useAdmin must be used within AdminProvider');
    }

    return context;
};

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

adminAxios.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        const token = localStorage.getItem('adminToken');

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    }
);

adminAxios.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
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

export const AdminProvider = ({ children }: AdminProviderProps) => {
    const [admin, setAdmin] = useState<AdminUser | null>(() => {
        const storedAdmin = localStorage.getItem('adminUser');

        if (!storedAdmin) {
            return null;
        }

        try {
            return JSON.parse(storedAdmin) as AdminUser;
        } catch {
            localStorage.removeItem('adminUser');
            return null;
        }
    });
    const [loading, setLoading] = useState(() => {
        return Boolean(
            localStorage.getItem('adminToken') &&
            localStorage.getItem('adminUser')
        );
    });

    const logout = async (): Promise<void> => {
        try {
            await adminAxios.post('/admin/auth/logout');
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminUser');
            setAdmin(null);
        }
    };

    const validateToken = async (): Promise<void> => {
        try {
            const response = await adminAxios.get<{ admin: AdminUser }>(
                '/admin/auth/profile'
            );

            setAdmin(response.data.admin);

            localStorage.setItem(
                'adminUser',
                JSON.stringify(response.data.admin)
            );
        } catch {
            await logout();
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const token = localStorage.getItem('adminToken');
        const storedAdmin = localStorage.getItem('adminUser');

        if (token && storedAdmin) {
            void Promise.resolve().then(validateToken);
        }
    }, []);

    const login: AdminContextValue['login'] = async (credentials) => {
        try {
            const response = await adminAxios.post<AdminAuthResponse>(
                '/admin/auth/login',
                credentials
            );

            const { token, admin } = response.data;

            localStorage.setItem('adminToken', token);
            localStorage.setItem('adminUser', JSON.stringify(admin));

            setAdmin(admin);

            return { success: true };
        } catch (error) {
            const axiosError = error as AxiosError<ApiErrorResponse>;

            return {
                success: false,
                error: axiosError.response?.data?.message || 'Login failed',
            };
        }
    };

    return (
        <AdminContext.Provider
            value={{ admin, loading, login, logout, adminAxios }}
        >
            {children}
        </AdminContext.Provider>
    );
};

