import express from 'express';
import {
    generateTest,
    submitTest,
    getTestResults,
    getTestHistory,
    deleteTest,
    cleanupAbandonedTests,
} from '../controllers/aptitudeController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/generate', generateTest);
router.post('/submit', submitTest);
router.get('/history', getTestHistory);
router.get('/:id/results', getTestResults);
router.delete('/:id', deleteTest);
router.post('/cleanup/abandoned', cleanupAbandonedTests);

export default router;