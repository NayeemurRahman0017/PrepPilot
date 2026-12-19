import { PLAN_ENTITLEMENTS, resolveSubscription } from '../config/subscription.js';

export const requireFeature = (feature) => {
    const freeEntitlements = PLAN_ENTITLEMENTS.free;
    const premiumEntitlements = PLAN_ENTITLEMENTS.premium;
    const isBooleanEntitlement = typeof freeEntitlements[feature] === 'boolean'
        && typeof premiumEntitlements[feature] === 'boolean';

    if (!isBooleanEntitlement) {
        throw new Error(`Unknown boolean subscription feature: ${feature}`);
    }

    return (req, res, next) => {
        const access = resolveSubscription(req.user);
        if (access.entitlements[feature] === true) {
            return next();
        }

        return res.status(403).json({
            success: false,
            code: 'FEATURE_NOT_AVAILABLE',
            message: 'This feature requires a Premium subscription',
            feature,
            plan: access.plan,
            requiredPlan: 'premium',
        });
    };
};

const requestsAdvancedJobFilters = (filters = {}) => (
    Boolean(filters.experienceLevel)
    || (filters.datePosted && filters.datePosted !== 'all')
    || filters.remoteJobsOnly === true
    || filters.remoteJobsOnly === 'true'
    || Boolean(filters.salaryMin)
    || ['salary', 'match'].includes(filters.sortBy)
    || (Number.isFinite(Number(filters.minMatch)) && Number(filters.minMatch) > 0)
);

export const requireAdvancedJobFilters = (req, res, next) => {
    if (
        resolveSubscription(req.user).entitlements.advancedJobFilters
        || !requestsAdvancedJobFilters(req.method === 'GET' ? req.query : req.body)
    ) {
        return next();
    }

    return res.status(403).json({
        success: false,
        code: 'FEATURE_NOT_AVAILABLE',
        message: 'Advanced job filters require a Premium subscription.',
        feature: 'advancedJobFilters',
        plan: 'free',
        requiredPlan: 'premium',
    });
};