import express from 'express';
import {
    createSupportTicket,
    getMySupportTickets,
    replyToSupportTicket,
} from '../controllers/supportController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.route('/')
    .get(getMySupportTickets)
    .post(createSupportTicket);
router.post('/:id/replies', replyToSupportTicket);

export default router;
