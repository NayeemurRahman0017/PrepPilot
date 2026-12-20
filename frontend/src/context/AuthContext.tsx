import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import axios from 'axios';
import axiosInstance from '../services/axios';
import { authClient } from '../services/authClient';
import {
    AuthContext,
    type AuthContextValue,
    type AuthCredentials,
    type AuthUser,
} from './authContextStore';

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

const normalizeUser = (userData: AuthUser): AuthUser => ({
    ...userData,
    id: userData._id || userData.id,
    permissions: userData.permissions || [],
    skills: userData.skills || [],
    languages: userData.languages || [],
    preferences: userData.preferences || {},
});

const getErrorMessage = (error: unknown, fallback: string): string => {
    if (axios.isAxiosError<ApiErrorResponse>(error)) {
        return error.response?.data?.message || error.response?.data?.error || fallback;
    }

    return error instanceof Error ? error.message : fallback;
};

export const AuthProvider = ({ children }: AuthProviderProps) => {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const setAuthenticatedUser = useCallback((userData: AuthUser) => {
        const normalizedUser = normalizeUser(userData);
        localStorage.setItem('user', JSON.stringify(normalizedUser));
        setUser(normalizedUser);
        return normalizedUser;
    }, []);

    const loadProfile = useCallback(async () => {
        const response = await axiosInstance.get<ProfileApiResponse>('/auth/profile');
        return setAuthenticatedUser(response.data.user);
    }, [setAuthenticatedUser]);

    const validateToken = useCallback(async (): Promise<void> => {
        try {
            // Ask Better Auth first: get-session answers 200 (with null when
            // signed out), so an anonymous page load never produces a 401.
            const session = await authClient.getSession();

            if (session.data) {
                // A session exists — exchange it for the app token BEFORE
                // fetching the profile, so /auth/profile is never probed
                // without credentials. The endpoint is idempotent, so this is
                // safe to run on every page load.
                try {
                    await axiosInstance.post('/auth/token');
                } catch {
                    // Exchange failed — an existing token cookie may still be
                    // valid, so fall through and let the profile call decide.
                }

                await loadProfile();
            } else if (!session.error) {
                // Confirmed signed out: no session and no error.
                throw new Error('No active session');
            } else {
                // Session check itself failed (network/server) — fall back to
                // the app token cookie rather than signing the user out.
                await loadProfile();
            }
        } catch {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, [loadProfile]);

    useEffect(() => {
        const validationTimer = window.setTimeout(() => {
            void validateToken();
        }, 0);

        return () => window.clearTimeout(validationTimer);
    }, [validateToken]);

    const logout = useCallback(async (): Promise<void> => {
        try {
            await authClient.signOut();
            await axiosInstance.post('/auth/logout');
        } catch (logoutError) {
            console.error('Logout error:', logoutError);
        } finally {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setUser(null);
        }
    }, []);

    const signup: AuthContextValue['signup'] = async (userData) => {
        setLoading(true);
        setError(null);
        try {
            const result = await authClient.signUp.email({
                name: String(userData.name || ''),
                email: String(userData.email || ''),
                password: String(userData.password || ''),
            });
            if (result.error) {
                throw new Error(result.error.message);
            }

            await axiosInstance.post('/auth/token', {
                accountType: userData.accountType || 'user',
                company: userData.company || '',
            });
            const normalizedUser = await loadProfile();
            return { success: true, user: normalizedUser };
        } catch (signupError) {
            const errorMessage = getErrorMessage(signupError, 'Signup failed. Please try again.');
            setError(errorMessage);
            return { success: false, error: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    const login: AuthContextValue['login'] = async (credentials: AuthCredentials) => {
        setLoading(true);
        setError(null);
        try {
            const result = await authClient.signIn.email(credentials);
            if (result.error) {
                try {
                    const legacyResponse = await axiosInstance.post<{
                        user: AuthUser;
                    }>('/auth/login', credentials);
                    const normalizedUser = setAuthenticatedUser(legacyResponse.data.user);
                    return { success: true, user: normalizedUser };
                } catch (legacyError) {
                    throw new Error(getErrorMessage(legacyError, result.error.message));
                }
            }

            await axiosInstance.post('/auth/token');
            const normalizedUser = await loadProfile();
            return { success: true, user: normalizedUser };
        } catch (loginError) {
            const message = getErrorMessage(loginError, 'Login failed');
            setError(message);
            return { success: false, error: message };
        } finally {
            setLoading(false);
        }
    };

    const signInWithGoogle: AuthContextValue['signInWithGoogle'] = async () => {
        setError(null);
        try {
            const result = await authClient.signIn.social({
                provider: 'google',
                callbackURL: `${window.location.origin}/dashboard`,
            });
            if (result.error) {
                throw new Error(result.error.message);
            }
            return { success: true };
        } catch (googleError) {
            const message = getErrorMessage(googleError, 'Google sign-in failed');
            setError(message);
            return { success: false, error: message };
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
        signInWithGoogle,
        logout,
        updateUser,
        setError,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
