import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';

let auth;

export const initializeAuth = (database) => {
    if (!database) {
        throw new Error('MongoDB must be connected before initializing Better Auth.');
    }

    const secret = process.env.BETTER_AUTH_SECRET?.trim();
    if (!secret) {
        throw new Error('BETTER_AUTH_SECRET must be set before starting the backend.');
    }
    const baseURL = process.env.BETTER_AUTH_URL?.trim();
    if (!baseURL) {
        throw new Error('BETTER_AUTH_URL must be set before starting the backend.');
    }

    const frontendOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
        .split(',')
        .map((origin) => origin.trim().replace(/\/+$/, ''))
        .filter(Boolean);
    const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    const isProduction = process.env.NODE_ENV === 'production';

    auth = betterAuth({
        appName: 'PrepPilot',
        baseURL,
        basePath: '/api/auth',
        secret,
        trustedOrigins: [...frontendOrigins, 'http://localhost:5173', 'http://127.0.0.1:5173'],
        database: mongodbAdapter(database),
        user: { modelName: 'auth_user' },
        session: { modelName: 'auth_session' },
        account: { modelName: 'auth_account' },
        verification: { modelName: 'auth_verification' },
        emailAndPassword: {
            enabled: true,
            minPasswordLength: 8,
        },
        socialProviders: googleClientId && googleClientSecret
            ? {
                google: {
                    clientId: googleClientId,
                    clientSecret: googleClientSecret,
                },
            }
            : {},
        advanced: {
            defaultCookieAttributes: {
                sameSite: isProduction ? 'none' : 'lax',
                secure: isProduction,
                httpOnly: true,
            },
        },
    });

    return auth;
};

export const getAuth = () => {
    if (!auth) {
        throw new Error('Better Auth has not been initialized.');
    }

    return auth;
};
