import mongoose from 'mongoose';
import ChatConversation from '../models/ChatConversation.js';
import { CAREER_CHAT_CONFIG } from '../config/careerChat.js';
import { getCareerChatContext } from '../utils/careerChatContext.js';
import { generateCareerChatResponse } from '../utils/geminiHelper.js';

const isValidConversationId = (id) => mongoose.isValidObjectId(id);

const conversationNotFound = (res) => res.status(404).json({
    success: false,
    message: 'Conversation not found',
});

export const listConversations = async (req, res) => {
    try {
        const conversations = await ChatConversation.find({ user: req.user._id })
            .select('title createdAt updatedAt')
            .sort({ updatedAt: -1 })
            .limit(CAREER_CHAT_CONFIG.conversationPageSize)
            .lean();

        return res.status(200).json({ success: true, data: conversations });
    } catch (error) {
        console.error('List career chat conversations failed:', error);
        return res.status(500).json({
            success: false,
            message: 'Unable to load chat history.',
        });
    }
};

export const createConversation = async (req, res) => {
    try {
        const conversation = await ChatConversation.create({
            user: req.user._id,
            title: 'New conversation',
            messages: [],
        });

        return res.status(201).json({
            success: true,
            data: {
                _id: conversation._id,
                title: conversation.title,
                createdAt: conversation.createdAt,
                updatedAt: conversation.updatedAt,
                messages: [],
            },
        });
    } catch (error) {
        console.error('Create career chat conversation failed:', error);
        return res.status(500).json({
            success: false,
            message: 'Unable to create a new conversation.',
        });
    }
};

export const getConversation = async (req, res) => {
    if (!isValidConversationId(req.params.conversationId)) {
        return conversationNotFound(res);
    }

    try {
        const conversation = await ChatConversation.findOne({
            _id: req.params.conversationId,
            user: req.user._id,
        }).lean();

        if (!conversation) return conversationNotFound(res);
        return res.status(200).json({ success: true, data: conversation });
    } catch (error) {
        console.error('Load career chat conversation failed:', error);
        return res.status(500).json({
            success: false,
            message: 'Unable to load this conversation.',
        });
    }
};

export const clearConversation = async (req, res) => {
    if (!isValidConversationId(req.params.conversationId)) {
        return conversationNotFound(res);
    }

    try {
        const conversation = await ChatConversation.findOneAndDelete({
            _id: req.params.conversationId,
            user: req.user._id,
        });

        if (!conversation) return conversationNotFound(res);
        return res.status(200).json({
            success: true,
            message: 'Conversation cleared.',
        });
    } catch (error) {
        console.error('Clear career chat conversation failed:', error);
        return res.status(500).json({
            success: false,
            message: 'Unable to clear this conversation.',
        });
    }
};

const getAIErrorResponse = (error) => {
    if (error.status === 429) {
        return { status: 429, message: 'The AI service is temporarily rate-limited. Please try again later.' };
    }
    if (error.status === 504) {
        return { status: 504, message: 'The AI response timed out. Please try again.' };
    }
    return { status: 503, message: 'The AI service is temporarily unavailable. Please try again shortly.' };
};

export const sendMessage = async (req, res) => {
    const { message, mode = 'chat' } = req.body || {};
    const content = typeof message === 'string' ? message.trim() : '';

    if (mode !== 'chat') {
        return res.status(400).json({
            success: false,
            message: 'Only Chat Mode is available.',
        });
    }

    if (!content || content.length > CAREER_CHAT_CONFIG.maxMessageChars) {
        return res.status(400).json({
            success: false,
            message: `Message must contain between 1 and ${CAREER_CHAT_CONFIG.maxMessageChars} characters.`,
        });
    }

    if (!isValidConversationId(req.params.conversationId)) {
        return conversationNotFound(res);
    }

    try {
        const conversation = await ChatConversation.findOne({
            _id: req.params.conversationId,
            user: req.user._id,
        });

        if (!conversation) return conversationNotFound(res);

        const history = conversation.messages
            .slice(-CAREER_CHAT_CONFIG.maxHistoryMessages)
            .map(({ role, content: savedContent }) => ({
                role,
                content: savedContent.slice(0, CAREER_CHAT_CONFIG.maxMessageChars),
            }));

        const isFirstMessage = conversation.messages.length === 0;
        conversation.messages.push({ role: 'user', content });
        if (isFirstMessage) {
            conversation.title = content.slice(0, 80);
        }
        await conversation.save();

        let context;
        try {
            context = await getCareerChatContext({ user: req.user, question: content });
        } catch (error) {
            console.error('Career chat context retrieval failed:', error);
            return res.status(500).json({
                success: false,
                message: 'Unable to retrieve the information needed to answer. Your message is saved; please try again.',
            });
        }

        let response;
        try {
            response = await generateCareerChatResponse({
                question: content,
                history,
                context,
            });
        } catch (error) {
            console.error('Career chat AI response failed:', error);
            const aiError = getAIErrorResponse(error);
            return res.status(aiError.status).json({
                success: false,
                message: `${aiError.message} Your message is saved.`,
            });
        }

        if (typeof response !== 'string' || !response.trim()) {
            console.error('Career chat AI response was empty or invalid.');
            return res.status(503).json({
                success: false,
                message: 'The AI service returned an empty response. Your message is saved; please try again.',
            });
        }

        const assistantMessage = {
            role: 'assistant',
            content: response.trim().slice(0, CAREER_CHAT_CONFIG.maxContextChars),
        };
        conversation.messages.push(assistantMessage);
        await conversation.save();

        return res.status(200).json({
            success: true,
            data: {
                conversationId: conversation._id,
                title: conversation.title,
                userMessage: conversation.messages[conversation.messages.length - 2],
                assistantMessage: conversation.messages[conversation.messages.length - 1],
            },
        });
    } catch (error) {
        console.error('Save career chat message failed:', error);
        return res.status(500).json({
            success: false,
            message: 'Unable to save the chat message.',
        });
    }
};