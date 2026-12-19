import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        type: {
            type: String,
            enum: [
                'application_received',
                'screening_completed',
                'application_selected',
                'application_rejected',
                'application_withdrawn',
                'interview_scheduled',
                'interview_rescheduled',
                'interview_cancelled',
            ],
            required: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 160,
        },
        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000,
        },
        link: {
            type: String,
            trim: true,
            maxlength: 500,
        },
        application: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Application',
        },
        job: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'InternalJob',
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        readAt: Date,
    },
    { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);