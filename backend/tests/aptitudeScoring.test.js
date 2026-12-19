import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateAptitudeScore } from '../utils/aptitudeScoring.js';

test('aptitude score is calculated from answers without inventing strong areas', () => {
    const questions = [
        { category: 'Numerical Ability', correctAnswer: 'A' },
        { category: 'Numerical Ability', correctAnswer: 'B' },
        { category: 'Verbal Ability', correctAnswer: 'C' },
        { category: 'Verbal Ability', correctAnswer: 'D' },
    ];

    const result = calculateAptitudeScore(questions, ['A', 'C', 'A', 'A']);

    assert.equal(result.totalScore, 1);
    assert.equal(result.totalQuestions, 4);
    assert.equal(result.percentage, 25);
    assert.deepEqual(result.categoryBreakdown, {
        'Numerical Ability': { correct: 1, total: 2, percentage: 50 },
        'Verbal Ability': { correct: 0, total: 2, percentage: 0 },
    });
    assert.deepEqual(result.strongAreas, []);
    assert.deepEqual(result.improvementAreas, ['Numerical Ability', 'Verbal Ability']);
});

test('unanswered questions remain in the score denominator and count as incorrect', () => {
    const result = calculateAptitudeScore([
        { category: 'Numerical Ability', correctAnswer: 'A' },
        { category: 'Numerical Ability', correctAnswer: 'B' },
    ], ['A', null]);

    assert.equal(result.totalScore, 1);
    assert.equal(result.totalQuestions, 2);
    assert.equal(result.percentage, 50);
    assert.deepEqual(result.categoryBreakdown, {
        'Numerical Ability': { correct: 1, total: 2, percentage: 50 },
    });
});