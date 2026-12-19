export const PLAN_ENTITLEMENTS = Object.freeze({
    free: Object.freeze({
        atsScore: true,
        aptitudeTests: true,
        basicResumeSuggestions: true,
        advancedResumeSuggestions: false,
        interviewQuestionsPerResume: 10,
        conceptExplanations: false,
        jobDescriptionMatching: false,
        resumeVersionLimit: 3,
        aiResumeRewrite: false,
        customInterviewQuestions: false,
        prioritySupport: false,
        pdfExport: true,
        roadmapLevel: 'basic',
        platformJobBrowsing: true,
        externalJobBrowsing: true,
        aiJobMatching: false,
        advancedJobFilters: false,
        unlimitedSavedJobs: false,
        savedJobLimit: 5,
    }),
    premium: Object.freeze({
        atsScore: true,
        aptitudeTests: true,
        basicResumeSuggestions: true,
        advancedResumeSuggestions: true,
        interviewQuestionsPerResume: 20,
        conceptExplanations: true,
        jobDescriptionMatching: true,
        resumeVersionLimit: null,
        aiResumeRewrite: true,
        customInterviewQuestions: true,
        prioritySupport: true,
        pdfExport: true,
        roadmapLevel: 'advanced',
        platformJobBrowsing: true,
        externalJobBrowsing: true,
        aiJobMatching: true,
        advancedJobFilters: true,
        unlimitedSavedJobs: true,
        savedJobLimit: null,
    }),
});

const ACTIVE_SUBSCRIPTION_STATUSES = new Set(['active', 'trialing']);

export const resolveSubscription = (user, now = new Date()) => {
    const subscription = user?.subscription || {};
    const periodEnd = subscription.currentPeriodEnd
        ? new Date(subscription.currentPeriodEnd)
        : null;
    const hasValidPeriodEnd = periodEnd && !Number.isNaN(periodEnd.getTime());
    const isPremium = subscription.plan === 'premium'
        && ACTIVE_SUBSCRIPTION_STATUSES.has(subscription.status)
        && hasValidPeriodEnd
        && periodEnd > now;

    return {
        plan: isPremium ? 'premium' : 'free',
        status: subscription.plan === 'premium' && !isPremium
            && ACTIVE_SUBSCRIPTION_STATUSES.has(subscription.status)
            ? 'expired'
            : subscription.status || 'free',
        currentPeriodEnd: hasValidPeriodEnd ? periodEnd : null,
        entitlements: PLAN_ENTITLEMENTS[isPremium ? 'premium' : 'free'],
    };
};

export const hasFeature = (user, feature, now = new Date()) =>
    resolveSubscription(user, now).entitlements[feature] === true;