import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    LuActivity,
    LuArrowDownRight,
    LuArrowRight,
    LuBrain,
    LuCircleHelp,
    LuFileText,
    LuMessageCircle,
    LuRefreshCw,
    LuShieldCheck,
    LuTarget,
    LuTrendingUp,
    LuUsers,
} from 'react-icons/lu';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import adminAxios from '../../services/adminAxios';
import ErrorMessage from '../../components/common/ErrorMessage';
import { SkeletonBlock } from '../../components/common/SkeletonBlock';

const cardStyles = [
    { icon: LuUsers, accent: 'bg-teal-50 text-teal-700' },
    { icon: LuFileText, accent: 'bg-emerald-50 text-emerald-700' },
    { icon: LuMessageCircle, accent: 'bg-amber-50 text-amber-700' },
    { icon: LuActivity, accent: 'bg-emerald-50 text-emerald-700' },
];

const formatDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
});

const TrendChart = ({ title, description, data, color, loading }) => {
    const gradientId = `fill-${color.replace('#', '')}`;
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        {loading ? (
            <SkeletonBlock className="h-64 w-full rounded-xl" />
        ) : data.length ? (
            <div className="h-64 w-full" aria-label={title}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                        <defs>
                            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={color} stopOpacity={0.2} />
                                <stop offset="95%" stopColor={color} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="4 4" />
                        <XAxis
                            dataKey="_id"
                            tickFormatter={formatDate}
                            tickLine={false}
                            axisLine={false}
                            tick={{ fill: '#64748b', fontSize: 12 }}
                            tickMargin={12}
                        />
                        <YAxis
                            allowDecimals={false}
                            tickLine={false}
                            axisLine={false}
                            tick={{ fill: '#64748b', fontSize: 12 }}
                        />
                        <Tooltip
                            labelFormatter={(label) => new Date(`${label}T00:00:00`).toLocaleDateString()}
                            contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0' }}
                        />
                        <Area
                            type="monotone"
                            dataKey="count"
                            stroke={color}
                            strokeWidth={2.5}
                            fill={`url(#${gradientId})`}
                            activeDot={{ r: 5, strokeWidth: 0 }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        ) : (
            <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
                No activity recorded in this period
            </div>
        )}
        </section>
    );
};

const AdminDashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchDashboard = useCallback(async () => {
        try {
            const response = await adminAxios.get('/admin/dashboard');
            setData(response.data.data);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to load dashboard data. Please try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        const loadDashboard = async () => {
            try {
                const response = await adminAxios.get('/admin/dashboard');
                if (!cancelled) setData(response.data.data);
            } catch (requestError) {
                if (!cancelled) {
                    setError(requestError.response?.data?.message || 'Unable to load dashboard data. Please try again.');
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        loadDashboard();
        return () => { cancelled = true; };
    }, []);

    const stats = data?.stats || {};
    const primaryStats = [
        { ...cardStyles[0], label: 'Total users', value: stats.totalUsers, detail: `${stats.newUsersLast30Days || 0} joined in 30 days` },
        { ...cardStyles[1], label: 'Resumes created', value: stats.totalResumes, detail: `${stats.avgAtsScore || 0}% average ATS score` },
        { ...cardStyles[2], label: 'Interview sessions', value: stats.totalSessions, detail: `${stats.totalQuestions || 0} questions generated` },
        { ...cardStyles[3], label: 'Weekly active users', value: stats.activeUsers, detail: `${stats.newUsersLast7Days || 0} new this week` },
    ];
    const secondaryStats = [
        { label: 'Aptitude tests', value: stats.totalAptitudeTests || 0, icon: LuBrain },
        { label: 'Active administrators', value: stats.totalAdmins || 0, icon: LuShieldCheck },
        { label: 'Average aptitude score', value: `${stats.avgAptitudeScore || 0}%`, icon: LuTarget },
        { label: 'Question bank', value: stats.totalQuestions || 0, icon: LuCircleHelp },
    ];
    const quickActions = [
        { title: 'Manage users', description: 'Review accounts and access', href: '/admin/users', icon: LuUsers, color: 'bg-teal-50 text-teal-700' },
        { title: 'Review resumes', description: 'Browse user-created resumes', href: '/admin/resumes', icon: LuFileText, color: 'bg-emerald-50 text-emerald-700' },
        { title: 'Aptitude results', description: 'Monitor test activity', href: '/admin/aptitude-tests', icon: LuBrain, color: 'bg-amber-50 text-amber-700' },
        { title: 'Administrator access', description: 'Manage admin accounts', href: '/admin/admins', icon: LuShieldCheck, color: 'bg-emerald-50 text-emerald-700' },
    ];

    return (
        <div className="mx-auto max-w-7xl space-y-6 sm:space-y-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="mb-2 text-sm font-medium text-teal-700">System overview</p>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Good to see you</h1>
                    <p className="mt-2 text-sm text-slate-500">A clear view of your platform and its activity.</p>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        setLoading(true);
                        setError('');
                        fetchDashboard();
                    }}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
                >
                    <LuRefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh data
                </button>
            </div>

            <ErrorMessage message={error} onDismiss={() => setError('')} />

            <section aria-label="Platform metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {primaryStats.map((stat) => (
                    <article key={stat.label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                                <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
                                    {loading && !data
                                        ? <SkeletonBlock className="h-8 w-20" />
                                        : (stat.value ?? 0).toLocaleString()}
                                </p>
                            </div>
                            <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.accent}`}>
                                <stat.icon className="h-5 w-5" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                            {loading && !data
                                ? <SkeletonBlock className="h-3 w-36" />
                                : (
                                    <>
                                        <LuArrowDownRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                                        <span>{stat.detail}</span>
                                    </>
                                )}
                        </div>
                    </article>
                ))}
            </section>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {secondaryStats.map((stat) => (
                    <div key={stat.label} className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-4 shadow-sm">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                            <stat.icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div>
                            <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                            <p className="mt-1 text-lg font-semibold text-slate-900">
                                {loading && !data ? <SkeletonBlock className="h-5 w-14" /> : stat.value}
                            </p>
                        </div>
                    </div>
                ))}
            </section>

            <section className="grid gap-5 lg:grid-cols-2">
                <TrendChart
                    title="User registrations"
                    description="New accounts over the last seven days"
                    data={data?.trends?.registrationTrend || []}
                    color="#0d9488"
                    loading={loading && !data}
                />
                <TrendChart
                    title="Question activity"
                    description="Interview questions created over the last seven days"
                    data={data?.trends?.activityTrend || []}
                    color="#10b981"
                    loading={loading && !data}
                />
            </section>

            <section>
                <div className="mb-4 flex items-end justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-950">System controls</h2>
                        <p className="mt-1 text-sm text-slate-500">Jump directly into the areas you manage.</p>
                    </div>
                    <Link to="/admin/settings" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800">
                        Security settings <LuArrowRight className="h-4 w-4" />
                    </Link>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {quickActions.map((action) => (
                        <Link
                            key={action.href}
                            to={action.href}
                            className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
                        >
                            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${action.color}`}>
                                <action.icon className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-semibold text-slate-900">{action.title}</span>
                                <span className="mt-1 block text-xs text-slate-500">{action.description}</span>
                            </span>
                            <LuTrendingUp className="h-4 w-4 text-slate-400 transition group-hover:text-teal-700" aria-hidden="true" />
                        </Link>
                    ))}
                </div>
            </section>
        </div>
    );
};

export default AdminDashboard;
