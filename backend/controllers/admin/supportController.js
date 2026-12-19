import SupportTicket from '../../models/SupportTicket.js';

const validStatuses = new Set(['open', 'in_progress', 'answered', 'closed']);
const normalizeMessage = (message) => typeof message === 'string' ? message.trim() : '';

export const getSupportTickets = async (req, res) => {
    try {
        const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
        const query = {};
        if (req.query.status && validStatuses.has(req.query.status)) {
            query.status = req.query.status;
        }
        if (req.query.priority === 'priority' || req.query.priority === 'standard') {
            query.priority = req.query.priority;
        }

        const [tickets, total] = await Promise.all([
            SupportTicket.find(query)
                .populate('user', 'name email')
                .sort({ priority: 1, updatedAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            SupportTicket.countDocuments(query),
        ]);

        res.status(200).json({
            success: true,
            data: tickets,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        });
    } catch (error) {
        console.error('Get Admin Support Tickets Error:', error);
        res.status(500).json({ success: false, message: 'Unable to load support tickets.' });
    }
};

export const replyToSupportTicketAsAdmin = async (req, res) => {
    try {
        const message = normalizeMessage(req.body.message);
        if (!message || message.length > 5000) {
            return res.status(400).json({
                success: false,
                message: 'A message of up to 5000 characters is required.',
            });
        }

        const ticket = await SupportTicket.findById(req.params.id).populate('user', 'name email');
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Support ticket not found.' });
        }
        if (ticket.status === 'closed') {
            return res.status(409).json({ success: false, message: 'Reopen this ticket before replying.' });
        }

        ticket.messages.push({
            senderType: 'admin',
            senderName: req.admin.name,
            message,
        });
        ticket.status = 'answered';
        await ticket.save();

        res.status(200).json({ success: true, data: ticket });
    } catch (error) {
        console.error('Admin Support Reply Error:', error);
        res.status(500).json({ success: false, message: 'Unable to send support reply.' });
    }
};

export const updateSupportTicketStatus = async (req, res) => {
    try {
        if (!validStatuses.has(req.body.status)) {
            return res.status(400).json({ success: false, message: 'Invalid ticket status.' });
        }

        const ticket = await SupportTicket.findByIdAndUpdate(
            req.params.id,
            { status: req.body.status },
            { new: true, runValidators: true }
        ).populate('user', 'name email');
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Support ticket not found.' });
        }

        res.status(200).json({ success: true, data: ticket });
    } catch (error) {
        console.error('Update Support Ticket Status Error:', error);
        res.status(500).json({ success: false, message: 'Unable to update ticket status.' });
    }
};
