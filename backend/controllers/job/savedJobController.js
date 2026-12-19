import SavedJob from '../../models/SavedJob.js';
import { resolveSubscription } from '../../config/subscription.js';
import { hasReachedSavedJobLimit } from '../../utils/savedJobAccess.js';

export const saveJob = async (req, res) => {
    try {
        const { jobId, jobData, matchResult, resumeId } = req.body;

        if (!jobId || !jobData) {
            return res.status(400).json({
                success: false,
                message: 'Job data required'
            });
        }

        // Prevent duplicate saves for the same user and job.
        const existing = await SavedJob.findOne({ user: req.user._id, jobId });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: 'Job already saved'
            });
        }

        const access = resolveSubscription(req.user);
        const savedJobCount = await SavedJob.countDocuments({ user: req.user._id });
        if (hasReachedSavedJobLimit(req.user, savedJobCount)) {
            return res.status(403).json({
                success: false,
                code: 'SAVED_JOB_LIMIT_REACHED',
                message: `Free accounts can save up to ${access.entitlements.savedJobLimit} jobs. Upgrade to Premium for unlimited saved jobs.`,
                limit: access.entitlements.savedJobLimit,
                plan: access.plan,
                requiredPlan: 'premium',
            });
        }

        const saved = await SavedJob.create({
            user: req.user._id,
            jobId,
            jobData,
            matchResult,
            resumeId,
        });

        res.status(201).json({
            success: true,
            data: saved
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getSavedJobs = async (req, res) => {
    try {
        const jobs = await SavedJob.find({ user: req.user._id }).sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            data: jobs
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const removeSavedJob = async (req, res) => {
    try {
        await SavedJob.findOneAndDelete({ _id: req.params.id, user: req.user._id });
        res.status(200).json({
            success: true,
            message: 'Removed'
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};