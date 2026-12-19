import { createContext } from 'react';
import type { Dispatch, SetStateAction } from 'react';

export interface AuthUser {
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
    [key: string]: unknown;
}

export interface AuthCredentials {
    email: string;
    password: string;
    [key: string]: unknown;
}

export type AuthResult =
    | { success: true; user: AuthUser }
    | { success: false; error: string };

export interface AuthContextValue {
    user: AuthUser | null;
    loading: boolean;
    error: string | null;
    signup: (userData: Record<string, unknown>) => Promise<AuthResult>;
    login: (credentials: AuthCredentials) => Promise<AuthResult>;
    signInWithGoogle: () => Promise<{ success: boolean; error?: string }>;
    logout: () => Promise<void>;
    updateUser: (updatedData: Partial<AuthUser>) => void;
    setError: Dispatch<SetStateAction<string | null>>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
