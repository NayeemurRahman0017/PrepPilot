import { useState, useEffect } from 'react';
import { superAdminService } from '../../services/superAdminService';
import ErrorMessage from '../../components/common/ErrorMessage';
import {
    LuChevronLeft,
    LuChevronRight,
    LuHistory,
} from 'react-icons/lu';
import { TableSkeleton } from '../../components/common/SkeletonBlock';

interface Pagination {
    pages: number;
    total: number;
}

const ACTION_STYLES: Record<string, string> = {
    USER_CREATED: 'bg-emerald-50 text-emerald-700',
    USER_DELETED: 'bg-rose-50 text-rose-700',
    USER_ROLE_CHANGED: 'bg-amber-50 text-amber-700',
    USER_SUSPENDED: 'bg-rose-50 text-rose-700',
    USER_ACTIVATED: 'bg-emerald-50 text-emerald-700',
    USER_PASSWORD_RESET: 'bg-blue-50 text-blue-700',
    LOGIN_SUCCESS: 'bg-slate-100 text-slate-600',
    LOGIN_FAILED: 'bg-rose-50 text-rose-700',
};

const ActivityLogs = () => {
    const [logs, setLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('');
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState<Partial<Pagination>>({});
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchLogs = async () => {
            try {
                const res = await superAdminService.getActivityLogs({
                    page,
                    action: filter,
                    limit: 30,
                });

                if (!cancelled) {
                    setLogs(res.data.data);
                    setPagination(res.data.pagination);
                    setError('');
                }
            } catch (requestError: any) {
                if (!cancelled) {
                    setError(
                        requestError.response?.data?.message ||
                        'Failed to load activity logs'
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchLogs();

        return () => {
            cancelled = true;
        };
    }, [page, filter]);

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="mb-2 text-sm font-medium text-blue-700">
                        System history
                    </p>

                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        Activity Logs
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Review administrative actions and user activity.
                    </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm">
                    <LuHistory
                        className="h-4 w-4 text-slate-400"
                        aria-hidden="true"
                    />

                    {(pagination.total || 0).toLocaleString()} activity entries
                </div>
            </header>

            <ErrorMessage
                message={error}
                onDismiss={() => setError('')}
            />

            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Recent activity
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Newest administrative events appear first.
                        </p>
                    </div>

                    <label className="block w-full sm:max-w-xs">
                        <span className="sr-only">
                            Filter activity by action
                        </span>

                        <select
                            value={filter}
                            onChange={(event) => {
                                setLoading(true);
                                setError('');
                                setFilter(event.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="">All actions</option>
                            <option value="USER_CREATED">User created</option>
                            <option value="USER_DELETED">User deleted</option>
                            <option value="USER_ROLE_CHANGED">Role changed</option>
                            <option value="USER_SUSPENDED">User suspended</option>
                            <option value="USER_ACTIVATED">User activated</option>
                            <option value="USER_PASSWORD_RESET">Password reset</option>
                        </select>
                    </label>
                </div>

                {loading ? (
                    <div className="p-4 sm:p-5">
                        <TableSkeleton rows={4} columns={2} />
                    </div>
                ) : logs.length === 0 ? (
                    <div className="flex min-h-56 flex-col items-center justify-center px-5 py-12 text-center">
                        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <LuHistory
                                className="h-6 w-6"
                                aria-hidden="true"
                            />
                        </span>

                        <p className="text-sm font-semibold text-slate-800">
                            No activity logs found
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                            Try changing the action filter.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {logs.map((log) => (
                            <article
                                key={log._id}
                                className="p-4 transition-colors hover:bg-slate-50/70 sm:p-5"
                            >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="flex min-w-0 flex-1 items-start gap-3">
                                        <span
                                            className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-500"
                                            aria-hidden="true"
                                        />

                                        <div className="min-w-0 flex-1">
                                            <div className="mb-2 flex flex-wrap items-center gap-2">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                        ACTION_STYLES[log.action] ||
                                                        'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {(log.action || 'UNKNOWN').replace(/_/g, ' ')}
                                                </span>

                                                {log.targetName && (
                                                    <span className="break-all text-sm font-semibold text-slate-900">
                                                        {log.targetName}
                                                    </span>
                                                )}
                                            </div>

                                            <p className="text-sm text-slate-600">
                                                By{' '}
                                                <strong className="font-semibold text-slate-800">
                                                    {log.actorName || 'System'}
                                                </strong>

                                                {log.actorRole && (
                                                    <span className="ml-2 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                                                        {log.actorRole}
                                                    </span>
                                                )}
                                            </p>

                                            {log.details &&
                                                Object.keys(log.details).length > 0 && (
                                                    <details className="mt-3">
                                                        <summary className="cursor-pointer text-xs font-medium text-blue-700 hover:text-blue-800">
                                                            View details
                                                        </summary>

                                                        <pre className="mt-2 max-h-56 max-w-full overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                                                            {JSON.stringify(log.details, null, 2)}
                                                        </pre>
                                                    </details>
                                                )}
                                        </div>
                                    </div>

                                    <time
                                        dateTime={log.createdAt}
                                        className="pl-5 text-xs text-slate-500 sm:pl-0 sm:whitespace-nowrap"
                                    >
                                        {new Date(log.createdAt).toLocaleString()}
                                    </time>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {pagination.pages && pagination.pages > 1 && (
                    <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <p className="text-sm text-slate-500">
                            Page {page} of {pagination.pages}
                        </p>

                        <div className="flex gap-2 self-start sm:self-auto">
                            <button
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    setPage((current) => current - 1);
                                }}
                                disabled={page <= 1 || loading}
                                aria-label="Previous page"
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <LuChevronLeft
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Previous
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    setPage((current) => current + 1);
                                }}
                                disabled={page >= pagination.pages! || loading}
                                aria-label="Next page"
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Next

                                <LuChevronRight
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </button>
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
};

export default ActivityLogs;