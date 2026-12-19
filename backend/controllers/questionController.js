import Question from '../models/Question.js';
import Session from '../models/Session.js';
import { explainConceptWithGemini } from '../utils/geminiHelper.js';

export const addQuestion = async (req, res) => {
    try {
        const { questionText, answer, questionType, difficulty } = req.body;
        const sessionId = req.params.sessionId;

        const session = await Session.findOne({
            _id: sessionId,
            user: req.user._id,
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found',
            });
        }

        const question = await Question.create({
            session: sessionId,
            questionText,
            answer: answer || '',
            questionType: questionType || 'technical',
            difficulty: difficulty || 'medium',
        });

        session.questions.push(question._id);
        await session.save();

        res.status(201).json({
            success: true,
            data: question,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const getQuestions = async (req, res) => {
    try {
        const session = await Session.findOne({
            _id: req.params.sessionId,
            user: req.user._id,
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found',
            });
        }

        const questions = await Question.find({
            session: session._id,
        }).sort({ isPinned: -1, createdAt: 1 });

        res.status(200).json({
            success: true,
            data: questions,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const updateQuestion = async (req, res) => {
    try {
        const { isPinned } = req.body;
        const question = await Question.findOne({
            _id: req.params.id,
        });

        if (!question) {
            return res.status(404).json({
                success: false,
                message: 'Question not found',
            });
        }

        // Verify session belongs to user
        const session = await Session.findOne({
            _id: question.session,
            user: req.user._id,
        });

        if (!session) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this question',
            });
        }

        if (isPinned !== undefined) {
            // If pinning this question, unpin others
            if (isPinned) {
                await Question.updateMany(
                    { session: question.session },
                    { isPinned: false }
                );
            }
            question.isPinned = isPinned;
        }

        await question.save();

        res.status(200).json({
            success: true,
            data: question,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const deleteQuestion = async (req, res) => {
    try {
        const question = await Question.findById(req.params.id);

        if (!question) {
            return res.status(404).json({
                success: false,
                message: 'Question not found',
            });
        }

        // Verify session belongs to user
        const session = await Session.findOne({
            _id: question.session,
            user: req.user._id,
        });

        if (!session) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this question',
            });
        }

        // Remove question from session
        session.questions = session.questions.filter(
            (q) => q.toString() !== question._id.toString()
        );
        await session.save();

        await question.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Question deleted successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const getQuestionById = async (req, res) => {
    try {
        const question = await Question.findById(req.params.id);

        if (!question) {
            return res.status(404).json({
                success: false,
                message: 'Question not found',
            });
        }

        // Verify session belongs to user
        const session = await Session.findOne({
            _id: question.session,
            user: req.user._id,
        });

        if (!session) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view this question',
            });
        }

        res.status(200).json({
            success: true,
            data: question,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

export const explainConcept = async (req, res) => {
    try {
        const { concept } = req.body;

        if (typeof concept !== 'string' || !concept.trim() || concept.length > 2000) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a concept of up to 2000 characters',
            });
        }

        // Generate concept explanation using AI
        const explanation = await explainConceptWithGemini(concept);

        res.status(200).json({
            success: true,
            data: {
                concept,
                explanation,
            },
        });
    } catch (error) {
        res.status(error.status || 500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};