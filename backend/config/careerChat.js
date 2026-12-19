const readPositiveInteger = (name, fallback) => {
    const rawValue = process.env[name];
    if (rawValue === undefined || rawValue.trim() === '') return fallback;

    const value = Number(rawValue);
    if (!Number.isInteger(value) || value < 1) {
        throw new Error(`${name} must be a positive integer`);
    }

    return value;
};

export const CAREER_CHAT_CONFIG = Object.freeze({
    model: process.env.GEMINI_MODEL,
    maxMessageChars: readPositiveInteger('CAREER_CHAT_MAX_MESSAGE_CHARS', 4000),
    maxHistoryMessages: readPositiveInteger('CAREER_CHAT_MAX_HISTORY_MESSAGES', 12),
    maxContextChars: readPositiveInteger('CAREER_CHAT_MAX_CONTEXT_CHARS', 12000),
    maxOutputTokens: readPositiveInteger('CAREER_CHAT_MAX_OUTPUT_TOKENS', 2048),
    requestTimeoutMs: readPositiveInteger('CAREER_CHAT_REQUEST_TIMEOUT_MS', 60000),
    conversationPageSize: readPositiveInteger('CAREER_CHAT_PAGE_SIZE', 30),
});