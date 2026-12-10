import { useState, useEffect } from 'react';
import { superAdminService } from '../../services/superAdminService';
import ErrorMessage from '../../components/common/ErrorMessage';
import { ROLES } from '../../utils/roles';
import {
    LuShieldCheck,
    LuUserPlus,
    LuUsers,
} from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { TableSkeleton } from '../../components/common/SkeletonBlock';

const Moderators = () => {
    const [moderators, setModerators] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchModerators = async () => {
            try {
                const res = await superAdminService.getModerators();

                if (!cancelled) {
                    setModerators(res.data.data);
                }
            } catch (requestError: any) {
                if (!cancelled) {
                    setError(
                        requestError.response?.data?.message ||
                        'Failed to load moderators'
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchModerators();

        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="mb-2 text-sm font-medium text-blue-700">
                        Access management
                    </p>

                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        Moderators & Admins
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Manage administrative team members and their access.
                    </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm">
                        <LuUsers
                            className="h-4 w-4 text-slate-400"
                            aria-hidden="true"
                        />

                        {moderators.length.toLocaleString()} team members
                    </div>

                    <Link
                        to="/admin/users/add"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:w-auto"
                    >
                        <LuUserPlus
                            className="h-4 w-4"
                            aria-hidden="true"
                        />
                        Add Moderator
                    </Link>
                </div>
            </header>

            <ErrorMessage
                message={error}
                onDismiss={() => setError('')}
            />

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
                    <h2 className="font-semibold text-slate-900">
                        Administrative team
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Roles, access, and recent sign-in information.
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] divide-y divide-slate-100 text-left">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                            <tr>
                                <th scope="col" className="px-5 py-3">
                                    Team member
                                </th>

                                <th scope="col" className="px-5 py-3">
                                    Role
                                </th>

                                <th scope="col" className="px-5 py-3">
                                    Permissions
                                </th>

                                <th scope="col" className="px-5 py-3">
                                    Status
                                </th>

                                <th scope="col" className="px-5 py-3">
                                    Last login
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="p-4">
                                        <TableSkeleton rows={5} columns={5} />
                                    </td>
                                </tr>
                            ) : moderators.length ? (
                                moderators.map((mod) => {
                                    const roleInfo = ROLES[mod.role] || {
                                        label: mod.role,
                                    };

                                    const RoleIcon =
                                        roleInfo.icon || LuShieldCheck;

                                    const roleColor = {
                                        superadmin: 'bg-blue-50 text-blue-700',
                                        moderator: 'bg-violet-50 text-violet-700',
                                        jobposter: 'bg-amber-50 text-amber-700',
                                    }[mod.role] || 'bg-slate-100 text-slate-600';

                                    const statusColor =
                                        mod.status === 'active'
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-slate-100 text-slate-600';

                                    return (
                                        <tr
                                            key={mod._id}
                                            className="transition-colors hover:bg-slate-50/70"
                                        >
                                            <td className="whitespace-nowrap px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                                                        <LuShieldCheck
                                                            className="h-5 w-5"
                                                            aria-hidden="true"
                                                        />
                                                    </span>

                                                    <span className="min-w-0">
                                                        <span className="block max-w-56 truncate text-sm font-semibold text-slate-900">
                                                            {mod.name}
                                                        </span>

                                                        <span className="mt-1 block max-w-56 truncate text-xs text-slate-500">
                                                            {mod.email}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${roleColor}`}
                                                >
                                                    <RoleIcon
                                                        className="h-3.5 w-3.5"
                                                        aria-hidden="true"
                                                    />

                                                    {roleInfo.label}
                                                </span>
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4">
                                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                                    {mod.permissions?.length || 0} permissions
                                                </span>
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusColor}`}
                                                >
                                                    {mod.status || 'Unknown'}
                                                </span>
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                                                {mod.lastLogin
                                                    ? new Date(mod.lastLogin).toLocaleDateString()
                                                    : 'Never'}
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-14 text-center text-sm text-slate-500"
                                    >
                                        No administrative team members found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
};

export default Moderators;