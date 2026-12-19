import Resume from '../models/Resume.js';
import { analyzeResume as analyzeResumeContent } from '../utils/atsAnalyzer.js';
import { DEFAULT_RESUME_TEMPLATE, RESUME_TEMPLATE_IDS } from '../config/resumeTemplates.js';
import { generateAdvancedResumeSuggestionsWithGemini } from '../utils/geminiHelper.js';
import { resolveSubscription } from '../config/subscription.js';
import { getResumeFamilyId, getResumeIdsToRetain } from '../utils/resumeHistory.js';
import { extractResumeText, ResumeDocumentError } from '../utils/resumeDocumentParser.js';

const retainResumeVersions = async (userId, limit, activeResumeId) => {
    if (limit === null) return;

    const resumes = await Resume.find({ user: userId })
        .sort({ createdAt: -1, _id: -1 })
        .select('_id')
        .lean();
    const keepIds = getResumeIdsToRetain(resumes, activeResumeId, limit);
    const staleIds = resumes
        .map((resume) => resume._id)
        .filter((id) => !keepIds.has(id.toString()));

    if (staleIds.length > 0) {
        await Resume.deleteMany({
            user: userId,
            _id: { $in: staleIds },
            isActive: false,
        });
    }
};

export const createResume = async (req, res) => {
    try {
        const { title, content, template = DEFAULT_RESUME_TEMPLATE } = req.body;

        if (!content) {
            return res.status(400).json({
                success: false,
                message: 'Please add resume content',
            });
        }

        if (!RESUME_TEMPLATE_IDS.includes(template)) {
            return res.status(400).json({
                success: false,
                message: 'Please select a valid resume template',
            });
        }

        const resume = await Resume.create({
            user: req.user._id,
            title: title || 'Resume v1',
            content,
            template,
            version: 1,
        });

        await Resume.updateMany(
            { user: req.user._id, _id: { $ne: resume._id } },
            { $set: { isActive: false } }
        );
        await retainResumeVersions(
            req.user._id,
            resolveSubscription(req.user).entitlements.resumeVersionLimit,
            resume._id
        );

        res.status(201).json({
            success: true,
            data: resume,
        });
    } catch (error) {
        console.error('analyzeResume controller error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Server Error',
            error: error.stack || error.message,
        });
    }
};

export const analyzeResume = async (req, res) => {
    try {
        const { id } = req.params;
        const resume = await Resume.findOne({ _id: id, user: req.user._id });

        if (!resume) {
            return res.status(404).json({
                success: false,
                message: 'Resume not found',
            });
        }

        // Analyze with the built-in deterministic ATS scoring algorithm.
        const analysis = analyzeResumeContent(resume.content);

        // Update resume with analysis
        resume.atsScore = analysis.score;
        resume.atsReport = analysis.report;
        await resume.save();

        res.status(200).json({
            success: true,
            data: {
                score: resume.atsScore,
                report: resume.atsReport,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const analyzeUploadedResume = async (req, res) => {
    try {
        const content = await extractResumeText(req.file);
        const analysis = analyzeResumeContent(content);

        res.status(200).json({
            success: true,
            data: {
                filename: req.file.originalname,
                score: analysis.score,
                report: analysis.report,
            },
        });
    } catch (error) {
        if (error instanceof ResumeDocumentError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                code: error.code,
            });
        }

        console.error('Uploaded resume analysis error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to analyze the uploaded resume.',
        });
    }
};

export const getAdvancedSuggestions = async (req, res) => {
    try {
        const resume = await Resume.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!resume) {
            return res.status(404).json({
                success: false,
                message: 'Resume not found',
            });
        }

        const analysis = analyzeResumeContent(resume.content);
        const suggestions = await generateAdvancedResumeSuggestionsWithGemini(
            resume.content,
            analysis.report
        );

        res.status(200).json({
            success: true,
            data: {
                resumeId: resume._id,
                atsScore: analysis.score,
                suggestions,
            },
        });
    } catch (error) {
        console.error('Advanced Resume Suggestions Error:', error);
        res.status(error.status || 500).json({
            success: false,
            message: 'Failed to generate advanced resume suggestions',
            error: error.message,
        });
    }
};

export const getResumes = async (req, res) => {
    try {
        const limit = resolveSubscription(req.user).entitlements.resumeVersionLimit;
        let resumesQuery = Resume.find({ user: req.user._id })
            .sort({ createdAt: -1, _id: -1 });
        if (limit !== null) resumesQuery = resumesQuery.limit(limit);
        const resumes = await resumesQuery;

        res.status(200).json({
            success: true,
            data: resumes,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const restoreResume = async (req, res) => {
    try {
        const source = await Resume.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!source) {
            return res.status(404).json({
                success: false,
                message: 'Resume not found',
            });
        }

        const resumeFamilyId = getResumeFamilyId(source);
        const latestResume = await Resume.findOne({
            user: req.user._id,
            resumeFamilyId,
        })
            .sort({ version: -1 });
        const restored = await Resume.create({
            user: req.user._id,
            resumeFamilyId,
            title: source.title,
            content: source.content,
            template: source.template,
            version: latestResume ? latestResume.version + 1 : 1,
            atsScore: source.atsScore,
            atsReport: source.atsReport,
        });

        await Resume.updateMany(
            { user: req.user._id, _id: { $ne: restored._id } },
            { $set: { isActive: false } }
        );
        await retainResumeVersions(
            req.user._id,
            resolveSubscription(req.user).entitlements.resumeVersionLimit,
            restored._id
        );

        res.status(201).json({
            success: true,
            data: restored,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to restore resume version',
            error: error.message,
        });
    }
};

export const getResumeById = async (req, res) => {
    try {
        const resume = await Resume.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!resume) {
            return res.status(404).json({
                success: false,
                message: 'Resume not found',
            });
        }

        res.status(200).json({
            success: true,
            data: resume,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const updateResume = async (req, res) => {
    try {
        const { title, content, template } = req.body;
        if (template !== undefined && !RESUME_TEMPLATE_IDS.includes(template)) {
            return res.status(400).json({
                success: false,
                message: 'Please select a valid resume template',
            });
        }

        let resume = await Resume.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!resume) {
            return res.status(404).json({
                success: false,
                message: 'Resume not found',
            });
        }

        const nextTemplate = template ?? resume.template ?? DEFAULT_RESUME_TEMPLATE;
        const contentChanged = content && content !== resume.content;
        const templateChanged = template !== undefined && nextTemplate !== resume.template;

        if (contentChanged || templateChanged) {
            const resumeFamilyId = getResumeFamilyId(resume);
            const latestResume = await Resume.findOne({
                user: req.user._id,
                resumeFamilyId,
            })
                .sort({ version: -1 });
            const nextVersion = latestResume ? latestResume.version + 1 : 1;
            const newResume = await Resume.create({
                user: req.user._id,
                resumeFamilyId,
                title: title || `Resume v${nextVersion}`,
                content: content || resume.content,
                template: nextTemplate,
                version: nextVersion,
            });

            await Resume.updateMany(
                { user: req.user._id, _id: { $ne: newResume._id } },
                { $set: { isActive: false } }
            );
            await retainResumeVersions(
                req.user._id,
                resolveSubscription(req.user).entitlements.resumeVersionLimit,
                newResume._id
            );

            resume = newResume;
        } else if (title) {
            resume.title = title;
            await resume.save();
        }

        res.status(200).json({
            success: true,
            data: resume,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const deleteResume = async (req, res) => {
    try {
        const resume = await Resume.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!resume) {
            return res.status(404).json({
                success: false,
                message: 'Resume not found',
            });
        }

        if (resume.isActive) {
            const fallbackResume = await Resume.findOne({ user: req.user._id })
                .sort({ version: -1, createdAt: -1 });
            if (fallbackResume) {
                fallbackResume.isActive = true;
                await fallbackResume.save();
            }
        }

        res.status(200).json({
            success: true,
            message: 'Resume deleted successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};