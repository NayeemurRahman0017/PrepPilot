/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
    theme: {
        extend: {
            colors: {
                primary: {
                    50:  '#f0fdfa',
                    100: '#ccfbf1',
                    200: '#99f6e4',
                    300: '#5eead4',
                    400: '#2dd4bf',
                    500: '#14b8a6',
                    600: '#0d9488',
                    700: '#0f766e',
                    800: '#115e59',
                    900: '#134e4a',
                    950: '#042f2e',
                },
                surface: {
                    0: '#ffffff',
                    1: '#f8fafc',
                    2: '#f1f5f9',
                    3: '#e2e8f0',
                },
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
            },
            animation: {
                'fade-in':       'fadeIn .25s ease-out',
                'slide-up':      'slideUp .3s ease-out',
                'slide-in-left': 'slideInLeft .25s ease-out',
                'pulse-slow':    'pulse 3s cubic-bezier(.4,0,.6,1) infinite',
                'float':         'float 4s ease-in-out infinite',
                'shimmer':       'shimmer 1.6s infinite',
                'glow-pulse':    'glowPulse 2.5s ease-in-out infinite',
            },
            keyframes: {
                fadeIn:      { from: { opacity: '0' },                                      to: { opacity: '1' } },
                slideUp:     { from: { transform: 'translateY(20px)', opacity: '0' },       to: { transform: 'translateY(0)', opacity: '1' } },
                slideInLeft: { from: { transform: 'translateX(-16px)', opacity: '0' },      to: { transform: 'translateX(0)',  opacity: '1' } },
                float:       { '0%,100%': { transform: 'translateY(0px)' },                 '50%': { transform: 'translateY(-10px)' } },
                shimmer:     { '0%': { backgroundPosition: '-200% 0' },                     '100%': { backgroundPosition: '200% 0' } },
                glowPulse:   { '0%,100%': { boxShadow: '0 0 20px rgba(13, 148, 136,.3)' },    '50%': { boxShadow: '0 0 40px rgba(13, 148, 136,.6)' } },
            },
            boxShadow: {
                'card':        '0 1px 3px rgba(0,0,0,.06), 0 4px 16px rgba(0,0,0,.04)',
                'card-hover':  '0 4px 24px rgba(13, 148, 136,.12)',
                'card-dark':   '0 1px 3px rgba(0,0,0,.3), 0 4px 16px rgba(0,0,0,.2)',
                'glow-teal':   '0 0 24px rgba(20, 184, 166,.35)',
                'glow-teal-lg':'0 0 48px rgba(20, 184, 166,.5)',
                'sidebar':     '2px 0 12px rgba(0,0,0,.06)',
            },
            backgroundImage: {
                'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
                'grid-light': "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='32' height='32' fill='none' stroke='rgb(148 163 184 / .1)'%3e%3cpath d='M0 .5H31.5V32'/%3e%3c/svg%3e\")",
                'grid-dark':  "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='32' height='32' fill='none' stroke='rgb(255 255 255 / .05)'%3e%3cpath d='M0 .5H31.5V32'/%3e%3c/svg%3e\")",
            },
        },
    },
    plugins: [
        require('@tailwindcss/typography'),
    ],
};
