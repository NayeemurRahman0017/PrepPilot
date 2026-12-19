import assert from 'node:assert/strict';
import test from 'node:test';
import { generateContentWithTimeout } from '../utils/geminiRequest.js';

test('Gemini request timeout aborts the request and reports 504', async () => {
    let requestSignal;
    const model = {
        generateContent(prompt, { signal }) {
            assert.equal(prompt, 'prompt');
            requestSignal = signal;
            return new Promise((resolve, reject) => {
                signal.addEventListener('abort', () => reject(new Error('Request aborted')));
            });
        },
    };

    await assert.rejects(
        generateContentWithTimeout(model, 'prompt', 5),
        (error) => error.status === 504 && error.message === 'Gemini request timed out'
    );
    assert.equal(requestSignal.aborted, true);
});

test('Gemini request timeout clears its timer after a successful response', async () => {
    const response = { response: 'result' };
    const model = {
        generateContent: async () => response,
    };

    assert.equal(await generateContentWithTimeout(model, 'prompt', 1000), response);
});

test('Gemini request retries transient 503 responses', async () => {
    let attempts = 0;
    const response = { response: 'result' };
    const model = {
        generateContent: async () => {
            attempts += 1;
            if (attempts < 3) {
                const error = new Error('Service unavailable');
                error.status = 503;
                throw error;
            }
            return response;
        },
    };

    assert.equal(await generateContentWithTimeout(model, 'prompt'), response);
    assert.equal(attempts, 3);
});

test('Gemini request uses the fallback model after primary 503 retries', async () => {
    let primaryAttempts = 0;
    const response = { response: 'fallback result' };
    const primaryModel = {
        generateContent: async () => {
            primaryAttempts += 1;
            const error = new Error('Service unavailable');
            error.status = 503;
            throw error;
        },
    };
    const fallbackModel = {
        generateContent: async () => response,
    };

    assert.equal(
        await generateContentWithTimeout(primaryModel, 'prompt', 5000, fallbackModel),
        response
    );
    assert.equal(primaryAttempts, 3);
});

test('Gemini request uses the fallback model when the primary times out', async () => {
    let primarySignal;
    const response = { response: 'fallback result' };
    const primaryModel = {
        generateContent(prompt, { signal }) {
            primarySignal = signal;
            return new Promise((resolve, reject) => {
                signal.addEventListener('abort', () => reject(new Error('Request aborted')));
            });
        },
    };
    const fallbackModel = {
        generateContent: async () => response,
    };

    assert.equal(
        await generateContentWithTimeout(primaryModel, 'prompt', 5, fallbackModel, 1000),
        response
    );
    assert.equal(primarySignal.aborted, true);
});
