import assert from 'node:assert/strict';
import test from 'node:test';
import { hasFeature, resolveSubscription } from '../config/subscription.js';
import { requireAdvancedJobFilters, requireFeature } from '../middleware/subscription.js';
import Resume from '../models/Resume.js';
import User from '../models/User.js';
import { getReservableQuestionCount } from '../utils/questionUsage.js';
import { normalizeAdvancedResumeSuggestions } from '../utils/advancedResumeSuggestions.js';
import { getResumeFamilyId, getResumeIdsToRetain } from '../utils/resumeHistory.js';
import { serializeRoadmapForPlan } from '../utils/roadmapAccess.js';
import {
    getJSearchMonthlyRequestLimit,
    getJSearchUsagePeriodStart,
} from '../utils/jsearchUsage.js';
import { hasReachedSavedJobLimit } from '../utils/savedJobAccess.js';

const now = new Date('2026-12-01T00:00:00.000Z');

// Helpers and middleware resolve entitlements against the real clock, so any fixture
// that reaches them must stay in the future no matter when the suite runs.
const activePeriodEnd = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

test('users without a subscription receive Free entitlements', () => {
    const access = resolveSubscription({}, now);
    const user = new User({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password',
    });

    assert.equal(access.plan, 'free');
    assert.equal(access.entitlements.interviewQuestionsPerResume, 10);
    assert.equal(access.entitlements.resumeVersionLimit, 3);
    assert.equal(access.entitlements.prioritySupport, false);
    assert.equal(hasFeature({}, 'conceptExplanations', now), false);
    assert.equal(user.subscription.plan, 'free');
    assert.equal(user.subscription.status, 'free');
});

test('an active Premium subscription is honored only until its period end', () => {
    const user = {
        subscription: {
            plan: 'premium',
            status: 'active',
            currentPeriodEnd: '2026-12-02T00:00:00.000Z',
        },
    };

    assert.equal(resolveSubscription(user, now).plan, 'premium');
    assert.equal(resolveSubscription(user, now).entitlements.resumeVersionLimit, null);
    assert.equal(resolveSubscription(user, now).entitlements.prioritySupport, true);
    assert.equal(resolveSubscription(user, new Date('2026-12-03T00:00:00.000Z')).plan, 'free');
    assert.equal(
        resolveSubscription(user, new Date('2026-12-03T00:00:00.000Z')).status,
        'expired'
    );
});

test('a Premium subscription scheduled to cancel stays active until its period end', () => {
    const user = new User({
        name: 'Test User',
        email: 'scheduled-cancel@example.com',
        password: 'password',
        subscription: {
            plan: 'premium',
            status: 'active',
            currentPeriodEnd: '2026-12-02T00:00:00.000Z',
            cancelAtPeriodEnd: true,
        },
    });

    assert.equal(user.subscription.cancelAtPeriodEnd, true);
    assert.equal(resolveSubscription(user, now).plan, 'premium');
    assert.equal(
        resolveSubscription(user, new Date('2026-12-03T00:00:00.000Z')).plan,
        'free'
    );
});

test('inactive or undated Premium records fall back to Free', () => {
    const pastDue = {
        subscription: {
            plan: 'premium',
            status: 'past_due',
            currentPeriodEnd: '2026-12-02T00:00:00.000Z',
        },
    };
    const missingEnd = {
        subscription: {
            plan: 'premium',
            status: 'active',
        },
    };

    assert.equal(resolveSubscription(pastDue, now).plan, 'free');
    assert.equal(resolveSubscription(missingEnd, now).plan, 'free');
});

test('Free saved jobs stop at five while Premium saved jobs are unlimited', () => {
    const freeUser = {};
    const premiumUser = {
        subscription: {
            plan: 'premium',
            status: 'active',
            currentPeriodEnd: activePeriodEnd,
        },
    };

    assert.equal(resolveSubscription(freeUser, now).entitlements.savedJobLimit, 5);
    assert.equal(hasReachedSavedJobLimit(freeUser, 4), false);
    assert.equal(hasReachedSavedJobLimit(freeUser, 5), true);
    assert.equal(resolveSubscription(premiumUser, now).entitlements.savedJobLimit, null);
    assert.equal(hasReachedSavedJobLimit(premiumUser, 5), false);
});

test('feature middleware blocks Premium-only access and permits Free entitlements', () => {
    const invoke = (middleware, user) => {
        let nextCalled = false;
        let response;
        const res = {
            status(status) {
                response = { status };
                return this;
            },
            json(body) {
                response.body = body;
                return response;
            },
        };

        middleware({ user }, res, () => {
            nextCalled = true;
        });

        return { nextCalled, response };
    };

    const freeUser = {};
    assert.equal(invoke(requireFeature('atsScore'), freeUser).nextCalled, true);

    const blocked = invoke(requireFeature('conceptExplanations'), freeUser);
    assert.equal(blocked.nextCalled, false);
    assert.equal(blocked.response.status, 403);
    assert.equal(blocked.response.body.code, 'FEATURE_NOT_AVAILABLE');

    const premiumUser = {
        subscription: {
            plan: 'premium',
            status: 'active',
            currentPeriodEnd: activePeriodEnd,
        },
    };
    assert.equal(invoke(requireFeature('conceptExplanations'), premiumUser).nextCalled, true);
});

test('middleware rejects feature names that are not boolean entitlements', () => {
    assert.throws(() => requireFeature('interviewQuestionsPerResume'), /Unknown boolean subscription feature/);
});

test('Free job search allows basic queries and blocks advanced filters', () => {
    const invoke = (user, query) => {
        let nextCalled = false;
        let response;
        const res = {
            status(status) {
                response = { status };
                return this;
            },
            json(body) {
                response.body = body;
                return response;
            },
        };
        requireAdvancedJobFilters({ method: 'GET', user, query }, res, () => {
            nextCalled = true;
        });
        return { nextCalled, response };
    };

    assert.equal(invoke({}, { query: 'developer', datePosted: 'all' }).nextCalled, true);
    const blocked = invoke({}, { query: 'developer', remoteJobsOnly: 'true' });
    assert.equal(blocked.nextCalled, false);
    assert.equal(blocked.response.status, 403);
    assert.equal(blocked.response.body.feature, 'advancedJobFilters');

    const premiumUser = {
        subscription: {
            plan: 'premium',
            status: 'active',
            currentPeriodEnd: activePeriodEnd,
        },
    };
    assert.equal(
        invoke(premiumUser, { query: 'developer', remoteJobsOnly: 'true' }).nextCalled,
        true
    );
});

test('JSearch usage periods and optional monthly cap are normalized', () => {
    assert.equal(
        getJSearchUsagePeriodStart(new Date('2026-12-20T12:00:00.000Z')).toISOString(),
        '2026-12-01T00:00:00.000Z'
    );
    assert.equal(getJSearchMonthlyRequestLimit('500'), 500);
    assert.equal(getJSearchMonthlyRequestLimit('0'), null);
    assert.equal(getJSearchMonthlyRequestLimit('invalid'), null);
});

test('interview question reservations never exceed the current plan limit', () => {
    assert.equal(getReservableQuestionCount(8, 0, 10), 8);
    assert.equal(getReservableQuestionCount(8, 9, 10), 1);
    assert.equal(getReservableQuestionCount(8, 10, 10), 0);
    assert.equal(getReservableQuestionCount(25, 0, 20), 20);
});

test('resume retention keeps the active version and all Premium history', () => {
    const resumes = ['v5', 'v4', 'v3', 'v2', 'v1'].map((_id) => ({ _id }));

    const freeIds = getResumeIdsToRetain(resumes, 'v1', 3);
    assert.deepEqual([...freeIds], ['v1', 'v5', 'v4']);

    const premiumIds = getResumeIdsToRetain(resumes, 'v1', null);
    assert.equal(premiumIds.size, 5);
});

test('resume history versions share one question-usage family', () => {
    const firstVersion = { _id: 'family-1' };
    const secondVersion = { _id: 'version-2', resumeFamilyId: 'family-1' };

    assert.equal(getResumeFamilyId(firstVersion), 'family-1');
    assert.equal(getResumeFamilyId(secondVersion), 'family-1');

    const newResume = new Resume({
        user: '507f1f77bcf86cd799439011',
        title: 'Resume',
        content: 'Resume content',
    });
    assert.equal(newResume.resumeFamilyId.toString(), newResume._id.toString());
});

test('Free roadmap access strips advanced sections and hidden progress', () => {
    const roadmap = {
        roadmapLevel: 'advanced',
        roadmapData: {
            title: 'Career roadmap',
            summary: 'A plan',
            skillGap: { existingSkills: ['JS'], requiredSkills: ['Testing'], skillGap: ['Testing'] },
            roadmap: {
                stage1: { title: 'Start', actions: ['Learn testing', 'Build a test'] },
                stage2: { title: 'Practice', actions: ['Test a project'] },
                stage3: { title: 'Advanced', actions: ['Lead a project'] },
            },
            milestones: { month1: { title: 'Milestone' } },
            learningResources: { courses: ['Advanced course'] },
        },
        progress: {
            completedItems: ['Learn testing', 'Lead a project'],
            progressPercentage: 50,
        },
    };

    const freeRoadmap = serializeRoadmapForPlan(roadmap, 'basic');

    assert.equal(freeRoadmap.roadmapLevel, 'basic');
    assert.deepEqual(Object.keys(freeRoadmap.roadmapData.roadmap), ['stage1', 'stage2']);
    assert.equal('milestones' in freeRoadmap.roadmapData, false);
    assert.equal('learningResources' in freeRoadmap.roadmapData, false);
    assert.deepEqual(freeRoadmap.progress.completedItems, ['Learn testing']);
    assert.equal(freeRoadmap.progress.progressPercentage, 33);
});

test('advanced resume suggestions are validated and bounded by section', () => {
    const item = { finding: 'Finding', recommendation: 'Action', impact: 'Benefit' };
    const result = normalizeAdvancedResumeSuggestions({
        summary: '  Review  ',
        skills: Array.from({ length: 6 }, () => item),
    });

    assert.equal(result.summary, 'Review');
    assert.equal(result.skills.length, 4);
    assert.throws(
        () => normalizeAdvancedResumeSuggestions({ summary: 'No usable recommendations' }),
        /invalid advanced resume suggestions response/
    );
});