import mongoose from 'mongoose';

const supportMessageSchema = new mongoose.Schema(
    {
        senderType: {
            type: String,
            enum: ['user', 'admin'],
            required: true,
        },
        senderName: {
            type: String,
            required: true,
            trim: true,
        },
        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 5000,
        },
    },
    { timestamps: true }
);

const supportTicketSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        subject: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120,
        },
        priority: {
            type: String,
            enum: ['standard', 'priority'],
            default: 'standard',
        },
        status: {
            type: String,
            enum: ['open', 'in_progress', 'answered', 'closed'],
            default: 'open',
            index: true,
        },
        messages: {
            type: [supportMessageSchema],
            validate: [(messages) => messages.length > 0, 'A ticket needs an initial message'],
        },
    },
    { timestamps: true }
);

supportTicketSchema.index({ priority: -1, status: 1, updatedAt: -1 });

const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);
export default SupportTicket;
