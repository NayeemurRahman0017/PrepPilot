import { useEffect, useState } from 'react';
import axios from 'axios';
import { LuBrain, LuChartNoAxesColumnIncreasing } from 'react-icons/lu';

import { adminAxios } from '../../context/AdminContext';
import ErrorMessage from '../../components/common/ErrorMessage';
import { TableSkeleton } from '../../components/common/SkeletonBlock';

type TestStatus = 'completed' | 'in-progress' | 'pending';

interface AptitudeTest {
    _id: string;
    user?: {
        name?: string;
        email?: string;
    };
    score?: number;
    totalQuestions?: number;
    percentage?: number;
    status?: TestStatus | string;
    completedAt?: string;
    createdAt: string;
}

interface Pagination {
    pages: number;
    total: number;
}

interface AptitudeTestsResponse {
    data: AptitudeTest[];
    pagination: Pagination;
}

interface ApiErrorResponse {
    message?: string;
}

const statusStyles: Record<string, string> = {
    completed: 'bg-emerald-50 text-emerald-700',
    'in-progress': 'bg-amber-50 text-amber-700',
    pending: 'bg-slate-100 text-slate-600',
};

const AdminAptitudeTests = () => {
    const [tests, setTests] = useState<AptitudeTest[]>([]);
    const [pagination, setPagination] = useState<Pagination>({
        pages: 1,
        total: 0,
    });
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchTests = async () => {
            try {
                const response = await adminAxios.get<AptitudeTestsResponse>(
                    '/admin/aptitude-tests',
                    {
                        params: {
                            page,
                            limit: 10,
                        },
                    }
                );

                if (!cancelled) {
                    setTests(response.data.data);
                    setPagination(response.data.pagination);
                }
            } catch (requestError: unknown) {
                if (!cancelled) {
                    if (axios.isAxiosError<ApiErrorResponse>(requestError)) {
                        setError(
                            requestError.response?.data?.message ||
                            'Unable to load aptitude tests.'
                        );
                    } else {
                        setError('Unable to load aptitude tests.');
                    }
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchTests();

        return () => {
            cancelled = true;
        };
    }, [page]);

    const refreshTests = async () => {
        setLoading(true);
        setError('');

        try {
            const response = await adminAxios.get<AptitudeTestsResponse>(
                '/admin/aptitude-tests',
                {
                    params: {
                        page,
                        limit: 10,
                    },
                }
            );

            setTests(response.data.data);
            setPagination(response.data.pagination);
        } catch (requestError: unknown) {
            if (axios.isAxiosError<ApiErrorResponse>(requestError)) {
                setError(
                    requestError.response?.data?.message ||
                    'Unable to load aptitude tests.'
                );
            } else {
                setError('Unable to load aptitude tests.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="mb-2 text-sm font-medium text-blue-700">
                        Learning analytics
                    </p>

                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        Aptitude tests
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Track learner progress and test outcomes.
                    </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm">
                    <LuBrain className="h-4 w-4 text-slate-400" />
                    {pagination.total.toLocaleString()} total tests
                </div>
            </header>

            <ErrorMessage
                message={error}
                onDismiss={() => setError('')}
            />

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Test activity
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Recent tests and their completion status.
                        </p>
                    </div>

                    <button
                        onClick={refreshTests}
                        className="self-start rounded-lg px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 sm:self-auto"
                    >
                        Refresh
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-[720px] divide-y divide-slate-100 text-left">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">Learner</th>
                                <th className="px-5 py-3">Result</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3">Completed</th>
                                <th className="px-5 py-3">Created</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="p-4">
                                        <TableSkeleton rows={5} columns={5} />
                                    </td>
                                </tr>
                            ) : tests.length ? (
                                tests.map((test) => (
                                    <tr
                                        key={test._id}
                                        className="hover:bg-slate-50/70"
                                    >
                                        <td className="whitespace-nowrap px-5 py-4">
                                            <div className="text-sm font-medium text-slate-800">
                                                {test.user?.name || 'Unknown user'}
                                            </div>

                                            <div className="mt-1 text-xs text-slate-500">
                                                {test.user?.email || '—'}
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4">
                                            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                                                <LuChartNoAxesColumnIncreasing className="h-4 w-4 text-blue-600" />

                                                {test.score || 0}/{test.totalQuestions || 0}

                                                <span className="font-normal text-slate-500">
                                                    ({test.percentage || 0}%)
                                                </span>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                                                    statusStyles[test.status || 'pending'] ||
                                                    statusStyles.pending
                                                }`}
                                            >
                                                {(test.status || 'pending').replace('-', ' ')}
                                            </span>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                                            {test.completedAt
                                                ? new Date(test.completedAt).toLocaleDateString()
                                                : '—'}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                                            {new Date(test.createdAt).toLocaleDateString()}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-14 text-center text-sm text-slate-500"
                                    >
                                        No aptitude tests found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <p className="text-sm text-slate-500">
                        Page {page} of {pagination.pages || 1}
                    </p>

                    <div className="flex gap-2 self-start sm:self-auto">
                        <button
                            disabled={page <= 1 || loading}
                            onClick={() => {
                                setLoading(true);
                                setPage((current) => current - 1);
                            }}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                        >
                            Previous
                        </button>

                        <button
                            disabled={page >= (pagination.pages || 1) || loading}
                            onClick={() => {
                                setLoading(true);
                                setPage((current) => current + 1);
                            }}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default AdminAptitudeTests;