import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { jobService } from '../../services/jobService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { SkeletonBlock } from '../../components/common/SkeletonBlock';
import {
    LuBriefcaseBusiness,
    LuBuilding2,
    LuCalendarDays,
    LuCheck,
    LuCircleHelp,
    LuClipboardCheck,
    LuDollarSign,
    LuLightbulb,
    LuMapPin,
    LuSend,
    LuTarget,
    LuTrash2,
} from 'react-icons/lu';

const initialForm = {
    title: '',
    company: '',
    location: '',
    employmentType: 'FULLTIME',
    description: '',
    requirements: '',
    minimumCandidateMatch: 60,
    salaryMin: '',
    salaryMax: '',
    currency: 'USD',
    isRemote: false,
    experienceLevel: '',
    status: 'published',
    expiresAt: '',
};

const inputClassName = 'mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10';
const textareaClassName = 'mt-1.5 block w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10';

const PostJob = () => {
    const [form, setForm] = useState(initialForm);
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const loadJobs = useCallback(async () => {
        try {
            setLoading(true);
            const response = await jobService.getMyJobs();
            setJobs(response.data.data || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to load posted jobs');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            loadJobs();
        }, 0);

        return () => window.clearTimeout(timeoutId);
    }, [loadJobs]);

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;
        setForm((current) => ({
            ...current,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const handleThresholdBlur = () => {
        const value = Number(form.minimumCandidateMatch);
        setForm((current) => ({
            ...current,
            minimumCandidateMatch: Number.isFinite(value)
                ? Math.min(100, Math.max(0, Math.round(value)))
                : 60,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setSuccess('');

        if (!form.title.trim() || !form.company.trim() || !form.description.trim()) {
            setError('Title, company, and description are required');
            return;
        }

        const minimumCandidateMatch = Number(form.minimumCandidateMatch);
        if (
            !Number.isInteger(minimumCandidateMatch) ||
            minimumCandidateMatch < 0 ||
            minimumCandidateMatch > 100
        ) {
            setError('Minimum candidate matching percentage must be between 0 and 100');
            return;
        }

        try {
            setSubmitting(true);
            await jobService.createInternalJob({
                ...form,
                title: form.title.trim(),
                company: form.company.trim(),
                location: form.location.trim(),
                description: form.description.trim(),
                minimumCandidateMatch,
                requirements: form.requirements
                    .split('\n')
                    .map((item) => item.trim())
                    .filter(Boolean),
            });
            setSuccess('Job posted successfully');
            setForm(initialForm);
            await loadJobs();
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to post job');
        } finally {
            setSubmitting(false);
        }
    };

    const toggleStatus = async (job) => {
        setError('');
        setSuccess('');
        try {
            await jobService.updateMyJob(job._id, { isActive: !job.isActive });
            await loadJobs();
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to update job');
        }
    };

    const deleteJob = async (job) => {
        if (!window.confirm(`Delete "${job.title}"?`)) return;

        setError('');
        setSuccess('');
        try {
            await jobService.deleteMyJob(job._id);
            setSuccess('Job deleted');
            await loadJobs();
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to delete job');
        }
    };

    return (
        <div className="job-posting-page mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
            <header className="job-posting-hero relative overflow-hidden rounded-3xl border border-teal-100 bg-linear-to-br from-white via-white to-teal-50 p-6 shadow-sm sm:p-8">
                <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                    <div className="max-w-2xl">
                        <div className="job-posting-hero-badge mb-4 inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white/80 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">
                            <LuBriefcaseBusiness className="h-3.5 w-3.5" aria-hidden="true" />
                            Employer workspace
                        </div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                            Find your next great hire.
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
                            Create a thoughtful job listing and keep every opportunity you post in one place.
                        </p>
                    </div>
                    <div className="job-posting-count-card flex w-full items-center gap-3 rounded-2xl border border-white bg-white/80 p-4 shadow-sm sm:w-auto sm:min-w-52">
                        <span className="job-posting-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                            <LuBuilding2 className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span>
                            <span className="block text-2xl font-bold tracking-tight text-slate-950">{loading ? '—' : jobs.length}</span>
                            <span className="block text-xs font-medium text-slate-500">Your job postings</span>
                        </span>
                    </div>
                </div>
                <div aria-hidden="true" className="job-posting-hero-glow pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-teal-100/60 blur-3xl" />
            </header>

            {error && <div role="alert" className="alert alert-error rounded-xl">{error}</div>}
            {success && <div role="status" className="alert alert-success rounded-xl">{success}</div>}

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
                <form onSubmit={handleSubmit} className="space-y-5">
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="mb-5 flex items-start gap-3">
                            <span className="job-posting-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                                <LuBriefcaseBusiness className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div>
                                <h2 className="text-base font-semibold text-slate-950">
                                    Role details
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Start with the essentials candidates need to know.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="form-control block">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Job title *</span>
                                <input
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    className={inputClassName}
                                    placeholder="Senior Software Engineer"
                                    required
                                />
                            </label>
                            <label className="form-control block">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Company *</span>
                                <input
                                    name="company"
                                    value={form.company}
                                    onChange={handleChange}
                                    className={inputClassName}
                                    placeholder="Google."
                                    required
                                />
                            </label>
                            <label className="form-control block">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Location</span>
                                <input
                                    name="location"
                                    value={form.location}
                                    onChange={handleChange}
                                    className={inputClassName}
                                    placeholder="Dhaka, Bangladesh"
                                />
                            </label>
                            <label className="form-control block">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Employment type</span>
                                <select
                                    name="employmentType"
                                    value={form.employmentType}
                                    onChange={handleChange}
                                    className={inputClassName}
                                >
                                    <option value="FULLTIME">Full-time</option>
                                    <option value="PARTTIME">Part-time</option>
                                    <option value="CONTRACTOR">Contract</option>
                                    <option value="INTERN">Internship</option>
                                </select>
                            </label>
                            <label className="form-control block sm:col-span-2">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Experience level</span>
                                <select
                                    name="experienceLevel"
                                    value={form.experienceLevel}
                                    onChange={handleChange}
                                    className={`${inputClassName} sm:max-w-sm`}
                                >
                                    <option value="">Any level</option>
                                    <option value="ENTRY_LEVEL">Entry level</option>
                                    <option value="MID_LEVEL">Mid level</option>
                                    <option value="SENIOR_LEVEL">Senior level</option>
                                    <option value="LEAD">Lead</option>
                                </select>
                            </label>
                        </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="mb-5 flex items-start gap-3">
                            <span className="job-posting-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                                <LuCircleHelp className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div>
                                <h2 className="text-base font-semibold text-slate-950">
                                    Describe the opportunity
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Give candidates a clear picture of the role and what they'll bring.
                                </p>
                            </div>
                        </div>

                        <label className="form-control block">
                            <span className="mb-1 block text-sm font-medium text-slate-700">Job description *</span>
                            <textarea
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                className={`${textareaClassName} min-h-44`}
                                placeholder="Describe the role, responsibilities, team, and benefits..."
                                required
                            />
                        </label>
                        <label className="form-control mt-5 block">
                            <span className="mb-1 block text-sm font-medium text-slate-700">Requirements</span>
                            <textarea
                                name="requirements"
                                value={form.requirements}
                                onChange={handleChange}
                                className={`${textareaClassName} min-h-32`}
                                placeholder={'Add one requirement per line, for example:\n3+ years of experience with React'}
                            />
                        </label>
                        <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
                            <div className="p-4 sm:p-5">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex min-w-0 items-start gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                            <LuTarget className="h-5 w-5" aria-hidden="true" />
                                        </span>
                                        <div className="min-w-0">
                                            <label
                                                htmlFor="minimumCandidateMatch"
                                                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
                                            >
                                                Minimum matching score
                                            </label>
                                            <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                                                Set the AI score candidates need to qualify.
                                            </p>
                                        </div>
                                    </div>

                                    <label className="flex shrink-0 items-center gap-2 self-end rounded-xl border border-emerald-200 bg-white px-3 py-2 shadow-sm transition focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 dark:border-emerald-400/30 dark:bg-slate-900 sm:self-auto">
                                        <input
                                            id="minimumCandidateMatch"
                                            name="minimumCandidateMatch"
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="1"
                                            value={form.minimumCandidateMatch}
                                            onChange={handleChange}
                                            onBlur={handleThresholdBlur}
                                            className="w-12 border-0 bg-transparent p-0 text-right text-lg font-bold tabular-nums text-emerald-700 outline-none focus:outline-none dark:text-emerald-300"
                                            aria-label="Minimum matching percentage"
                                            aria-describedby="minimumCandidateMatchHelp"
                                        />
                                        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-300">%</span>
                                    </label>
                                </div>

                                <div className="mt-5 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900 sm:px-4">
                                    <input
                                        name="minimumCandidateMatch"
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="1"
                                        value={form.minimumCandidateMatch || 0}
                                        onChange={handleChange}
                                        className="range range-sm w-full !text-teal-600 dark:!text-teal-300 [--range-thumb:var(--color-teal-500)] dark:[--range-thumb:var(--color-teal-300)]"
                                        aria-label="Adjust minimum matching percentage"
                                    />
                                    <div id="minimumCandidateMatchHelp" className="mt-1 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                                        <span>0%</span>
                                        <span>100%</span>
                                    </div>
                                </div>

                                <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-600 dark:text-slate-400">
                                    <LuCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                    Candidates at or above this score are selected automatically.
                                </p>
                            </div>
                        </section>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="mb-5 flex items-start gap-3">
                            <span className="job-posting-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                                <LuDollarSign className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div>
                                <h2 className="text-base font-semibold text-slate-950">
                                    Compensation & work style
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Set expectations up front to help the right people find you.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <label className="form-control block">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Minimum salary</span>
                                <input
                                    name="salaryMin"
                                    type="number"
                                    min="0"
                                    value={form.salaryMin}
                                    onChange={handleChange}
                                    className={inputClassName}
                                    placeholder="0"
                                />
                            </label>
                            <label className="form-control block">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Maximum salary</span>
                                <input
                                    name="salaryMax"
                                    type="number"
                                    min="0"
                                    value={form.salaryMax}
                                    onChange={handleChange}
                                    className={inputClassName}
                                    placeholder="0"
                                />
                            </label>
                            <label className="form-control block">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Currency</span>
                                <input
                                    name="currency"
                                    value={form.currency}
                                    onChange={handleChange}
                                    className={inputClassName}
                                    placeholder="USD"
                                />
                            </label>
                        </div>

                        <label className="job-posting-remote-control mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-teal-200 hover:bg-teal-50/50">
                            <input
                                name="isRemote"
                                type="checkbox"
                                checked={form.isRemote}
                                onChange={handleChange}
                                className="checkbox checkbox-primary mt-0.5"
                            />
                            <span>
                                <span className="block text-sm font-semibold text-slate-800">Remote position</span>
                                <span className="mt-0.5 block text-xs text-slate-500">Let candidates know they can work remotely.</span>
                            </span>
                        </label>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="mb-5 flex items-start gap-3">
                            <span className="job-posting-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                                <LuCalendarDays className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div>
                                <h2 className="text-base font-semibold text-slate-950">
                                    Publishing
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Choose how and when this listing should appear.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="form-control block">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Publication status</span>
                                <select
                                    name="status"
                                    value={form.status}
                                    onChange={handleChange}
                                    className={inputClassName}
                                >
                                    <option value="published">Published</option>
                                    <option value="draft">Draft</option>
                                    <option value="closed">Closed</option>
                                </select>
                            </label>
                            <label className="form-control block">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Expiry date</span>
                                <input
                                    name="expiresAt"
                                    type="datetime-local"
                                    value={form.expiresAt}
                                    onChange={handleChange}
                                    className={inputClassName}
                                />
                            </label>
                        </div>
                    </section>

                    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <p className="text-xs text-slate-500">
                            Fields marked with * are required.
                        </p>
                        <button type="submit" disabled={submitting} className="btn btn-primary w-full sm:w-auto">
                            {submitting ? (
                                <LoadingSpinner size="sm" />
                            ) : (
                                <>
                                    <LuSend className="h-4 w-4" aria-hidden="true" />
                                    Publish job
                                </>
                            )}
                        </button>
                    </div>
                </form>

                <aside className="space-y-4 lg:sticky lg:top-6">
                    <section className="job-posting-tip-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center gap-2">
                            <LuLightbulb className="h-5 w-5 text-amber-500" aria-hidden="true" />
                            <h2 className="text-sm font-semibold text-slate-900">
                                Make your post stand out
                            </h2>
                        </div>
                        <ul className="mt-4 space-y-4">
                            <li className="flex gap-3 text-sm text-slate-600">
                                <LuCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                                Use a clear, specific job title.
                            </li>
                            <li className="flex gap-3 text-sm text-slate-600">
                                <LuCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                                Explain the day-to-day work and team.
                            </li>
                            <li className="flex gap-3 text-sm text-slate-600">
                                <LuCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                                Keep each requirement focused and relevant.
                            </li>
                        </ul>
                    </section>
                    <section className="job-posting-location-tip rounded-2xl border border-teal-100 bg-teal-50/70 p-5">
                        <LuMapPin className="h-5 w-5 text-teal-700" aria-hidden="true" />
                        <h2 className="mt-3 text-sm font-semibold text-slate-900">
                            A little more clarity goes a long way
                        </h2>
                        <p className="mt-1.5 text-sm leading-6 text-slate-600">
                            Add location, employment type, and salary details so candidates can quickly decide if the role fits.
                        </p>
                    </section>
                </aside>
            </div>

            <section aria-labelledby="my-job-postings" className="space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">Your activity</p>
                        <h2 id="my-job-postings" className="mt-1 text-xl font-bold tracking-tight text-slate-950">
                            My job postings
                        </h2>
                    </div>
                    {!loading && jobs.length > 0 && (
                        <span className="text-sm text-slate-500">{jobs.length} {jobs.length === 1 ? 'listing' : 'listings'}</span>
                    )}
                </div>

                {loading ? (
                    <div className="space-y-3" role="status" aria-label="Loading job postings" aria-busy="true">
                        {[0, 1, 2].map((slot) => (
                            <div key={slot} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                                <SkeletonBlock className="h-11 w-11 shrink-0 rounded-xl" />
                                <div className="min-w-0 flex-1 space-y-2">
                                    <SkeletonBlock className="block h-4 w-48 max-w-full" />
                                    <SkeletonBlock className="block h-3 w-36 max-w-full" />
                                    <SkeletonBlock className="block h-3 w-28 max-w-full" />
                                </div>
                                <SkeletonBlock className="hidden h-9 w-28 rounded-lg sm:block" />
                            </div>
                        ))}
                    </div>
                ) : jobs.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center shadow-sm">
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                            <LuBriefcaseBusiness className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <h3 className="mt-4 text-sm font-semibold text-slate-900">
                            No job postings yet
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Your published and draft listings will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {jobs.map((job) => (
                            <article
                                key={job._id}
                                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md sm:p-5 md:flex-row md:items-center md:justify-between"
                            >
                                <div className="flex min-w-0 items-start gap-3">
                                    <span                                     className="job-posting-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                                        <LuBuilding2 className="h-5 w-5" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0">
                                        <h3 className="truncate font-semibold text-slate-950">{job.title}</h3>
                                        <p className="mt-1 truncate text-sm text-slate-600">
                                            {job.company}{job.location ? ` · ${job.location}` : ''}
                                        </p>
                                        <p className="mt-2 text-xs text-slate-500">
                                            Posted {new Date(job.createdAt).toLocaleDateString()}
                                        </p>
                                        <p className="mt-1 text-xs font-medium text-teal-700">
                                            Minimum match: {job.minimumCandidateMatch ?? 60}%
                                        </p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 items-center gap-2 sm:flex">
                                    <span className={`badge justify-self-start ${job.isActive ? 'badge-success' : 'badge-ghost'}`}>
                                        {job.isActive ? 'Active' : 'Inactive'}
                                    </span>
                                    <Link
                                        to={`/jobs/${job._id}/applicants`}
                                        className="btn btn-primary btn-sm"
                                    >
                                        <LuClipboardCheck className="h-4 w-4" aria-hidden="true" />
                                        Applicants
                                        <span className="badge badge-sm border-white/30 bg-white/15 text-inherit">
                                            {job.applications?.length || 0}
                                        </span>
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => toggleStatus(job)}
                                        className="btn btn-outline btn-neutral btn-sm"
                                    >
                                        {job.isActive ? 'Deactivate' : 'Activate'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => deleteJob(job)}
                                        className="btn btn-outline btn-sm border-rose-200 text-rose-700 hover:border-rose-300 hover:bg-rose-50"
                                    >
                                        <LuTrash2 className="h-4 w-4" aria-hidden="true" />
                                        Delete
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
};

export default PostJob;