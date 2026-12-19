import mongoose from 'mongoose';

const roadmapSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        targetRole: {
            type: String,
            required: [true, 'Please provide a target role'],
        },
        currentRole: {
            type: String,
            default: '',
        },
        currentSkills: {
            type: String,
            default: '',
        },
        currentExperience: {
            type: String,
            default: '',
        },
        targetCompany: {
            type: String,
            default: '',
        },
        roadmapLevel: {
            type: String,
            enum: ['basic', 'advanced'],
            default: 'advanced',
        },
        roadmapData: {
            type: mongoose.Schema.Types.Mixed,
            required: true,
        },
        progress: {
            completedItems: [String],
            progressPercentage: {
                type: Number,
                default: 0,
                min: 0,
                max: 100,
            },
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

// Index for efficient queries
roadmapSchema.index({ user: 1, createdAt: -1 });

const Roadmap = mongoose.model('Roadmap', roadmapSchema);
export default Roadmap;