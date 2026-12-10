import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaArrowLeft, FaCalendarAlt, FaExternalLinkAlt, FaFileAlt, FaUser } from 'react-icons/fa';
import { jobService } from '../../services/jobService';
import { recruitmentService } from '../../services/recruitmentService';

const FILTERS = [
    { value: 'all', label: 'All applicants' },
    { value: 'selected', label: 'Selected' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'processing', label: 'Processing' },
];

const STATUS_STYLES = {
    selected: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300',
    rejected: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-300',
    processing: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-300',
    'under-review': 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-300',
    applied: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
    'interview-scheduled': 'border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-400/20 dark:bg-cyan-500/10 dark:text-cyan-300',
};

const formatStatus = (status) => (status || 'applied')
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const getToday = () => {
    const date = new Date();
    const localDate = new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
    return localDate.toISOString().slice(0, 10);
};

const ManageApplicants = () => {
    const { jobId } = useParams();
    const [job, setJob] = useState(null);
    const [applicants, setApplicants] = useState([]);
    const [counts, setCounts] = useState({ total: 0, selected: 0, rejected: 0, processing: 0 });
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeApplication, setActiveApplication] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [scheduleError, setScheduleError] = useState('');
    const [scheduleForm, setScheduleForm] = useState({
        date: '',
        startTime: '',
        endTime: '',
        durationMinutes: 60,
        type: 'online',
        instructions: '',
        meetingLink: '',
    });

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const [jobsResponse, applicantsResponse] = await Promise.all([
                jobService.getMyJobs(),
                jobService.getMyJobApplicants(jobId),
            ]);
            const jobs = jobsResponse.data.data || [];
            setJob(jobs.find((item) => item._id === jobId) || null);
            setApplicants(applicantsResponse.data.data || []);
            setCounts(applicantsResponse.data.counts || {
                total: 0,
                selected: 0,
                rejected: 0,
                processing: 0,
            });
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to load applicants');
        } finally {
            setLoading(false);
        }
    }, [jobId]);

    useEffect(() => {
        const timeoutId = window.setTimeout(fetchData, 0);
        return () => window.clearTimeout(timeoutId);
    }, [fetchData]);

    const filteredApplicants = useMemo(() => {
        if (filter === 'all') return applicants;
        if (filter === 'processing') {
            return applicants.filter((application) =>
                ['applied', 'under-review', 'processing'].includes(application.status)
            );
        }
        return applicants.filter((application) => application.status === filter);
    }, [applicants, filter]);

    const openSchedule = (application) => {
        setActiveApplication(application);
        setScheduleError('');
        setScheduleForm({
            date: '',
            startTime: '',
            endTime: '',
            durationMinutes: 60,
            type: 'online',
            instructions: '',
            meetingLink: '',
        });
    };

    const closeSchedule = () => {
        if (submitting) return;
        setActiveApplication(null);
        setScheduleError('');
    };

    const handleScheduleChange = (event) => {
        const { name, value } = event.target;
        setScheduleForm((current) => ({ ...current, [name]: value }));
    };

    const handleScheduleSubmit = async (event) => {
        event.preventDefault();
        setScheduleError('');
        setSubmitting(true);

        try {
            await recruitmentService.scheduleInterview(activeApplication._id, {
                ...scheduleForm,
                durationMinutes: Number(scheduleForm.durationMinutes),
                endTime: scheduleForm.endTime || undefined,
                meetingLink: scheduleForm.type === 'online'
                    ? (scheduleForm.meetingLink.trim() || undefined)
                    : undefined,
            });
            setActiveApplication(null);
            await fetchData();
        } catch (requestError) {
            setScheduleError(requestError.response?.data?.message || 'Failed to schedule interview');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6 lg:px-8" role="status" aria-busy="true">
                <span className="sr-only">Loading applicants</span>
                <div className="h-28 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
                {[0, 1, 2].map((item) => (
                    <div key={item} className="h-36 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
                ))}
            </div>
        );
    }

    return (
        <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
            <Link to="/jobs/create" className="btn btn-ghost btn-sm">
                <FaArrowLeft aria-hidden="true" /> Manage jobs
            </Link>

            <header className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:flex-row sm:items-end sm:justify-between sm:p-7">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
                        Applicant review
                    </p>
                    <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                        {job?.title || 'Manage applicants'}
                    </h1>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        {job?.company || 'Job'} · Minimum matching score {job?.minimumCandidateMatch ?? 60}%
                    </p>
                </div>
                <span className="inline-flex w-fit items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {counts.total} {counts.total === 1 ? 'application' : 'applications'}
                </span>
            </header>

            {error && <div role="alert" className="alert alert-error rounded-xl">{error}</div>}

            <section className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Applicant statistics">
                {[
                    ['Total applications', counts.total],
                    ['Selected', counts.selected],
                    ['Rejected', counts.rejected],
                    ['Processing', counts.processing],
                ].map(([label, count]) => (
                    <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
                        <p className="mt-1 text-2xl font-bold text-slate-950 dark:text-white">{count}</p>
                    </div>
                ))}
            </section>

            <nav className="flex flex-wrap gap-2" aria-label="Filter applicants">
                {FILTERS.map((item) => (
                    <button
                        key={item.value}
                        type="button"
                        onClick={() => setFilter(item.value)}
                        aria-pressed={filter === item.value}
                        className={`btn btn-sm ${filter === item.value ? 'btn-primary' : 'btn-outline'}`}
                    >
                        {item.label}
                    </button>
                ))}
            </nav>

            {filteredApplicants.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
                    <FaUser className="mx-auto text-2xl text-slate-400" aria-hidden="true" />
                    <h2 className="mt-4 font-semibold text-slate-900 dark:text-slate-100">No applicants in this view</h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">New applications will appear here as candidates apply.</p>
                </div>
            ) : (
                <section className="space-y-3" aria-label="Applicants">
                    {filteredApplicants.map((application) => {
                        const candidate = application.user || {};
                        const resume = application.resumeId && typeof application.resumeId === 'object'
                            ? application.resumeId
                            : null;
                        const screening = application.screening || {};
                        const score = screening.overallMatchPercentage ?? application.matchScore;

                        return (
                            <article key={application._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5">
                                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                                {candidate.name || 'Candidate'}
                                            </h2>
                                            <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[application.status] || STATUS_STYLES.applied}`}>
                                                {formatStatus(application.status)}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                                            {[candidate.jobTitle, candidate.location].filter(Boolean).join(' · ') || 'Candidate profile details unavailable'}
                                        </p>
                                        {Array.isArray(candidate.skills) && candidate.skills.length > 0 && (
                                            <div className="mt-3 flex flex-wrap gap-1.5">
                                                {candidate.skills.slice(0, 8).map((skill) => (
                                                    <span key={skill} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                                        {resume && (
                                            <>
                                                {resume.fileUrl && (
                                                    <a
                                                        href={resume.fileUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="btn btn-outline btn-sm"
                                                    >
                                                        <FaExternalLinkAlt aria-hidden="true" /> Open resume
                                                    </a>
                                                )}
                                            </>
                                        )}
                                        {application.status === 'selected' && (
                                            <button type="button" onClick={() => openSchedule(application)} className="btn btn-primary btn-sm">
                                                <FaCalendarAlt aria-hidden="true" /> Schedule interview
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {resume?.content && (
                                    <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/50">
                                        <summary className="cursor-pointer text-sm font-semibold text-slate-700 dark:text-slate-200">
                                            <FaFileAlt className="mr-2 inline" aria-hidden="true" />
                                            Preview resume content
                                        </summary>
                                        <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-white p-3 text-xs leading-5 text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                                            {resume.content}
                                        </pre>
                                    </details>
                                )}

                                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                        Applied {application.appliedAt ? new Date(application.appliedAt).toLocaleDateString() : 'date unavailable'}
                                    </span>
                                    {score !== undefined && score !== null && (
                                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                            AI match: {score}%
                                        </span>
                                    )}
                                    {screening.thresholdUsed !== undefined && (
                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                            Threshold used: {screening.thresholdUsed}%
                                        </span>
                                    )}
                                </div>

                                {screening.breakdown && (
                                    <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/50">
                                        <summary className="cursor-pointer text-sm font-semibold text-slate-700 dark:text-slate-200">
                                            View AI matching breakdown
                                        </summary>
                                        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                                            {Object.entries(screening.breakdown).map(([key, value]) => (
                                                <div key={key} className="rounded-lg bg-white px-3 py-2 dark:bg-slate-900">
                                                    <p className="text-xs capitalize text-slate-500 dark:text-slate-400">{key.replace(/([A-Z])/g, ' $1')}</p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{value}%</p>
                                                </div>
                                            ))}
                                        </div>
                                        {screening.explanation && (
                                            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{screening.explanation}</p>
                                        )}
                                        {screening.strengths?.length > 0 && (
                                            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                                                <strong className="text-slate-800 dark:text-slate-200">Strengths:</strong> {screening.strengths.join(' · ')}
                                            </p>
                                        )}
                                        {screening.missingOrWeakRequirements?.length > 0 && (
                                            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                                                <strong className="text-slate-800 dark:text-slate-200">Not evidenced:</strong> {screening.missingOrWeakRequirements.join(' · ')}
                                            </p>
                                        )}
                                    </details>
                                )}
                            </article>
                        );
                    })}
                </section>
            )}

            {activeApplication && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="presentation" onMouseDown={(event) => {
                    if (event.target === event.currentTarget) closeSchedule();
                }}>
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="schedule-interview-title"
                        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900 sm:p-6"
                    >
                        <h2 id="schedule-interview-title" className="text-xl font-bold text-slate-950 dark:text-white">
                            Schedule interview
                        </h2>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            For {activeApplication.user?.name || 'candidate'} · {activeApplication.jobTitle}
                        </p>
                        {scheduleError && <div role="alert" className="alert alert-error mt-4 rounded-xl text-sm">{scheduleError}</div>}

                        <form onSubmit={handleScheduleSubmit} className="mt-5 space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="form-control">
                                    <span className="label-text mb-1 text-sm font-medium">Interview date *</span>
                                    <input
                                        type="date"
                                        name="date"
                                        min={getToday()}
                                        value={scheduleForm.date}
                                        onChange={handleScheduleChange}
                                        className="input input-bordered w-full"
                                        required
                                    />
                                </label>
                                <label className="form-control">
                                    <span className="label-text mb-1 text-sm font-medium">Interview type *</span>
                                    <select name="type" value={scheduleForm.type} onChange={handleScheduleChange} className="select select-bordered w-full">
                                        <option value="online">Online</option>
                                        <option value="offline">Offline</option>
                                    </select>
                                </label>
                                <label className="form-control">
                                    <span className="label-text mb-1 text-sm font-medium">Start time *</span>
                                    <input type="time" name="startTime" value={scheduleForm.startTime} onChange={handleScheduleChange} className="input input-bordered w-full" required />
                                </label>
                                <label className="form-control">
                                    <span className="label-text mb-1 text-sm font-medium">End time</span>
                                    <input type="time" name="endTime" value={scheduleForm.endTime} onChange={handleScheduleChange} className="input input-bordered w-full" />
                                </label>
                                {!scheduleForm.endTime && (
                                    <label className="form-control sm:col-span-2">
                                        <span className="label-text mb-1 text-sm font-medium">Duration in minutes</span>
                                        <input
                                            type="number"
                                            name="durationMinutes"
                                            min="1"
                                            max="1440"
                                            value={scheduleForm.durationMinutes}
                                            onChange={handleScheduleChange}
                                            className="input input-bordered w-full"
                                            required
                                        />
                                    </label>
                                )}
                            </div>
                            {scheduleForm.type === 'online' && (
                                <label className="form-control">
                                    <span className="label-text mb-1 text-sm font-medium">External meeting link (optional)</span>
                                    <input
                                        type="url"
                                        name="meetingLink"
                                        value={scheduleForm.meetingLink}
                                        onChange={handleScheduleChange}
                                        className="input input-bordered w-full"
                                        placeholder="https://..."
                                    />
                                </label>
                            )}
                            <label className="form-control">
                                <span className="label-text mb-1 text-sm font-medium">Instructions</span>
                                <textarea
                                    name="instructions"
                                    value={scheduleForm.instructions}
                                    onChange={handleScheduleChange}
                                    className="textarea textarea-bordered min-h-24 w-full"
                                    placeholder="Share preparation notes or location details"
                                />
                            </label>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={closeSchedule} className="btn btn-ghost" disabled={submitting}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary" disabled={submitting}>
                                    {submitting ? 'Scheduling…' : 'Schedule interview'}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
};

export default ManageApplicants;