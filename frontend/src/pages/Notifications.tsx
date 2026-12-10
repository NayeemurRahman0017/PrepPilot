import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LuBell, LuCheck, LuCheckCheck, LuLoaderCircle } from 'react-icons/lu';
import { recruitmentService } from '../services/recruitmentService';

const PAGE_SIZE = 20;

const formatDate = (value) => {
    if (!value) return 'Date unavailable';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? 'Date unavailable'
        : date.toLocaleString(undefined, {
            dateStyle: 'medium',
            timeStyle: 'short',
        });
};

const getSafeDestination = (link) => (
    typeof link === 'string' && link.startsWith('/') && !link.startsWith('//')
        ? link
        : '/applications'
);

const Notifications = () => {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [filter, setFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [markingAll, setMarkingAll] = useState(false);
    const [error, setError] = useState('');

    const loadNotifications = useCallback(async (requestedPage, append = false) => {
        try {
            if (append) setLoadingMore(true);
            else setLoading(true);
            setError('');
            const params = {
                page: requestedPage,
                limit: PAGE_SIZE,
            };
            if (filter === 'unread') params.read = false;

            const response = await recruitmentService.getNotifications(params);
            const data = response.data.data || [];
            setNotifications((current) => append ? [...current, ...data] : data);
            setUnreadCount(response.data.unreadCount || 0);
            setPage(requestedPage);
            setHasMore(data.length === PAGE_SIZE);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to load notifications');
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }, [filter]);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => loadNotifications(1), 0);
        return () => window.clearTimeout(timeoutId);
    }, [loadNotifications]);

    const handleMarkRead = async (notification) => {
        if (notification.isRead) return;
        try {
            await recruitmentService.markNotificationRead(notification._id);
            setNotifications((current) => current.map((item) => (
                item._id === notification._id ? { ...item, isRead: true } : item
            )));
            setUnreadCount((current) => Math.max(0, current - 1));
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to mark notification as read');
        }
    };

    const handleOpenNotification = async (notification) => {
        if (!notification.isRead) {
            try {
                await recruitmentService.markNotificationRead(notification._id);
                setNotifications((current) => current.map((item) => (
                    item._id === notification._id ? { ...item, isRead: true } : item
                )));
                setUnreadCount((current) => Math.max(0, current - 1));
            } catch (requestError) {
                setError(requestError.response?.data?.message || 'Failed to mark notification as read');
                return;
            }
        }
        navigate(getSafeDestination(notification.link));
    };

    const handleMarkAllRead = async () => {
        try {
            setMarkingAll(true);
            setError('');
            await recruitmentService.markAllNotificationsRead();
            setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
            setUnreadCount(0);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to mark notifications as read');
        } finally {
            setMarkingAll(false);
        }
    };

    if (loading) {
        return (
            <main className="mx-auto max-w-5xl space-y-4 px-4 py-8 sm:px-6 lg:px-8" role="status" aria-busy="true">
                <span className="sr-only">Loading notifications</span>
                <div className="h-28 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
                {[0, 1, 2].map((item) => (
                    <div key={item} className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
                ))}
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
            <header className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:flex-row sm:items-end sm:justify-between sm:p-7">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-cyan-700 dark:text-cyan-300">
                        Your activity
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                        Notifications
                    </h1>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        Application updates and interview schedule changes, all in one place.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {unreadCount} unread
                    </span>
                    {unreadCount > 0 && (
                        <button
                            type="button"
                            onClick={handleMarkAllRead}
                            disabled={markingAll}
                            className="btn btn-outline btn-sm"
                        >
                            {markingAll
                                ? <LuLoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                                : <LuCheckCheck className="size-4" aria-hidden="true" />}
                            Mark all read
                        </button>
                    )}
                </div>
            </header>

            {error && <div role="alert" className="alert alert-error rounded-xl">{error}</div>}

            <nav className="flex gap-2" aria-label="Filter notifications">
                {[
                    { value: 'all', label: 'All notifications' },
                    { value: 'unread', label: 'Unread' },
                ].map((item) => (
                    <button
                        key={item.value}
                        type="button"
                        onClick={() => setFilter(item.value)}
                        aria-pressed={filter === item.value}
                        className={`btn btn-sm ${filter === item.value ? 'btn-primary' : 'btn-outline'}`}
                    >
                        {item.label}
                    </button>
                ))}
            </nav>

            {notifications.length === 0 ? (
                <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
                    <LuBell className="mx-auto size-7 text-slate-400" aria-hidden="true" />
                    <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                        {filter === 'unread' ? 'No unread notifications' : 'You’re all caught up'}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        New application and interview updates will show up here.
                    </p>
                </section>
            ) : (
                <section className="space-y-3" aria-label="Notifications">
                    {notifications.map((notification) => (
                        <article
                            key={notification._id}
                            className={`rounded-2xl border p-4 shadow-sm transition sm:p-5 ${notification.isRead
                                ? 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                                : 'border-cyan-200 bg-cyan-50/40 dark:border-cyan-400/20 dark:bg-cyan-500/5'}`}
                        >
                            <div className="flex items-start gap-3">
                                <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${notification.isRead
                                    ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                    : 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300'}`}
                                >
                                    <LuBell className="size-4" aria-hidden="true" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                            {notification.title}
                                        </h2>
                                        {!notification.isRead && (
                                            <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-cyan-800 dark:bg-cyan-400/15 dark:text-cyan-200">
                                                New
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">
                                        {notification.message}
                                    </p>
                                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                        {formatDate(notification.createdAt)}
                                    </p>
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleOpenNotification(notification)}
                                            className="btn btn-primary btn-xs"
                                        >
                                            View update
                                        </button>
                                        {!notification.isRead && (
                                            <button
                                                type="button"
                                                onClick={() => handleMarkRead(notification)}
                                                className="btn btn-ghost btn-xs"
                                            >
                                                <LuCheck className="size-3.5" aria-hidden="true" />
                                                Mark as read
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </article>
                    ))}
                </section>
            )}

            {hasMore && (
                <div className="flex justify-center">
                    <button
                        type="button"
                        onClick={() => loadNotifications(page + 1, true)}
                        disabled={loadingMore}
                        className="btn btn-outline"
                    >
                        {loadingMore && <LuLoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                        Load more
                    </button>
                </div>
            )}
        </main>
    );
};

export default Notifications;