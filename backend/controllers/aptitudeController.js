import { generateAptitudeTest, evaluateAptitudeTest } from '../utils/aptitudeHelper.js';
import { buildQuestionReview, serializeAptitudeTest } from '../utils/aptitudeReview.js';
import AptitudeTest from '../models/AptitudeTest.js';

// Generate new aptitude test
export const generateTest = async (req, res) => {
  try {
    const { userProfile, skillLevel } = req.body;

    const questions = await generateAptitudeTest(
      userProfile || 'General candidate',
      skillLevel || 'Intermediate'
    );

    console.log('Generated questions count:', questions.length);

    // Save test to database
    const test = await AptitudeTest.create({
      user: req.user._id,
      questions: questions.map(q => ({
        ...q,
        userAnswer: null,
        isCorrect: null,
      })),
      status: 'pending',
    });

    console.log('Test created:', { testId: test._id, status: test.status, questionsCount: test.questions.length });

    res.status(200).json({
      success: true,
      data: {
        testId: test._id,
        questions: questions.map(q => ({
          id: q.id,
          question: q.question,
          options: q.options,
          category: q.category,
          difficulty: q.difficulty,
        })),
        totalQuestions: questions.length,
      },
    });
  } catch (error) {
    console.error('Generate Test Error:', error);
    res.status(error.status || 500).json({
      success: false,
      message: error.status === 429
        ? 'Gemini quota exceeded. Please check your API quota and try again.'
        : error.status === 503
          ? 'The AI service is temporarily unavailable. Please try again shortly.'
          : error.status === 504
            ? 'AI question generation timed out. Please try again.'
            : 'Failed to generate AI aptitude questions.',
      error: error.message,
    });
  }
};

// Submit and evaluate test
export const submitTest = async (req, res) => {
  try {
    const { testId, answers } = req.body;

    console.log('Submit Test Request:', { testId, answersCount: answers?.length });

    // Validate inputs
    if (!testId || !answers || !Array.isArray(answers)) {
      console.error('Invalid submit data:', { testId, answers });
      return res.status(400).json({
        success: false,
        message: 'Invalid testId or answers format',
      });
    }

    const test = await AptitudeTest.findOne({
      _id: testId,
      user: req.user._id,
    });

    if (!test) {
      return res.status(404).json({
        success: false,
        message: 'Test not found',
      });
    }

    if (test.status === 'completed') {
      console.log('Test already completed:', testId);
      return res.status(400).json({
        success: false,
        message: 'Test already completed',
      });
    }

    if (test.status === 'in-progress') {
      console.log('Test submission in progress:', testId);
      return res.status(400).json({
        success: false,
        message: 'Test submission already in progress. Please wait.',
      });
    }

    // Validate that all questions are answered
    if (answers.length !== test.questions.length) {
      return res.status(400).json({
        success: false,
        message: `Please answer all ${test.questions.length} questions`,
      });
    }

    const validAnswers = answers.every(answer => (
      answer == null
      || (typeof answer === 'string'
        && (answer.trim() === '' || ['A', 'B', 'C', 'D'].includes(answer.trim())))
    ));
    if (!validAnswers) {
      return res.status(400).json({
        success: false,
        message: 'Invalid answer format. Answers must be A, B, C, or D.',
      });
    }
    const submittedAnswers = answers.map(answer => (
      typeof answer === 'string' && answer.trim() ? answer.trim() : null
    ));

    // Update answers
    test.questions.forEach((q, index) => {
      q.userAnswer = submittedAnswers[index];
      q.isCorrect = submittedAnswers[index] !== null
        && submittedAnswers[index] === q.correctAnswer;
    });

    test.status = 'in-progress';
    await test.save();

    // Evaluate with AI
    const evaluation = await evaluateAptitudeTest(
      test.questions.map(q => ({
        id: q.id,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        category: q.category,
      })),
      submittedAnswers
    );

    // Save results
    test.score = evaluation.totalScore;
    test.totalQuestions = evaluation.totalQuestions;
    test.percentage = evaluation.percentage;
    test.categoryBreakdown = evaluation.categoryBreakdown;
    test.strongAreas = evaluation.strongAreas;
    test.improvementAreas = evaluation.improvementAreas;
    test.careerPaths = evaluation.careerPaths;
    test.recommendations = evaluation.recommendations;
    test.aiInsightsGenerated = evaluation.aiInsightsGenerated;
    test.aiInsightsError = evaluation.aiInsightsError;

    // Validate evaluation result before saving
    if (!evaluation.totalQuestions || evaluation.totalQuestions === 0) {
      console.error('Invalid evaluation result:', evaluation);
      return res.status(500).json({
        success: false,
        message: 'Invalid evaluation result. Please try again.',
      });
    }

    test.status = 'completed';
    test.completedAt = new Date();

    await test.save();

    res.status(200).json({
      success: true,
      data: {
        testId: test._id,
        score: test.score,
        totalQuestions: test.totalQuestions,
        percentage: test.percentage,
        categoryBreakdown: test.categoryBreakdown,
        strongAreas: test.strongAreas,
        improvementAreas: test.improvementAreas,
        careerPaths: test.careerPaths,
        recommendations: test.recommendations,
        aiInsightsGenerated: test.aiInsightsGenerated,
        aiInsightsError: test.aiInsightsError,
        ...buildQuestionReview(test.questions),
      },
    });
  } catch (error) {
    console.error('Submit Test Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

// test results
export const getTestResults = async (req, res) => {
  try {
    const test = await AptitudeTest.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!test) {
      return res.status(404).json({
        success: false,
        message: 'Test not found',
      });
    }

    res.status(200).json({
      success: true,
      data: serializeAptitudeTest(test),
    });
  } catch (error) {
    console.error('Get Test Results Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

// user's test history
export const getTestHistory = async (req, res) => {
  try {
    const tests = await AptitudeTest.find({
      user: req.user._id,
      status: 'completed',
      totalQuestions: { $gt: 0 }
    })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: tests.map(serializeAptitudeTest),
    });
  } catch (error) {
    console.error('Get Test History Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

// Delete test
export const deleteTest = async (req, res) => {
  try {
    const { id } = req.params;

    const test = await AptitudeTest.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!test) {
      return res.status(404).json({
        success: false,
        message: 'Test not found',
      });
    }

    await AptitudeTest.deleteOne({ _id: id });

    res.status(200).json({
      success: true,
      message: 'Test deleted successfully',
    });
  } catch (error) {
    console.error('Delete Test Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

// Cleanup abandoned tests (optional endpoint for maintenance)
export const cleanupAbandonedTests = async (req, res) => {
  try {
    // Delete tests that are pending or in-progress for more than 24 hours
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const result = await AptitudeTest.deleteMany({
      user: req.user._id,
      status: { $in: ['pending', 'in-progress'] },
      createdAt: { $lt: twentyFourHoursAgo }
    });

    res.status(200).json({
      success: true,
      message: `Deleted ${result.deletedCount} abandoned tests`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error('Cleanup Tests Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};