import express from 'express';
import {
    generateRoadmap,
    getRoadmaps,
    getRoadmapById,
    updateProgress,
    deleteRoadmap,
} from '../controllers/roadmapController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.route('/')
    .get(getRoadmaps)
    .post(generateRoadmap);

router.route('/:id')
    .get(getRoadmapById)
    .delete(deleteRoadmap);

router.put('/:id/progress', updateProgress);

export default router;