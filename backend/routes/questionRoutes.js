import express from 'express';
import {
    addQuestion,
    getQuestions,
    updateQuestion,
    deleteQuestion,
    getQuestionById,
    explainConcept,
} from '../controllers/questionController.js';
import { protect } from '../middleware/auth.js';
import { requireFeature } from '../middleware/subscription.js';

const router = express.Router();

router.use(protect);

router.get('/session/:sessionId', getQuestions);
router.post('/session/:sessionId', addQuestion);

router.route('/:id')
    .get(getQuestionById)
    .put(updateQuestion)
    .delete(deleteQuestion);

router.post('/explain', requireFeature('conceptExplanations'), explainConcept);

export default router;