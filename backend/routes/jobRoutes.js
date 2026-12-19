import express from 'express';
import {
    searchJobsController,
    getJobDetailsController,
    searchWithMatch,
    getMatchReport,
    matchJobDescription,
    createInternalJob,
    getEmployerJobs,
    updateEmployerJob,
    deleteEmployerJob,
    getPlatformJobs,
    getEmployerJobApplicants,
} from '../controllers/job/jobController.js';
import { saveJob, getSavedJobs, removeSavedJob } from '../controllers/job/savedJobController.js';
import { createApplication, getApplications, updateApplicationStatus, deleteApplication } from '../controllers/job/applicationController.js';
import { protect } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { requireAdvancedJobFilters, requireFeature } from '../middleware/subscription.js';

const router = express.Router();
const requireAiMatching = requireFeature('aiJobMatching');
const requireAiMatchingWhenRequested = (req, res, next) => {
    if (req.body.includeAI !== true) return next();
    return requireAiMatching(req, res, next);
};

router.use(protect);

// Job search
router.get('/search', requireAdvancedJobFilters, searchJobsController);
router.post('/search-with-match', requireAdvancedJobFilters, requireAiMatchingWhenRequested, searchWithMatch);
router.post('/match-description', requireFeature('jobDescriptionMatching'), matchJobDescription);
router.get('/platform', requireAdvancedJobFilters, getPlatformJobs);
router.post('/', requirePermission('job:create'), createInternalJob);
router.get('/mine/list', requirePermission('job:view'), getEmployerJobs);
router.get('/mine/:jobId/applications', requirePermission('job:view'), getEmployerJobApplicants);
router.put('/mine/:jobId', requirePermission('job:edit'), updateEmployerJob);
router.delete('/mine/:jobId', requirePermission('job:delete'), deleteEmployerJob);
router.get('/:jobId', getJobDetailsController);
router.post('/:jobId/match', requireAiMatching, getMatchReport);

// Saved jobs
router.post('/saved', saveJob);
router.get('/saved/list', getSavedJobs);
router.delete('/saved/:id', removeSavedJob);

// Applications
router.post('/applications', createApplication);
router.get('/applications/list', getApplications);
router.post('/applications/:id/withdraw', (req, res, next) => {
    req.body = { ...req.body, status: 'withdrawn' };
    return updateApplicationStatus(req, res, next);
});
router.put('/applications/:id/status', updateApplicationStatus);
router.delete('/applications/:id', deleteApplication);

export default router;