import { createContext } from 'react';

export interface AdminUser {
    _id?: string;
    id?: string;
    name?: string;
    email?: string;
    role?: string;
}

export interface AdminCredentials {
    email: string;
    password: string;
}

export interface AdminContextValue {
    admin: AdminUser | null;
    loading: boolean;
    login: (
        credentials: AdminCredentials
    ) => Promise<{ success: true } | { success: false; error: string }>;
    logout: () => Promise<void>;
}

export const AdminContext = createContext<AdminContextValue | null>(null);
