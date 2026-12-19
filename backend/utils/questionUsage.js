import QuestionUsage from '../models/QuestionUsage.js';

export const getReservableQuestionCount = (requested, used, limit) => {
    if (!Number.isInteger(requested) || requested < 1) return 0;
    return Math.max(0, Math.min(requested, limit - used));
};

export const reserveGeneratedQuestions = async ({ userId, resumeId, requested, limit }) => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
        const usage = await QuestionUsage.findOne({ user: userId, resume: resumeId });
        const used = usage?.generatedCount || 0;
        const reserved = getReservableQuestionCount(requested, used, limit);

        if (reserved === 0) {
            return { allowed: false, used, remaining: Math.max(0, limit - used) };
        }

        if (!usage) {
            try {
                await QuestionUsage.create({
                    user: userId,
                    resume: resumeId,
                    generatedCount: reserved,
                });
                return {
                    allowed: true,
                    used: reserved,
                    remaining: Math.max(0, limit - reserved),
                    reserved,
                };
            } catch (error) {
                if (error.code !== 11000) throw error;
                continue;
            }
        }

        const updated = await QuestionUsage.findOneAndUpdate(
            { _id: usage._id, generatedCount: used },
            { $inc: { generatedCount: reserved } },
            { new: true }
        );

        if (updated) {
            return {
                allowed: true,
                used: updated.generatedCount,
                remaining: Math.max(0, limit - updated.generatedCount),
                reserved,
            };
        }
    }

    const error = new Error('Question usage changed concurrently. Please retry.');
    error.status = 409;
    throw error;
};

export const releaseGeneratedQuestions = async ({ userId, resumeId, count }) => {
    if (!count) return;

    const result = await QuestionUsage.updateOne(
        {
            user: userId,
            resume: resumeId,
            generatedCount: { $gte: count },
        },
        { $inc: { generatedCount: -count } }
    );

    if (result.matchedCount !== 1) {
        throw new Error('Unable to release reserved interview question usage');
    }
};
