import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        resume: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Resume',
        },
        title: {
            type: String,
            required: [true, 'Please add a session title'],
        },
        jobRole: {
            type: String,
            required: [true, 'Please add a job role'],
        },
        jobDescription: {
            type: String,
            required: [true, 'Please add a job description'],
        },
        company: {
            type: String,
        },
        experience: {
            type: String,
        },
        status: {
            type: String,
            enum: ['pending', 'in-progress', 'completed'],
            default: 'pending',
        },
        questions: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Question',
            },
        ],
    },
    {
        timestamps: true,
    }
);

const Session = mongoose.model('Session', sessionSchema);
export default Session;