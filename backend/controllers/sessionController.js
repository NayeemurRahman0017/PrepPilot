import Session from '../models/Session.js';
import Question from '../models/Question.js';
import Resume from '../models/Resume.js';
import mongoose from 'mongoose';
import { generateQuestionsFromResumeWithGemini } from '../utils/geminiHelper.js';
import { resolveSubscription } from '../config/subscription.js';
import { releaseGeneratedQuestions, reserveGeneratedQuestions } from '../utils/questionUsage.js';
import { getResumeFamilyId } from '../utils/resumeHistory.js';

export const createSession = async (req, res) => {
    try {
        const { title, jobRole, jobDescription, company, experience, resumeId } = req.body;

        if (!jobRole || !jobDescription) {
            return res.status(400).json({
                success: false,
                message: 'Please provide job role and description',
            });
        }

        let resume;
        if (resumeId) {
            if (!mongoose.Types.ObjectId.isValid(resumeId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Please provide a valid resume ID',
                });
            }

            resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
            if (!resume) {
                return res.status(404).json({
                    success: false,
                    message: 'Resume not found',
                });
            }
        }

        const session = await Session.create({
            user: req.user._id,
            resume: resume?._id,
            title: title || `${jobRole} Interview Prep`,
            jobRole,
            jobDescription,
            company,
            experience,
        });

        res.status(201).json({
            success: true,
            data: session,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const getSessions = async (req, res) => {
    try {
        const sessions = await Session.find({ user: req.user._id })
            .populate('questions')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            data: sessions,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const getSessionById = async (req, res) => {
    try {
        const session = await Session.findOne({
            _id: req.params.id,
            user: req.user._id,
        }).populate('questions');

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found',
            });
        }

        res.status(200).json({
            success: true,
            data: session,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const updateSession = async (req, res) => {
    try {
        const allowedUpdates = {};
        for (const field of ['title', 'jobRole', 'jobDescription', 'company', 'experience', 'status']) {
            if (req.body[field] !== undefined) {
                allowedUpdates[field] = req.body[field];
            }
        }

        const session = await Session.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            { $set: allowedUpdates },
            { new: true, runValidators: true }
        ).populate('questions');

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found',
            });
        }

        res.status(200).json({
            success: true,
            data: session,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const deleteSession = async (req, res) => {
    try {
        const session = await Session.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found',
            });
        }

        // Delete associated questions
        await Question.deleteMany({ session: session._id });

        res.status(200).json({
            success: true,
            message: 'Session deleted successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const generateSessionQuestions = async (req, res) => {
    try {
        const session = await Session.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found',
            });
        }

        const entitlements = resolveSubscription(req.user).entitlements;
        if (!entitlements.customInterviewQuestions) {
            return res.status(403).json({
                success: false,
                code: 'FEATURE_NOT_AVAILABLE',
                message: 'Loading more interview questions is a Premium feature. Upgrade to Premium to generate more.',
                requiredPlan: 'premium',
            });
        }

        if (!session.resume) {
            return res.status(400).json({
                success: false,
                message: 'Select a resume for this session before generating questions',
            });
        }

        const resume = await Resume.findOne({
            _id: session.resume,
            user: req.user._id,
        });
        if (!resume) {
            return res.status(404).json({
                success: false,
                message: 'Resume not found',
            });
        }

        const limit = entitlements.interviewQuestionsPerResume;
        const reservation = await reserveGeneratedQuestions({
            userId: req.user._id,
            resumeId: getResumeFamilyId(resume),
            requested: 5,
            limit,
        });

        if (!reservation.allowed) {
            return res.status(403).json({
                success: false,
                code: 'QUESTION_LIMIT_REACHED',
                message: `You have used all ${limit} generated interview questions for this resume`,
                limit,
                used: reservation.used,
                remaining: reservation.remaining,
                requiredPlan: 'premium',
            });
        }

        let generatedQuestions;
        try {
            generatedQuestions = await generateQuestionsFromResumeWithGemini(
                { content: resume.content, title: resume.title },
                session.jobRole,
                session.jobDescription,
                reservation.reserved
            );
        } catch (error) {
            await releaseGeneratedQuestions({
                userId: req.user._id,
                resumeId: getResumeFamilyId(resume),
                count: reservation.reserved,
            });
            throw error;
        }

        const questions = Array.isArray(generatedQuestions)
            ? generatedQuestions.slice(0, reservation.reserved)
            : [];
        if (questions.length < reservation.reserved) {
            await releaseGeneratedQuestions({
                userId: req.user._id,
                resumeId: getResumeFamilyId(resume),
                count: reservation.reserved - questions.length,
            });
        }

        // Create question documents
        const questionDocs = questions.map((q) => new Question({
            session: session._id,
            questionText: q.questionText,
            answer: q.answer || '',
            questionType: q.questionType || 'technical',
            difficulty: q.difficulty || 'medium',
            conceptExplanation: q.conceptExplanation || '',
        }));

        try {
            await Question.insertMany(questionDocs);

            // Update session with questions
            session.questions.push(...questionDocs.map((q) => q._id));
            session.status = 'in-progress';
            await session.save();
        } catch (error) {
            await Question.deleteMany({ _id: { $in: questionDocs.map((q) => q._id) } });
            await releaseGeneratedQuestions({
                userId: req.user._id,
                resumeId: getResumeFamilyId(resume),
                count: questions.length,
            });
            throw error;
        }

        // Populate questions
        await session.populate('questions');

        res.status(200).json({
            success: true,
            data: session,
        });
    } catch (error) {
        res.status(error.status || 500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};