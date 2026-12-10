import axiosInstance from './axios';

const basePath = '/career-chat/conversations';

export const careerChatService = {
    getConversations: () => axiosInstance.get(basePath),
    createConversation: () => axiosInstance.post(basePath),
    getConversation: (conversationId) => axiosInstance.get(`${basePath}/${encodeURIComponent(conversationId)}`),
    clearConversation: (conversationId) => axiosInstance.delete(`${basePath}/${encodeURIComponent(conversationId)}`),
    sendMessage: (conversationId, message) => axiosInstance.post(
        `${basePath}/${encodeURIComponent(conversationId)}/messages`,
        { message, mode: 'chat' },
        { timeout: 70000 }
    ),
};