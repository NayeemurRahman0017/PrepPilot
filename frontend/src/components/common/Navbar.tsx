import { useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import {
    Link,
    NavLink,
    useLocation,
    useNavigate,
} from 'react-router-dom';
import type { NavLinkRenderProps } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { subscriptionService } from '../../services/subscriptionService';
import { recruitmentService } from '../../services/recruitmentService';
import {
    LuBell,
    LuBriefcase,
    LuChevronDown,
    LuClipboardList,
    LuLogOut,
    LuMessageSquareText,
    LuShieldCheck,
} from 'react-icons/lu';
import { FaBookmark, FaCrown, FaRegUser } from 'react-icons/fa6';
import { RxDashboard } from 'react-icons/rx';
import { RiPagesLine } from 'react-icons/ri';
import { IoMapOutline } from 'react-icons/io5';
import { can, isAdmin } from '../../utils/roles';
import ThemeToggle from '../ui/ThemeToggle';

interface NavbarNotification {
    _id: string;
    isRead: boolean;
    link?: string;
    createdAt: string;
    title?: string;
    message?: string;
    type?: string;
    [key: string]: unknown;
}

interface SubscriptionData {
    plan?: string;
    [key: string]: unknown;
}

interface SubscriptionState {
    userId: string | null | undefined;
    data: SubscriptionData | null;
}

/* ─── NavLink class factories ─────────────────────────────────── */
const dropdownLinkCls = ({ isActive }: NavLinkRenderProps) =>
    `flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm transition-colors
     ${isActive
        ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium'
        : 'text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-surface-2)] hover:text-[color:var(--text-primary)]'}`;

const desktopLinkCls = ({ isActive }: NavLinkRenderProps) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 hidden lg:inline-block
     ${isActive
        ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
        : 'text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)] hover:bg-[color:var(--bg-surface-2)]'}`;

const mobileLinkCls = ({ isActive }: NavLinkRenderProps) =>
    `flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm transition-colors lg:hidden
     ${isActive
        ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium'
        : 'text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-surface-2)] hover:text-[color:var(--text-primary)]'}`;

/* ─── Component ───────────────────────────────────────────────── */
const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const { pathname } = location;

    const isWorkspaceRoute = /^\/(dashboard|resume|interview|profile|roadmap|aptitude|jobs|saved-jobs|applications)(\/|$)/.test(pathname);

    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [notifications, setNotifications] = useState<NavbarNotification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [scrolled, setScrolled] = useState(false);
    const [subscriptionState, setSubscriptionState] = useState<SubscriptionState>({
        userId: null,
        data: null,
    });

    const userId = user?.id;
    const subscription = subscriptionState.userId === userId
        ? subscriptionState.data
        : null;

    // Frosted glass on scroll
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 12);

        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // Close dropdowns on route change / outside click
    useEffect(() => {
        const close = () => setDropdownOpen(false);

        document.addEventListener('click', close);

        return () => document.removeEventListener('click', close);
    }, []);

    useEffect(() => {
        const closeNotifications = () => setNotificationsOpen(false);

        document.addEventListener('click', closeNotifications);

        return () => document.removeEventListener('click', closeNotifications);
    }, []);

    useEffect(() => {
        if (!userId) return undefined;

        let cancelled = false;

        subscriptionService.getStatus()
            .then((response: Awaited<ReturnType<typeof subscriptionService.getStatus>>) => {
                if (!cancelled) {
                    setSubscriptionState({
                        userId,
                        data: response.data.data,
                    });
                }
            })
            .catch((error: unknown) => {
                console.error('Unable to load navbar subscription status:', error);
            });

        return () => {
            cancelled = true;
        };
    }, [userId, pathname, location.search]);

    useEffect(() => {
        if (!userId) return undefined;

        let cancelled = false;

        recruitmentService.getNotifications({ limit: 5 })
            .then((response: Awaited<ReturnType<typeof recruitmentService.getNotifications>>) => {
                if (cancelled) return;

                setNotifications(response.data.data || []);
                setUnreadCount(response.data.unreadCount || 0);
            })
            .catch((error: unknown) => {
                console.error('Unable to load navbar notifications:', error);
            });

        return () => {
            cancelled = true;
        };
    }, [userId, pathname, location.search]);

    const handleNotificationClick = async (
        notification: NavbarNotification,
    ) => {
        try {
            if (!notification.isRead) {
                await recruitmentService.markNotificationRead(notification._id);

                setNotifications((current) => current.map((item) => (
                    item._id === notification._id
                        ? { ...item, isRead: true }
                        : item
                )));

                setUnreadCount((count) => Math.max(0, count - 1));
            }

            setNotificationsOpen(false);
            navigate(notification.link || '/notifications');
        } catch (error) {
            console.error('Unable to mark notification as read:', error);
        }
    };

    const handleMarkAllNotificationsRead = async () => {
        try {
            await recruitmentService.markAllNotificationsRead();

            setNotifications((current) => current.map((item) => ({
                ...item,
                isRead: true,
            })));

            setUnreadCount(0);
        } catch (error) {
            console.error('Unable to mark notifications as read:', error);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/');
    };

    const stopProp = (e: MouseEvent<HTMLElement>) => e.stopPropagation();

    return (
        <nav
            onClick={stopProp}
            className={`sticky top-0 z-40 transition-all duration-300
                ${scrolled || user
                    ? 'backdrop-blur-xl bg-[color:var(--bg-surface)]/80 border-b border-[color:var(--border-color)] shadow-sm'
                    : 'bg-transparent border-b border-transparent'
                }`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">

                    {/* ── Logo ── */}
                    <Link to="/" className="flex items-center gap-2.5 group shrink-0">
                        <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center shadow-md group-hover:shadow-blue-500/40 transition-shadow">
                            <LuBriefcase className="w-4 h-4 text-white" />
                        </div>
                        <span className="text-lg font-bold tracking-tight">CareerAI</span>
                    </Link>

                    {user && !isWorkspaceRoute && (
                        <div className="hidden lg:flex items-center gap-1 ml-6">
                            <NavLink to="/dashboard" className={desktopLinkCls}>Dashboard</NavLink>
                            <NavLink to="/resume" className={desktopLinkCls}>Resume</NavLink>
                            <NavLink to="/interview" className={desktopLinkCls}>Interview</NavLink>
                            <NavLink to="/jobs" className={desktopLinkCls}>Jobs</NavLink>
                        </div>
                    )}

                    {/* ── Right section ── */}
                    <div className="flex items-center gap-2 ml-auto">
                        {user ? (
                            /* ── User dropdown ── */
                            <div className="relative inline-flex shrink-0" onClick={stopProp}>
                                <button
                                    onClick={() => {
                                        setDropdownOpen((open) => !open);
                                        setNotificationsOpen(false);
                                    }}
                                    className="flex items-center gap-2 px-2 py-1.5 rounded-xl transition-colors
                                        hover:bg-[color:var(--bg-surface-2)] focus-visible:ring-2 focus-visible:ring-blue-500"
                                    aria-expanded={dropdownOpen}
                                    aria-haspopup="true"
                                >
                                    {/* Avatar */}
                                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold overflow-hidden shrink-0">
                                        {user.profileImage && user.profileImage !== 'default-avatar.png' ? (
                                            <img src={user.profileImage} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            user.name?.charAt(0).toUpperCase() || 'U'
                                        )}
                                    </div>

                                    <span
                                        className="hidden md:block text-sm font-medium max-w-28 truncate"
                                        style={{ color: 'var(--text-primary)' }}
                                    >
                                        {user.name}
                                    </span>

                                    {subscription?.plan === 'premium' && (
                                        <span
                                            aria-label="Premium subscription"
                                            className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300"
                                        >
                                            <FaCrown aria-hidden="true" />
                                            Premium
                                        </span>
                                    )}

                                    <LuChevronDown
                                        className={`w-4 h-4 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`}
                                        style={{ color: 'var(--text-muted)' }}
                                    />
                                </button>

                                {/* Dropdown panel */}
                                {dropdownOpen && (
                                    <div className="absolute left-auto right-[-5.5rem] top-full z-[60] mt-2 w-56 max-w-[calc(100vw-1rem)] origin-top-right rounded-2xl border border-[color:var(--border-color)] bg-[color:var(--bg-surface)] p-1.5 shadow-[var(--shadow-modal)] animate-fade-in">

                                        {/* User info */}
                                        <div className="px-3 py-2 mb-1">
                                            <p className="text-xs font-semibold truncate">{user.name}</p>
                                            <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{user.email}</p>
                                        </div>

                                        <div className="h-px bg-[color:var(--border-color)] mx-1 mb-1" />

                                        <NavLink to="/profile" className={dropdownLinkCls} onClick={() => setDropdownOpen(false)}>
                                            <FaRegUser className="w-3.5 h-3.5" /> Profile
                                        </NavLink>

                                        <NavLink to="/dashboard" className={mobileLinkCls} onClick={() => setDropdownOpen(false)}>
                                            <RxDashboard className="w-3.5 h-3.5" /> Dashboard
                                        </NavLink>

                                        <NavLink to="/resume" className={mobileLinkCls} onClick={() => setDropdownOpen(false)}>
                                            <RiPagesLine className="w-3.5 h-3.5" /> Resume
                                        </NavLink>

                                        <NavLink to="/aptitude" className={mobileLinkCls} onClick={() => setDropdownOpen(false)}>
                                            <LuClipboardList className="w-3.5 h-3.5" /> Assessment
                                        </NavLink>

                                        <NavLink to="/interview" className={mobileLinkCls} onClick={() => setDropdownOpen(false)}>
                                            <LuMessageSquareText className="w-3.5 h-3.5" /> Interview
                                        </NavLink>

                                        <NavLink to="/roadmap" className={mobileLinkCls} onClick={() => setDropdownOpen(false)}>
                                            <IoMapOutline className="w-3.5 h-3.5" /> Roadmap
                                        </NavLink>

                                        <NavLink to="/jobs" className={mobileLinkCls} onClick={() => setDropdownOpen(false)}>
                                            <LuBriefcase className="w-3.5 h-3.5" /> Find Jobs
                                        </NavLink>

                                        <NavLink to="/saved-jobs" className={mobileLinkCls} onClick={() => setDropdownOpen(false)}>
                                            <FaBookmark className="w-3 h-3" /> Saved Jobs
                                        </NavLink>

                                        <NavLink to="/applications" className={mobileLinkCls} onClick={() => setDropdownOpen(false)}>
                                            <LuClipboardList className="w-3.5 h-3.5" /> Applications
                                        </NavLink>

                                        {isAdmin(user) && (
                                            <>
                                                <div className="h-px bg-[color:var(--border-color)] mx-1 my-1" />

                                                <Link
                                                    to={user.role === 'superadmin' ? '/admin/super' : '/admin/dashboard'}
                                                    onClick={() => setDropdownOpen(false)}
                                                    className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm transition-colors
                                                        text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-surface-2)] hover:text-[color:var(--text-primary)]"
                                                >
                                                    <LuShieldCheck className="w-3.5 h-3.5" /> Admin Panel
                                                </Link>
                                            </>
                                        )}

                                        {can(user, 'job:create') && (
                                            <Link
                                                to="/jobs/create"
                                                onClick={() => setDropdownOpen(false)}
                                                className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm transition-colors
                                                    text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-surface-2)] hover:text-[color:var(--text-primary)]"
                                            >
                                                <LuBriefcase className="w-3.5 h-3.5" /> Post a Job
                                            </Link>
                                        )}

                                        <div className="h-px bg-[color:var(--border-color)] mx-1 my-1" />

                                        <button
                                            onClick={handleLogout}
                                            className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm transition-colors
                                                text-red-500 hover:bg-red-500/10 hover:text-red-600"
                                        >
                                            <LuLogOut className="w-3.5 h-3.5" /> Sign Out
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* ── Unauthenticated ── */
                            <div className="flex items-center gap-2">
                                <NavLink
                                    to="/login"
                                    className="hidden sm:inline-flex px-4 py-2 rounded-xl text-sm font-medium transition-all
                                        text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)]
                                        hover:bg-[color:var(--bg-surface-2)]"
                                >
                                    Sign In
                                </NavLink>

                                <NavLink
                                    to="/signup"
                                    className="btn btn-primary btn-sm"
                                >
                                    Get Started
                                </NavLink>
                            </div>
                        )}

                        {user && (
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setNotificationsOpen((open) => !open);
                                        setDropdownOpen(false);
                                    }}
                                    className="relative inline-flex size-9 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-base-content transition hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                                    aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
                                    aria-expanded={notificationsOpen}
                                    aria-haspopup="true"
                                >
                                    <LuBell className="size-[18px]" aria-hidden="true" />

                                    {unreadCount > 0 && (
                                        <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-cyan-600 px-1 text-[10px] font-bold leading-none text-white">
                                            {unreadCount > 99 ? '99+' : unreadCount}
                                        </span>
                                    )}
                                </button>

                                {notificationsOpen && (
                                    <section
                                        aria-label="Recent notifications"
                                        className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-[color:var(--border-color)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-modal)]"
                                    >
                                        <div className="flex items-center justify-between border-b border-[color:var(--border-color)] px-4 py-3">
                                            <div>
                                                <h2 className="text-sm font-semibold">Notifications</h2>
                                                <p className="mt-0.5 text-xs text-[color:var(--text-muted)]">
                                                    {unreadCount} unread
                                                </p>
                                            </div>

                                            {unreadCount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={handleMarkAllNotificationsRead}
                                                    className="text-xs font-semibold text-cyan-700 hover:underline dark:text-cyan-300"
                                                >
                                                    Mark all read
                                                </button>
                                            )}
                                        </div>

                                        <div className="max-h-80 overflow-y-auto">
                                            {notifications.length === 0 ? (
                                                <p className="px-4 py-8 text-center text-sm text-[color:var(--text-muted)]">
                                                    You’re all caught up.
                                                </p>
                                            ) : notifications.map((notification) => (
                                                <button
                                                    key={notification._id}
                                                    type="button"
                                                    onClick={() => handleNotificationClick(notification)}
                                                    className={`flex w-full items-start gap-3 border-b border-[color:var(--border-color)] px-4 py-3 text-left transition-colors hover:bg-[color:var(--bg-surface-2)] ${notification.isRead ? '' : 'bg-cyan-500/[0.04]'}`}
                                                >
                                                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${notification.isRead ? 'bg-transparent' : 'bg-cyan-500'}`} />

                                                    <span className="min-w-0 flex-1">
                                                        <span className="block text-sm font-medium text-[color:var(--text-primary)]">
                                                            {String(notification.title || notification.message || notification.type || 'Notification')}
                                                        </span>

                                                        <span className="mt-1.5 block text-[11px] text-[color:var(--text-muted)]">
                                                            {new Date(notification.createdAt).toLocaleString()}
                                                        </span>
                                                    </span>
                                                </button>
                                            ))}
                                        </div>

                                        <Link
                                            to="/notifications"
                                            onClick={() => setNotificationsOpen(false)}
                                            className="block border-t border-[color:var(--border-color)] px-4 py-3 text-center text-xs font-semibold text-cyan-700 hover:bg-[color:var(--bg-surface-2)] dark:text-cyan-300"
                                        >
                                            View all notifications
                                        </Link>
                                    </section>
                                )}
                            </div>
                        )}

                        <ThemeToggle size="sm" />
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;