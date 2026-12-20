import { searchJobs, getJobDetails } from '../../utils/job/jsearchService.js';
import { matchResumeToJob, getMatchCategory } from '../../utils/job/jobMatchHelper.js';
import Resume from '../../models/Resume.js';
import SavedJob from '../../models/SavedJob.js';
import InternalJob from '../../models/InternalJob.js';
import Application from '../../models/Application.js';
import User from '../../models/User.js';
import mongoose from 'mongoose';

const employmentTypes = ['FULLTIME', 'PARTTIME', 'CONTRACTOR', 'INTERN'];
const experienceLevels = ['ENTRY_LEVEL', 'MID_LEVEL', 'SENIOR_LEVEL', 'LEAD'];
const platformJobPrefix = 'platform_';

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getActiveJobPosterIds = async () => {
    const now = new Date();
    return User.find({
        role: { $in: ['jobposter', 'superadmin'] },
        status: 'active',
        $or: [
            { suspendedUntil: { $exists: false } },
            { suspendedUntil: null },
            { suspendedUntil: { $lte: now } },
        ],
    }).distinct('_id');
};

const isActiveJobPoster = (employer) =>
    employer &&
    ['jobposter', 'superadmin'].includes(employer.role) &&
    employer.status === 'active' &&
    (!employer.suspendedUntil || employer.suspendedUntil <= new Date());

const toPlatformJob = (job) => {
    const data = typeof job.toObject === 'function' ? job.toObject() : job;
    return {
        ...data,
        job_id: `${platformJobPrefix}${data._id}`,
        job_source: 'platform',
        job_publisher: 'PrepPilot',
        job_title: data.title,
        employer_name: data.company,
        job_city: data.location || '',
        job_employment_type: data.employmentType,
        job_experience_level: data.experienceLevel || '',
        job_description: data.description,
        job_required_skills: data.requirements || [],
        job_min_salary: data.salaryMin,
        job_max_salary: data.salaryMax,
        job_salary_currency: data.currency,
        job_is_remote: Boolean(data.isRemote),
        job_posted_at_datetime_utc: data.createdAt,
        job_apply_link: '',
    };
};

const getPublishedPlatformJob = async (jobId) => {
    const id = jobId.startsWith(platformJobPrefix)
        ? jobId.slice(platformJobPrefix.length)
        : jobId;

    if (!mongoose.Types.ObjectId.isValid(id)) return null;

    const now = new Date();
    const job = await InternalJob.findOne({
        _id: id,
        $or: [
            { status: 'published' },
            { status: { $exists: false } },
        ],
        isActive: true,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    }).populate('employer', 'role status suspendedUntil');

    if (!job || !isActiveJobPoster(job.employer)) return null;
    return toPlatformJob(job);
};

export const createInternalJob = async (req, res) => {
    try {
        const {
            title,
            company,
            location,
            employmentType,
            experienceLevel,
            description,
            requirements,
            minimumCandidateMatch,
            salaryMin,
            salaryMax,
            currency,
            isRemote,
            status,
            expiresAt,
        } = req.body;

        if (!title?.trim() || !company?.trim() || !description?.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Title, company, and description are required',
            });
        }

        if (employmentType && !employmentTypes.includes(employmentType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid employment type',
            });
        }
        if (experienceLevel && !experienceLevels.includes(experienceLevel)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid experience level',
            });
        }
        if (status && !['draft', 'published', 'closed'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid job status',
            });
        }

        const parsedMinimumCandidateMatch =
            minimumCandidateMatch === '' || minimumCandidateMatch == null
                ? 60
                : Number(minimumCandidateMatch);

        if (
            !Number.isInteger(parsedMinimumCandidateMatch) ||
            parsedMinimumCandidateMatch < 0 ||
            parsedMinimumCandidateMatch > 100
        ) {
            return res.status(400).json({
                success: false,
                message: 'Minimum candidate match must be an integer between 0 and 100',
            });
        }

        if (expiresAt) {
            const parsedExpiresAt = new Date(expiresAt);
            if (Number.isNaN(parsedExpiresAt.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid expiry date',
                });
            }
        }

        const parsedSalaryMin = salaryMin === '' || salaryMin == null ? undefined : Number(salaryMin);
        const parsedSalaryMax = salaryMax === '' || salaryMax == null ? undefined : Number(salaryMax);

        if (
            (parsedSalaryMin !== undefined && Number.isNaN(parsedSalaryMin)) ||
            (parsedSalaryMax !== undefined && Number.isNaN(parsedSalaryMax))
        ) {
            return res.status(400).json({
                success: false,
                message: 'Salary values must be numbers',
            });
        }

        if (
            parsedSalaryMin !== undefined &&
            parsedSalaryMax !== undefined &&
            parsedSalaryMin > parsedSalaryMax
        ) {
            return res.status(400).json({
                success: false,
                message: 'Minimum salary cannot be greater than maximum salary',
            });
        }

        const job = await InternalJob.create({
            employer: req.user._id,
            title: title.trim(),
            company: company.trim(),
            location: location?.trim() || undefined,
            employmentType: employmentType || 'FULLTIME',
            description: description.trim(),
            requirements: Array.isArray(requirements)
                ? requirements.map((item) => String(item).trim()).filter(Boolean)
                : [],
            minimumCandidateMatch: parsedMinimumCandidateMatch,
            salaryMin: parsedSalaryMin,
            salaryMax: parsedSalaryMax,
            currency: currency?.trim() || undefined,
            isRemote: Boolean(isRemote),
            experienceLevel: experienceLevel || undefined,
            status: status || 'published',
            expiresAt: expiresAt ? new Date(expiresAt) : undefined,
        });

        res.status(201).json({
            success: true,
            message: 'Job posted successfully',
            data: job,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const getEmployerJobs = async (req, res) => {
    try {
        const jobs = await InternalJob.find({ employer: req.user._id })
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, data: jobs });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const updateEmployerJob = async (req, res) => {
    try {
        const job = req.user.role === 'superadmin'
            ? await InternalJob.findById(req.params.jobId)
            : await InternalJob.findOne({
                _id: req.params.jobId,
                employer: req.user._id,
            });

        if (!job) {
            return res.status(404).json({
                success: false,
                message: 'Job not found',
            });
        }

        if (req.body.minimumCandidateMatch !== undefined) {
            const minimumCandidateMatch = Number(req.body.minimumCandidateMatch);
            if (
                !Number.isInteger(minimumCandidateMatch) ||
                minimumCandidateMatch < 0 ||
                minimumCandidateMatch > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Minimum candidate match must be an integer between 0 and 100',
                });
            }
            req.body.minimumCandidateMatch = minimumCandidateMatch;
        }

        const allowedFields = [
            'title',
            'company',
            'location',
            'employmentType',
            'experienceLevel',
            'description',
            'requirements',
            'minimumCandidateMatch',
            'salaryMin',
            'salaryMax',
            'currency',
            'isRemote',
            'isActive',
            'status',
            'expiresAt',
            'experienceLevel',
        ];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                if (field === 'requirements' && !Array.isArray(req.body[field])) continue;
                job[field] = req.body[field];
            }
        }

        await job.save();
        res.status(200).json({
            success: true,
            message: 'Job updated successfully',
            data: job,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteEmployerJob = async (req, res) => {
    try {
        const job = req.user.role === 'superadmin'
            ? await InternalJob.findByIdAndDelete(req.params.jobId)
            : await InternalJob.findOneAndDelete({
                _id: req.params.jobId,
                employer: req.user._id,
            });

        if (!job) {
            return res.status(404).json({
                success: false,
                message: 'Job not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'Job deleted successfully',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const getEmployerJobApplicants = async (req, res) => {
    try {
        const job = req.user.role === 'superadmin'
            ? await InternalJob.findById(req.params.jobId)
            : await InternalJob.findOne({
                _id: req.params.jobId,
                employer: req.user._id,
            });

        if (!job) {
            return res.status(404).json({
                success: false,
                message: 'Job not found',
            });
        }

        const filter = req.query.status === 'all'
            ? {}
            : req.query.status
                ? { status: req.query.status }
                : {};

        const applications = await Application.find({
            jobId: { $in: [job._id.toString(), `platform_${job._id.toString()}`] },
            ...filter,
        })
            .populate('user', 'name email profileImage jobTitle skills location')
            .populate('resumeId', 'title version fileUrl content')
            .sort({ appliedAt: -1 });

        const counts = {
            total: applications.length,
            selected: applications.filter((application) =>
                ['selected', 'interview-scheduled', 'interview-completed', 'hired'].includes(application.status)
            ).length,
            rejected: applications.filter((application) => application.status === 'rejected').length,
            processing: applications.filter((application) =>
                ['applied', 'under-review', 'processing'].includes(application.status)
            ).length,
        };

        res.status(200).json({
            success: true,
            data: applications,
            counts,
            minimumCandidateMatch: job.minimumCandidateMatch ?? 60,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getPlatformJobs = async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
        const minMatch = req.query.minMatch === undefined ? 0 : Number(req.query.minMatch);
        if (!Number.isInteger(minMatch) || minMatch < 0 || minMatch > 100) {
            return res.status(400).json({ success: false, message: 'Minimum match score must be between 0 and 100' });
        }
        if (minMatch > 0 && !req.query.resumeId) {
            return res.status(400).json({ success: false, message: 'Select a resume to filter by match score' });
        }
        const skip = (page - 1) * limit;
        const now = new Date();
        const query = {
            isActive: true,
            $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
            $and: [
                {
                    $or: [
                        { status: 'published' },
                        { status: { $exists: false } },
                    ],
                },
            ],
        };

        const posterIds = await getActiveJobPosterIds();
        if (posterIds.length === 0) {
            return res.status(200).json({
                success: true,
                data: { jobs: [], total: 0, page, limit, hasMore: false, source: 'platform' },
            });
        }
        query.employer = { $in: posterIds };

        let resume;
        if (req.query.resumeId) {
            resume = await Resume.findOne({ _id: req.query.resumeId, user: req.user._id });
            if (!resume) {
                return res.status(404).json({
                    success: false,
                    message: 'Resume not found',
                });
            }
        }

        const keyword = typeof req.query.query === 'string' ? req.query.query.trim().slice(0, 100) : '';
        const title = typeof req.query.title === 'string' ? req.query.title.trim().slice(0, 100) : '';
        const company = typeof req.query.company === 'string' ? req.query.company.trim().slice(0, 100) : '';
        const location = typeof req.query.location === 'string' ? req.query.location.trim().slice(0, 100) : '';

        if (keyword) query.$text = { $search: keyword };
        if (title) query.title = { $regex: escapeRegExp(title), $options: 'i' };
        if (company) query.company = { $regex: escapeRegExp(company), $options: 'i' };
        if (location) query.location = { $regex: escapeRegExp(location), $options: 'i' };

        if (req.query.employmentType) {
            if (!employmentTypes.includes(req.query.employmentType)) {
                return res.status(400).json({ success: false, message: 'Invalid employment type' });
            }
            query.employmentType = req.query.employmentType;
        }

        if (req.query.experienceLevel) {
            if (!experienceLevels.includes(req.query.experienceLevel)) {
                return res.status(400).json({ success: false, message: 'Invalid experience level' });
            }
            query.experienceLevel = req.query.experienceLevel;
        }

        if (req.query.remoteJobsOnly === 'true') query.isRemote = true;

        const salaryMin = req.query.salaryMin === undefined ? undefined : Number(req.query.salaryMin);
        const salaryMax = req.query.salaryMax === undefined ? undefined : Number(req.query.salaryMax);
        if (salaryMin !== undefined && (!Number.isFinite(salaryMin) || salaryMin < 0)) {
            return res.status(400).json({ success: false, message: 'Invalid minimum salary' });
        }
        if (salaryMax !== undefined && (!Number.isFinite(salaryMax) || salaryMax < 0)) {
            return res.status(400).json({ success: false, message: 'Invalid maximum salary' });
        }
        if (salaryMin !== undefined || salaryMax !== undefined) {
            query.salaryMax = { $gte: salaryMin || 0 };
            if (salaryMax !== undefined) query.salaryMin = { $lte: salaryMax };
        }

        const datePosted = req.query.datePosted;
        const dateRanges = {
            today: 1,
            '3days': 3,
            week: 7,
            month: 30,
        };
        if (dateRanges[datePosted]) {
            query.createdAt = { $gte: new Date(Date.now() - dateRanges[datePosted] * 24 * 60 * 60 * 1000) };
        }

        const sortBy = req.query.sortBy;
        const sort = sortBy === 'salary'
            ? { salaryMin: -1, createdAt: -1 }
            : sortBy === 'relevance' && keyword
                ? { score: { $meta: 'textScore' }, createdAt: -1 }
                : { createdAt: -1, _id: -1 };

        let jobsQuery = InternalJob.find(query);
        if (sort.score) jobsQuery = jobsQuery.select({ score: { $meta: 'textScore' } });

        const [jobs, total] = await Promise.all([
            jobsQuery.sort(sort).skip(skip).limit(limit).lean(),
            InternalJob.countDocuments(query),
        ]);
        let data = jobs.map(toPlatformJob);
        if (resume) {
            data = await Promise.all(data.map(async (job) => {
                try {
                    const match = await matchResumeToJob(resume.content, job, { skipAI: true });
                    return {
                        ...job,
                        matchScore: match.overallScore,
                        matchCategory: getMatchCategory(match.overallScore),
                        matchSummary: match.explanation,
                    };
                } catch (error) {
                    console.error('Platform job match error:', job.job_id, error.message);
                    return { ...job, matchScore: 0, matchCategory: getMatchCategory(0) };
                }
            }));
        }
        if (minMatch > 0) {
            data = data.filter((job) => (job.matchScore || 0) >= minMatch);
        }

        res.status(200).json({
            success: true,
            data: {
                jobs: data,
                total,
                page,
                limit,
                hasMore: skip + data.length < total,
                source: 'platform',
            },
        });
    } catch (error) {
        console.error('Platform Job Feed Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load platform jobs' });
    }
};

export const searchJobsController = async (req, res) => {
    try {
        const result = await searchJobs(req.query);
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};


export const getJobDetailsController = async (req, res) => {
    try {
        const job = req.params.jobId.startsWith(platformJobPrefix)
            ? await getPublishedPlatformJob(req.params.jobId)
            : await getJobDetails(req.params.jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }
        res.status(200).json({ success: true, data: job });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};


export const searchWithMatch = async (req, res) => {
    try {
        const { resumeId, minMatch: requestedMinMatch = 0, ...searchParams } = req.body;
        const minMatch = Number(requestedMinMatch);

        if (!resumeId) {
            return res.status(400).json({ success: false, message: 'Resume ID required' });
        }
        if (!Number.isInteger(minMatch) || minMatch < 0 || minMatch > 100) {
            return res.status(400).json({ success: false, message: 'Minimum match score must be between 0 and 100' });
        }

        const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
        if (!resume) {
            return res.status(404).json({ success: false, message: 'Resume not found' });
        }

        const searchResult = await searchJobs(searchParams);
        const jobs = searchResult.jobs || [];

        const includeAI = req.body.includeAI === true;
        const matchedJobs = await Promise.all(
            jobs.slice(0, 20).map(async (job) => {
                try {
                    const match = await matchResumeToJob(resume.content, job, {
                        skipAI: !includeAI,
                        strictAI: includeAI,
                    });
                    return {
                        ...job,
                        matchScore: match.overallScore,
                        matchCategory: getMatchCategory(match.overallScore),
                        matchSummary: match.explanation,
                    };
                } catch (err) {
                    if (includeAI) throw err;
                    console.error('Match error for job:', job.job_id, err.message);
                    return { ...job, matchScore: 0, matchCategory: getMatchCategory(0) };
                }
            })
        );

        // Rank the strongest matches first.
        matchedJobs.sort((a, b) => b.matchScore - a.matchScore);
        const filteredJobs = minMatch > 0
            ? matchedJobs.filter((job) => job.matchScore >= minMatch)
            : matchedJobs;

        res.status(200).json({
            success: true,
            data: {
                ...searchResult,
                jobs: filteredJobs,
            },
        });
    } catch (error) {
        console.error('Search With Match Error:', error);
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};


export const getMatchReport = async (req, res) => {
    try {
        const { resumeId } = req.body;
        const jobId = req.params.jobId;

        if (!resumeId) {
            return res.status(400).json({ success: false, message: 'Resume ID required' });
        }

        const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
        if (!resume) return res.status(404).json({ success: false, message: 'Resume not found' });

        const job = jobId.startsWith(platformJobPrefix)
            ? await getPublishedPlatformJob(jobId)
            : await getJobDetails(jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }
        const match = await matchResumeToJob(resume.content, job, { strictAI: true });

        res.status(200).json({
            success: true,
            data: {
                job,
                match,
                category: getMatchCategory(match.overallScore),
            },
        });
    } catch (error) {
        console.error('Match Report Error:', error);
        const isQuotaError = error.status === 429 || /quota|too many requests/i.test(error.message || '');
        const statusCode = isQuotaError ? 429 : error.status === 503 || error.status === 504 ? error.status : 500;
        const message = isQuotaError
            ? 'AI matching has reached its usage limit. Please try again later.'
            : statusCode === 504
                ? 'AI matching timed out. Please try again.'
                : statusCode === 503
                    ? 'AI matching is temporarily unavailable. Please try again shortly.'
                    : 'Failed to generate the AI match. Please try again.';
        res.status(statusCode).json({ success: false, message });
    }
};

export const matchJobDescription = async (req, res) => {
    try {
        const { resumeId, jobTitle, company, jobDescription } = req.body;

        if (typeof resumeId !== 'string' || !resumeId) {
            return res.status(400).json({ success: false, message: 'Resume ID required' });
        }
        if (typeof jobDescription !== 'string' || jobDescription.trim().length < 50 || jobDescription.length > 20000) {
            return res.status(400).json({
                success: false,
                message: 'Job description must contain between 50 and 20000 characters',
            });
        }
        if (jobTitle !== undefined && (typeof jobTitle !== 'string' || jobTitle.length > 120)) {
            return res.status(400).json({ success: false, message: 'Job title must be text of up to 120 characters' });
        }
        if (company !== undefined && (typeof company !== 'string' || company.length > 120)) {
            return res.status(400).json({ success: false, message: 'Company must be text of up to 120 characters' });
        }

        const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
        if (!resume) {
            return res.status(404).json({ success: false, message: 'Resume not found' });
        }

        const job = {
            job_title: jobTitle?.trim() || 'Target role',
            employer_name: company?.trim() || '',
            job_description: jobDescription.trim(),
            job_highlights: { Qualifications: [], Responsibilities: [] },
        };
        const match = await matchResumeToJob(resume.content, job, { strictAI: true });

        res.status(200).json({
            success: true,
            data: {
                resumeId: resume._id,
                job: {
                    title: job.job_title,
                    company: job.employer_name,
                },
                match,
                category: getMatchCategory(match.overallScore),
            },
        });
    } catch (error) {
        console.error('Job Description Match Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate the job description match',
            error: error.message,
        });
    }
};