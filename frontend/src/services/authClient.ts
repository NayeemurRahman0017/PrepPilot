import { createAuthClient } from 'better-auth/react';

const apiOrigin = import.meta.env.VITE_API_URL
    ?.replace(/\/api\/?$/i, '')
    .replace(/\/+$/, '');

export const authClient = createAuthClient({
    ...(apiOrigin ? { baseURL: apiOrigin } : {}),
    fetchOptions: {
        credentials: 'include',
    },
});
