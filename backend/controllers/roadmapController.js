import { generateRoadmapWithGemini, trackProgressWithGemini } from '../utils/roadmapHelper.js';
import Roadmap from '../models/Roadmap.js';
import { resolveSubscription } from '../config/subscription.js';
import { getVisibleRoadmapData, serializeRoadmapForPlan } from '../utils/roadmapAccess.js';

// Generate Career Roadmap
export const generateRoadmap = async (req, res) => {
    try {
        const { currentRole, targetRole, currentSkills, currentExperience, targetCompany } = req.body;

        if (!targetRole) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a target role',
            });
        }

        const roadmapLevel = resolveSubscription(req.user).entitlements.roadmapLevel;
        const roadmap = await generateRoadmapWithGemini(
            currentRole,
            targetRole,
            currentSkills,
            currentExperience,
            targetCompany,
            roadmapLevel
        );

        // Save to database
        const savedRoadmap = await Roadmap.create({
            user: req.user._id,
            targetRole,
            currentRole,
            currentSkills,
            currentExperience,
            targetCompany,
            roadmapLevel,
            roadmapData: roadmap,
            progress: {
                completedItems: [],
                progressPercentage: 0,
            },
        });

        res.status(200).json({
            success: true,
            data: serializeRoadmapForPlan(savedRoadmap, roadmapLevel),
        });
    } catch (error) {
        console.error('Roadmap Generation Error:', error);
        res.status(error.status || 500).json({
            success: false,
            message: error.status === 504
                ? 'Roadmap generation timed out. Please try again.'
                : error.status === 503
                    ? 'The AI service is temporarily unavailable. Please try again shortly.'
                    : 'Server Error',
            error: error.message,
        });
    }
};

// Get User Roadmaps
export const getRoadmaps = async (req, res) => {
    try {
        const roadmapLevel = resolveSubscription(req.user).entitlements.roadmapLevel;
        const roadmaps = await Roadmap.find({ user: req.user._id })
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            data: roadmaps.map((roadmap) => serializeRoadmapForPlan(roadmap, roadmapLevel)),
        });
    } catch (error) {
        console.error('Get Roadmaps Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

// Get Single Roadmap
export const getRoadmapById = async (req, res) => {
    try {
        const roadmap = await Roadmap.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!roadmap) {
            return res.status(404).json({
                success: false,
                message: 'Roadmap not found',
            });
        }

        const roadmapLevel = resolveSubscription(req.user).entitlements.roadmapLevel;
        res.status(200).json({
            success: true,
            data: serializeRoadmapForPlan(roadmap, roadmapLevel),
        });
    } catch (error) {
        console.error('Get Roadmap Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

// Update Progress
export const updateProgress = async (req, res) => {
    try {
        const { completedItems } = req.body;
        if (!Array.isArray(completedItems)) {
            return res.status(400).json({
                success: false,
                message: 'Completed items must be an array',
            });
        }

        const roadmap = await Roadmap.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!roadmap) {
            return res.status(404).json({
                success: false,
                message: 'Roadmap not found',
            });
        }

        const canUseAdvancedRoadmap = resolveSubscription(req.user).entitlements.roadmapLevel === 'advanced'
            && roadmap.roadmapLevel === 'advanced';
        const visibleRoadmapData = getVisibleRoadmapData(
            roadmap,
            canUseAdvancedRoadmap ? 'advanced' : 'basic'
        );
        const validItems = new Set(
            Object.values(visibleRoadmapData.roadmap || {}).flatMap((stage) => stage.actions || [])
        );
        const uniqueItems = [...new Set(
            completedItems.filter((item) => typeof item === 'string' && validItems.has(item))
        )];
        roadmap.progress.completedItems = uniqueItems;

        const totalItems = validItems.size;
        roadmap.progress.progressPercentage = totalItems
            ? Math.round((uniqueItems.length / totalItems) * 100)
            : 0;

        await roadmap.save();

        let recommendations = null;
        let recommendationError = null;
        if (canUseAdvancedRoadmap) {
            try {
                recommendations = await trackProgressWithGemini(
                    roadmap.roadmapData,
                    roadmap.progress.completedItems
                );
            } catch (error) {
                console.error('Progress recommendations unavailable:', error.message);
                recommendationError = 'AI recommendations are temporarily unavailable.';
            }
        }

        res.status(200).json({
            success: true,
            data: {
                roadmap: serializeRoadmapForPlan(
                    roadmap,
                    canUseAdvancedRoadmap ? 'advanced' : 'basic'
                ),
                recommendations,
                recommendationError,
            },
        });
    } catch (error) {
        console.error('Update Progress Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};

// Delete Roadmap
export const deleteRoadmap = async (req, res) => {
    try {
        const roadmap = await Roadmap.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!roadmap) {
            return res.status(404).json({
                success: false,
                message: 'Roadmap not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'Roadmap deleted successfully',
        });
    } catch (error) {
        console.error('Delete Roadmap Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};