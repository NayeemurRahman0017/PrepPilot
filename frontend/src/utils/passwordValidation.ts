export const validateStrongPassword = (password: string): string | null => {
    if (typeof password !== 'string' || password.length < 8) {
        return 'Password must be at least 8 characters';
    }

    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
        return 'Password must contain uppercase and lowercase letters';
    }

    if (!/\d/.test(password)) {
        return 'Password must contain at least one number';
    }

    if (!/[^a-zA-Z0-9]/.test(password)) {
        return 'Password must contain at least one special character';
    }

    return null;
};