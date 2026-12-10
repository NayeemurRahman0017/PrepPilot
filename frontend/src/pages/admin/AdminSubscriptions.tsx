import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { LuCreditCard, LuRefreshCw } from 'react-icons/lu';
import { FaCrown } from 'react-icons/fa6';

import { adminAxios } from '../../context/AdminContext';
import { TableSkeleton } from '../../components/common/SkeletonBlock';

interface SubscriptionAccount {
    id: string;
    name: string;
    email: string;
    plan: string;
    status: string;
    source: string;
    currentPeriodEnd?: string | null;
}

interface Pagination {
    pages: number;
    total: number;
}

interface SubscriptionsResponse {
    data: SubscriptionAccount[];
    pagination: Pagination;
}

interface ApiErrorResponse {
    message?: string;
}

const formatDate = (value?: string | null): string =>
    value ? new Date(value).toLocaleDateString() : '—';

const AdminSubscriptions = () => {
    const [accounts, setAccounts] = useState<SubscriptionAccount[]>([]);

    const [pagination, setPagination] = useState<Pagination>({
        pages: 1,
        total: 0,
    });

    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [workingId, setWorkingId] = useState('');
    const [error, setError] = useState('');

    const loadAccounts = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await adminAxios.get<SubscriptionsResponse>(
                '/admin/subscriptions',
                {
                    params: {
                        page,
                        limit: 20,
                    },
                }
            );

            setAccounts(response.data.data);
            setPagination(response.data.pagination);
        } catch (requestError: unknown) {
            if (axios.isAxiosError<ApiErrorResponse>(requestError)) {
                setError(
                    requestError.response?.data?.message ||
                    'Unable to load subscription accounts.'
                );
            } else {
                setError('Unable to load subscription accounts.');
            }
        } finally {
            setLoading(false);
        }
    }, [page]);

    useEffect(() => {
        loadAccounts();
    }, [loadAccounts]);

    const grantTestAccess = async (account: SubscriptionAccount) => {
        if (
            !window.confirm(
                `Grant ${account.name} seven days of Premium test access?`
            )
        ) {
            return;
        }

        setWorkingId(account.id);
        setError('');

        try {
            await adminAxios.post(
                `/admin/users/${account.id}/subscription/test-grant`
            );

            await loadAccounts();
            setWorkingId('');
        } catch (requestError: unknown) {
            if (axios.isAxiosError<ApiErrorResponse>(requestError)) {
                setError(
                    requestError.response?.data?.message ||
                    'Unable to grant test access.'
                );
            } else {
                setError('Unable to grant test access.');
            }

            setWorkingId('');
        }
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="mb-2 flex items-center gap-2 text-sm font-medium text-blue-700">
                        <LuCreditCard aria-hidden="true" />
                        Plans and billing
                    </p>

                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        Subscriptions
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Review effective access and grant temporary Premium access outside production.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadAccounts}
                    disabled={loading}
                    className="btn btn-outline btn-sm"
                >
                    <LuRefreshCw aria-hidden="true" />
                    Refresh
                </button>
            </header>

            {error && (
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                    {error}
                </div>
            )}

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Account plans
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            {pagination.total.toLocaleString()} user accounts
                        </p>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-[850px] divide-y divide-slate-100 text-left">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">User</th>
                                <th className="px-5 py-3">Effective plan</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3">Source</th>
                                <th className="px-5 py-3">Period end</th>
                                <th className="px-5 py-3">Testing</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="p-4">
                                        <TableSkeleton rows={5} columns={6} />
                                    </td>
                                </tr>
                            ) : accounts.length ? (
                                accounts.map((account) => (
                                    <tr
                                        key={account.id}
                                        className="hover:bg-slate-50/70"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="text-sm font-medium text-slate-800">
                                                {account.name}
                                            </div>

                                            <div className="mt-1 text-xs text-slate-500">
                                                {account.email}
                                            </div>
                                        </td>

                                        <td className="px-5 py-4">
                                            {account.plan === 'premium' ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                                                    <FaCrown aria-hidden="true" />
                                                    Premium
                                                </span>
                                            ) : (
                                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">
                                                    {account.plan}
                                                </span>
                                            )}
                                        </td>

                                        <td className="px-5 py-4 text-sm capitalize text-slate-600">
                                            {account.status.replace('_', ' ')}
                                        </td>

                                        <td className="px-5 py-4 text-sm capitalize text-slate-600">
                                            {account.source.replace('_', ' ')}
                                        </td>

                                        <td className="px-5 py-4 text-sm text-slate-600">
                                            {formatDate(account.currentPeriodEnd)}
                                        </td>

                                        <td className="px-5 py-4">
                                            {account.plan !== 'premium' &&
                                            account.source !== 'stripe' ? (
                                                <button
                                                    type="button"
                                                    onClick={() => grantTestAccess(account)}
                                                    disabled={
                                                        workingId === account.id ||
                                                        loading
                                                    }
                                                    className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                                                >
                                                    {workingId === account.id
                                                        ? 'Granting...'
                                                        : 'Grant 7 days'}
                                                </button>
                                            ) : (
                                                <span className="text-xs text-slate-400">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-5 py-12 text-center text-sm text-slate-500"
                                    >
                                        No subscription accounts found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
                    <p className="text-sm text-slate-500">
                        Page {page} of {pagination.pages || 1}
                    </p>

                    <div className="flex gap-2">
                        <button
                            disabled={page <= 1 || loading}
                            onClick={() =>
                                setPage((current) => current - 1)
                            }
                            className="btn btn-outline btn-sm"
                        >
                            Previous
                        </button>

                        <button
                            disabled={
                                page >= (pagination.pages || 1) || loading
                            }
                            onClick={() =>
                                setPage((current) => current + 1)
                            }
                            className="btn btn-outline btn-sm"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default AdminSubscriptions;