import { useCallback, useEffect, useState } from 'react';
import { jobService } from '../../services/jobService';
import { SkeletonBlock } from '../../components/common/SkeletonBlock';
import MatchBadge from '../../components/jobs/MatchBadge';
import { FaExternalLinkAlt, FaClipboardList, FaCheckCircle, FaRegPaperPlane, FaBullseye, FaCalendarAlt, FaRegClock } from 'react-icons/fa';

const STATUSES = [
    { value: 'applied', label: 'Applied', color: 'badge-info' },
    { value: 'under-review', label: 'Under Review', color: 'badge-warning' },
    { value: 'processing', label: 'Processing', color: 'badge-warning' },
    { value: 'selected', label: 'Selected', color: 'badge-success' },
    { value: 'rejected', label: 'Rejected', color: 'badge-error' },
    { value: 'interview-scheduled', label: 'Interview Scheduled', color: 'badge-primary' },
    { value: 'interview-completed', label: 'Interview Completed', color: 'badge-secondary' },
    { value: 'hired', label: 'Hired', color: 'badge-success' },
    { value: 'withdrawn', label: 'Withdrawn', color: 'badge-ghost' },
    { value: 'shortlisted', label: 'Shortlisted', color: 'badge-primary' },
    { value: 'interview', label: 'Interview', color: 'badge-secondary' },
    { value: 'accepted', label: 'Accepted', color: 'badge-success' },
];

const Applications = () => {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState('all');

    const fetchApps = useCallback(async () => {
        try {
            const res = await jobService.getApplications();
            setApplications(res.data.data || []);
            setError('');
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to load applications');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            fetchApps();
        }, 0);

        return () => window.clearTimeout(timeoutId);
    }, [fetchApps]);

    const handleWithdraw = async (id) => {
        if (!window.confirm('Withdraw this application?')) return;
        try {
            const response = await jobService.updateApplicationStatus(id, { status: 'withdrawn' });
            const updatedApplication = response.data.data;
            setApplications((current) => current.map((app) => (
                app._id === id ? { ...app, ...updatedApplication } : app
            )));
            setError('');
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to withdraw application');
        }
    };

    const filtered = filter === 'all'
        ? applications
        : applications.filter(a => a.applicationType === filter);

    const getStatusBadge = (status) => {
        const s = STATUSES.find(x => x.value === status);
        return <span className={`badge ${s?.color || 'badge-ghost'}`}>{s?.label || status}</span>;
    };

    const stats = {
        total: applications.length,
        applied: applications.filter(a => a.status === 'applied').length,
        interview: applications.filter(a => ['interview', 'interview-scheduled', 'interview-completed'].includes(a.status)).length,
        offers: applications.filter(a => ['accepted', 'hired'].includes(a.status)).length,
    };

    const canWithdraw = (status) => !['withdrawn', 'hired', 'rejected', 'interview-completed', 'accepted'].includes(status);

    const formatDate = (date) => {
        if (!date) return 'Date unavailable';
        const parsed = new Date(date);
        return Number.isNaN(parsed.getTime()) ? 'Date unavailable' : parsed.toLocaleDateString();
    };

    if (loading) {
        return (
            <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-6 lg:px-8" role="status" aria-label="Loading applications" aria-busy="true">
                <span className="sr-only">Loading applications…</span>
                <div className="space-y-3">
                    <SkeletonBlock className="block h-3 w-36" />
                    <SkeletonBlock className="block h-8 w-64 max-w-full" />
                    <SkeletonBlock className="block h-4 w-80 max-w-full" />
                </div>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {[0, 1, 2, 3].map((slot) => (
                        <div key={slot} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
                            <SkeletonBlock className="block h-7 w-12" />
                            <SkeletonBlock className="mt-2 block h-3 w-20" />
                        </div>
                    ))}
                </div>
                {[0, 1].map((slot) => (
                    <div key={slot} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
                        <SkeletonBlock className="h-11 w-11 shrink-0 rounded-xl" />
                        <div className="min-w-0 flex-1 space-y-2">
                            <SkeletonBlock className="block h-4 w-56 max-w-full" />
                            <SkeletonBlock className="block h-3 w-40 max-w-full" />
                        </div>
                        <SkeletonBlock className="hidden h-9 w-28 rounded-lg sm:block" />
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
            <header className="flex flex-col gap-4 rounded-3xl border border-teal-100 bg-linear-to-br from-white via-white to-teal-50 p-5 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950 sm:flex-row sm:items-end sm:justify-between sm:p-7">
                <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-400">Keep your search organized</p>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Application tracker</h1>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">A clear view of every role and your next step.</p>
                </div>
                <span className="inline-flex w-fit items-center gap-2 rounded-xl border border-teal-100 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <FaClipboardList className="text-teal-600 dark:text-teal-400" aria-hidden="true" />
                    {stats.total} {stats.total === 1 ? 'application' : 'applications'}
                </span>
            </header>

            {error && (
                <div role="alert" className="alert alert-error rounded-xl">
                    {error}
                </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                    { label: 'Total', value: stats.total, icon: FaClipboardList, color: 'bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300' },
                    { label: 'Applied', value: stats.applied, icon: FaRegPaperPlane, color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300' },
                    { label: 'Interviews', value: stats.interview, icon: FaBullseye, color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' },
                    { label: 'Offers', value: stats.offers, icon: FaCheckCircle, color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' },
                ].map((stat) => (
                    <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
                                <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">{stat.value}</p>
                            </div>
                            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.color}`}>
                                <stat.icon aria-hidden="true" />
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filter tabs */}
            <div className="flex w-full flex-wrap gap-2 sm:w-fit" role="group" aria-label="Filter applications">
                {[
                    { value: 'all', label: 'All jobs' },
                    { value: 'internal', label: 'Platform jobs' },
                    { value: 'external', label: 'External jobs' },
                ].map(({ value, label }) => (
                    <button
                        key={value}
                        type="button"
                        onClick={() => setFilter(value)}
                        aria-pressed={filter === value}
                        className={`btn btn-sm capitalize ${filter === value ? 'btn-primary' : 'btn-outline'}`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:py-16">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-700 dark:bg-teal-500/10 dark:text-teal-300" aria-hidden="true">
                        <FaClipboardList />
                    </div>
                    <h2 className="mt-5 text-lg font-semibold text-slate-950 dark:text-white">
                        {filter === 'all' ? 'No applications yet' : `No ${filter} applications`}
                    </h2>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
                        {filter === 'all'
                            ? 'Track applications from your job search and keep every follow-up in view.'
                            : 'Try another filter to see more of your application activity.'}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filtered.map((app) => {
                        const interview = app.interview || {};
                        const screening = app.screening || {};
                        const timeline = Array.isArray(app.statusHistory) ? app.statusHistory : [];
                        const score = screening.overallMatchPercentage ?? app.matchScore;

                        return (
                            <article key={app._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600 sm:p-5">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0 flex-1">
                                        <div className="mb-1 flex flex-wrap items-center gap-2">
                                            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">{app.jobTitle}</h3>
                                            {getStatusBadge(app.status)}
                                            <span className="badge badge-outline badge-sm">{app.applicationType}</span>
                                        </div>
                                        <p className="text-sm text-slate-600 dark:text-slate-400">
                                            {app.company}{app.location ? ` · ${app.location}` : ''}
                                        </p>
                                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                            Applied {formatDate(app.appliedAt)}
                                        </p>

                                        {score !== undefined && score !== null && (
                                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                                <MatchBadge score={score} />
                                                {screening.thresholdUsed !== undefined && (
                                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                                        Threshold: {screening.thresholdUsed}%
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                                        {app.externalUrl && (
                                            <a
                                                href={app.externalUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn btn-outline btn-xs"
                                            >
                                                <FaExternalLinkAlt /> Open application
                                            </a>
                                        )}
                                        {canWithdraw(app.status) && (
                                            <button
                                                type="button"
                                                onClick={() => handleWithdraw(app._id)}
                                                className="btn btn-ghost btn-xs text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                                            >
                                                Withdraw
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {score !== undefined && score !== null && screening.breakdown && (
                                    <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/50">
                                        <summary className="cursor-pointer text-sm font-semibold text-slate-700 dark:text-slate-200">
                                            AI screening details
                                        </summary>
                                        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                            {Object.entries(screening.breakdown).map(([key, value]) => (
                                                <div key={key} className="rounded-lg bg-white px-3 py-2 dark:bg-slate-900">
                                                    <p className="text-xs capitalize text-slate-500 dark:text-slate-400">
                                                        {key.replace(/([A-Z])/g, ' $1')}
                                                    </p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                                        {value}%
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                        {screening.explanation && (
                                            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                                                {screening.explanation}
                                            </p>
                                        )}
                                        {screening.strengths?.length > 0 && (
                                            <div className="mt-3">
                                                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Relevant strengths</p>
                                                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{screening.strengths.join(' · ')}</p>
                                            </div>
                                        )}
                                        {screening.missingOrWeakRequirements?.length > 0 && (
                                            <div className="mt-3">
                                                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Requirements not evidenced</p>
                                                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{screening.missingOrWeakRequirements.join(' · ')}</p>
                                            </div>
                                        )}
                                    </details>
                                )}

                                {interview.date && (
                                    <section className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 dark:border-emerald-400/20 dark:bg-emerald-500/5">
                                        <h4 className="flex items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                                            <FaCalendarAlt aria-hidden="true" /> Interview details
                                        </h4>
                                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700 dark:text-slate-300">
                                            <span className="inline-flex items-center gap-2">
                                                <FaRegClock aria-hidden="true" />
                                                {formatDate(interview.date)} · {interview.startTime || 'Time TBD'}
                                                {interview.endTime ? `–${interview.endTime}` : ''}
                                            </span>
                                            {interview.type && <span className="capitalize">{interview.type} interview</span>}
                                        </div>
                                        {interview.instructions && (
                                            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{interview.instructions}</p>
                                        )}
                                        {interview.meetingLink && (
                                            <a
                                                href={interview.meetingLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn btn-primary btn-xs mt-3"
                                            >
                                                Open meeting link
                                            </a>
                                        )}
                                    </section>
                                )}

                                {timeline.length > 0 && (
                                    <details className="mt-4">
                                        <summary className="cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-300">
                                            Application timeline ({timeline.length})
                                        </summary>
                                        <ol className="mt-3 space-y-3 border-l border-slate-200 pl-4 dark:border-slate-700">
                                            {timeline.map((event, index) => (
                                                <li key={`${event.status}-${event.changedAt || index}`} className="relative">
                                                    <span className="absolute -left-[1.32rem] top-1.5 h-2 w-2 rounded-full bg-slate-400 ring-4 ring-white dark:bg-slate-500 dark:ring-slate-900" />
                                                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                                        {STATUSES.find((status) => status.value === event.status)?.label || event.status}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                                        {formatDate(event.changedAt)}{event.note ? ` · ${event.note}` : ''}
                                                    </p>
                                                </li>
                                            ))}
                                        </ol>
                                    </details>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default Applications;