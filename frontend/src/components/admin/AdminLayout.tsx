import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    LuActivity, LuArrowLeft, LuBrain, LuChevronRight, LuFileText,
    LuKeyRound, LuLayoutDashboard, LuLogOut, LuMenu, LuSettings2,
    LuShieldCheck, LuUsers, LuX, LuLifeBuoy, LuCreditCard,
} from 'react-icons/lu';
import { useAdmin } from '../../context/useAdmin';
import { useAuth } from '../../context/useAuth';
import { formatLastLogin } from '../../utils/dateFormatting';
import ThemeToggle from '../ui/ThemeToggle';

const navGroups = [
    {
        label: 'Workspace',
        items: [
            { path: '/admin/dashboard', label: 'Overview', icon: LuLayoutDashboard },
            { path: '/admin/users', label: 'Users', icon: LuUsers, roles: ['superadmin', 'moderator'] },
            { path: '/admin/resumes', label: 'Resumes', icon: LuFileText },
            { path: '/admin/aptitude-tests', label: 'Aptitude tests', icon: LuBrain },
            { path: '/admin/support', label: 'Support inbox', icon: LuLifeBuoy },
            { path: '/admin/subscriptions', label: 'Subscriptions', icon: LuCreditCard, roles: ['Admin', 'superadmin'] },
            { path: '/admin/activity-logs', label: 'Activity logs', icon: LuActivity, roles: ['superadmin', 'moderator'] },
        ],
    },
    {
        label: 'Access & security',
        items: [
            { path: '/admin/admins', label: 'Administrators', icon: LuShieldCheck },
            { path: '/admin/moderators', label: 'Moderators', icon: LuUsers, roles: ['superadmin'] },
            { path: '/admin/permissions', label: 'Permissions', icon: LuKeyRound, roles: ['superadmin', 'moderator'] },
            { path: '/admin/settings', label: 'Settings', icon: LuSettings2 },
            { path: '/admin/super', label: 'Super admin', icon: LuShieldCheck, roles: ['superadmin'] },
        ],
    },
];

const AdminLayout = ({ children }) => {
    const { admin, logout: logoutAdmin } = useAdmin();
    const { user, logout: logoutUser } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const account = admin || user;
    const role = account?.role;
    const visibleGroups = navGroups
        .map((group) => ({
            ...group,
            items: group.items.filter((item) => !item.roles || item.roles.includes(role)),
        }))
        .filter((group) => group.items.length > 0);
    const currentItem = navGroups.flatMap((group) => group.items)
        .find((item) => location.pathname === item.path ||
            location.pathname.startsWith(`${item.path}/`) ||
            (item.path === '/admin/dashboard' && location.pathname === '/admin'));

    const handleLogout = async () => {
        if (admin) {
            await logoutAdmin();
            navigate('/admin/login');
        } else {
            await logoutUser();
            navigate('/login');
        }
    };

    const renderNavItems = (items) => items.map((item) => {
        const active = location.pathname === item.path ||
            (item.path === '/admin/dashboard' && location.pathname === '/admin');
        return (
            <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={`group flex min-h-10 items-center gap-2.5 rounded-[9px] px-2.5 text-[.78rem] no-underline transition-colors ${active ? 'is-active bg-primary/10 font-semibold text-primary' : 'text-(--text-secondary) hover:bg-base-300 hover:text-base-content'}`}
            >
                <item.icon className="size-4 shrink-0 text-(--text-muted) group-hover:text-primary group-[.is-active]:text-primary" aria-hidden="true" />
                <span>{item.label}</span>
                {active && <LuChevronRight className="ml-auto size-3.5 text-primary" aria-hidden="true" />}
            </Link>
        );
    });

    return (
        <div className="admin-shell flex min-h-screen bg-base-200 text-base-content">
            {sidebarOpen && (
                <button
                    type="button"
                    className="fixed inset-0 z-40 border-0 bg-slate-900/40 backdrop-blur-[2px] lg:hidden"
                    aria-label="Close admin navigation"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        <aside className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(284px,calc(100vw-32px))] translate-x-[-105%] flex-col border-r border-base-300 bg-base-100 shadow-2xl transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:w-66 lg:flex-[0_0_264px] lg:translate-x-0 lg:shadow-none ${sidebarOpen ? 'translate-x-0' : ''}`} aria-label="Admin navigation">
            <div className="flex min-h-18.5 items-center justify-between border-b border-base-300 px-5.25">
                <Link to="/admin/dashboard" onClick={() => setSidebarOpen(false)} className="inline-flex min-w-0 items-center gap-2.75 text-base-content no-underline">
                    <span className="grid size-9 flex-[0_0_36px] place-items-center rounded-[11px] bg-(--brand-light) text-(--brand-primary)">
                            <LuShieldCheck aria-hidden="true" />
                        </span>
                    <span className="grid gap-0.75">
                        <strong className="text-[.86rem] font-bold tracking-tight">CareerAI</strong>
                        <small className="text-[.62rem] font-semibold uppercase tracking-widest text-(--text-muted)">Admin console</small>
                        </span>
                    </Link>
                    <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close admin navigation"
                        className="btn btn-ghost btn-sm grid size-8.5 place-items-center rounded-lg lg:hidden"
                    >
                        <LuX aria-hidden="true" />
                    </button>
                </div>

                <div className="mx-3.5 mb-2.25 mt-4.5 flex min-w-0 items-center gap-2.5 rounded-xl border border-base-300 bg-base-200 p-2.75">
                    <span className="grid size-9 flex-[0_0_36px] place-items-center rounded-full border border-[color-mix(in_srgb,var(--brand-primary)_14%,var(--border-color))] bg-(--brand-light) text-[.82rem] font-bold text-(--brand-primary)">
                        {account?.name?.charAt(0)?.toUpperCase() || 'A'}
                    </span>
                    <span className="grid min-w-0 flex-1 gap-1">
                        <strong className="overflow-hidden text-ellipsis whitespace-nowrap text-[.73rem] font-semibold">{account?.name || 'Administrator'}</strong>
                        <small className="overflow-hidden text-ellipsis whitespace-nowrap text-[.62rem] text-(--text-muted)">{account?.email || 'Admin account'}</small>
                    </span>
                    <span className="size-1.75 flex-[0_0_7px] rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,167,120,.1)]" title="Signed in" />
                </div>

                <nav className="grid flex-1 content-start gap-5.75 overflow-y-auto px-3.25 py-4.75" aria-label="Admin sections">
                    {visibleGroups.map((group) => (
                        <section className="grid gap-1.5" key={group.label}>
                            <p className="px-2.5 text-[.62rem] font-bold uppercase tracking-widest text-(--text-muted)">{group.label}</p>
                            <div className="grid gap-0.75">{renderNavItems(group.items)}</div>
                        </section>
                    ))}
                </nav>

                <div className="grid gap-1 border-t border-base-300 p-3.25">
                    <Link to="/" className="flex min-h-9.5 items-center gap-2.5 rounded-lg px-2.5 text-left text-xs text-(--text-secondary) no-underline transition-colors hover:bg-base-300 hover:text-base-content">
                        <LuArrowLeft aria-hidden="true" />
                        <span>Back to CareerAI</span>
                    </Link>
                    <button type="button" onClick={handleLogout} className="flex min-h-9.5 items-center gap-2.5 rounded-lg border-0 bg-transparent px-2.5 text-left text-xs text-(--text-secondary) transition-colors hover:bg-rose-50 hover:text-rose-700">
                        <LuLogOut aria-hidden="true" />
                        <span>Sign out</span>
                    </button>
                    <p className="mx-2.5 mt-1.75 text-[.61rem] text-(--text-muted)">CareerAI · Secure administration</p>
                </div>
            </aside>

            <div className="flex min-h-screen min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-20 flex min-h-17.5 items-center justify-between gap-4 border-b border-base-300 bg-base-100/90 px-4 py-2.5 backdrop-blur-xl sm:px-[clamp(16px,3vw,36px)]">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open navigation"
                            aria-expanded={sidebarOpen}
                            className="inline-flex size-9 items-center justify-center rounded-lg border border-base-300 bg-base-100 text-base-content lg:hidden"
                        >
                            <LuMenu aria-hidden="true" />
                        </button>
                        <div>
                            <p className="mb-1 text-[.59rem] font-semibold tracking-[.11em] text-(--text-muted)">ADMINISTRATION / CAREERAI</p>
                            <p className="m-0 overflow-hidden text-ellipsis whitespace-nowrap text-base font-semibold tracking-tight">{currentItem?.label || 'Overview'}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2.75 max-[540px]:gap-1.75">
                        <span className="grid gap-0.75 text-right max-[540px]:hidden">
                            <small className="text-[.58rem] text-(--text-muted)">Last login</small>
                            <strong className="text-[.67rem] font-semibold text-(--text-secondary)">{account?.lastLogin ? formatLastLogin(account.lastLogin) : 'First login'}</strong>
                        </span>
                        <ThemeToggle size="sm" />
                        <Link to="/" className="inline-flex min-h-8.5 items-center gap-1.75 rounded-lg border border-base-300 px-2.5 text-[.68rem] font-semibold text-(--text-secondary) no-underline transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary max-[540px]:size-8.5 max-[540px]:justify-center max-[540px]:p-0">
                            <LuArrowLeft aria-hidden="true" />
                            <span className="max-[540px]:hidden">View app</span>
                        </Link>
                    </div>
                </header>
                <main className="mx-auto w-full min-w-0 max-w-385 flex-1 p-[clamp(18px,3vw,34px)] max-[540px]:px-3.25 max-[540px]:pb-5.5 max-[540px]:pt-4">{children}</main>
                <footer className="border-t border-base-300 px-5 py-3.5 text-center text-[.64rem] text-(--text-muted)">
                    Authorized administrators only · Activity and access are protected
                </footer>
            </div>
        </div>
    );
};

export default AdminLayout;
