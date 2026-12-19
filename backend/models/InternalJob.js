import mongoose from 'mongoose';

const internalJobSchema = new mongoose.Schema(
    {
        employer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        title: {
            type: String,
            required: true
        },
        company: {
            type: String,
            required: true
        },
        location: String,
        employmentType: {
            type: String,
            enum: ['FULLTIME', 'PARTTIME', 'CONTRACTOR', 'INTERN'],
            default: 'FULLTIME',
        },
        experienceLevel: {
            type: String,
            enum: ['ENTRY_LEVEL', 'MID_LEVEL', 'SENIOR_LEVEL', 'LEAD'],
        },
        description: {
            type: String,
            required: true
        },
        requirements: [String],
        minimumCandidateMatch: {
            type: Number,
            min: 0,
            max: 100,
            default: 60,
        },
        salaryMin: Number,
        salaryMax: Number,
        currency: String,
        isRemote: Boolean,
        isActive: {
            type: Boolean,
            default: true
        },
        status: {
            type: String,
            enum: ['draft', 'published', 'closed'],
            default: 'published',
        },
        expiresAt: {
            type: Date,
        },
        applications: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Application'
            }
        ]
    },
    { timestamps: true }
);

internalJobSchema.index({ status: 1, isActive: 1, expiresAt: 1, createdAt: -1 });
internalJobSchema.index({ employer: 1, createdAt: -1 });
internalJobSchema.index({
    title: 'text',
    company: 'text',
    location: 'text',
    description: 'text',
    requirements: 'text',
});

export default mongoose.model('InternalJob', internalJobSchema);