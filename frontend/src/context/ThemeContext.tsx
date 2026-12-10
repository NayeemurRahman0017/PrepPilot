import {
    createContext,
    useContext,
    useEffect,
    useState,
} from 'react';

import type { ReactNode } from 'react';

type Theme = 'dark' | 'light';

interface ThemeContextValue {
    theme: Theme;
    isDark: boolean;
    toggleTheme: () => void;
}

interface ThemeProviderProps {
    children: ReactNode;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = 'careerai-theme';

export const ThemeProvider = ({ children }: ThemeProviderProps) => {
    const [theme, setTheme] = useState<Theme>(() => {
        // 1. Stored preference
        const stored = localStorage.getItem(STORAGE_KEY);

        if (stored === 'dark' || stored === 'light') {
            return stored;
        }

        // 2. OS preference
        return window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light';
    });

    // DaisyUI reads the theme directly from the root element.
    useEffect(() => {
        const root = document.documentElement;

        root.dataset.theme = theme;
        localStorage.setItem(STORAGE_KEY, theme);
    }, [theme]);

    const toggleTheme = () =>
        setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

    const isDark = theme === 'dark';

    return (
        <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = (): ThemeContextValue => {
    const ctx = useContext(ThemeContext);

    if (!ctx) {
        throw new Error('useTheme must be used inside <ThemeProvider>');
    }

    return ctx;
};