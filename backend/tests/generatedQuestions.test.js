import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeGeneratedQuestions } from '../utils/geminiHelper.js';

test('generated question values are normalized to the Question model enums', () => {
    const [question] = normalizeGeneratedQuestions([{
        question: 'Tell me about a challenge you faced.',
        category: 'situational',
        difficulty: 'beginner',
    }], 'Developer');

    assert.equal(question.questionType, 'behavioral');
    assert.equal(question.difficulty, 'easy');
});

test('unsupported generated question values use valid model defaults', () => {
    const [question] = normalizeGeneratedQuestions([{
        question: 'Describe a recent project.',
        category: 'role-specific',
        difficulty: 'expert',
    }], 'Developer');

    assert.equal(question.questionType, 'general');
    assert.equal(question.difficulty, 'medium');
});
