import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { superAdminService } from '../../services/superAdminService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ROLES } from '../../utils/roles';
import { FaUsers, FaUserPlus, FaShieldAlt, FaBriefcase, FaHistory } from 'react-icons/fa';
import { LuUserRound } from 'react-icons/lu';

const SuperAdminDashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchDashboard = async () => {
            try {
                const res = await superAdminService.getDashboard();
                if (!cancelled) setData(res.data.data);
            } catch {
                if (!cancelled) setError('Failed to load dashboard');
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchDashboard();
        return () => {
            cancelled = true;
        };
    }, []);

    if (loading) return <LoadingSpinner fullScreen />;

    const { overview, roleDistribution = [], recentActivity = [] } = data || {};

    const statCards = [
        { label: 'Total Users', value: overview?.totalUsers || 0, icon: FaUsers, color: 'bg-blue-50 text-blue-700' },
        { label: 'Active Users', value: overview?.activeUsers || 0, icon: FaUsers, color: 'bg-emerald-50 text-emerald-700' },
        { label: 'Suspended', value: overview?.suspendedUsers || 0, icon: FaShieldAlt, color: 'bg-rose-50 text-rose-700' },
        { label: 'New This Week', value: overview?.newUsersThisWeek || 0, icon: FaUserPlus, color: 'bg-violet-50 text-violet-700' },
    ];

    const quickActions = [
        { label: 'Add New User', to: '/admin/users/add', icon: FaUserPlus, color: 'bg-blue-50 text-blue-700' },
        { label: 'Manage Users', to: '/admin/users', icon: FaUsers, color: 'bg-emerald-50 text-emerald-700' },
        { label: 'Moderators', to: '/admin/moderators', icon: FaShieldAlt, color: 'bg-amber-50 text-amber-700' },
        { label: 'Job Postings', to: '/admin/jobs', icon: FaBriefcase, color: 'bg-violet-50 text-violet-700' },
        { label: 'Permissions', to: '/admin/permissions', icon: FaShieldAlt, color: 'bg-indigo-50 text-indigo-700' },
        { label: 'Activity Logs', to: '/admin/activity-logs', icon: FaHistory, color: 'bg-slate-100 text-slate-600' },
    ];

    return (
        <div className="mx-auto max-w-7xl space-y-6 sm:space-y-8">
            <div>
                <p className="mb-2 text-sm font-medium text-blue-700">System administration</p>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Super Admin Dashboard</h1>
                <p className="mt-1 text-sm text-slate-500">Manage users, roles and platform activity</p>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {/* Stat Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 sm:gap-4">
                {statCards.map((card, i) => {
                    const Icon = card.icon;
                    return (
                        <div key={i} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-slate-500">{card.label}</p>
                                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-950">{card.value}</p>
                                </div>
                                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}>
                                    <Icon className="text-lg" aria-hidden="true" />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Quick Actions */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="mb-4 text-lg font-semibold text-slate-950">Quick actions</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                    {quickActions.map((action, i) => {
                        const Icon = action.icon;
                        return (
                            <Link
                                key={i}
                                to={action.to}
                                className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-slate-200 p-4 text-center transition hover:border-blue-200 hover:bg-slate-50"
                            >
                                <div className={`mb-2 flex h-10 w-10 items-center justify-center rounded-xl ${action.color}`}>
                                    <Icon aria-hidden="true" />
                                </div>
                                <span className="text-sm font-medium text-slate-700">{action.label}</span>
                            </Link>
                        );
                    })}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Role Distribution */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                    <h2 className="mb-4 text-lg font-semibold text-slate-950">Role distribution</h2>
                    <div className="space-y-3">
                        {roleDistribution.map((item) => {
                            const roleInfo = ROLES[item._id] || { label: item._id, icon: LuUserRound };
                            const RoleIcon = roleInfo.icon;
                            const percentage = overview?.totalUsers
                                ? Math.round((item.count / overview.totalUsers) * 100)
                                : 0;
                            return (
                                <div key={item._id}>
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-sm font-medium flex items-center gap-2">
                                            {RoleIcon && <RoleIcon className="h-4 w-4" aria-hidden="true" />}
                                            {roleInfo.label}
                                        </span>
                                        <span className="text-sm text-gray-600">
                                            {item.count} ({percentage}%)
                                        </span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                        <div
                                            className="bg-blue-500 h-2 rounded-full transition-all"
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                        {roleDistribution.length === 0 && (
                            <p className="text-gray-500 text-sm">No data yet</p>
                        )}
                    </div>
                </div>

                {/* Recent Activity */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <h2 className="text-lg font-semibold text-slate-950">Recent activity</h2>
                        <Link to="/admin/activity-logs" className="shrink-0 text-sm font-semibold text-blue-700 hover:text-blue-800">
                            View all
                        </Link>
                    </div>
                    <div className="space-y-3 max-h-80 overflow-y-auto">
                        {recentActivity.map((log) => (
                            <div key={log._id} className="flex items-start space-x-3 p-2 hover:bg-gray-50 rounded">
                                <div className="w-2 h-2 mt-2 rounded-full bg-blue-500 shrink-0"></div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-900 truncate">
                                        {log.action.replace(/_/g, ' ')}
                                    </p>
                                    <p className="text-xs text-gray-500 truncate">
                                        {log.actorName} • {new Date(log.createdAt).toLocaleString()}
                                    </p>
                                </div>
                            </div>
                        ))}
                        {recentActivity.length === 0 && (
                            <p className="text-gray-500 text-sm">No recent activity</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SuperAdminDashboard;