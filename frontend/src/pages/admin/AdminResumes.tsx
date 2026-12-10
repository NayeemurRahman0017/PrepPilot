import { useEffect, useState } from 'react';
import axios from 'axios';
import {
    LuExternalLink,
    LuFileText,
    LuTrash2,
} from 'react-icons/lu';

import { adminAxios } from '../../context/AdminContext';
import ErrorMessage from '../../components/common/ErrorMessage';
import { TableSkeleton } from '../../components/common/SkeletonBlock';

interface ResumeRecord {
    _id: string;
    title?: string;
    version?: number;
    user?: {
        name?: string;
        email?: string;
    };
    atsScore?: number;
    createdAt: string;
    fileUrl?: string;
}

interface Pagination {
    page: number;
    pages: number;
    total: number;
}

interface ResumesResponse {
    data: ResumeRecord[];
    pagination: Pagination;
}

interface ApiErrorResponse {
    message?: string;
}

const AdminResumes = () => {
    const [resumes, setResumes] = useState<ResumeRecord[]>([]);

    const [pagination, setPagination] = useState<Pagination>({
        page: 1,
        pages: 1,
        total: 0,
    });

    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchResumes = async () => {
            try {
                const response = await adminAxios.get<ResumesResponse>(
                    '/admin/resumes',
                    {
                        params: {
                            page,
                            limit: 10,
                        },
                    }
                );

                if (!cancelled) {
                    setResumes(response.data.data);
                    setPagination(response.data.pagination);
                }
            } catch (requestError: unknown) {
                if (!cancelled) {
                    if (axios.isAxiosError<ApiErrorResponse>(requestError)) {
                        setError(
                            requestError.response?.data?.message ||
                            'Unable to load resumes.'
                        );
                    } else {
                        setError('Unable to load resumes.');
                    }
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchResumes();

        return () => {
            cancelled = true;
        };
    }, [page]);

    const refreshResumes = async () => {
        setLoading(true);
        setError('');

        try {
            const response = await adminAxios.get<ResumesResponse>(
                '/admin/resumes',
                {
                    params: {
                        page,
                        limit: 10,
                    },
                }
            );

            setResumes(response.data.data);
            setPagination(response.data.pagination);
        } catch (requestError: unknown) {
            if (axios.isAxiosError<ApiErrorResponse>(requestError)) {
                setError(
                    requestError.response?.data?.message ||
                    'Unable to load resumes.'
                );
            } else {
                setError('Unable to load resumes.');
            }
        } finally {
            setLoading(false);
        }
    };

    const deleteResume = async (resume: ResumeRecord) => {
        if (!window.confirm(`Permanently delete "${resume.title}"?`)) {
            return;
        }

        try {
            await adminAxios.delete(`/admin/resumes/${resume._id}`);

            setLoading(true);

            const response = await adminAxios.get<ResumesResponse>(
                '/admin/resumes',
                {
                    params: {
                        page,
                        limit: 10,
                    },
                }
            );

            if (page > (response.data.pagination.pages || 1)) {
                setPage((current) => Math.max(1, current - 1));
                return;
            }

            setResumes(response.data.data);
            setPagination(response.data.pagination);
            setLoading(false);
        } catch (requestError: unknown) {
            if (axios.isAxiosError<ApiErrorResponse>(requestError)) {
                setError(
                    requestError.response?.data?.message ||
                    'Unable to delete this resume.'
                );
            } else {
                setError('Unable to delete this resume.');
            }

            setLoading(false);
        }
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="mb-2 text-sm font-medium text-blue-700">
                        Content management
                    </p>

                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        Resumes
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Review resume records and ATS scoring across the platform.
                    </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm">
                    <LuFileText className="h-4 w-4 text-slate-400" />
                    {pagination.total.toLocaleString()} total resumes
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
                            All resumes
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Newest records appear first.
                        </p>
                    </div>

                    <button
                        onClick={refreshResumes}
                        className="self-start rounded-lg px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 sm:self-auto"
                    >
                        Refresh
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-[720px] divide-y divide-slate-100 text-left">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">Resume</th>
                                <th className="px-5 py-3">Owner</th>
                                <th className="px-5 py-3">ATS score</th>
                                <th className="px-5 py-3">Created</th>
                                <th className="px-5 py-3 text-right">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="p-4">
                                        <TableSkeleton rows={5} columns={5} />
                                    </td>
                                </tr>
                            ) : resumes.length ? (
                                resumes.map((resume) => (
                                    <tr
                                        key={resume._id}
                                        className="hover:bg-slate-50/70"
                                    >
                                        <td className="whitespace-nowrap px-5 py-4">
                                            <div className="font-medium text-slate-900">
                                                {resume.title || 'Untitled resume'}
                                            </div>

                                            <div className="mt-1 text-xs text-slate-500">
                                                Version {resume.version || 1}
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4">
                                            <div className="text-sm font-medium text-slate-800">
                                                {resume.user?.name || 'Unknown user'}
                                            </div>

                                            <div className="mt-1 text-xs text-slate-500">
                                                {resume.user?.email || '—'}
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4">
                                            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                                {resume.atsScore || 0}%
                                            </span>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                                            {new Date(resume.createdAt).toLocaleDateString()}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                {resume.fileUrl && (
                                                    <a
                                                        href={resume.fileUrl}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        aria-label="Open resume file"
                                                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                                                    >
                                                        <LuExternalLink className="h-4 w-4" />
                                                    </a>
                                                )}

                                                <button
                                                    onClick={() => deleteResume(resume)}
                                                    aria-label={`Delete ${resume.title || 'resume'}`}
                                                    className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700"
                                                >
                                                    <LuTrash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-14 text-center text-sm text-slate-500"
                                    >
                                        No resumes found.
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

export default AdminResumes;