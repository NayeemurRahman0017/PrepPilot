import { resolveSubscription } from '../config/subscription.js';

export const hasReachedSavedJobLimit = (user, savedJobCount) => {
    const limit = resolveSubscription(user).entitlements.savedJobLimit;
    return limit !== null && savedJobCount >= limit;
};
