import { useCallback, useEffect, useState } from 'react';
import { jobService } from '../../services/jobService';
import { resumeService } from '../../services/resumeService';
import JobCard from '../../components/jobs/JobCard';
import JobFilters from '../../components/jobs/JobFilters';
import JobDescriptionMatcher from '../../components/jobs/JobDescriptionMatcher';
import { subscriptionService } from '../../services/subscriptionService';
import { Link } from 'react-router-dom';
import { SkeletonBlock } from '../../components/common/SkeletonBlock';
import { FaSearch, FaSortAmountDown, FaTimes } from 'react-icons/fa';
import { LuBriefcaseBusiness, LuSparkles } from 'react-icons/lu';

const defaultFilters = {
    query: '',
    location: '',
    country: 'bd',
    employmentTypes: '',
    experienceLevel: '',
    datePosted: 'all',
    remoteJobsOnly: false,
    minMatch: 0,
};

const EXTERNAL_JOB_CACHE_KEY = 'preppilot_external_jobs';
const EXTERNAL_JOB_CACHE_TTL_MS = 30 * 60 * 1000;

const getJobListingKey = (job) => [
    (job.job_title || '').toLowerCase().trim(),
    (job.employer_name || '').toLowerCase().trim(),
    (job.job_city || '').toLowerCase().trim(),
].join('|');

const readExternalJobCache = () => {
    try {
        const cached = JSON.parse(sessionStorage.getItem(EXTERNAL_JOB_CACHE_KEY) || 'null');
        if (!cached?.jobs || Date.now() - cached.savedAt > EXTERNAL_JOB_CACHE_TTL_MS) {
            sessionStorage.removeItem(EXTERNAL_JOB_CACHE_KEY);
            return [];
        }
        return cached.jobs;
    } catch {
        sessionStorage.removeItem(EXTERNAL_JOB_CACHE_KEY);
        return [];
    }
};

const writeExternalJobCache = (jobs) => {
    sessionStorage.setItem(EXTERNAL_JOB_CACHE_KEY, JSON.stringify({
        savedAt: Date.now(),
        jobs,
    }));
};

const JobLoadingSkeleton = ({ count = 3 }) => (
    <div className="space-y-3" role="status" aria-label="Loading jobs" aria-busy="true">
        <span className="sr-only">Loading jobs…</span>
        {Array.from({ length: count }, (_, index) => (
            <div key={index} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                    <SkeletonBlock className="h-12 w-12 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-2">
                        <SkeletonBlock className="block h-4 w-3/4" />
                        <SkeletonBlock className="block h-3 w-1/2" />
                    </div>
                </div>
                <SkeletonBlock className="block h-3 w-full" />
                <SkeletonBlock className="block h-3 w-5/6" />
                <SkeletonBlock className="block h-8 w-40 rounded-lg" />
            </div>
        ))}
    </div>
);

const JobSearch = () => {
    const [resumes, setResumes] = useState([]);
    const [selectedResumeId, setSelectedResumeId] = useState('');
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [savedJobIds, setSavedJobIds] = useState([]);
    const [page, setPage] = useState(1);
    const [externalCursor, setExternalCursor] = useState(null);
    const [hasMore, setHasMore] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [sortBy, setSortBy] = useState('recent');
    const [sourceTab, setSourceTab] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState(defaultFilters);
    const [entitlements, setEntitlements] = useState({
        advancedJobFilters: false,
        jobDescriptionMatching: false,
        savedJobLimit: 5,
    });
    const savedJobLimitReached = Number.isFinite(entitlements.savedJobLimit)
        && savedJobIds.length >= entitlements.savedJobLimit;

    const fetchResumesAndSavedJobs = useCallback(async () => {
        try {
            const [resumeResult, savedResult] = await Promise.all([
                resumeService.getAll(),
                jobService.getSavedJobs(),
            ]);
            const list = resumeResult.data.data || [];
            setResumes(list);
            if (list.length > 0) {
                setSelectedResumeId((list.find((resume) => resume.isActive) || list[0])._id);
            }
            setSavedJobIds((savedResult.data.data || []).map((job) => job.jobId));
        } catch (requestError) {
            console.error(requestError);
        }
    }, []);

    const getPlatformFeed = useCallback(async (pageNum = 1, includeCachedExternal = false) => {
        setLoading(true);
        setError('');
        try {
            const response = await jobService.getPlatformJobs({
                page: pageNum,
                limit: 12,
                query: searchQuery.trim(),
                title: searchQuery.trim(),
                location: filters.location,
                employmentType: filters.employmentTypes,
                experienceLevel: filters.experienceLevel,
                datePosted: filters.datePosted,
                remoteJobsOnly: filters.remoteJobsOnly,
                minMatch: selectedResumeId ? filters.minMatch : undefined,
                sortBy,
                resumeId: selectedResumeId,
            });
            const data = response.data.data;
            const platformJobs = (data.jobs || []).map((job) => ({
                ...job,
                job_source: 'platform',
            }));
            const cachedExternal = includeCachedExternal ? readExternalJobCache() : [];
            setJobs((current) => pageNum === 1
                ? [...platformJobs, ...cachedExternal]
                : [...current, ...platformJobs]);
            setPage(pageNum);
            setHasMore(Boolean(data.hasMore));
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to load platform jobs');
        } finally {
            setLoading(false);
        }
    }, [filters, searchQuery, selectedResumeId, sortBy]);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            fetchResumesAndSavedJobs();
            getPlatformFeed(1, true);
        }, 0);
        return () => window.clearTimeout(timeoutId);
    }, [fetchResumesAndSavedJobs, getPlatformFeed]);

    useEffect(() => {
        let cancelled = false;
        subscriptionService.getStatus()
            .then((response) => {
                if (!cancelled) setEntitlements(response.data.data.entitlements);
            })
            .catch((requestError) => {
                if (!cancelled) {
                    setError(requestError.response?.data?.message || 'Unable to verify Premium job-search features.');
                }
            });
        return () => { cancelled = true; };
    }, []);

    const handleSearch = async (pageNum = 1, sourceOverride) => {
        const activeSource = sourceOverride || sourceTab;
        if (!searchQuery.trim()) {
            await getPlatformFeed(1);
            return;
        }

        if (pageNum === 1) setExternalCursor(null);
        setLoading(true);
        setError('');
        try {
            let platformJobs = [];
            let externalJobs = [];
            let externalHasMore = false;
            let nextExternalCursor = null;

            if (activeSource === 'all' || activeSource === 'platform') {
                const platformResult = await jobService.getPlatformJobs({
                    page: pageNum,
                    limit: 12,
                    query: searchQuery.trim(),
                    title: searchQuery.trim(),
                    location: filters.location,
                    employmentType: filters.employmentTypes,
                    experienceLevel: filters.experienceLevel,
                    datePosted: filters.datePosted,
                    remoteJobsOnly: filters.remoteJobsOnly,
                    minMatch: selectedResumeId ? filters.minMatch : undefined,
                    sortBy,
                    resumeId: selectedResumeId,
                });
                platformJobs = (platformResult.data.data.jobs || []).map((job) => ({
                    ...job,
                    job_source: 'platform',
                }));
            }

            if (activeSource === 'all' || activeSource === 'external') {
                try {
                    if (selectedResumeId) {
                        const externalResult = await jobService.searchWithMatch({
                            resumeId: selectedResumeId,
                            query: searchQuery.trim(),
                            location: filters.location,
                            country: filters.country,
                            employmentTypes: filters.employmentTypes,
                            datePosted: filters.datePosted,
                            remoteJobsOnly: filters.remoteJobsOnly,
                            minMatch: filters.minMatch,
                            page: pageNum,
                            cursor: pageNum > 1 ? externalCursor : undefined,
                            numPages: 1,
                            includeAI: false,
                        });
                        externalJobs = (externalResult.data.data.jobs || []).map((job) => ({
                            ...job,
                            job_source: 'external',
                            job_publisher: job.job_publisher || 'JSearch',
                        }));
                        nextExternalCursor = externalResult.data.data.cursor || null;
                        externalHasMore = Boolean(nextExternalCursor);
                    } else {
                        const externalResult = await jobService.search({
                            query: searchQuery.trim(),
                            location: filters.location,
                            country: filters.country,
                            employmentTypes: filters.employmentTypes,
                            datePosted: filters.datePosted,
                            remoteJobsOnly: filters.remoteJobsOnly,
                            page: pageNum,
                            cursor: pageNum > 1 ? externalCursor : undefined,
                            numPages: 1,
                        });
                        externalJobs = (externalResult.data.data.jobs || []).map((job) => ({
                            ...job,
                            job_source: 'external',
                            job_publisher: job.job_publisher || 'JSearch',
                        }));
                        nextExternalCursor = externalResult.data.data.cursor || null;
                        externalHasMore = Boolean(nextExternalCursor);
                    }
                } catch (externalError) {
                    if (activeSource === 'external') {
                        setError(externalError.response?.data?.message || 'External jobs are temporarily unavailable');
                    }
                }
            }

            if ((activeSource === 'all' || activeSource === 'external') && externalJobs.length > 0) {
                writeExternalJobCache(
                    pageNum === 1
                        ? externalJobs
                        : [...readExternalJobCache(), ...externalJobs]
                );
            }

            let combined = [...platformJobs, ...externalJobs];
            const seenListings = new Set();
            combined = combined.filter((job) => {
                const key = getJobListingKey(job);
                if (seenListings.has(key)) return false;
                seenListings.add(key);
                return true;
            });
            if (filters.minMatch > 0) {
                combined = combined.filter((job) => (job.matchScore || 0) >= filters.minMatch);
            }

            if (sortBy === 'match') {
                combined.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
            } else if (sortBy === 'salary') {
                combined.sort((a, b) => (b.job_min_salary || b.job_salary_min || 0) - (a.job_min_salary || a.job_salary_min || 0));
            } else if (sortBy === 'relevance') {
                combined.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
            } else {
                combined.sort((a, b) =>
                    new Date(b.job_posted_at_datetime_utc || 0).getTime() -
                    new Date(a.job_posted_at_datetime_utc || 0).getTime()
                );
            }

            setJobs((current) => {
                if (pageNum === 1) return combined;
                const existingListings = new Set(current.map(getJobListingKey));
                return [
                    ...current,
                    ...combined.filter((job) => !existingListings.has(getJobListingKey(job))),
                ];
            });
            setExternalCursor(nextExternalCursor);
            setPage(pageNum);
            setHasMore(externalHasMore || combined.length >= 12);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to fetch jobs');
        } finally {
            setLoading(false);
        }
    };

    const handleClearSearch = async () => {
        setSearchQuery('');
        setFilters(defaultFilters);
        setSourceTab('all');
        setPage(1);
        setError('');
        sessionStorage.removeItem(EXTERNAL_JOB_CACHE_KEY);
        setLoading(true);

        try {
            const response = await jobService.getPlatformJobs({
                page: 1,
                limit: 12,
                sortBy: 'recent',
            });
            const data = response.data.data;
            setJobs((data.jobs || []).map((job) => ({
                ...job,
                job_source: 'platform',
            })));
            setHasMore(Boolean(data.hasMore));
        } catch (requestError) {
            setJobs([]);
            setHasMore(false);
            setError(requestError.response?.data?.message || 'Failed to load platform jobs');
        } finally {
            setLoading(false);
        }
    };

    const handleSearchInputChange = (event) => {
        const value = event.target.value;
        setSearchQuery(value);
        if (!value.trim()) {
            handleClearSearch();
        }
    };

    const handleSave = async (job) => {
        try {
            await jobService.saveJob({
                jobId: job.job_id,
                jobData: job,
                matchResult: { score: job.matchScore, summary: job.matchSummary },
                resumeId: selectedResumeId,
            });
            setSavedJobIds((current) => [...current, job.job_id]);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Failed to save job');
        }
    };

    const resetFilters = () => {
        setFilters(defaultFilters);
        setSearchQuery('');
        getPlatformFeed(1, true);
    };

    const tabOptions = [
        { value: 'all', label: 'All Jobs' },
        { value: 'platform', label: 'Platform Jobs' },
        { value: 'external', label: 'External Jobs' },
    ];

    return (
        <div className="mx-auto max-w-7xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
            <header className="flex flex-col gap-4 rounded-3xl border border-blue-100 bg-linear-to-br from-white via-white to-blue-50 p-5 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950 sm:flex-row sm:items-end sm:justify-between sm:p-7">
                <div>
                    <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-400">
                        <LuSparkles aria-hidden="true" /> Your next opportunity
                    </p>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Find work that fits.</h1>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Explore roles from PrepPilot and trusted job sources.</p>
                </div>
                {jobs.length > 0 && (
                    <span className="inline-flex w-fit items-center gap-2 rounded-xl border border-blue-100 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <LuBriefcaseBusiness className="text-blue-600 dark:text-blue-400" aria-hidden="true" />
                        {jobs.length} {jobs.length === 1 ? 'role' : 'roles'} in view
                    </span>
                )}
            </header>

            {entitlements.jobDescriptionMatching ? (
                <JobDescriptionMatcher />
            ) : (
                <section className="flex flex-col gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div>
                        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">AI job-description matching</h2>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Compare a resume with a role description using the Premium matcher.</p>
                    </div>
                    <Link to="/pricing" className="btn btn-primary btn-sm">Explore Premium</Link>
                </section>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem_auto_auto]">
                    <input
                        aria-label="Search job title, keyword, or company"
                        type="text"
                        value={searchQuery}
                        onChange={handleSearchInputChange}
                        onKeyDown={(event) => event.key === 'Enter' && handleSearch(1)}
                        placeholder="Job title, keyword, or company..."
                        className="input input-bordered w-full"
                    />
                    <select
                        aria-label="Choose a resume for job matching"
                        value={selectedResumeId}
                        onChange={(event) => setSelectedResumeId(event.target.value)}
                        className="select select-bordered w-full"
                    >
                        {resumes.length === 0 && <option value="">No resumes</option>}
                        {resumes.map((resume) => (
                            <option key={resume._id} value={resume._id}>{resume.title}</option>
                        ))}
                    </select>
                    <button
                        onClick={() => searchQuery.trim()
                            ? handleSearch(1)
                            : getPlatformFeed(1, sourceTab === 'all')}
                        disabled={loading}
                        className="btn btn-primary w-full md:w-auto"
                    >
                        <FaSearch className="mr-2" /> Search
                    </button>
                    {(searchQuery.trim() || jobs.some((job) => job.job_source === 'external')) && (
                        <button
                            type="button"
                            onClick={handleClearSearch}
                            disabled={loading}
                            className="btn btn-outline w-full md:w-auto"
                        >
                            <FaTimes className="mr-2" /> Clear Search
                        </button>
                    )}
                </div>
            </div>

            {error && (
                <div className="alert alert-error mb-4">
                    <span>{error}</span>
                    <button onClick={() => setError('')} className="btn btn-ghost btn-sm">×</button>
                </div>
            )}

            {savedJobLimitReached && (
                <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
                    <span>You’ve reached the Free limit of {entitlements.savedJobLimit} saved jobs.</span>
                    <Link to="/pricing" className="btn btn-sm border-amber-300 bg-white text-amber-950 hover:bg-amber-100">
                        Upgrade for unlimited saves
                    </Link>
                </div>
            )}

            <div className="flex flex-wrap gap-2" role="group" aria-label="Job source">
                {tabOptions.map((tab) => (
                    <button
                        key={tab.value}
                        type="button"
                        aria-pressed={sourceTab === tab.value}
                        onClick={() => {
                            setSourceTab(tab.value);
                            if (searchQuery.trim()) handleSearch(1, tab.value);
                            else if (tab.value === 'external') setJobs(readExternalJobCache());
                            else if (tab.value === 'all') getPlatformFeed(1, true);
                            else getPlatformFeed(1, false);
                        }}
                        className={`btn btn-sm ${sourceTab === tab.value ? 'btn-primary' : 'btn-outline'}`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-6">
                <div className="min-w-0 lg:col-span-1">
                    <JobFilters
                        filters={filters}
                        onChange={setFilters}
                        onReset={resetFilters}
                        isOpen={showFilters}
                        onToggle={() => setShowFilters(!showFilters)}
                        hasAdvancedFilters={entitlements.advancedJobFilters}
                        hasResume={Boolean(selectedResumeId)}
                    />
                </div>

                <div className="min-w-0 lg:col-span-1">
                    {jobs.length > 0 && (
                        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                            <span className="text-sm font-medium text-slate-700">{jobs.length} {jobs.length === 1 ? 'job' : 'jobs'} found</span>
                            <div className="flex items-center gap-2">
                                <FaSortAmountDown className="text-slate-400" aria-hidden="true" />
                                <label htmlFor="job-sort" className="text-xs font-medium text-slate-500">Sort by</label>
                                <select
                                    id="job-sort"
                                    value={sortBy}
                                    onChange={(event) => {
                                        setSortBy(event.target.value);
                                        if (searchQuery.trim()) handleSearch(1);
                                        else getPlatformFeed(1, sourceTab === 'all');
                                    }}
                                    className="select select-bordered select-sm min-w-36"
                                >
                                    <option value="recent">Most Recent</option>
                                    <option value="relevance">Relevance</option>
                                    <option value="salary" disabled={!entitlements.advancedJobFilters}>Salary (Premium)</option>
                                    <option value="match" disabled={!entitlements.advancedJobFilters || !selectedResumeId}>AI Match Score (Premium)</option>
                                </select>
                            </div>
                        </div>
                    )}

                    {loading && jobs.length === 0 ? (
                        <JobLoadingSkeleton />
                    ) : jobs.length === 0 ? (
                        <div className="card border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
                            <div className="mb-4 flex justify-center text-5xl text-blue-500" aria-hidden="true">
                                <FaSearch />
                            </div>
                            <h3 className="mb-2 text-lg font-semibold text-slate-900 sm:text-xl">No jobs found</h3>
                            <p className="text-sm text-slate-600">
                                {searchQuery.trim()
                                    ? 'Try adjusting your search or filters'
                                    : 'New published jobs will appear here automatically'}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {jobs.map((job) => (
                                <JobCard
                                    key={job.job_id}
                                    job={job}
                                    onSave={handleSave}
                                    isSaved={savedJobIds.includes(job.job_id)}
                                    saveLimitReached={savedJobLimitReached}
                                />
                            ))}
                            {hasMore && (
                                loading ? (
                                    <JobLoadingSkeleton count={2} />
                                ) : (
                                    <button
                                        onClick={() => searchQuery.trim()
                                            ? handleSearch(page + 1)
                                            : getPlatformFeed(page + 1, sourceTab === 'all')}
                                        className="btn btn-outline w-full"
                                    >
                                        Load More
                                    </button>
                                )
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default JobSearch;