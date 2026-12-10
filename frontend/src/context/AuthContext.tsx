import {
    createContext,
    useState,
    useContext,
    useEffect,
} from 'react';

import type { ReactNode } from 'react';
import type { AxiosError } from 'axios';

import axiosInstance from '../services/axios';

export interface AuthUser {
    id?: string;
    _id?: string;
    name?: string;
    email?: string;
    role?: string;
    requestedRole?: string;
    roleRequestStatus?: string;
    permissions?: string[];
    profileImage?: string;
    phone?: string;
    location?: string;
    bio?: string;
    jobTitle?: string;
    company?: string;
    website?: string;
    linkedin?: string;
    github?: string;
    twitter?: string;
    portfolio?: string;
    skills?: string[];
    languages?: string[];
    preferences?: Record<string, unknown>;
    createdAt?: string;
    [key: string]: unknown;
}

interface AuthCredentials {
    email: string;
    password: string;
    [key: string]: unknown;
}

interface AuthContextValue {
    user: AuthUser | null;
    loading: boolean;
    error: string | null;
    signup: (
        userData: Record<string, unknown>
    ) => Promise<
        | { success: true; user: AuthUser }
        | { success: false; error: string }
    >;
    login: (
        credentials: AuthCredentials
    ) => Promise<
        | { success: true; user: AuthUser }
        | { success: false; error: string }
    >;
    logout: () => Promise<void>;
    updateUser: (updatedData: Partial<AuthUser>) => void;
    setError: (error: string | null) => void;
}

interface AuthProviderProps {
    children: ReactNode;
}

interface AuthResponse {
    token: string;
    user: AuthUser;
}

interface ApiErrorResponse {
    message?: string;
    error?: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const useAuth = (): AuthContextValue => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }

    return context;
};

export const AuthProvider = ({ children }: AuthProviderProps) => {
    const [user, setUser] = useState<AuthUser | null>(() => {
        const storedUser = localStorage.getItem('user');

        if (!storedUser) {
            return null;
        }

        try {
            return JSON.parse(storedUser) as AuthUser;
        } catch {
            localStorage.removeItem('user');
            return null;
        }
    });
    const [loading, setLoading] = useState(() => (
        Boolean(localStorage.getItem('token') && localStorage.getItem('user'))
    ));
    const [error, setError] = useState<string | null>(null);

    const normalizeUser = (userData: AuthUser): AuthUser => ({
        ...userData,
        id: userData._id || userData.id,
        name: userData.name,
        email: userData.email,
        role: userData.role,
        requestedRole: userData.requestedRole,
        roleRequestStatus: userData.roleRequestStatus,
        permissions: userData.permissions || [],
        profileImage: userData.profileImage,
        phone: userData.phone,
        location: userData.location,
        bio: userData.bio,
        jobTitle: userData.jobTitle,
        company: userData.company,
        website: userData.website,
        linkedin: userData.linkedin,
        github: userData.github,
        twitter: userData.twitter,
        portfolio: userData.portfolio,
        skills: userData.skills || [],
        languages: userData.languages || [],
        preferences: userData.preferences || {},
        createdAt: userData.createdAt,
    });

    const logout = async (): Promise<void> => {
        try {
            await axiosInstance.post('/auth/logout');
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setUser(null);
        }
    };

    const validateToken = async (): Promise<void> => {
        try {
            const response = await axiosInstance.get<{ user: AuthUser }>(
                '/auth/profile'
            );

            const normalizedUser = normalizeUser(response.data.user);

            setUser(normalizedUser);
            localStorage.setItem('user', JSON.stringify(normalizedUser));
        } catch (error) {
            console.error('Token validation failed:', error);
            await logout();
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const token = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');

        if (token && storedUser) {
            const timeoutId = window.setTimeout(() => {
                void validateToken();
            }, 0);

            return () => window.clearTimeout(timeoutId);
        }
    }, []);

    const signup: AuthContextValue['signup'] = async (userData) => {
        try {
            setLoading(true);
            setError(null);

            console.log('Attempting to register with:', {
                name: userData.name,
                email: userData.email,
            });

            const response = await axiosInstance.post<AuthResponse>(
                '/auth/register',
                userData
            );

            console.log('Registration response:', response.data);

            const { token } = response.data;
            const normalizedUser = normalizeUser(response.data.user);

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(normalizedUser));

            setUser(normalizedUser);

            return { success: true, user: normalizedUser };
        } catch (error) {
            const axiosError = error as AxiosError<ApiErrorResponse>;

            console.error('Signup error details:', {
                message: axiosError.message,
                response: axiosError.response?.data,
                status: axiosError.response?.status,
                config: axiosError.config,
            });

            const errorMessage =
                axiosError.response?.data?.message ||
                axiosError.response?.data?.error ||
                'Signup failed. Please try again.';

            setError(errorMessage);

            return { success: false, error: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    const login: AuthContextValue['login'] = async (credentials) => {
        try {
            setLoading(true);
            setError(null);

            const response = await axiosInstance.post<AuthResponse>(
                '/auth/login',
                credentials
            );

            const { token } = response.data;
            const normalizedUser = normalizeUser(response.data.user);

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(normalizedUser));

            setUser(normalizedUser);

            return { success: true, user: normalizedUser };
        } catch (error) {
            const axiosError = error as AxiosError<ApiErrorResponse>;

            const errorMessage =
                axiosError.response?.data?.message || 'Login failed';

            setError(errorMessage);

            return { success: false, error: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    const updateUser = (updatedData: Partial<AuthUser>): void => {
        setUser((prev) => {
            const nextUser = { ...(prev || {}), ...updatedData };

            localStorage.setItem('user', JSON.stringify(nextUser));

            return nextUser;
        });
    };

    const value: AuthContextValue = {
        user,
        loading,
        error,
        signup,
        login,
        logout,
        updateUser,
        setError,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};