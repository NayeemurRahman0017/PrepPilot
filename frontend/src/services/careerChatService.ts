import axiosInstance from './axios';

const basePath = '/career-chat/conversations';

export const careerChatService = {
  getConversations: () => axiosInstance.get(basePath),

  createConversation: () => axiosInstance.post(basePath),

  getConversation: (conversationId: string | number) =>
    axiosInstance.get(
      `${basePath}/${encodeURIComponent(conversationId)}`
    ),

  clearConversation: (conversationId: string | number) =>
    axiosInstance.delete(
      `${basePath}/${encodeURIComponent(conversationId)}`
    ),

  sendMessage: (conversationId: string | number, message: string) =>
    axiosInstance.post(
      `${basePath}/${encodeURIComponent(conversationId)}/messages`,
      { message, mode: 'chat' },
      { timeout: 70000 }
    ),
};
