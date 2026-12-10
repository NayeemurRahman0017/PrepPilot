import { createContext, useState, useContext, useEffect, type ReactNode } from 'react';
import axios from 'axios';

interface Admin {
    _id?: string;
    id?: string;
    name?: string;
    email?: string;
    role?: string;
    [key: string]: any;
}

interface AdminContextType {
    admin: Admin | null;
    loading: boolean;
    login: (credentials: any) => Promise<any>;
    logout: () => Promise<void>;
    adminAxios: typeof adminAxios;
}

const AdminContext = createContext<AdminContextType | null>(null);

export const useAdmin = (): AdminContextType => {
    const context = useContext(AdminContext);
    if (!context) {
        throw new Error('useAdmin must be used within AdminProvider');
    }
    return context;
};

const getAdminApiBaseUrl = (url?: string) => {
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

export const AdminProvider = ({ children }: { children: ReactNode }) => {
    const [admin, setAdmin] = useState<Admin | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('adminToken');
        const storedAdmin = localStorage.getItem('adminUser');

        if (token && storedAdmin) {
            setAdmin(JSON.parse(storedAdmin));
            validateToken();
        } else {
            setLoading(false);
        }
    }, []);

    const validateToken = async () => {
        try {
            const response = await adminAxios.get('/admin/auth/profile');
            setAdmin(response.data.admin);
            localStorage.setItem('adminUser', JSON.stringify(response.data.admin));
        } catch (error) {
            logout();
        } finally {
            setLoading(false);
        }
    };

    const login = async (credentials: any) => {
        try {
            const response = await adminAxios.post('/admin/auth/login', credentials);
            const { token, admin } = response.data;

            localStorage.setItem('adminToken', token);
            localStorage.setItem('adminUser', JSON.stringify(admin));
            setAdmin(admin);

            return { success: true };

        } catch (error: any) {
            return {
                success: false,
                error: error.response?.data?.message || 'Login failed',
            };
        }
    };

    const logout = async () => {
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

    return (
        <AdminContext.Provider
            value={{ admin, loading, login, logout, adminAxios }}
        >
            {children}
        </AdminContext.Provider>
    );
};

export { adminAxios };