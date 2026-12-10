import { Link } from 'react-router-dom';
import {
    FaDiscord,
    FaFacebook,
    FaGithub,
    FaLinkedin,
    FaReddit,
    FaTwitter,
} from 'react-icons/fa6';
import { LuBriefcase } from 'react-icons/lu';

const socials = [
    { icon: FaTwitter, href: 'https://x.com', label: 'Twitter' },
    { icon: FaLinkedin, href: 'https://linkedin.com', label: 'LinkedIn' },
    { icon: FaGithub, href: 'https://github.com', label: 'GitHub' },
    { icon: FaDiscord, href: 'https://discord.com', label: 'Discord' },
    { icon: FaFacebook, href: 'https://facebook.com', label: 'Facebook' },
    { icon: FaReddit, href: 'https://reddit.com', label: 'Reddit' },
];

const footerLinks = [
    {
        heading: 'Product',
        links: [
            { label: 'Dashboard', to: '/dashboard' },
            { label: 'Resume Builder', to: '/resume' },
            { label: 'Interview Prep', to: '/interview' },
            { label: 'Career Roadmap', to: '/roadmap' },
            { label: 'Aptitude Tests', to: '/aptitude' },
        ],
    },
    {
        heading: 'Jobs',
        links: [
            { label: 'Find Jobs', to: '/jobs' },
            { label: 'Saved Jobs', to: '/saved-jobs' },
            { label: 'Applications', to: '/applications' },
        ],
    },
    {
        heading: 'Company',
        links: [
            { label: 'Pricing', to: '/pricing' },
            { label: 'Contact', to: '/contact' },
            { label: 'Privacy Policy', to: '#' },
            { label: 'Terms of Service', to: '#' },
        ],
    },
];

const Footer = () => {
    const year = new Date().getFullYear();

    return (
        <footer className="border-t border-[color:var(--border-color)] bg-[color:var(--bg-surface)]">
            <div className="max-w-7xl mx-auto px-6 lg:px-8 py-14">

                {/* Top row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-14">
                    {/* Brand */}
                    <div className="col-span-2 md:col-span-1">
                        <Link to="/" className="inline-flex items-center gap-2.5 mb-4 group">
                            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center shadow-md group-hover:shadow-blue-500/40 transition-shadow">
                                <LuBriefcase className="w-4 h-4 text-white" />
                            </div>

                            <span className="text-lg font-bold tracking-tight">CareerAI</span>
                        </Link>

                        <p
                            className="text-sm leading-relaxed mb-5 max-w-xs"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            AI-powered career preparation platform helping professionals land their dream jobs faster.
                        </p>

                        <div className="flex gap-3">
                            {socials.map(({ icon: Icon, href, label }) => (
                                <a
                                    key={label}
                                    href={href}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={label}
                                    className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150
                                        border border-[color:var(--border-color)] bg-[color:var(--bg-surface-2)]
                                        text-[color:var(--text-muted)] hover:text-blue-500 hover:border-blue-400
                                        hover:bg-[color:var(--brand-light)]"
                                >
                                    <Icon className="text-sm" />
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Link columns */}
                    {footerLinks.map(({ heading, links }) => (
                        <div key={heading}>
                            <h4
                                className="text-xs font-bold uppercase tracking-[0.14em] mb-4"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                {heading}
                            </h4>

                            <ul className="space-y-3">
                                {links.map(({ label, to }) => (
                                    <li key={label}>
                                        <Link
                                            to={to}
                                            className="text-sm transition-colors hover:text-blue-500"
                                            style={{ color: 'var(--text-secondary)' }}
                                        >
                                            {label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Bottom bar */}
                <div className="pt-8 border-t border-[color:var(--border-color)]F">
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        © {year} CareerAI · All rights reserved.
                    </p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
