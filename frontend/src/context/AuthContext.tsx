import { createContext, useState, useContext, useEffect, type ReactNode } from 'react';
import axiosInstance from '../services/axios';

interface User {
    _id?: string;
    id?: string;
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
    [key: string]: any;
}

interface AuthContextType {
    user: User | null;
    loading: boolean;
    error: string | null;
    signup: (userData: any) => Promise<any>;
    login: (credentials: any) => Promise<any>;
    logout: () => Promise<void>;
    updateUser: (updatedData: Partial<User>) => void;
    setError: (error: string | null) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const normalizeUser = (user: User): User => ({
        ...user,
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        requestedRole: user.requestedRole,
        roleRequestStatus: user.roleRequestStatus,
        permissions: user.permissions || [],
        profileImage: user.profileImage,
        phone: user.phone,
        location: user.location,
        bio: user.bio,
        jobTitle: user.jobTitle,
        company: user.company,
        website: user.website,
        linkedin: user.linkedin,
        github: user.github,
        twitter: user.twitter,
        portfolio: user.portfolio,
        skills: user.skills || [],
        languages: user.languages || [],
        preferences: user.preferences || {},
        createdAt: user.createdAt,
    });

    useEffect(() => {
        const token = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');

        if (token && storedUser) {
            setUser(JSON.parse(storedUser));
            validateToken();
        } else {
            setLoading(false);
        }
    }, []);

    const validateToken = async () => {
        try {
            const response = await axiosInstance.get('/auth/profile');
            const normalizedUser = normalizeUser(response.data.user);
            setUser(normalizedUser);
            localStorage.setItem('user', JSON.stringify(normalizedUser));
        } catch (error) {
            console.error('Token validation failed:', error);
            logout();
        } finally {
            setLoading(false);
        }
    };

    const signup = async (userData: any) => {
        try {
            setLoading(true);
            setError(null);

            console.log('Attempting to register with:', {
                name: userData.name,
                email: userData.email
            });

            const response = await axiosInstance.post('/auth/register', userData);
            console.log('Registration response:', response.data);

            const { token } = response.data;
            const normalizedUser = normalizeUser(response.data.user);

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(normalizedUser));
            setUser(normalizedUser);
            return { success: true, user: normalizedUser };

        } catch (error: any) {
            console.error('Signup error details:', {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status,
                config: error.config,
            });

            const errorMessage = error.response?.data?.message ||
                error.response?.data?.error ||
                'Signup failed. Please try again.';

            setError(errorMessage);
            return { success: false, error: errorMessage };

        } finally {
            setLoading(false);
        }
    };

    const login = async (credentials: any) => {
        try {
            setLoading(true);
            setError(null);

            const response = await axiosInstance.post('/auth/login', credentials);
            const { token } = response.data;
            const normalizedUser = normalizeUser(response.data.user);

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(normalizedUser));
            setUser(normalizedUser);
            return { success: true, user: normalizedUser };

        } catch (error: any) {
            const errorMessage = error.response?.data?.message || 'Login failed';
            setError(errorMessage);
            return { success: false, error: errorMessage };

        } finally {
            setLoading(false);
        }
    };

    const logout = async () => {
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

    const updateUser = (updatedData: Partial<User>) => {
        setUser((prev) => {
            const nextUser = { ...(prev || {}), ...updatedData };
            localStorage.setItem('user', JSON.stringify(nextUser));
            return nextUser;
        });
    };

    const value: AuthContextType = {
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