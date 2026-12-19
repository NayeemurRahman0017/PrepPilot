import express from 'express';
import {
    createSession,
    getSessions,
    getSessionById,
    updateSession,
    deleteSession,
    generateSessionQuestions,
} from '../controllers/sessionController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.route('/')
    .get(getSessions)
    .post(createSession);

router.route('/:id')
    .get(getSessionById)
    .put(updateSession)
    .delete(deleteSession);

router.post('/:id/generate-questions', generateSessionQuestions);

export default router;