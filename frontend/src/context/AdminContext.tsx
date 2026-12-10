import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import axios from 'axios';
import adminAxios from '../services/adminAxios';
import {
    AdminContext,
    type AdminContextValue,
    type AdminCredentials,
    type AdminUser,
} from './adminContextStore';

interface AdminAuthResponse {
    token: string;
    admin: AdminUser;
}

interface AdminProfileResponse {
    admin: AdminUser;
}

interface ApiErrorResponse {
    message?: string;
}

interface AdminProviderProps {
    children: ReactNode;
}

export const AdminProvider = ({ children }: AdminProviderProps) => {
    const [admin, setAdmin] = useState<AdminUser | null>(() => {
        const storedAdmin = localStorage.getItem('adminUser');
        return storedAdmin ? JSON.parse(storedAdmin) as AdminUser : null;
    });
    const [loading, setLoading] = useState(
        () => Boolean(localStorage.getItem('adminToken') && localStorage.getItem('adminUser'))
    );

    const logout = useCallback(async (): Promise<void> => {
        try {
            await adminAxios.post('/admin/auth/logout');
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminUser');
            setAdmin(null);
        }
    }, []);

    const validateToken = useCallback(async (): Promise<void> => {
        try {
            const response = await adminAxios.get<AdminProfileResponse>(
                '/admin/auth/profile'
            );
            setAdmin(response.data.admin);
            localStorage.setItem('adminUser', JSON.stringify(response.data.admin));
        } catch {
            await logout();
        } finally {
            setLoading(false);
        }
    }, [logout]);

    useEffect(() => {
        const token = localStorage.getItem('adminToken');
        const storedAdmin = localStorage.getItem('adminUser');

        if (token && storedAdmin) {
            void Promise.resolve().then(validateToken);
        }
    }, [validateToken]);

    const login = async (credentials: AdminCredentials) => {
        try {
            const response = await adminAxios.post<AdminAuthResponse>(
                '/admin/auth/login',
                credentials
            );
            const { token, admin: loggedInAdmin } = response.data;

            localStorage.setItem('adminToken', token);
            localStorage.setItem('adminUser', JSON.stringify(loggedInAdmin));
            setAdmin(loggedInAdmin);

            return { success: true as const };
        } catch (error: unknown) {
            const message = axios.isAxiosError<ApiErrorResponse>(error)
                ? error.response?.data?.message || 'Login failed'
                : 'Login failed';

            return { success: false as const, error: message };
        }
    };

    const value: AdminContextValue = {
        admin,
        loading,
        login,
        logout,
    };

    return (
        <AdminContext.Provider value={value}>
            {children}
        </AdminContext.Provider>
    );
};

