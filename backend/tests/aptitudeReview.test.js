import assert from 'node:assert/strict';
import test from 'node:test';
import { buildQuestionReview, serializeAptitudeTest } from '../utils/aptitudeReview.js';

test('question review uses the saved answers and correct answers for all answer states', () => {
    const review = buildQuestionReview([
        {
            question: 'Which number is even?',
            options: ['3', '4', '5', '7'],
            correctAnswer: 'B',
            userAnswer: 'B',
            explanation: 'Four is divisible by two.',
        },
        {
            question: 'Which number is odd?',
            options: ['2', '4', '6', '9'],
            correctAnswer: 'D',
            userAnswer: 'A',
            explanation: 'Nine is not divisible by two.',
        },
        {
            question: 'Which number is prime?',
            options: ['4', '6', '8', '9'],
            correctAnswer: 'A',
            userAnswer: null,
            explanation: 'Four is not prime because it has factors other than one and itself.',
        },
    ]);

    assert.equal(review.questionReviewAvailable, true);
    assert.deepEqual(review.questionReview.map(({ status }) => status), [
        'correct',
        'incorrect',
        'unanswered',
    ]);
    assert.equal(review.questionReview[1].userAnswer, 'A');
    assert.equal(review.questionReview[1].correctAnswer, 'D');
    assert.equal(review.questionReview[0].explanation, 'Four is divisible by two.');
});

test('question review is unavailable when an attempt did not save submitted answers', () => {
    const review = buildQuestionReview([{
        question: 'Which number is even?',
        options: ['3', '4', '5', '7'],
        correctAnswer: 'B',
    }]);

    assert.deepEqual(review, {
        questionReviewAvailable: false,
        questionReview: [],
    });
});

test('active attempt serialization excludes correct answers and explanations', () => {
    const result = serializeAptitudeTest({
        status: 'in-progress',
        questions: [{
            question: 'Which number is even?',
            options: ['3', '4', '5', '7'],
            correctAnswer: 'B',
            userAnswer: 'A',
            isCorrect: false,
            explanation: 'Four is divisible by two.',
        }],
    });

    assert.equal(result.questionReviewAvailable, false);
    assert.deepEqual(result.questions[0], {
        question: 'Which number is even?',
        options: ['3', '4', '5', '7'],
    });
});