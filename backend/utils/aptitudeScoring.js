export const calculateAptitudeScore = (questions, userAnswers) => {
    let totalScore = 0;
    const categoryBreakdown = {};

    questions.forEach((question, index) => {
        const category = question.category || 'General';
        const isCorrect = userAnswers[index] === question.correctAnswer;

        if (isCorrect) totalScore += 1;
        if (!categoryBreakdown[category]) {
            categoryBreakdown[category] = { correct: 0, total: 0 };
        }

        categoryBreakdown[category].total += 1;
        if (isCorrect) categoryBreakdown[category].correct += 1;
    });

    Object.values(categoryBreakdown).forEach((category) => {
        category.percentage = Math.round((category.correct / category.total) * 100);
    });

    const categories = Object.keys(categoryBreakdown);
    const strongAreas = categories.filter((category) => categoryBreakdown[category].percentage >= 80);
    const improvementAreas = categories.filter((category) => categoryBreakdown[category].percentage < 60);

    return {
        totalScore,
        totalQuestions: questions.length,
        percentage: questions.length ? Math.round((totalScore / questions.length) * 100) : 0,
        categoryBreakdown,
        strongAreas,
        improvementAreas,
    };
};
