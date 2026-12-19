import express from 'express';
import { protect } from '../middleware/auth.js';
import {
    clearConversation,
    createConversation,
    getConversation,
    listConversations,
    sendMessage,
} from '../controllers/careerChatController.js';

const router = express.Router();

router.use(protect);

router.get('/conversations', listConversations);
router.post('/conversations', createConversation);
router.get('/conversations/:conversationId', getConversation);
router.delete('/conversations/:conversationId', clearConversation);
router.post('/conversations/:conversationId/messages', sendMessage);

export default router;