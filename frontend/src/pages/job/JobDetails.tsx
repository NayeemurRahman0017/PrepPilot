import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { jobService } from '../../services/jobService';
import { resumeService } from '../../services/resumeService';
import { subscriptionService } from '../../services/subscriptionService';
import MatchBadge from '../../components/jobs/MatchBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { FaMapMarkerAlt, FaBuilding, FaClock, FaExternalLinkAlt, FaCheckCircle, FaTimesCircle, FaLightbulb, FaBookmark, FaBriefcase, FaArrowLeft, FaRobot, FaDumbbell, FaExclamationTriangle, FaChartLine } from 'react-icons/fa';

const JobDetails = () => {
    const { jobId } = useParams();
    const [job, setJob] = useState(null);
    const [matchReport, setMatchReport] = useState(null);
    const [resumes, setResumes] = useState([]);
    const [selectedResumeId, setSelectedResumeId] = useState('');
    const [loading, setLoading] = useState(true);
    const [matching, setMatching] = useState(false);
    const [applying, setApplying] = useState(false);
    const [applicationMessage, setApplicationMessage] = useState('');
    const [error, setError] = useState('');
    const [showFullDescription, setShowFullDescription] = useState(false);
    const [canUseAiMatching, setCanUseAiMatching] = useState(false);
    const [savedJobCount, setSavedJobCount] = useState(0);
    const [savedJobLimit, setSavedJobLimit] = useState(5);

    const fetchJob = useCallback(async () => {
        try {
            const res = await jobService.getJobDetails(jobId);
            setJob(res.data.data);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to load job');
        } finally {
            setLoading(false);
        }
    }, [jobId]);

    const fetchResumes = useCallback(async () => {
        try {
            const [resumeResponse, savedResponse] = await Promise.all([
                resumeService.getAll(),
                jobService.getSavedJobs(),
            ]);
            const list = resumeResponse.data.data || [];
            setResumes(list);
            if (list.length > 0) setSelectedResumeId((list.find(r => r.isActive) || list[0])._id);
            setSavedJobCount((savedResponse.data.data || []).length);
        } catch (err) { console.error(err); }
    }, []);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            fetchJob();
            fetchResumes();
        }, 0);

        return () => window.clearTimeout(timeoutId);
    }, [fetchJob, fetchResumes]);

    useEffect(() => {
        let cancelled = false;
        subscriptionService.getStatus()
            .then((response) => {
                if (!cancelled) {
                    setCanUseAiMatching(response.data.data.entitlements.aiJobMatching);
                    setSavedJobLimit(response.data.data.entitlements.savedJobLimit);
                }
            })
            .catch((requestError) => {
                console.error('Unable to verify AI job-matching access:', requestError);
            });
        return () => { cancelled = true; };
    }, []);

    const runMatch = async () => {
        if (!selectedResumeId) return;
        setMatching(true);
        setError('');
        try {
            const res = await jobService.getMatchReport(jobId, selectedResumeId);
            setMatchReport(res.data.data.match);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to generate match report');
        } finally {
            setMatching(false);
        }
    };

    const handleApply = () => {
        if (job?.job_apply_link) {
            window.open(job.job_apply_link, '_blank');
        }
    };

    const isPlatformJob = job?.job_source === 'platform';

    const handleTrackApplication = async () => {
        setApplying(true);
        setApplicationMessage('');
        setError('');
        try {
            await jobService.createApplication({
                jobId: job.job_id,
                jobTitle: job.job_title,
                company: job.employer_name,
                location: job.job_city,
                applicationType: job.job_source === 'platform' ? 'internal' : 'external',
                externalUrl: job.job_apply_link,
                resumeId: selectedResumeId || undefined,
            });
            setApplicationMessage(
                isPlatformJob
                    ? 'Application submitted. Candidate screening is being processed; check your Application Tracker for updates.'
                    : 'Application tracked. View it in your Application Tracker.'
            );
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to track application');
        } finally {
            setApplying(false);
        }
    };

    const handleSaveJob = async () => {
        try {
            await jobService.saveJob({
                jobId: job.job_id,
                jobData: job,
                matchResult: matchReport,
                resumeId: selectedResumeId,
            });
            setSavedJobCount((count) => count + 1);
            alert('Job saved!');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save');
        }
    };

    if (loading) return <LoadingSpinner fullScreen />;
    if (!job) return <div className="mx-auto max-w-5xl px-4 py-12 text-center text-slate-600">Job not found</div>;

    const savedJobLimitReached = Number.isFinite(savedJobLimit) && savedJobCount >= savedJobLimit;

    return (
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
            <Link to="/jobs" className="btn btn-ghost btn-sm mb-4"><FaArrowLeft aria-hidden="true" /> Back to Jobs</Link>

            {error && <div className="alert alert-error mb-4 rounded-xl">{error}</div>}
            {applicationMessage && (
                <div role="status" className="alert alert-success mb-4 rounded-xl">
                    {applicationMessage}
                </div>
            )}

            {/* Job Header */}
            <div className="card mb-4 border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-teal-600">Opportunity</p>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{job.job_title}</h1>
                        <p className="mt-1 flex items-center text-base text-slate-700 sm:text-lg">
                            <FaBuilding className="mr-2" /> {job.employer_name}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-600">
                            <span className="flex items-center">
                                <FaMapMarkerAlt className="mr-1" />
                                {[job.job_city, job.job_country].filter(Boolean).join(', ') || 'Location not specified'}
                            </span>
                            <span className="flex items-center"><FaClock className="mr-1" />{job.job_employment_type}</span>
                            <span className={`badge ${isPlatformJob ? 'badge-primary' : 'badge-outline'}`}>
                                {isPlatformJob ? 'PrepPilot Job' : job.job_publisher || 'External Job'}
                            </span>
                        </div>
                    </div>
                    {matchReport && <MatchBadge score={matchReport.overallScore} size="lg" />}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    {job.job_apply_link && (
                        <button
                            onClick={handleApply}
                            className="btn btn-primary"
                        >
                            <FaExternalLinkAlt className="mr-2" /> Apply Now
                        </button>
                    )}
                    <button
                        onClick={handleTrackApplication}
                        className="btn btn-outline btn-neutral"
                        disabled={applying}
                    >
                        {applying ? <LoadingSpinner size="sm" /> : <FaBriefcase className="mr-2" />}
                        {applying ? 'Submitting…' : 'Track Application'}
                    </button>
                    <button
                        onClick={handleSaveJob}
                        className="btn btn-outline"
                        disabled={savedJobLimitReached}
                    >
                        <FaBookmark className="mr-2" /> {savedJobLimitReached ? 'Limit reached' : 'Save Job'}
                    </button>
                </div>
                {savedJobLimitReached && (
                    <p className="mt-3 text-sm text-amber-800">
                        You’ve reached the Free limit of {savedJobLimit} saved jobs.{' '}
                        <Link to="/pricing" className="font-semibold underline">Upgrade for unlimited saves</Link>
                    </p>
                )}
            </div>

            {/* AI Match Section */}
            <div className="card mb-4 border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <h2 className="mb-4 text-lg font-bold tracking-tight text-slate-900 sm:text-xl"><FaRobot className="mr-2 inline text-teal-600" aria-hidden="true" />AI Resume Matching</h2>
                {canUseAiMatching ? (
                    <>
                        <div className="mb-4 flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
                            <div className="flex-1">
                                <label className="label pb-1">
                                    <span className="label-text font-medium">Select Resume</span>
                                </label>
                                <select
                                    value={selectedResumeId}
                                    onChange={(e) => setSelectedResumeId(e.target.value)}
                                    className="select select-bordered w-full"
                                >
                                    {resumes.map(r => <option key={r._id} value={r._id}>{r.title}</option>)}
                                </select>
                            </div>
                            <button
                                onClick={runMatch}
                                disabled={matching || !selectedResumeId}
                                className="btn btn-primary"
                            >
                                {matching ? <LoadingSpinner size="sm" /> : 'Analyze Match'}
                            </button>
                        </div>

                        {matchReport && (
                            <div className="space-y-4 animate-fade-in">
                                {/* Score Overview */}
                                <div className="bg-gray-50 p-4 rounded-lg">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="font-semibold">Overall Compatibility</span>
                                        <span className="text-2xl font-bold text-teal-600">{matchReport.overallScore}%</span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-3">
                                        <div
                                            className={`h-3 rounded-full ${matchReport.overallScore >= 80 ? 'bg-green-500' :
                                                matchReport.overallScore >= 60 ? 'bg-teal-500' :
                                                    matchReport.overallScore >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                                                }`}
                                            style={{ width: `${matchReport.overallScore}%` }}
                                        ></div>
                                    </div>
                                </div>

                                {/* Explanation */}
                                {matchReport.explanation && (
                                    <div className="bg-teal-50 border-l-4 border-teal-500 p-4 rounded">
                                        <p className="text-gray-800">{matchReport.explanation}</p>
                                    </div>
                                )}

                                {/* Score Breakdown */}
                                <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                                    {Object.entries(matchReport.breakdown || {}).map(([key, value]) => (
                                        <div key={key} className="text-center p-3 bg-gray-50 rounded">
                                            <div className="text-2xl font-bold text-teal-600">{value}%</div>
                                            <div className="text-xs text-gray-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}</div>
                                        </div>
                                    ))}
                                </div>

                                {/* Skills */}
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                        <h4 className="font-semibold text-green-700 dark:text-green-400 mb-2 flex items-center">
                                            <FaCheckCircle className="mr-2" /> Matched Skills
                                        </h4>
                                        <div className="flex flex-wrap gap-2">
                                            {(matchReport.matchedSkills || []).map((s, i) => (
                                                <span key={i} className="badge badge-success">{s}</span>
                                            ))}
                                            {(!matchReport.matchedSkills || matchReport.matchedSkills.length === 0) && (
                                                <p className="text-gray-500 text-sm">None detected</p>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-red-700 dark:text-red-400 mb-2 flex items-center">
                                            <FaTimesCircle className="mr-2" /> Missing Skills
                                        </h4>
                                        <div className="flex flex-wrap gap-2">
                                            {(matchReport.missingSkills || []).map((s, i) => (
                                                <span key={i} className="badge badge-error">{s}</span>
                                            ))}
                                            {(!matchReport.missingSkills || matchReport.missingSkills.length === 0) && (
                                                <p className="text-gray-500 text-sm">None — great!</p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Strengths & Improvements */}
                                <div className="grid md:grid-cols-2 gap-4">
                                    {matchReport.strengths?.length > 0 && (
                                        <div className="rounded-lg bg-green-50 p-4 dark:border dark:border-green-500/20 dark:bg-green-500/10">
                                            <h4 className="mb-2 font-semibold text-green-800 dark:text-green-300">
                                                <FaDumbbell
                                                    className="inline mr-2"
                                                    aria-hidden="true" />
                                                Your Strengths for This Role
                                            </h4>
                                            <ul className="ml-5 list-disc space-y-1 text-sm text-slate-700 dark:text-slate-300">
                                                {matchReport.strengths.map((s, i) => <li key={i}>{s}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                    {matchReport.improvements?.length > 0 && (
                                        <div className="rounded-lg bg-orange-50 p-4 dark:border dark:border-orange-500/20 dark:bg-orange-500/10">
                                            <h4 className="mb-2 font-semibold text-orange-800 dark:text-orange-300">
                                                <FaChartLine
                                                    className="inline mr-2"
                                                    aria-hidden="true" />
                                                Areas to Improve
                                            </h4>
                                            <ul className="ml-5 list-disc space-y-1 text-sm text-slate-700 dark:text-slate-300">
                                                {matchReport.improvements.map((s, i) => <li key={i}>{s}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                </div>

                                {/* Recommendations */}
                                {matchReport.recommendations?.length > 0 && (
                                    <div className="rounded-lg bg-emerald-50 p-4 dark:border dark:border-emerald-500/20 dark:bg-emerald-500/10">
                                        <h4 className="mb-2 flex items-center font-semibold text-emerald-800 dark:text-emerald-300">
                                            <FaLightbulb className="mr-2" /> Recommendations
                                        </h4>
                                        <ul className="ml-5 list-disc space-y-1 text-sm text-slate-700 dark:text-slate-300">
                                            {matchReport.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                                        </ul>
                                    </div>
                                )}

                                <p className="text-xs text-gray-500 text-center pt-2 border-t">
                                    <FaExclamationTriangle
                                        className="inline mr-1"
                                        aria-hidden="true" />
                                    This AI match score is guidance only and not a guarantee of employment.
                                </p>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60">
                        <p className="text-sm text-slate-700 dark:text-slate-300">Premium AI match reports compare your resume with this role and provide tailored recommendations.</p>
                        <Link to="/pricing" className="btn btn-primary btn-sm mt-3">Explore Premium</Link>
                    </div>
                )}
            </div>

            {/* Job Description */}
            <div className="card border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <h2 className="mb-3 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">Job Description</h2>
                <div className={`text-gray-700 whitespace-pre-wrap ${showFullDescription ? '' : 'line-clamp-6'}`}>
                    {job.job_description}
                </div>
                {job.job_description?.length > 500 && (
                    <button
                        onClick={() => setShowFullDescription(!showFullDescription)}
                        className="btn btn-ghost btn-sm mt-2"
                    >
                        {showFullDescription ? 'Show Less' : 'Show More'}
                    </button>
                )}

                {job.job_highlights?.Qualifications?.length > 0 && (
                    <div className="mt-4">
                        <h3 className="font-semibold mb-2">Qualifications</h3>
                        <ul className="list-disc ml-6 space-y-1 text-gray-700">
                            {job.job_highlights.Qualifications.map((q, i) => <li key={i}>{q}</li>)}
                        </ul>
                    </div>
                )}

                {job.job_highlights?.Responsibilities?.length > 0 && (
                    <div className="mt-4">
                        <h3 className="font-semibold mb-2">Responsibilities</h3>
                        <ul className="list-disc ml-6 space-y-1 text-gray-700">
                            {job.job_highlights.Responsibilities.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
};

export default JobDetails;