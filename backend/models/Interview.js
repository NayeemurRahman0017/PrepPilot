import mongoose from 'mongoose';

const interviewHistorySchema = new mongoose.Schema(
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
        changedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
    },
    { _id: true }
);

const interviewSchema = new mongoose.Schema(
    {
        application: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Application',
            required: true,
            index: true,
        },
        job: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'InternalJob',
            required: true,
            index: true,
        },
        poster: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        candidate: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        status: {
            type: String,
            enum: ['scheduled', 'rescheduled', 'cancelled', 'completed'],
            default: 'scheduled',
        },
        date: {
            type: Date,
            required: true,
        },
        startTime: {
            type: String,
            required: true,
        },
        endTime: String,
        durationMinutes: {
            type: Number,
            min: 1,
            max: 1440,
        },
        type: {
            type: String,
            enum: ['online', 'offline'],
            required: true,
        },
        instructions: {
            type: String,
            trim: true,
            maxlength: 4000,
            default: '',
        },
        meetingLink: {
            type: String,
            trim: true,
            maxlength: 1000,
        },
        history: {
            type: [interviewHistorySchema],
            default: [],
        },
    },
    { timestamps: true }
);

interviewSchema.index({ poster: 1, date: 1, startTime: 1 });
interviewSchema.index({ candidate: 1, date: 1, startTime: 1 });

export default mongoose.model('Interview', interviewSchema);