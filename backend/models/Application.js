import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        jobId: String,
        jobTitle: {
            type: String,
            required: true
        },
        company: {
            type: String,
            required: true
        },
        location: String,
        applicationType: {
            type: String,
            enum: ['external', 'internal'],
            required: true,
        },

        externalUrl: String,

        resumeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Resume'
        },
        coverLetter: String,

        status: {
            type: String,
            enum: [
                'applied',
                'under-review',
                'processing',
                'selected',
                'rejected',
                'interview-scheduled',
                'interview-completed',
                'hired',
                'withdrawn',
                'shortlisted',
                'interview',
                'accepted',
            ],
            default: 'applied',
        },
        statusHistory: [
            {
                status: {
                    type: String,
                },
                changedAt: {
                    type: Date,
                    default: Date.now
                },
                note: String,
            },
        ],
        appliedAt: {
            type: Date,
            default: Date.now
        },
        notes: String,
        matchScore: Number,
        screening: {
            overallMatchPercentage: Number,
            breakdown: {
                skills: Number,
                experience: Number,
                education: Number,
                jobRequirements: Number,
            },
            explanation: String,
            strengths: [String],
            missingOrWeakRequirements: [String],
            thresholdUsed: Number,
            decision: {
                type: String,
                enum: ['selected', 'rejected', null],
                default: null,
            },
            assessedAt: Date,
            processed: {
                type: Boolean,
                default: false,
            },
            resumeSnapshot: {
                resumeId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Resume',
                },
                version: Number,
                contentHash: String,
                content: String,
            },
            profileSnapshot: {
                type: mongoose.Schema.Types.Mixed,
                default: undefined,
            },
            scoringVersion: {
                type: String,
                default: 'v1',
            },
        },
        interview: {
            status: {
                type: String,
                enum: ['none', 'scheduled', 'rescheduled', 'cancelled', 'completed'],
                default: 'none',
            },
            date: Date,
            startTime: String,
            endTime: String,
            durationMinutes: Number,
            type: {
                type: String,
                enum: ['online', 'offline'],
            },
            instructions: String,
            meetingLink: String,
            history: [
                {
                    action: {
                        type: String,
                        enum: ['scheduled', 'rescheduled', 'cancelled', 'completed'],
                        required: true,
                    },
                    date: Date,
                    startTime: String,
                    endTime: String,
                    durationMinutes: Number,
                    type: {
                        type: String,
                        enum: ['online', 'offline'],
                    },
                    instructions: String,
                    meetingLink: String,
                    changedAt: {
                        type: Date,
                        default: Date.now,
                    },
                },
            ],
        },
    },
    { timestamps: true }
);

applicationSchema.index({ user: 1, appliedAt: -1 });

export default mongoose.model('Application', applicationSchema);