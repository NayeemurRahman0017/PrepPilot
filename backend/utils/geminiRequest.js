export const GEMINI_REQUEST_TIMEOUT_MS = 25000;
const GEMINI_503_RETRY_DELAYS_MS = [500, 1000];

export const generateContentWithTimeout = async (
    model,
    prompt,
    timeoutMs = GEMINI_REQUEST_TIMEOUT_MS,
    fallbackModel,
    fallbackTimeoutMs = timeoutMs
) => {
    const generateWithRetries = async (modelToUse, requestTimeoutMs) => {
        const controller = new AbortController();
        let timeoutId;
        const request = (async () => {
            for (let attempt = 0; ; attempt += 1) {
                try {
                    return await modelToUse.generateContent(prompt, { signal: controller.signal });
                } catch (error) {
                    const retryDelay = GEMINI_503_RETRY_DELAYS_MS[attempt];
                    if (error.status !== 503 || retryDelay === undefined) {
                        throw error;
                    }
                    await new Promise((resolve) => setTimeout(resolve, retryDelay));
                    if (controller.signal.aborted) {
                        const timeoutError = new Error('Gemini request timed out');
                        timeoutError.status = 504;
                        throw timeoutError;
                    }
                }
            }
        })();

        try {
            return await Promise.race([
                request,
                new Promise((_, reject) => {
                    timeoutId = setTimeout(() => {
                        controller.abort();
                        const error = new Error('Gemini request timed out');
                        error.status = 504;
                        reject(error);
                    }, requestTimeoutMs);
                }),
            ]);
        } catch (error) {
            if (controller.signal.aborted) {
                const timeoutError = new Error('Gemini request timed out');
                timeoutError.status = 504;
                throw timeoutError;
            }
            throw error;
        } finally {
            clearTimeout(timeoutId);
        }
    };

    try {
        return await generateWithRetries(model, timeoutMs);
    } catch (error) {
        if ((error.status !== 503 && error.status !== 504) || !fallbackModel) {
            throw error;
        }
        console.warn(`Gemini primary model returned ${error.status}; trying the configured fallback model.`);
        return generateWithRetries(fallbackModel, fallbackTimeoutMs);
    }
};
