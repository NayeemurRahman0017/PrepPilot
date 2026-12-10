import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import axios, { type AxiosError } from 'axios';
import axiosInstance from '../services/axios';
import {
    AuthContext,
    type AuthContextValue,
    type AuthCredentials,
    type AuthUser,
} from './authContextStore';

interface AuthApiResponse {
    token: string;
    user: AuthUser;
}

interface ProfileApiResponse {
    user: AuthUser;
}

interface ApiErrorResponse {
    message?: string;
    error?: string;
}

interface AuthProviderProps {
    children: ReactNode;
}

const getStoredUser = (): AuthUser | null => {
    const storedUser = localStorage.getItem('user');
    return storedUser ? JSON.parse(storedUser) as AuthUser : null;
};

export const AuthProvider = ({ children }: AuthProviderProps) => {
    const [user, setUser] = useState<AuthUser | null>(getStoredUser);
    const [loading, setLoading] = useState(
        () => Boolean(localStorage.getItem('token') && localStorage.getItem('user'))
    );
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

    const logout = useCallback(async (): Promise<void> => {
        try {
            await axiosInstance.post('/auth/logout');
        } catch (logoutError) {
            console.error('Logout error:', logoutError);
        } finally {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setUser(null);
        }
    }, []);

    const validateToken = useCallback(async (): Promise<void> => {
        try {
            const response = await axiosInstance.get<ProfileApiResponse>(
                '/auth/profile'
            );
            const normalizedUser = normalizeUser(response.data.user);
            setUser(normalizedUser);
            localStorage.setItem('user', JSON.stringify(normalizedUser));
        } catch (validationError) {
            console.error('Token validation failed:', validationError);
            await logout();
        } finally {
            setLoading(false);
        }
    }, [logout]);

    useEffect(() => {
        if (localStorage.getItem('token') && localStorage.getItem('user')) {
            void Promise.resolve().then(validateToken);
        }
    }, [validateToken]);

    const signup: AuthContextValue['signup'] = async (userData) => {
        try {
            setLoading(true);
            setError(null);

            console.log('Attempting to register with:', {
                name: userData.name,
                email: userData.email,
            });

            const response = await axiosInstance.post<AuthApiResponse>(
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
        } catch (signupError: unknown) {
            const axiosError = signupError as AxiosError<ApiErrorResponse>;
            console.error('Signup error details:', {
                message: axiosError.message,
                response: axiosError.response?.data,
                status: axiosError.response?.status,
                config: axiosError.config,
            });

            const errorMessage =
                axios.isAxiosError<ApiErrorResponse>(signupError)
                    ? axiosError.response?.data?.message ||
                        axiosError.response?.data?.error ||
                        'Signup failed. Please try again.'
                    : 'Signup failed. Please try again.';
            setError(errorMessage);
            return { success: false, error: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    const login: AuthContextValue['login'] = async (
        credentials: AuthCredentials
    ) => {
        try {
            setLoading(true);
            setError(null);

            const response = await axiosInstance.post<AuthApiResponse>(
                '/auth/login',
                credentials
            );
            const { token } = response.data;
            const normalizedUser = normalizeUser(response.data.user);

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(normalizedUser));
            setUser(normalizedUser);
            return { success: true, user: normalizedUser };
        } catch (loginError: unknown) {
            const message = axios.isAxiosError<ApiErrorResponse>(loginError)
                ? loginError.response?.data?.message || 'Login failed'
                : 'Login failed';
            setError(message);
            return { success: false, error: message };
        } finally {
            setLoading(false);
        }
    };

    const updateUser = (updatedData: Partial<AuthUser>): void => {
        setUser((previousUser) => {
            const nextUser = { ...(previousUser || {}), ...updatedData };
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

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
