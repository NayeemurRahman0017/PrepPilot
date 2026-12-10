import { FaFilter, FaTimes } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import type { MouseEvent } from 'react';

interface JobFiltersState {
    location: string;
    country: string;
    employmentTypes: string;
    experienceLevel?: string;
    datePosted: string;
    remoteJobsOnly: boolean;
    minMatch: number;
    [key: string]: string | number | boolean | undefined;
}

interface JobFiltersProps {
    filters: JobFiltersState;
    onChange: (filters: JobFiltersState) => void;
    onReset: () => void;
    isOpen: boolean;
    onToggle: () => void;
    hasAdvancedFilters: boolean;
    hasResume: boolean;
}

const JobFilters = ({
    filters,
    onChange,
    onReset,
    isOpen,
    onToggle,
    hasAdvancedFilters,
    hasResume,
}: JobFiltersProps) => {
    const handleChange = (
        key: string,
        value: string | number | boolean,
    ) => {
        onChange({ ...filters, [key]: value });
    };

    const content = (
        <div className="space-y-5">
            <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Location
                </label>

                <input
                    aria-label="Location"
                    type="text"
                    value={filters.location}
                    onChange={(e) => handleChange('location', e.target.value)}
                    placeholder="Dhaka, Chattogram, Sylhet..."
                    className="input input-bordered input-sm w-full"
                />
            </div>

            <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Country
                </label>

                <select
                    aria-label="Country"
                    value={filters.country}
                    onChange={(e) => handleChange('country', e.target.value)}
                    className="select select-bordered w-full select-sm"
                >
                    <option value="bd">Bangladesh</option>
                    <option value="us">United States</option>
                    <option value="gb">United Kingdom</option>
                    <option value="ca">Canada</option>
                    <option value="au">Australia</option>
                    <option value="in">India</option>
                    <option value="">Any</option>
                </select>
            </div>

            <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Employment type
                </label>

                <select
                    aria-label="Employment type"
                    value={filters.employmentTypes}
                    onChange={(e) => handleChange('employmentTypes', e.target.value)}
                    className="select select-bordered w-full select-sm"
                >
                    <option value="">Any</option>
                    <option value="FULLTIME">Full-time</option>
                    <option value="PARTTIME">Part-time</option>
                    <option value="CONTRACTOR">Contract</option>
                    <option value="INTERN">Internship</option>
                </select>
            </div>

            {hasAdvancedFilters ? (
                <>
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                            Experience level
                        </label>

                        <select
                            aria-label="Experience level"
                            value={filters.experienceLevel || ''}
                            onChange={(e) => handleChange('experienceLevel', e.target.value)}
                            className="select select-bordered w-full select-sm"
                        >
                            <option value="">Any</option>
                            <option value="ENTRY_LEVEL">Entry level</option>
                            <option value="MID_LEVEL">Mid level</option>
                            <option value="SENIOR_LEVEL">Senior level</option>
                            <option value="LEAD">Lead</option>
                        </select>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                            Date posted
                        </label>

                        <select
                            aria-label="Date posted"
                            value={filters.datePosted}
                            onChange={(e) => handleChange('datePosted', e.target.value)}
                            className="select select-bordered w-full select-sm"
                        >
                            <option value="all">All time</option>
                            <option value="today">Today</option>
                            <option value="3days">Last 3 days</option>
                            <option value="week">This week</option>
                            <option value="month">This month</option>
                        </select>
                    </div>

                    <div>
                        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                            <input
                                type="checkbox"
                                checked={filters.remoteJobsOnly}
                                onChange={(e) => handleChange('remoteJobsOnly', e.target.checked)}
                                className="checkbox checkbox-primary checkbox-sm"
                            />

                            <span className="text-xs font-medium text-slate-700">
                                Remote only
                            </span>
                        </label>
                    </div>

                    <div>
                        <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
                            <span>Minimum match score</span>
                            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700">
                                {filters.minMatch || 0}%
                            </span>
                        </label>

                        <input
                            aria-label="Minimum match score"
                            type="range"
                            min="0"
                            max="100"
                            value={filters.minMatch || 0}
                            disabled={!hasResume}
                            onChange={(e) => handleChange('minMatch', parseInt(e.target.value))}
                            className="range range-primary range-sm"
                        />

                        {!hasResume && (
                            <p className="mt-1 text-xs text-slate-500">
                                Select a resume to filter by match score.
                            </p>
                        )}
                    </div>
                </>
            ) : (
                <div className="rounded-xl border border-amber-100 bg-amber-50 p-3">
                    <p className="text-xs font-semibold text-amber-900">
                        Advanced filters are Premium
                    </p>

                    <p className="mt-1 text-xs leading-5 text-amber-800">
                        Filter by experience, posting date, remote status, and match score.
                    </p>

                    <Link
                        to="/pricing"
                        className="mt-2 inline-block text-xs font-semibold text-blue-700 hover:underline"
                    >
                        Explore Premium
                    </Link>
                </div>
            )}

            <button
                type="button"
                onClick={onReset}
                className="btn btn-ghost btn-sm w-full border border-slate-200"
            >
                <FaTimes className="mr-1" /> Reset Filters
            </button>
        </div>
    );

    return (
        <>
            {/* Mobile filter button */}
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={isOpen}
                aria-controls="job-filter-drawer"
                className="btn btn-outline btn-neutral btn-sm mb-3 w-full justify-center lg:hidden"
            >
                <FaFilter className="mr-1" /> Filters
            </button>

            {/* Desktop sidebar */}
            <div className="sticky top-20 hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:block">
                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                        Filters
                    </h3>
                    <span className="text-xs text-slate-500">
                        Refine results
                    </span>
                </div>

                {content}
            </div>

            {/* Mobile drawer */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm lg:hidden"
                    onClick={onToggle}
                >
                    <div
                        id="job-filter-drawer"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="job-filter-title"
                        className="h-full w-[min(88vw,360px)] overflow-y-auto border-r border-slate-200 bg-white p-5 shadow-xl"
                        onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}
                    >
                        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
                            <div>
                                <h3
                                    id="job-filter-title"
                                    className="font-semibold text-slate-950"
                                >
                                    Filter jobs
                                </h3>

                                <p className="mt-1 text-xs text-slate-500">
                                    Narrow down your search
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={onToggle}
                                aria-label="Close filters"
                                className="btn btn-ghost btn-sm"
                            >
                                <FaTimes aria-hidden="true" />
                            </button>
                        </div>

                        {content}
                    </div>
                </div>
            )}
        </>
    );
};

export default JobFilters;