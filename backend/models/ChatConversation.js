import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema({
    role: {
        type: String,
        enum: ['user', 'assistant'],
        required: true,
    },
    content: {
        type: String,
        required: true,
        trim: true,
        maxlength: 12000,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

const chatConversationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        title: {
            type: String,
            default: 'New conversation',
            trim: true,
            maxlength: 120,
        },
        messages: {
            type: [chatMessageSchema],
            default: [],
        },
    },
    { timestamps: true }
);

chatConversationSchema.index({ user: 1, updatedAt: -1 });

export default mongoose.model('ChatConversation', chatConversationSchema);