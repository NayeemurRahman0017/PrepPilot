import { useCallback, useEffect, useState } from 'react';
import { FaCalendarAlt, FaExternalLinkAlt, FaRegClock } from 'react-icons/fa';
import { LuCalendarDays, LuCircleHelp, LuLoaderCircle, LuUserRound } from 'react-icons/lu';
import { useAuth } from '../../context/useAuth';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { recruitmentService } from '../../services/recruitmentService';
import { can } from '../../utils/roles';

const formatDate = (value) => {
    if (!value) return 'Date unavailable';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? 'Date unavailable'
        : date.toLocaleDateString(undefined, {
            weekday: 'short',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
};

const formatStatus = (status) => (status || 'scheduled')
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const statusClassName = (status) => {
    if (status === 'cancelled') {
        return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-300';
    }
    if (status === 'completed') {
        return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300';
    }
    return 'border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-400/20 dark:bg-cyan-500/10 dark:text-cyan-300';
};

const InterviewCard = ({ interview, isPoster, onPreview }) => {
    const participant = isPoster ? interview.candidate : interview.poster;
    const participantName = participant?.name || (isPoster ? 'Candidate' : 'Job poster');
    const jobTitle = interview.job?.title
        || interview.application?.jobTitle
        || 'Interview';
    const hasMeetingLink = Boolean(interview.meetingLink);
    const isUpcoming = ['scheduled', 'rescheduled'].includes(interview.status);

    return (
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-slate-950 dark:text-white">
                            {jobTitle}
                        </h2>
                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClassName(interview.status)}`}>
                            {formatStatus(interview.status)}
                        </span>
                    </div>
                    <p className="mt-1 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                        <LuUserRound className="size-4 shrink-0" aria-hidden="true" />
                        {participantName}
                        {interview.job?.company ? ` · ${interview.job.company}` : ''}
                    </p>
                </div>

                <span className="w-fit rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {interview.type || 'Format not specified'}
                </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-300">
                <span className="inline-flex items-center gap-2">
                    <FaCalendarAlt className="text-slate-400" aria-hidden="true" />
                    {formatDate(interview.date)}
                </span>
                <span className="inline-flex items-center gap-2">
                    <FaRegClock className="text-slate-400" aria-hidden="true" />
                    {interview.startTime || 'Time unavailable'}
                    {interview.endTime ? `–${interview.endTime}` : ''}
                    {!interview.endTime && interview.durationMinutes
                        ? ` · ${interview.durationMinutes} min`
                        : ''}
                </span>
            </div>

            {interview.instructions && (
                <div className="mt-4 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Instructions
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">
                        {interview.instructions}
                    </p>
                </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
                {hasMeetingLink && isUpcoming && (
                    <a
                        href={interview.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                    >
                        <FaExternalLinkAlt aria-hidden="true" />
                        Open meeting link
                    </a>
                )}
                {isUpcoming && (
                    <button
                        type="button"
                        onClick={() => onPreview(interview)}
                        className="btn btn-outline btn-sm"
                    >
                        Interview space preview
                    </button>
                )}
            </div>
        </article>
    );
};

const Interviews = () => {
    const { user } = useAuth();
    const isPoster = can(user, 'job:view') && user?.role !== 'user';
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [previewInterview, setPreviewInterview] = useState(null);

    const loadInterviews = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const response = isPoster
                ? await recruitmentService.getPosterInterviews()
                : await recruitmentService.getCandidateInterviews();
            setInterviews(response.data.data || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to load interviews');
        } finally {
            setLoading(false);
        }
    }, [isPoster]);

    useEffect(() => {
        const timeoutId = window.setTimeout(loadInterviews, 0);
        return () => window.clearTimeout(timeoutId);
    }, [loadInterviews]);

    const upcoming = interviews.filter((interview) =>
        ['scheduled', 'rescheduled'].includes(interview.status)
    );
    const past = interviews.filter((interview) =>
        !['scheduled', 'rescheduled'].includes(interview.status)
    );

    if (loading) return <LoadingSpinner fullScreen />;

    return (
        <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
            <header className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-7">
                <div className="flex items-start gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 dark:bg-cyan-500/10 dark:text-cyan-300">
                        <LuCalendarDays className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-cyan-700 dark:text-cyan-300">
                            Interview schedule
                        </p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                            Interviews
                        </h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
                            {isPoster
                                ? 'Review upcoming candidate interviews and the details you have shared.'
                                : 'Keep track of interview schedules, formats, and instructions from job posters.'}
                        </p>
                    </div>
                </div>
            </header>

            {error && <div role="alert" className="alert alert-error rounded-xl">{error}</div>}

            <section aria-labelledby="upcoming-interviews-title" className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                    <h2 id="upcoming-interviews-title" className="text-lg font-bold text-slate-950 dark:text-white">
                        Upcoming
                    </h2>
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {upcoming.length} scheduled
                    </span>
                </div>
                {upcoming.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center dark:border-slate-700 dark:bg-slate-900">
                        <LuCalendarDays className="mx-auto size-6 text-slate-400" aria-hidden="true" />
                        <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                            No upcoming interviews
                        </p>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Scheduled interviews will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {upcoming.map((interview) => (
                            <InterviewCard
                                key={interview._id}
                                interview={interview}
                                isPoster={isPoster}
                                onPreview={setPreviewInterview}
                            />
                        ))}
                    </div>
                )}
            </section>

            {past.length > 0 && (
                <section aria-labelledby="past-interviews-title" className="space-y-3">
                    <h2 id="past-interviews-title" className="text-lg font-bold text-slate-950 dark:text-white">
                        Past interviews
                    </h2>
                    <div className="space-y-3">
                        {past.map((interview) => (
                            <InterviewCard
                                key={interview._id}
                                interview={interview}
                                isPoster={isPoster}
                                onPreview={setPreviewInterview}
                            />
                        ))}
                    </div>
                </section>
            )}

            {previewInterview && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setPreviewInterview(null);
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="interview-space-preview-title"
                        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900 sm:p-6"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
                                    Preview only
                                </p>
                                <h2 id="interview-space-preview-title" className="mt-1 text-xl font-bold text-slate-950 dark:text-white">
                                    Interview space
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewInterview(null)}
                                className="btn btn-ghost btn-sm"
                                aria-label="Close preview"
                            >
                                Close
                            </button>
                        </div>

                        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center dark:border-slate-700 dark:bg-slate-800/60">
                            <LuLoaderCircle className="mx-auto size-8 text-cyan-600 dark:text-cyan-300" aria-hidden="true" />
                            <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                Interview room features are coming soon
                            </p>
                            <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
                                This is a workflow preview only. No call or live interview session is started here.
                            </p>
                        </div>

                        <div className="mt-4 flex items-start gap-3 rounded-xl bg-cyan-50 p-3.5 text-sm text-cyan-900 dark:bg-cyan-500/10 dark:text-cyan-200">
                            <LuCircleHelp className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                            <p>
                                {previewInterview.type === 'offline'
                                    ? 'Refer to the interview instructions for the meeting location and preparation details.'
                                    : previewInterview.meetingLink
                                        ? 'Use the meeting link provided by the poster to join through their selected service.'
                                        : 'The poster has not provided an external meeting link. Check the interview instructions for updates.'}
                            </p>
                        </div>

                        <div className="mt-5 flex justify-end">
                            <button type="button" onClick={() => setPreviewInterview(null)} className="btn btn-primary btn-sm">
                                Done
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
};

export default Interviews;
