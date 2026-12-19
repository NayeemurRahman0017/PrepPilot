import express from 'express';
import {
  generateQA,
  analyzeResume,
  generateQuestions,
  explainConcept,
  rewriteResume,
  generateQuestionsFromResume,
} from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';
import { requireFeature } from '../middleware/subscription.js';

const router = express.Router();

router.use(protect);

router.post('/generate-qa', requireFeature('customInterviewQuestions'), generateQA);

router.post('/analyze-resume', analyzeResume);

router.post('/generate-questions', requireFeature('customInterviewQuestions'), generateQuestions);
router.post('/generate-questions-from-resume', generateQuestionsFromResume);

router.post('/explain-concept', requireFeature('conceptExplanations'), explainConcept);

router.post('/rewrite-resume', requireFeature('aiResumeRewrite'), rewriteResume);

export default router;