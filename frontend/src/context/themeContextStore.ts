import { createContext } from 'react';

export interface ThemeContextValue {
    theme: 'dark' | 'light';
    isDark: boolean;
    toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);
