import express from 'express';
import {
    createResume,
    analyzeResume,
    analyzeUploadedResume,
    getAdvancedSuggestions,
    getResumes,
    getResumeById,
    restoreResume,
    updateResume,
    deleteResume,
} from '../controllers/resumeController.js';
import { protect } from '../middleware/auth.js';
import { resumeDocumentUpload } from '../middleware/upload.js';
import { requireFeature } from '../middleware/subscription.js';

const router = express.Router();

router.use(protect);

router.route('/')
    .get(getResumes)
    .post(createResume);

router.post('/analyze-upload', resumeDocumentUpload, analyzeUploadedResume);

router.route('/:id')
    .get(getResumeById)
    .put(updateResume)
    .delete(deleteResume);

router.post('/:id/restore', restoreResume);
router.post('/:id/analyze', analyzeResume);
router.post('/:id/advanced-suggestions', requireFeature('advancedResumeSuggestions'), getAdvancedSuggestions);

export default router;