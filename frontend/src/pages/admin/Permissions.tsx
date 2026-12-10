import { useState, useEffect } from 'react';
import { superAdminService } from '../../services/superAdminService';
import {
    ROLES,
    PERMISSION_GROUPS,
} from '../../utils/roles';
import ErrorMessage from '../../components/common/ErrorMessage';
import { LuCheck, LuMinus } from 'react-icons/lu';
import {
    SkeletonBlock,
    TableSkeleton,
} from '../../components/common/SkeletonBlock';

const Permissions = () => {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchPermissions = async () => {
            try {
                const res = await superAdminService.getPermissions();

                if (!cancelled) {
                    setData(res.data.data);
                }
            } catch (requestError: any) {
                if (!cancelled) {
                    setError(
                        requestError.response?.data?.message ||
                        'Failed to load permissions'
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchPermissions();

        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header>
                <p className="mb-2 text-sm font-medium text-blue-700">
                    Access management
                </p>

                <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                    Role Permissions
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                    View default permissions for each role.
                </p>
            </header>

            <ErrorMessage
                message={error}
                onDismiss={() => setError('')}
            />

            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
                <div className="mb-4">
                    <h2 className="font-semibold text-slate-900">
                        Role hierarchy
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Access levels available in the admin workspace.
                    </p>
                </div>

                {loading ? (
                    <div
                        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 sm:gap-4"
                        role="status"
                        aria-label="Loading role hierarchy"
                        aria-busy="true"
                    >
                        {[0, 1, 2, 3].map((slot) => (
                            <article
                                key={slot}
                                className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 p-4"
                            >
                                <SkeletonBlock className="skeleton-icon" />

                                <span className="min-w-0 flex-1 space-y-2">
                                    <SkeletonBlock className="skeleton-label block" />
                                    <SkeletonBlock className="skeleton-value block" />
                                </span>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 sm:gap-4">
                        {Object.entries(ROLES).map(([key, role]: [string, any]) => {
                            const RoleIcon = role.icon;

                            const permissionList =
                                data?.rolePermissions?.[key] || [];

                            const isFullAccess =
                                permissionList.includes('*');

                            const roleAccent = {
                                superadmin: 'bg-blue-50 text-blue-700',
                                moderator: 'bg-violet-50 text-violet-700',
                                jobposter: 'bg-amber-50 text-amber-700',
                                user: 'bg-slate-100 text-slate-600',
                            }[key] || 'bg-slate-100 text-slate-600';

                            return (
                                <article
                                    key={key}
                                    className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 p-4"
                                >
                                    <span
                                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${roleAccent}`}
                                    >
                                        {RoleIcon && (
                                            <RoleIcon
                                                className="h-5 w-5"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </span>

                                    <span className="min-w-0">
                                        <span className="block truncate text-sm font-semibold text-slate-900">
                                            {role.label}
                                        </span>

                                        <span className="mt-1 block text-xs text-slate-500">
                                            {isFullAccess
                                                ? 'All permissions'
                                                : `${permissionList.length} permissions`}
                                        </span>
                                    </span>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
                <div className="mb-5">
                    <h2 className="font-semibold text-slate-900">
                        Permission matrix
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Compare the default permissions assigned to each role.
                    </p>
                </div>

                {loading ? (
                    <TableSkeleton rows={8} columns={5} />
                ) : (
                    <div className="space-y-5">
                        {Object.entries(PERMISSION_GROUPS).map(
                            ([group, permissions]: [string, any]) => (
                                <section
                                    key={group}
                                    className="overflow-hidden rounded-xl border border-slate-200"
                                >
                                    <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                                        <h3 className="text-sm font-semibold text-slate-800">
                                            {group}
                                        </h3>

                                        <p className="mt-0.5 text-xs text-slate-500">
                                            {permissions.length} permissions
                                        </p>
                                    </div>

                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[640px] divide-y divide-slate-100 text-left">
                                            <thead className="bg-white text-xs font-semibold uppercase tracking-wide text-slate-500">
                                                <tr>
                                                    <th
                                                        scope="col"
                                                        className="sticky left-0 z-10 bg-white px-4 py-3 sm:px-5"
                                                    >
                                                        Permission
                                                    </th>

                                                    {Object.entries(ROLES).map(
                                                        ([key, role]: [string, any]) => {
                                                            const RoleIcon = role.icon;

                                                            return (
                                                                <th
                                                                    key={key}
                                                                    scope="col"
                                                                    className="px-4 py-3 text-center sm:px-5"
                                                                >
                                                                    <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
                                                                        {RoleIcon && (
                                                                            <RoleIcon
                                                                                className="h-4 w-4"
                                                                                aria-hidden="true"
                                                                            />
                                                                        )}

                                                                        {role.label}
                                                                    </span>
                                                                </th>
                                                            );
                                                        }
                                                    )}
                                                </tr>
                                            </thead>

                                            <tbody className="divide-y divide-slate-100">
                                                {permissions.map((permission: any) => (
                                                    <tr
                                                        key={permission.key}
                                                        className="transition-colors hover:bg-slate-50/70"
                                                    >
                                                        <th
                                                            scope="row"
                                                            className="sticky left-0 z-10 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 sm:px-5"
                                                        >
                                                            {permission.label}
                                                        </th>

                                                        {Object.keys(ROLES).map((role) => {
                                                            const hasPermission =
                                                                data?.rolePermissions?.[role]?.includes('*') ||
                                                                data?.rolePermissions?.[role]?.includes(permission.key);

                                                            return (
                                                                <td
                                                                    key={role}
                                                                    className="px-4 py-3 text-center sm:px-5"
                                                                >
                                                                    <span
                                                                        role="img"
                                                                        aria-label={
                                                                            hasPermission
                                                                                ? 'Granted'
                                                                                : 'Not granted'
                                                                        }
                                                                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${
                                                                            hasPermission
                                                                                ? 'bg-emerald-50 text-emerald-700'
                                                                                : 'bg-slate-100 text-slate-400'
                                                                        }`}
                                                                    >
                                                                        {hasPermission
                                                                            ? (
                                                                                <LuCheck
                                                                                    className="h-3.5 w-3.5"
                                                                                    aria-hidden="true"
                                                                                />
                                                                            )
                                                                            : (
                                                                                <LuMinus
                                                                                    className="h-3.5 w-3.5"
                                                                                    aria-hidden="true"
                                                                                />
                                                                            )}
                                                                    </span>
                                                                </td>
                                                            );
                                                        })}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </section>
                            )
                        )}
                    </div>
                )}
            </section>
        </div>
    );
};

export default Permissions;