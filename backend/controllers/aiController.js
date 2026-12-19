import Resume from '../models/Resume.js';
import Session from '../models/Session.js';
import Question from '../models/Question.js';
import {
  generateQuestionsAndAnswersWithGemini,
  explainConceptWithGemini,
  analyzeResumeWithGemini,
  rewriteResumeWithGemini,
  generateQuestionsFromResumeWithGemini,
} from '../utils/geminiHelper.js';
import { analyzeResume as analyzeResumeContent } from '../utils/atsAnalyzer.js';
import { resolveSubscription } from '../config/subscription.js';
import { releaseGeneratedQuestions, reserveGeneratedQuestions } from '../utils/questionUsage.js';
import { getResumeFamilyId } from '../utils/resumeHistory.js';

// ==================== CONTROLLER FUNCTIONS ====================

// 1. Generate Questions and Answers (NEW)
export const generateQA = async (req, res) => {
  try {
    const {
      role,
      experience,
      topicsToFocus,
      numberOfQuestions,
      jobDescription,
      skills,
      difficulty = 'beginner',
    } = req.body;

    if (typeof role !== 'string' || !role.trim() || role.length > 120) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a job role of up to 120 characters',
      });
    }

    if (experience !== undefined
      && !(['string', 'number'].includes(typeof experience)
        && String(experience).trim()
        && String(experience).length <= 80)) {
      return res.status(400).json({
        success: false,
        message: 'Experience must be text or a number of up to 80 characters',
      });
    }

    if (topicsToFocus !== undefined
      && (typeof topicsToFocus !== 'string' || topicsToFocus.length > 2000)) {
      return res.status(400).json({
        success: false,
        message: 'Focus topics must be text of up to 2000 characters',
      });
    }

    const count = numberOfQuestions === undefined ? 5 : Number(numberOfQuestions);
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      return res.status(400).json({
        success: false,
        message: 'Question count must be an integer between 1 and 20',
      });
    }

    if (!['beginner', 'intermediate', 'advanced'].includes(difficulty)) {
      return res.status(400).json({
        success: false,
        message: 'Difficulty must be beginner, intermediate, or advanced',
      });
    }

    if (jobDescription !== undefined && (typeof jobDescription !== 'string' || jobDescription.length > 10000)) {
      return res.status(400).json({
        success: false,
        message: 'Job description must be text of up to 10000 characters',
      });
    }

    if (Array.isArray(skills) && skills.some((skill) => typeof skill !== 'string')) {
      return res.status(400).json({
        success: false,
        message: 'Skills must contain only text values',
      });
    }

    const skillsText = Array.isArray(skills)
      ? skills.map((skill) => skill.trim()).filter(Boolean).join(', ')
      : typeof skills === 'string'
        ? skills.trim()
        : '';
    if (skillsText.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Skills must be no more than 2000 characters',
      });
    }

    const focusTopics = [
      typeof topicsToFocus === 'string' ? topicsToFocus.trim() : '',
      skillsText ? `Candidate skills: ${skillsText}` : '',
      jobDescription ? `Job description:\n${jobDescription}` : '',
    ].filter(Boolean).join('\n\n') || 'General development';

    const questionsAndAnswers = await generateQuestionsAndAnswersWithGemini(
      role.trim(),
      experience || '3',
      focusTopics,
      count,
      difficulty
    );

    res.status(200).json({
      success: true,
      data: questionsAndAnswers,
    });
  } catch (error) {
    console.error('Generate QA Error:', error);
    res.status(error.status || 500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

// 2. Analyze Resume
export const analyzeResume = async (req, res) => {
  try {
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        message: 'Please provide resume content',
      });
    }

    const analysis = analyzeResumeContent(content);

    res.status(200).json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    console.error('AI Analysis Error:', error);
    res.status(error.status || 500).json({
      success: false,
      message: error.status === 429
        ? 'Gemini quota exceeded. Please wait for the quota to reset or use another Gemini API key.'
        : 'Server Error',
      error: error.message,
    });
  }
};

// 3. Generate Questions from Resume
export const generateQuestionsFromResume = async (req, res) => {
  try {
    const { resumeId, jobRole, jobDescription, questionCount } = req.body;

    if (!resumeId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a resume ID',
      });
    }

    const resume = await Resume.findOne({
      _id: resumeId,
      user: req.user._id,
    });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found',
      });
    }

    const requestedCount = questionCount === undefined ? 8 : Number(questionCount);
    if (!Number.isInteger(requestedCount) || requestedCount < 1 || requestedCount > 20) {
      return res.status(400).json({
        success: false,
        message: 'Question count must be an integer between 1 and 20',
      });
    }

    const limit = resolveSubscription(req.user).entitlements.interviewQuestionsPerResume;
    const reservation = await reserveGeneratedQuestions({
      userId: req.user._id,
      resumeId: getResumeFamilyId(resume),
      requested: requestedCount,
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

    // Extract resume data (simplified)
    const resumeData = {
      content: resume.content,
      title: resume.title,
    };

    let generatedQuestions;
    try {
      generatedQuestions = await generateQuestionsFromResumeWithGemini(
        resumeData,
        jobRole || 'Developer',
        jobDescription || '',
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

    res.status(200).json({
      success: true,
      data: {
        questions,
        resumeTitle: resume.title,
        usage: {
          limit,
          used: reservation.used - (reservation.reserved - questions.length),
          remaining: reservation.remaining + (reservation.reserved - questions.length),
        },
      },
    });
  } catch (error) {
    console.error('Generate Questions Error:', error);
    res.status(error.status || 500).json({
      success: false,
      message: error.status === 429
        ? 'Gemini quota exceeded. Please wait for the quota to reset or use another Gemini API key.'
        : error.status === 504
          ? 'AI question generation timed out. Please try again.'
          : error.status === 503
            ? 'The AI service is temporarily unavailable. Please try again shortly.'
          : 'Server Error',
      error: error.message,
    });
  }
};

// 4. Generate Questions (Manual)
export const generateQuestions = async (req, res) => {
  try {
    const { jobRole, jobDescription, experience, resumeContent, questionCount } = req.body;

    if (!jobRole) {
      return res.status(400).json({
        success: false,
        message: 'Please provide job role',
      });
    }

    const resumeData = resumeContent ? { content: resumeContent } : null;

    const questions = await generateQuestionsFromResumeWithGemini(
      resumeData,
      jobRole,
      jobDescription || '',
      questionCount || 8
    );

    res.status(200).json({
      success: true,
      data: questions,
    });
  } catch (error) {
    console.error('Generate Questions Error:', error);
    res.status(error.status || 500).json({
      success: false,
      message: error.status === 429
        ? 'Gemini quota exceeded. Please wait for the quota to reset or use another Gemini API key.'
        : 'Server Error',
      error: error.message,
    });
  }
};

// 5. Explain Concept
export const explainConcept = async (req, res) => {
  try {
    const { question } = req.body;

    if (typeof question !== 'string' || !question.trim() || question.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a concept or question of up to 2000 characters',
      });
    }

    const explanation = await explainConceptWithGemini(question);

    res.status(200).json({
      success: true,
      data: explanation,
    });
  } catch (error) {
    console.error('Explain Concept Error:', error);
    res.status(error.status || 500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

// 7. Rewrite Resume
export const rewriteResume = async (req, res) => {
  try {
    const { section, content, improvementType } = req.body;

    const supportedSections = ['full', 'summary', 'experience', 'achievements', 'skills'];
    const supportedImprovements = ['professional', 'concise', 'impactful', 'ats-friendly'];
    if (!supportedSections.includes(section) || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a supported resume section and content',
      });
    }

    if (content.length > 20000 || !supportedImprovements.includes(improvementType)) {
      return res.status(400).json({
        success: false,
        message: 'Resume content is too long or the improvement type is unsupported',
      });
    }

    const rewritten = await rewriteResumeWithGemini(section, content, improvementType);

    res.status(200).json({
      success: true,
      data: {
        original: content,
        rewritten,
      },
    });
  } catch (error) {
    console.error('Rewrite Resume Error:', error);
    res.status(error.status || 500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};