import mongoose from 'mongoose';

const questionUsageSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        resume: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Resume',
            required: true,
        },
        generatedCount: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
        },
    },
    { timestamps: true }
);

questionUsageSchema.index({ user: 1, resume: 1 }, { unique: true });

const QuestionUsage = mongoose.model('QuestionUsage', questionUsageSchema);
export default QuestionUsage;
