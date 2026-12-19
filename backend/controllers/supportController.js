import SupportTicket from '../models/SupportTicket.js';
import { resolveSubscription } from '../config/subscription.js';

const normalizeMessage = (message) => typeof message === 'string' ? message.trim() : '';

export const createSupportTicket = async (req, res) => {
    try {
        const subject = normalizeMessage(req.body.subject);
        const message = normalizeMessage(req.body.message);

        if (!subject || subject.length > 120 || !message || message.length > 5000) {
            return res.status(400).json({
                success: false,
                message: 'A subject (max 120 characters) and message (max 5000 characters) are required.',
            });
        }

        const isPriority = resolveSubscription(req.user).entitlements.prioritySupport;
        const ticket = await SupportTicket.create({
            user: req.user._id,
            subject,
            priority: isPriority ? 'priority' : 'standard',
            messages: [{
                senderType: 'user',
                senderName: req.user.name,
                message,
            }],
        });

        res.status(201).json({ success: true, data: ticket });
    } catch (error) {
        console.error('Create Support Ticket Error:', error);
        res.status(500).json({ success: false, message: 'Unable to create support ticket.' });
    }
};

export const getMySupportTickets = async (req, res) => {
    try {
        const tickets = await SupportTicket.find({ user: req.user._id })
            .sort({ updatedAt: -1 });
        res.status(200).json({ success: true, data: tickets });
    } catch (error) {
        console.error('Get Support Tickets Error:', error);
        res.status(500).json({ success: false, message: 'Unable to load support tickets.' });
    }
};

export const replyToSupportTicket = async (req, res) => {
    try {
        const message = normalizeMessage(req.body.message);
        if (!message || message.length > 5000) {
            return res.status(400).json({
                success: false,
                message: 'A message of up to 5000 characters is required.',
            });
        }

        const ticket = await SupportTicket.findOne({
            _id: req.params.id,
            user: req.user._id,
        });
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Support ticket not found.' });
        }
        if (ticket.status === 'closed') {
            return res.status(409).json({ success: false, message: 'This ticket is closed.' });
        }

        ticket.messages.push({
            senderType: 'user',
            senderName: req.user.name,
            message,
        });
        if (ticket.status === 'answered') ticket.status = 'open';
        await ticket.save();

        res.status(200).json({ success: true, data: ticket });
    } catch (error) {
        console.error('Reply to Support Ticket Error:', error);
        res.status(500).json({ success: false, message: 'Unable to send your reply.' });
    }
};
