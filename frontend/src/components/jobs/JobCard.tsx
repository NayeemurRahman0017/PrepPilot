import { Link } from 'react-router-dom';
import {
    FaMapMarkerAlt,
    FaBuilding,
    FaClock,
    FaBookmark,
    FaExternalLinkAlt,
    FaDollarSign,
} from 'react-icons/fa';
import MatchBadge from './MatchBadge';

interface Job {
    job_id: string;
    job_title: string;
    employer_name: string;
    employer_logo?: string | null;
    job_source?: string;
    job_min_salary?: number | string | null;
    job_max_salary?: number | string | null;
    job_salary_currency?: string;
    job_city?: string;
    job_country?: string;
    job_employment_type?: string;
    job_description?: string;
    job_required_skills?: string[];
    job_publisher?: string;
    job_apply_link?: string;
    matchScore?: number;
}

interface JobCardProps {
    job: Job;
    onSave: (job: Job) => void;
    isSaved: boolean;
    saveLimitReached?: boolean;
}

const JobCard = ({
    job,
    onSave,
    isSaved,
    saveLimitReached = false,
}: JobCardProps) => {
    const companyLogo = job.employer_logo || null;
    const isPlatformJob = job.job_source === 'platform';

    const salaryText = job.job_min_salary
        ? `${job.job_salary_currency || ''} ${job.job_min_salary}${job.job_max_salary ? `–${job.job_max_salary}` : ''}`
        : '';

    return (
        <article className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md sm:p-5">
            <div>
                <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                        {companyLogo ? (
                            <img
                                src={companyLogo}
                                alt={job.employer_name}
                                className="h-12 w-12 shrink-0 rounded-xl border border-slate-100 bg-slate-50 p-1 object-contain"
                            />
                        ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-semibold text-blue-700">
                                {job.employer_name?.charAt(0) || '?'}
                            </div>
                        )}

                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="truncate text-base font-semibold tracking-tight text-slate-950 sm:text-lg">
                                    {job.job_title}
                                </h3>

                                <span className={`badge badge-sm ${isPlatformJob ? 'badge-primary' : 'badge-outline'}`}>
                                    {isPlatformJob ? 'CareerAI Job' : 'External Job'}
                                </span>
                            </div>

                            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                                <FaBuilding className="shrink-0 text-slate-400" aria-hidden="true" />
                                <span className="truncate">{job.employer_name}</span>
                            </p>
                        </div>
                    </div>

                    {job.matchScore !== undefined && (
                        <MatchBadge score={job.matchScore} />
                    )}
                </div>

                <div className="mb-4 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                        <FaMapMarkerAlt className="text-slate-400" aria-hidden="true" />
                        {job.job_city || 'Location flexible'}
                        {job.job_country ? `, ${job.job_country}` : ''}
                    </span>

                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                        <FaClock className="text-slate-400" aria-hidden="true" />
                        {job.job_employment_type || 'Employment type not specified'}
                    </span>

                    {salaryText && (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700">
                            <FaDollarSign aria-hidden="true" />
                            {salaryText}
                        </span>
                    )}
                </div>

                <p className="mb-4 line-clamp-2 text-sm leading-6 text-slate-600">
                    {job.job_description?.substring(0, 200)}...
                </p>

                {(job.job_required_skills || []).length > 0 && (
                    <div className="mb-4 flex flex-wrap gap-2">
                        {(job.job_required_skills || []).slice(0, 5).map((skill, i) => (
                            <span
                                key={i}
                                className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600"
                            >
                                {skill}
                            </span>
                        ))}
                    </div>
                )}

                <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-xs text-slate-500">
                        Posted by{' '}
                        <span className="font-medium text-slate-700">
                            {job.job_publisher || 'CareerAI'}
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
                        <button
                            onClick={() => onSave(job)}
                            className={`btn btn-sm ${isSaved ? 'btn-outline btn-neutral' : 'btn-ghost'}`}
                            disabled={isSaved || saveLimitReached}
                            aria-label={isSaved
                                ? `Saved ${job.job_title}`
                                : saveLimitReached
                                    ? 'Free saved-job limit reached'
                                    : `Save ${job.job_title}`}
                        >
                            <FaBookmark aria-hidden="true" />
                            {isSaved ? 'Saved' : saveLimitReached ? 'Limit reached' : 'Save'}
                        </button>

                        <Link
                            to={`/jobs/${job.job_id}`}
                            className="btn-sm btn btn-primary"
                        >
                            View Details
                        </Link>

                        {job.job_apply_link && (
                            <a
                                href={job.job_apply_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-outline col-span-2 sm:col-span-1"
                            >
                                <FaExternalLinkAlt aria-hidden="true" />
                                Apply
                            </a>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
};

export default JobCard;