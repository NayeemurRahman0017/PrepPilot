import { useTheme } from '../../context/ThemeContext';
import { LuMoon, LuSun } from 'react-icons/lu';

interface ThemeToggleProps {
    size?: 'sm' | 'md';
    className?: string;
}

const ThemeToggle = ({
    size = 'md',
    className = '',
}: ThemeToggleProps) => {
    const { isDark, toggleTheme } = useTheme();

    const dim = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
    const icon = size === 'sm' ? 'text-sm' : 'text-base';

    return (
        <label
            className={`
                swap swap-rotate ${dim} ${className}
                relative rounded-xl
                border border-[color:var(--border-color)]
                bg-[color:var(--bg-surface-2)]
                text-[color:var(--text-secondary)]
                hover:text-blue-500 hover:border-blue-400
                hover:bg-[color:var(--brand-light)]
                transition-all duration-200
                focus-within:outline-none focus-within:ring-2 focus-within:ring-blue-500
                overflow-hidden
            `}
        >
            <input
                type="checkbox"
                className="theme-controller sr-only"
                value="dark"
                checked={isDark}
                onChange={toggleTheme}
                aria-label={
                    isDark
                        ? 'Switch to light mode'
                        : 'Switch to dark mode'
                }
            />

            <LuSun className={`swap-off ${icon}`} aria-hidden="true" />
            <LuMoon className={`swap-on ${icon}`} aria-hidden="true" />
        </label>
    );
};

export default ThemeToggle;