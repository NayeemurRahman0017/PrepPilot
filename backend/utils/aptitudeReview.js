export const buildQuestionReview = (questions) => {
    if (!Array.isArray(questions) || questions.length === 0) {
        return { questionReviewAvailable: false, questionReview: [] };
    }

    const hasCompleteAttemptData = questions.every((question) => (
        typeof question.question === 'string'
        && question.question.trim()
        && typeof question.correctAnswer === 'string'
        && question.correctAnswer.trim()
        && question.userAnswer !== undefined
        && (question.userAnswer === null || typeof question.userAnswer === 'string')
    ));

    if (!hasCompleteAttemptData) {
        return { questionReviewAvailable: false, questionReview: [] };
    }

    return {
        questionReviewAvailable: true,
        questionReview: questions.map((question, index) => {
            const userAnswer = typeof question.userAnswer === 'string' && question.userAnswer.trim()
                ? question.userAnswer.trim()
                : null;
            const correctAnswer = question.correctAnswer.trim();

            return {
                questionNumber: index + 1,
                question: question.question,
                options: Array.isArray(question.options) ? question.options : [],
                userAnswer,
                correctAnswer,
                status: userAnswer === null
                    ? 'unanswered'
                    : userAnswer === correctAnswer ? 'correct' : 'incorrect',
                explanation: typeof question.explanation === 'string' ? question.explanation : '',
            };
        }),
    };
};

export const serializeAptitudeTest = (test) => {
    const testData = typeof test.toObject === 'function' ? test.toObject() : test;

    if (testData.status === 'completed') {
        return {
            ...testData,
            ...buildQuestionReview(testData.questions),
        };
    }

    return {
        ...testData,
        questions: Array.isArray(testData.questions)
            ? testData.questions.map((question) => {
                const safeQuestion = { ...question };
                delete safeQuestion.correctAnswer;
                delete safeQuestion.explanation;
                delete safeQuestion.userAnswer;
                delete safeQuestion.isCorrect;
                return safeQuestion;
            })
            : [],
        questionReviewAvailable: false,
    };
};