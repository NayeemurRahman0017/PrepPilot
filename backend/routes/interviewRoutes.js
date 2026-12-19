import express from 'express';
import { protect } from '../middleware/auth.js';
import {
    scheduleInterview,
    rescheduleInterview,
    cancelInterview,
    getPosterInterviews,
    getCandidateInterviews,
} from '../controllers/interviewController.js';

const router = express.Router();

router.use(protect);

router.get('/mine/poster', getPosterInterviews);
router.get('/mine/candidate', getCandidateInterviews);
router.post('/applications/:applicationId', scheduleInterview);
router.put('/:id/reschedule', rescheduleInterview);
router.put('/:id/cancel', cancelInterview);

export default router;