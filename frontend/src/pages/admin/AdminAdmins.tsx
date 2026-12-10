import { useEffect, useState } from 'react';
import {
    LuPlus,
    LuShieldCheck,
    LuUserRound,
    LuUserRoundX,
} from 'react-icons/lu';

import { useAdmin, adminAxios } from '../../context/AdminContext';
import ErrorMessage from '../../components/common/ErrorMessage';
import { formatLastLogin } from '../../utils/dateFormatting';
import { TableSkeleton } from '../../components/common/SkeletonBlock';

interface AdminForm {
    name: string;
    email: string;
    password: string;
}

const initialForm: AdminForm = {
    name: '',
    email: '',
    password: '',
};

const AdminAdmins = () => {
    const { admin } = useAdmin();

    const [admins, setAdmins] = useState<any[]>([]);
    const [form, setForm] = useState<AdminForm>(initialForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [actionId, setActionId] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchAdmins = async () => {
            try {
                const response = await adminAxios.get('/admin/admins');

                if (!cancelled) {
                    setAdmins(response.data.data);
                }
            } catch (requestError: any) {
                if (!cancelled) {
                    setError(
                        requestError.response?.data?.message ||
                        'Unable to load administrators.'
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchAdmins();

        return () => {
            cancelled = true;
        };
    }, []);

    const createAdmin = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        setSaving(true);
        setError('');
        setNotice('');

        try {
            await adminAxios.post('/admin/auth/register', form);

            setForm(initialForm);
            setNotice('Administrator account created.');

            setLoading(true);

            const response = await adminAxios.get('/admin/admins');

            setAdmins(response.data.data);
            setLoading(false);
        } catch (requestError: any) {
            setLoading(false);

            setError(
                requestError.response?.data?.message ||
                'Unable to create administrator account.'
            );
        } finally {
            setSaving(false);
        }
    };

    const toggleStatus = async (entry: any) => {
        setActionId(entry._id);
        setError('');
        setNotice('');

        try {
            await adminAxios.put(
                `/admin/admins/${entry._id}/toggle-status`
            );

            setAdmins((current) =>
                current.map((item) =>
                    item._id === entry._id
                        ? { ...item, isActive: !item.isActive }
                        : item
                )
            );
        } catch (requestError: any) {
            setError(
                requestError.response?.data?.message ||
                'Unable to update administrator status.'
            );
        } finally {
            setActionId('');
        }
    };

    const removeAdmin = async (entry: any) => {
        if (
            !window.confirm(
                `Permanently remove administrator ${entry.name}?`
            )
        ) return;

        setActionId(entry._id);
        setError('');
        setNotice('');

        try {
            await adminAxios.delete(`/admin/admins/${entry._id}`);

            setAdmins((current) =>
                current.filter((item) => item._id !== entry._id)
            );

            setNotice('Administrator account removed.');
        } catch (requestError: any) {
            setError(
                requestError.response?.data?.message ||
                'Unable to remove administrator.'
            );
        } finally {
            setActionId('');
        }
    };

    return (
        <div className="admin-admins-page mx-auto max-w-7xl space-y-6">
            <header>
                <p className="mb-2 text-sm font-medium text-blue-700">
                    Access management
                </p>

                <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                    Administrators
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                    Control who can access and manage the admin workspace.
                </p>
            </header>

            <ErrorMessage
                message={error}
                onDismiss={() => setError('')}
            />

            {notice && (
                <div
                    role="status"
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                >
                    {notice}
                </div>
            )}

            <section className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
                <div className="admin-accounts-card overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
                        <div>
                            <h2 className="font-semibold text-slate-900">
                                Admin accounts
                            </h2>

                            <p className="mt-1 text-xs text-slate-500">
                                {admins.length} administrator{admins.length === 1 ? '' : 's'}
                            </p>
                        </div>

                        <LuShieldCheck className="h-5 w-5 text-slate-400" />
                    </div>

                    <div className="divide-y divide-slate-100">
                        {loading ? (
                            <div className="px-4 py-4 sm:px-5">
                                <TableSkeleton rows={4} columns={3} />
                            </div>
                        ) : admins.length ? (
                            admins.map((entry) => {
                                const isCurrentAdmin =
                                    entry._id === admin?.id ||
                                    entry._id === admin?._id;

                                return (
                                    <div
                                        key={entry._id}
                                        className="admin-account-row flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                                    >
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                                            {entry.name?.charAt(0)?.toUpperCase() || 'A'}
                                        </span>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="truncate text-sm font-semibold text-slate-900">
                                                    {entry.name}
                                                </p>

                                                {isCurrentAdmin && (
                                                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                                                        You
                                                    </span>
                                                )}
                                            </div>

                                            <p className="mt-1 break-all text-sm text-slate-500 sm:truncate">
                                                {entry.email}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-400">
                                                Last login: {entry.lastLogin
                                                    ? formatLastLogin(entry.lastLogin)
                                                    : 'No login yet'}
                                            </p>
                                        </div>

                                        <span
                                            className={`self-start rounded-full px-2.5 py-1 text-xs font-semibold sm:self-auto ${
                                                entry.isActive
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-slate-100 text-slate-600'
                                            }`}
                                        >
                                            {entry.isActive ? 'Active' : 'Inactive'}
                                        </span>

                                        <div className="flex gap-2">
                                            <button
                                                disabled={
                                                    isCurrentAdmin ||
                                                    actionId === entry._id
                                                }
                                                onClick={() => toggleStatus(entry)}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                {entry.isActive
                                                    ? <LuUserRoundX className="h-4 w-4" />
                                                    : <LuUserRound className="h-4 w-4" />}

                                                {entry.isActive
                                                    ? 'Deactivate'
                                                    : 'Activate'}
                                            </button>

                                            {!isCurrentAdmin && (
                                                <button
                                                    disabled={actionId === entry._id}
                                                    onClick={() => removeAdmin(entry)}
                                                    className="rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40"
                                                >
                                                    Remove
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="px-5 py-12 text-center text-sm text-slate-500">
                                No administrator accounts found.
                            </p>
                        )}
                    </div>
                </div>

                <form
                    onSubmit={createAdmin}
                    className="admin-create-card h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                >
                    <div className="mb-5 flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                            <LuPlus className="h-5 w-5" />
                        </span>

                        <div>
                            <h2 className="font-semibold text-slate-900">
                                Add administrator
                            </h2>

                            <p className="mt-1 text-xs text-slate-500">
                                Create a new admin login.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="block text-sm font-medium text-slate-700">
                            Full name

                            <input
                                required
                                minLength={2}
                                value={form.name}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        name: event.target.value,
                                    })
                                }
                                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </label>

                        <label className="block text-sm font-medium text-slate-700">
                            Email address

                            <input
                                required
                                type="email"
                                value={form.email}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        email: event.target.value,
                                    })
                                }
                                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </label>

                        <label className="block text-sm font-medium text-slate-700">
                            Temporary password

                            <input
                                required
                                type="password"
                                minLength={8}
                                autoComplete="new-password"
                                value={form.password}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        password: event.target.value,
                                    })
                                }
                                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />

                            <span className="mt-1.5 block text-xs font-normal text-slate-500">
                                Use at least 8 characters.
                            </span>
                        </label>
                    </div>

                    <button
                        disabled={saving}
                        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                    >
                        <LuPlus className="h-4 w-4" />
                        {saving ? 'Creating account…' : 'Create administrator'}
                    </button>
                </form>
            </section>
        </div>
    );
};

export default AdminAdmins;