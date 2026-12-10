import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { jobService } from '../../services/jobService';
import { subscriptionService } from '../../services/subscriptionService';
import MatchBadge from '../../components/jobs/MatchBadge';
import { SkeletonBlock } from '../../components/common/SkeletonBlock';
import { FaTrash, FaExternalLinkAlt, FaThumbtack, FaMapMarkerAlt } from 'react-icons/fa';

const actionBaseClass = 'inline-flex min-h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950 sm:w-auto';

const getSavedJobMatchScore = (saved) => {
    const candidates = [
        saved.matchResult?.overallScore,
        saved.matchResult?.score,
        saved.matchResult?.matchScore,
        saved.jobData?.matchScore,
    ];
    const score = candidates.find((value) => value !== undefined && value !== null);
    const numericScore = Number(score);
    return Number.isFinite(numericScore) ? Math.min(100, Math.max(0, numericScore)) : null;
};

const SavedJobs = () => {
    const [savedJobs, setSavedJobs] = useState([]);
    const [savedJobLimit, setSavedJobLimit] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchSaved = useCallback(async () => {
        try {
            const res = await jobService.getSavedJobs();
            setSavedJobs(res.data.data || []);
            const subscription = await subscriptionService.getStatus();
            setSavedJobLimit(subscription.data.data.entitlements.savedJobLimit);
        } catch (err) {
            console.error(err);
        }
        finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            fetchSaved();
        }, 0);

        return () => window.clearTimeout(timeoutId);
    }, [fetchSaved]);

    const handleRemove = async (id) => {
        if (!window.confirm('Remove this saved job?')) return;
        try {
            await jobService.removeSavedJob(id);
            setSavedJobs((current) => current.filter((job) => job._id !== id));
        } catch (error) {
            console.error(error);
            alert('Failed to remove');
        }
    };

    if (loading) {
        return (
            <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-6 lg:px-8" role="status" aria-label="Loading saved jobs" aria-busy="true">
                <span className="sr-only">Loading saved jobs…</span>
                <div className="space-y-3">
                    <SkeletonBlock className="block h-3 w-32" />
                    <SkeletonBlock className="block h-8 w-56 max-w-full" />
                    <SkeletonBlock className="block h-4 w-72 max-w-full" />
                </div>
                {[0, 1, 2].map((slot) => (
                    <div key={slot} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
                        <SkeletonBlock className="h-12 w-12 shrink-0 rounded-xl" />
                        <div className="min-w-0 flex-1 space-y-2">
                            <SkeletonBlock className="block h-4 w-52 max-w-full" />
                            <SkeletonBlock className="block h-3 w-36 max-w-full" />
                            <SkeletonBlock className="block h-3 w-28 max-w-full" />
                        </div>
                        <SkeletonBlock className="hidden h-9 w-28 rounded-lg sm:block" />
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
            <header className="flex flex-col gap-4 rounded-3xl border border-blue-100 bg-linear-to-br from-white via-white to-blue-50 p-5 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950 sm:flex-row sm:items-end sm:justify-between sm:p-7">
                <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-400">Opportunities to revisit</p>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Saved jobs</h1>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Keep promising roles close while you decide what's next.</p>
                </div>
                <span className="inline-flex w-fit items-center gap-2 rounded-xl border border-blue-100 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <FaThumbtack className="text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    {savedJobs.length} {Number.isFinite(savedJobLimit) ? `/ ${savedJobLimit}` : ''} {savedJobs.length === 1 ? 'saved role' : 'saved roles'}
                </span>
            </header>

            {Number.isFinite(savedJobLimit) && savedJobs.length >= savedJobLimit && (
                <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between">
                    <span>You’ve reached the Free limit of {savedJobLimit} saved jobs.</span>
                    <Link to="/pricing" className="btn btn-sm border-amber-300 bg-white text-amber-950 hover:bg-amber-100 dark:border-amber-400/30 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800">
                        Upgrade for unlimited saves
                    </Link>
                </div>
            )}

            {savedJobs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:py-16">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                        <FaThumbtack aria-hidden="true" />
                    </span>
                    <h2 className="mt-5 text-lg font-semibold text-slate-950 dark:text-white">No saved jobs yet</h2>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
                        Save roles that interest you and compare them when you're ready to take the next step.
                    </p>
                    <Link
                        to="/jobs"
                        className={`${actionBaseClass} mt-5 bg-blue-600 text-white shadow-sm hover:bg-blue-700 sm:w-auto`}
                    >
                        Explore jobs
                    </Link>
                </div>
            ) : (
                <div className="grid gap-3">
                    {savedJobs.map(saved => (
                        <article key={saved._id} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200 hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-400/40 sm:p-5">
                            <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_160px] xl:items-center">
                                <div className="flex min-w-0 items-start gap-3">
                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                                        <FaThumbtack aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <h2 className="truncate text-base font-semibold tracking-tight text-slate-950 dark:text-white sm:text-lg">
                                            {saved.jobData?.job_title || 'Untitled position'}
                                        </h2>
                                        <p className="mt-1 truncate text-sm text-slate-600 dark:text-slate-400">{saved.jobData?.employer_name || 'Company not listed'}</p>
                                        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                            <FaMapMarkerAlt aria-hidden="true" />
                                            {[saved.jobData?.job_city, saved.jobData?.job_country].filter(Boolean).join(', ') || 'Location not listed'}
                                        </p>
                                        {getSavedJobMatchScore(saved) !== null && (
                                            <div className="mt-2">
                                                <MatchBadge score={getSavedJobMatchScore(saved)} />
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="grid min-w-0 w-full grid-cols-2 gap-2 md:flex md:flex-nowrap md:items-center xl:grid xl:grid-cols-1">
                                    {saved.jobData?.job_apply_link && (
                                        <a
                                            href={saved.jobData.job_apply_link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={`${actionBaseClass} col-span-2 bg-blue-600 text-white shadow-sm hover:bg-blue-700 md:col-span-1 xl:w-full`}
                                        >
                                            <FaExternalLinkAlt aria-hidden="true" /> Apply
                                        </a>
                                    )}
                                    <Link
                                        to={`/jobs/${saved.jobId}`}
                                        className={`${actionBaseClass} border border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400/40 dark:hover:bg-blue-500/10 dark:hover:text-blue-300 xl:w-full`}
                                    >
                                        Details
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => handleRemove(saved._id)}
                                        aria-label={`Remove ${saved.jobData?.job_title || 'saved job'}`}
                                        className={`${actionBaseClass} border border-rose-200 bg-white text-rose-700 hover:border-rose-300 hover:bg-rose-50 dark:border-rose-400/25 dark:bg-slate-800 dark:text-rose-300 dark:hover:border-rose-400/40 dark:hover:bg-rose-400/10 xl:w-full`}
                                    >
                                        <FaTrash aria-hidden="true" /> Remove
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
};

export default SavedJobs;