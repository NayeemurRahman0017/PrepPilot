import mongoose from 'mongoose';
import { DEFAULT_RESUME_TEMPLATE, RESUME_TEMPLATE_IDS } from '../config/resumeTemplates.js';

const resumeSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        resumeFamilyId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Resume',
            default: function getResumeFamilyIdDefault() {
                return this._id;
            },
        },
        title: {
            type: String,
            required: [true, 'Please add a title'],
            default: 'My Resume',
        },
        content: {
            type: String,
            required: [true, 'Please add resume content'],
        },
        template: {
            type: String,
            enum: RESUME_TEMPLATE_IDS,
            default: DEFAULT_RESUME_TEMPLATE,
        },
        atsScore: {
            type: Number,
            min: 0,
            max: 100,
            default: 0,
        },
        atsReport: {
            keywords: [String],
            missingKeywords: [String],
            suggestions: [String],
            formatting: String,
            readability: String,
            overallFeedback: String,
            breakdown: { type: mongoose.Schema.Types.Mixed, default: undefined },
            breakdownMax: { type: mongoose.Schema.Types.Mixed, default: undefined },
            scoreType: String,
            scoringVersion: Number,
        },
        version: {
            type: Number,
            default: 1,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        fileUrl: String,
        filePublicId: String,
    },
    {
        timestamps: true,
    }
);

const Resume = mongoose.model('Resume', resumeSchema);
export default Resume;