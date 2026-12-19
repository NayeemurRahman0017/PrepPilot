import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
    {
        session: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Session',
            required: true,
        },
        questionText: {
            type: String,
            required: [true, 'Please add question text'],
        },
        answer: {
            type: String,
            default: '',
        },
        questionType: {
            type: String,
            enum: ['technical', 'behavioral', 'general', 'system-design'],
            default: 'technical',
        },
        difficulty: {
            type: String,
            enum: ['easy', 'medium', 'hard'],
            default: 'medium',
        },
        conceptExplanation: {
            type: String,
            default: '',
        },
        isPinned: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

// Index for efficient querying
questionSchema.index({ session: 1, isPinned: -1 });

const Question = mongoose.model('Question', questionSchema);
export default Question;