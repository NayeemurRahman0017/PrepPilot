import Application from '../../models/Application.js';
import Resume from '../../models/Resume.js';
import InternalJob from '../../models/InternalJob.js';
import {
    assessCandidateMatch,
    getCandidateProfileSnapshot,
    hashCandidateEvidence,
} from '../../utils/candidateMatching.js';

const processInternalApplication = async (app, resumeId, profileSnapshot) => {
    const platformPrefix = 'platform_';
    const rawJobId = app.jobId?.startsWith(platformPrefix)
        ? app.jobId.slice(platformPrefix.length)
        : app.jobId;

    if (!rawJobId) return app;

    const job = await InternalJob.findById(rawJobId);
    if (!job) return app;

    app.status = 'processing';
    app.statusHistory.push({
        status: 'processing',
        note: 'AI candidate screening started',
        changedAt: new Date(),
    });

    const resume = resumeId
        ? await Resume.findOne({ _id: resumeId, user: app.user })
        : null;
    const resumeContent = resume?.content || '';
    try {
        const match = await assessCandidateMatch({
            resumeContent,
            profile: profileSnapshot,
            job: {
                title: job.title,
                company: job.company,
                description: job.description,
                requirements: job.requirements,
                minimumCandidateMatch: job.minimumCandidateMatch,
            },
        });

        const threshold = Number.isInteger(job.minimumCandidateMatch)
            ? job.minimumCandidateMatch
            : 60;
        const decision = match.overallMatchPercentage >= threshold
            ? 'selected'
            : 'rejected';
        const assessedAt = new Date();

        app.status = decision;
        app.matchScore = match.overallMatchPercentage;
        app.screening = {
            overallMatchPercentage: match.overallMatchPercentage,
            breakdown: match.breakdown,
            explanation: match.explanation,
            strengths: match.strengths,
            missingOrWeakRequirements: match.missingOrWeakRequirements,
            thresholdUsed: threshold,
            decision,
            assessedAt,
            processed: true,
            resumeSnapshot: {
                resumeId: resume?._id,
                version: resume?.version,
                contentHash: hashCandidateEvidence(resumeContent),
                content: resumeContent,
            },
            profileSnapshot,
            scoringVersion: 'v1',
        };
        app.statusHistory.push({
            status: decision,
            note: `AI screening completed at ${match.overallMatchPercentage}%`,
            changedAt: assessedAt,
        });
    } catch (error) {
        app.status = 'under-review';
        app.statusHistory.push({
            status: 'under-review',
            note: `AI screening unavailable: ${error.message}`,
            changedAt: new Date(),
        });
        app.screening = {
            thresholdUsed: Number.isInteger(job.minimumCandidateMatch)
                ? job.minimumCandidateMatch
                : 60,
            processed: false,
            profileSnapshot,
            resumeSnapshot: {
                resumeId: resume?._id,
                version: resume?.version,
                contentHash: hashCandidateEvidence(resumeContent),
                content: resumeContent,
            },
            scoringVersion: 'v1',
        };
    }

    await app.save();
    return app;
};

export const createApplication = async (req, res) => {
    try {
        const {
            jobId, jobTitle, company, location, applicationType,
            externalUrl, resumeId, coverLetter, matchScore,
        } = req.body;

        if (!jobTitle || !company || !applicationType) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        if (!['external', 'internal'].includes(applicationType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid application type'
            });
        }

        if (resumeId) {
            const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
            if (!resume) {
                return res.status(404).json({
                    success: false,
                    message: 'Resume not found'
                });
            }
        }

        if (jobId) {
            const existingApplication = await Application.findOne({
                user: req.user._id,
                jobId,
            });
            if (existingApplication) {
                return res.status(409).json({
                    success: false,
                    message: 'You have already applied to this job'
                });
            }
        }

        // Seed the initial status so status history reflects the first application event.
        const app = await Application.create({
            user: req.user._id,
            jobId,
            jobTitle,
            company,
            location,
            applicationType,
            externalUrl,
            resumeId,
            coverLetter,
            matchScore,
            status: 'applied',
            statusHistory: [{
                status: 'applied',
                note: 'Application created'
            }],
        });

        if (applicationType === 'internal' && jobId) {
            const platformPrefix = 'platform_';
            const rawJobId = jobId.startsWith(platformPrefix)
                ? jobId.slice(platformPrefix.length)
                : jobId;
            await InternalJob.findByIdAndUpdate(
                rawJobId,
                { $addToSet: { applications: app._id } }
            );
        }

        if (applicationType === 'internal' && jobId) {
            const profileSnapshot = getCandidateProfileSnapshot(req.user);
            await processInternalApplication(app, resumeId, profileSnapshot);
        }

        res.status(201).json({
            success: true,
            data: app
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getApplications = async (req, res) => {
    try {
        const apps = await Application.find({ user: req.user._id })
            .populate('resumeId', 'title')
            .sort({ appliedAt: -1 });
        res.status(200).json({
            success: true,
            data: apps
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const updateApplicationStatus = async (req, res) => {
    try {
        const { status, note } = req.body;
        const allowedCandidateStatuses = ['withdrawn'];
        if (!allowedCandidateStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Candidates can only withdraw applications'
            });
        }

        const app = await Application.findOne({ _id: req.params.id, user: req.user._id });

        if (!app) return res.status(404).json({
            success: false,
            message: 'Application not found'
        });

        if (['withdrawn', 'hired'].includes(app.status)) {
            return res.status(409).json({
                success: false,
                message: 'This application cannot be updated'
            });
        }

        // Track each status change in the audit history for later reporting.
        app.status = status;
        app.statusHistory.push({
            status,
            note: note || 'Candidate withdrew the application',
            changedAt: new Date(),
        });
        await app.save();

        res.status(200).json({
            success: true,
            data: app
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const deleteApplication = async (req, res) => {
    try {
        const app = await Application.findOne({ _id: req.params.id, user: req.user._id });
        if (!app) {
            return res.status(404).json({
                success: false,
                message: 'Application not found'
            });
        }
        if (['withdrawn', 'hired'].includes(app.status)) {
            return res.status(409).json({
                success: false,
                message: 'This application cannot be withdrawn again'
            });
        }

        app.status = 'withdrawn';
        app.statusHistory.push({
            status: 'withdrawn',
            note: 'Candidate withdrew the application',
            changedAt: new Date(),
        });
        await app.save();

        res.status(200).json({
            success: true,
            message: 'Application withdrawn',
            data: app,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};