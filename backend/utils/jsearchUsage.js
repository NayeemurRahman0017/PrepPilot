import JSearchUsage from '../models/JSearchUsage.js';
import config from '../config/constants.js';

export const getJSearchUsagePeriodStart = (date = new Date()) =>
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));

export const getJSearchMonthlyRequestLimit = (configuredLimit) => {
    const limit = Number(configuredLimit);
    return Number.isSafeInteger(limit) && limit > 0 ? limit : null;
};

export const reserveJSearchRequest = async (requestType) => {
    const requestField = {
        search: 'searchRequestCount',
        details: 'detailRequestCount',
    }[requestType];
    if (!requestField) throw new Error('Unsupported JSearch request type');

    const periodStart = getJSearchUsagePeriodStart();
    const monthlyLimit = getJSearchMonthlyRequestLimit(config.JSEARCH_MONTHLY_REQUEST_LIMIT);

    for (let attempt = 0; attempt < 5; attempt += 1) {
        const criteria = { periodStart };
        if (monthlyLimit) criteria.requestCount = { $lt: monthlyLimit };

        const updated = await JSearchUsage.findOneAndUpdate(
            criteria,
            { $inc: { requestCount: 1, [requestField]: 1 } },
            { new: true }
        );
        if (updated) return updated.requestCount;

        const existing = await JSearchUsage.findOne({ periodStart }).select('requestCount');
        if (existing) {
            if (monthlyLimit && existing.requestCount >= monthlyLimit) {
                const error = new Error('The external job-search quota is temporarily exhausted.');
                error.statusCode = 429;
                error.code = 'JSEARCH_MONTHLY_LIMIT';
                throw error;
            }
            continue;
        }

        try {
            const created = await JSearchUsage.create({
                periodStart,
                requestCount: 1,
                [requestField]: 1,
            });
            return created.requestCount;
        } catch (error) {
            if (error.code !== 11000) throw error;
        }
    }

    throw new Error('Could not reserve external job-search quota after concurrent updates.');
};
