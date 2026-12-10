import { useEffect, useState } from 'react';
import { LuSearch, LuUsers, LuX } from 'react-icons/lu';
import { adminAxios } from '../../context/AdminContext';
import ErrorMessage from '../../components/common/ErrorMessage';
import { TableSkeleton } from '../../components/common/SkeletonBlock';

interface Pagination {
    pages: number;
    total: number;
}

const AdminUsers = () => {
    const [users, setUsers] = useState<any[]>([]);
    const [pagination, setPagination] = useState<Pagination>({
        pages: 1,
        total: 0,
    });
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [actionId, setActionId] = useState('');
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchUsers = async () => {
            try {
                const response = await adminAxios.get('/admin/users', {
                    params: {
                        page,
                        limit: 10,
                        search: search.trim(),
                    },
                });

                if (!cancelled) {
                    setUsers(response.data.data);
                    setPagination(response.data.pagination);
                }
            } catch (requestError: any) {
                if (!cancelled) {
                    setError(
                        requestError.response?.data?.message ||
                        'Unable to load users.'
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchUsers();

        return () => {
            cancelled = true;
        };
    }, [page, search]);

    const toggleStatus = async (user: any) => {
        setActionId(user._id);
        setError('');

        try {
            await adminAxios.put(
                `/admin/users/${user._id}/toggle-status`
            );

            setUsers((current) =>
                current.map((entry) =>
                    entry._id === user._id
                        ? { ...entry, isActive: !entry.isActive }
                        : entry
                )
            );
        } catch (requestError: any) {
            setError(
                requestError.response?.data?.message ||
                'Unable to update user status.'
            );
        } finally {
            setActionId('');
        }
    };

    const deleteUser = async (user: any) => {
        if (
            !window.confirm(
                `Permanently delete ${user.name} and all associated data?`
            )
        ) return;

        setActionId(user._id);
        setError('');

        try {
            await adminAxios.delete(`/admin/users/${user._id}`);

            if (selectedUser?.user?._id === user._id) {
                setSelectedUser(null);
            }

            setLoading(true);

            const response = await adminAxios.get('/admin/users', {
                params: {
                    page,
                    limit: 10,
                    search: search.trim(),
                },
            });

            if (page > (response.data.pagination.pages || 1)) {
                setPage((current) => Math.max(1, current - 1));
                return;
            }

            setUsers(response.data.data);
            setPagination(response.data.pagination);
            setLoading(false);
            setActionId('');
        } catch (requestError: any) {
            setError(
                requestError.response?.data?.message ||
                'Unable to delete user.'
            );

            setLoading(false);
            setActionId('');
        }
    };

    const viewDetails = async (user: any) => {
        setError('');

        try {
            const response = await adminAxios.get(
                `/admin/users/${user._id}`
            );

            setSelectedUser(response.data.data);
        } catch (requestError: any) {
            setError(
                requestError.response?.data?.message ||
                'Unable to load user details.'
            );
        }
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="mb-2 text-sm font-medium text-blue-700">
                        Account management
                    </p>

                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        Users
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Search accounts, review activity, and manage account access.
                    </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm">
                    <LuUsers className="h-4 w-4 text-slate-400" />
                    {pagination.total.toLocaleString()} total users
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
                            All users
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Use account actions carefully; deleting also removes related activity.
                        </p>
                    </div>

                    <label className="relative block w-full sm:max-w-xs">
                        <LuSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                        <input
                            type="search"
                            value={search}
                            onChange={(event) => {
                                setLoading(true);
                                setError('');
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder="Search name or email"
                            aria-label="Search users by name or email"
                            className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </label>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-[820px] divide-y divide-slate-100 text-left">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">User</th>
                                <th className="px-5 py-3">Activity</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3">Joined</th>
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
                            ) : users.length ? (
                                users.map((user) => (
                                    <tr
                                        key={user._id}
                                        className="hover:bg-slate-50/70"
                                    >
                                        <td className="whitespace-nowrap px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                                                    {user.name?.charAt(0)?.toUpperCase() || 'U'}
                                                </span>

                                                <span>
                                                    <span className="block max-w-56 truncate text-sm font-semibold text-slate-900">
                                                        {user.name}
                                                    </span>

                                                    <span className="mt-1 block max-w-56 truncate text-xs text-slate-500">
                                                        {user.email}
                                                    </span>
                                                </span>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                                            <span>{user.resumeCount || 0} resumes</span>
                                            <span className="mx-1.5 text-slate-300">·</span>
                                            <span>{user.sessionCount || 0} sessions</span>
                                            <span className="mx-1.5 text-slate-300">·</span>
                                            <span>{user.testCount || 0} tests</span>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                    user.isActive
                                                        ? 'bg-emerald-50 text-emerald-700'
                                                        : 'bg-slate-100 text-slate-600'
                                                }`}
                                            >
                                                {user.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                                            {new Date(user.createdAt).toLocaleDateString()}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => viewDetails(user)}
                                                    className="rounded-lg px-2.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                                                >
                                                    Details
                                                </button>

                                                <button
                                                    disabled={actionId === user._id}
                                                    onClick={() => toggleStatus(user)}
                                                    className="rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                                                >
                                                    {user.isActive ? 'Deactivate' : 'Activate'}
                                                </button>

                                                <button
                                                    disabled={actionId === user._id}
                                                    onClick={() => deleteUser(user)}
                                                    className="rounded-lg px-2.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40"
                                                >
                                                    Delete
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
                                        {search
                                            ? 'No users match your search.'
                                            : 'No users found.'}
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

            {selectedUser && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSelectedUser(null);
                        }
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="user-detail-title"
                        className="my-auto max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-5 sm:px-6">
                            <div>
                                <h2
                                    id="user-detail-title"
                                    className="text-lg font-semibold text-slate-900"
                                >
                                    User activity
                                </h2>

                                <p className="mt-1 break-all text-sm text-slate-500">
                                    {selectedUser.user?.name} · {selectedUser.user?.email}
                                </p>
                            </div>

                            <button
                                onClick={() => setSelectedUser(null)}
                                aria-label="Close user details"
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                            >
                                <LuX className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3 sm:p-6">
                            {[
                                {
                                    label: 'Resumes',
                                    count: selectedUser.resumes?.length || 0,
                                    color: 'bg-blue-50 text-blue-700',
                                },
                                {
                                    label: 'Sessions',
                                    count: selectedUser.sessions?.length || 0,
                                    color: 'bg-violet-50 text-violet-700',
                                },
                                {
                                    label: 'Aptitude tests',
                                    count: selectedUser.tests?.length || 0,
                                    color: 'bg-amber-50 text-amber-700',
                                },
                            ].map((item) => (
                                <div
                                    key={item.label}
                                    className={`rounded-xl p-4 text-center ${item.color}`}
                                >
                                    <p className="text-2xl font-bold">
                                        {item.count}
                                    </p>

                                    <p className="mt-1 text-xs font-medium">
                                        {item.label}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
};

export default AdminUsers;