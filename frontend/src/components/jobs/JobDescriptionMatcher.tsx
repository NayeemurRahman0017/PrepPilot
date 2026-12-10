import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LuSparkles } from 'react-icons/lu';
import { jobService } from '../../services/jobService';
import { resumeService } from '../../services/resumeService';

const inputClassName = 'input input-bordered w-full mt-1.5 min-h-11';
const selectClassName = 'select select-bordered w-full mt-1.5 min-h-11';
const textareaClassName = 'textarea textarea-bordered w-full mt-1.5 min-h-48 resize-y leading-6';
const scoreColorClasses = {
    green: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    blue: 'border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-300',
    yellow: 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    red: 'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300',
};

const JobDescriptionMatcher = () => {
    const [resumes, setResumes] = useState([]);
    const [resumeId, setResumeId] = useState('');
    const [jobTitle, setJobTitle] = useState('');
    const [company, setCompany] = useState('');
    const [jobDescription, setJobDescription] = useState('');
    const [match, setMatch] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [premiumLocked, setPremiumLocked] = useState(false);

    useEffect(() => {
        resumeService.getAll()
            .then((response) => {
                const list = response.data.data || [];
                setResumes(list);
                setResumeId((list.find((resume) => resume.isActive) || list[0])?._id || '');
            })
            .catch((requestError) => {
                console.error('Failed to load resumes for job description matching:', requestError);
                setError('Could not load your resumes. Please try again.');
            });
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setPremiumLocked(false);
        setMatch(null);

        if (!resumeId) {
            setError('Create a resume before matching a job description.');
            return;
        }
        if (jobDescription.trim().length < 50) {
            setError('Paste a job description with at least 50 characters.');
            return;
        }

        try {
            setLoading(true);
            const response = await jobService.matchDescription({
                resumeId,
                jobTitle: jobTitle.trim(),
                company: company.trim(),
                jobDescription: jobDescription.trim(),
            });
            setMatch(response.data.data);
        } catch (requestError) {
            const isLocked = requestError.response?.status === 403
                && requestError.response?.data?.code === 'FEATURE_NOT_AVAILABLE';
            setPremiumLocked(isLocked);
            setError(requestError.response?.data?.message || 'Failed to compare this job description.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-5 flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300">
                    <LuSparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold tracking-tight text-slate-950">
                            Match a resume to a job description
                        </h2>
                        <span className="rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:border-blue-400/20 dark:bg-blue-400/10 dark:text-blue-300">
                            Premium
                        </span>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                        Get an AI compatibility score, matched and missing skills, and targeted improvement ideas.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Separate from job search</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="form-control block">
                        <span className="mb-1.5 text-sm font-medium text-slate-700">Resume</span>
                        <select
                            value={resumeId}
                            onChange={(event) => setResumeId(event.target.value)}
                            className={selectClassName}
                            disabled={resumes.length === 0}
                        >
                            {resumes.length === 0 && <option value="">No resumes available</option>}
                            {resumes.map((resume) => (
                                <option key={resume._id} value={resume._id}>{resume.title}</option>
                            ))}
                        </select>
                    </label>
                    <label className="form-control block">
                        <span className="mb-1.5 text-sm font-medium text-slate-700">
                            Job title <span className="font-normal text-slate-500">(optional)</span>
                        </span>
                        <input
                            value={jobTitle}
                            onChange={(event) => setJobTitle(event.target.value)}
                            maxLength={120}
                            className={inputClassName}
                            placeholder="e.g. Frontend Engineer"
                        />
                    </label>
                    <label className="form-control block sm:col-span-2 lg:col-span-1">
                        <span className="mb-1.5 text-sm font-medium text-slate-700">
                            Company <span className="font-normal text-slate-500">(optional)</span>
                        </span>
                        <input
                            value={company}
                            onChange={(event) => setCompany(event.target.value)}
                            maxLength={120}
                            className={inputClassName}
                            placeholder="Company name"
                        />
                    </label>
                </div>

                <label className="form-control block">
                    <span className="mb-1.5 text-sm font-medium text-slate-700">Job description</span>
                    <textarea
                        value={jobDescription}
                        onChange={(event) => setJobDescription(event.target.value)}
                        maxLength={20000}
                        minLength={50}
                        required
                        className={textareaClassName}
                        placeholder="Paste the responsibilities, qualifications, and requirements..."
                    />
                </label>

                {error && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200" role="alert">
                        <p>{error}</p>
                        {premiumLocked && (
                            <Link to="/pricing" className="mt-2 inline-block font-semibold text-blue-700 underline dark:text-blue-300">
                                Upgrade to Premium
                            </Link>
                        )}
                    </div>
                )}

                {resumes.length === 0 && (
                    <p className="text-sm text-slate-600">
                        <Link to="/resume" className="font-semibold text-blue-700 underline">Create a resume</Link> to use this matcher.
                    </p>
                )}

                <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={loading || resumes.length === 0}>
                    {loading ? 'Analyzing…' : 'Analyze match · Premium'}
                </button>
            </form>

            {match && (
                <div className="mt-6 space-y-4 border-t border-slate-200 pt-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-semibold text-slate-900">
                            {match.job?.title || 'Job'}{match.job?.company ? ` at ${match.job.company}` : ''}
                        </h3>
                        <p
                            className={`rounded-full border px-3 py-1 text-xl font-bold ${scoreColorClasses[match.category?.color] || scoreColorClasses.blue
                                }`}
                            aria-label={`Match score: ${match.match?.overallScore}%`}
                        >
                            {match.match?.overallScore}%
                        </p>
                    </div>
                    <p className="text-sm leading-6 text-slate-700">{match.match?.explanation}</p>

                    {match.match?.breakdown && (
                        <div className="grid gap-2 sm:grid-cols-2">
                            {Object.entries(match.match.breakdown).map(([name, score]) => (
                                <div key={name} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                                    <span className="capitalize text-slate-600">{name.replace(/([A-Z])/g, ' $1')}</span>
                                    <span className="font-semibold text-slate-900">{score}%</span>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <h4 className="mb-2 text-sm font-semibold text-emerald-800">Matched skills</h4>
                            <ul className="list-inside list-disc space-y-1 text-sm text-slate-700">
                                {(match.match?.matchedSkills || []).map((skill) => <li key={skill}>{skill}</li>)}
                                {match.match?.matchedSkills?.length === 0 && <li>No clear matches found.</li>}
                            </ul>
                        </div>
                        <div>
                            <h4 className="mb-2 text-sm font-semibold text-amber-800">Skills to develop</h4>
                            <ul className="list-inside list-disc space-y-1 text-sm text-slate-700">
                                {(match.match?.missingSkills || []).map((skill) => <li key={skill}>{skill}</li>)}
                                {match.match?.missingSkills?.length === 0 && <li>No notable skill gaps found.</li>}
                            </ul>
                        </div>
                    </div>

                    {match.match?.improvements?.length > 0 && (
                        <div>
                            <h4 className="mb-2 text-sm font-semibold text-slate-800">Improvement suggestions</h4>
                            <ul className="list-inside list-disc space-y-1 text-sm text-slate-700">
                                {match.match.improvements.map((item, index) => <li key={index}>{item}</li>)}
                            </ul>
                        </div>
                    )}
                    {match.match?.recommendations?.length > 0 && (
                        <div>
                            <h4 className="mb-2 text-sm font-semibold text-slate-800">Recommended next steps</h4>
                            <ul className="list-inside list-disc space-y-1 text-sm text-slate-700">
                                {match.match.recommendations.map((item, index) => <li key={index}>{item}</li>)}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
};

export default JobDescriptionMatcher;
