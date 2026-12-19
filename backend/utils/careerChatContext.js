import AptitudeTest from '../models/AptitudeTest.js';
import Resume from '../models/Resume.js';
import Roadmap from '../models/Roadmap.js';
import { resolveSubscription } from '../config/subscription.js';
import { CAREER_CHAT_CONFIG } from '../config/careerChat.js';
import { buildQuestionReview } from './aptitudeReview.js';
import { getVisibleRoadmapData } from './roadmapAccess.js';

const truncate = (value, maxLength) => (
    typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
);

const normalizeList = (value, maxItems = 20) => (
    Array.isArray(value)
        ? value
            .filter((item) => typeof item === 'string' && item.trim())
            .slice(0, maxItems)
            .map((item) => truncate(item, 300))
        : []
);

const isResumeQuestion = (question) =>
    /\b(resume|cv|ats|my background|my skills|skill gap|skills gap)\b/i.test(question);

const isAptitudeQuestion = (question) =>
    /\b(aptitude|assessment|test result|test score|wrong answer|incorrect answer|question review)\b/i.test(question);

const asksForQuestionReview = (question) =>
    /\b(incorrect|wrong|missed|review|explain.*answer|answer key)\b/i.test(question);

const isRoadmapQuestion = (question) =>
    /\b(roadmap|career path|career plan|plan progress|roadmap progress|target role)\b/i.test(question);

const isPersonalizedCareerQuestion = (question) =>
    /\b(personal|based on (?:my|me)|for me|my (?:skills|experience|profile|career|background)|suggest.*(?:career|role|job))\b/i.test(question);

const formatContext = (sections) => {
    const context = sections.join('\n\n');
    return context.slice(0, CAREER_CHAT_CONFIG.maxContextChars);
};

const getProfileContext = (user, question) => {
    const profile = {
        currentRole: truncate(user.jobTitle, 200),
        skills: normalizeList(user.skills, 30),
    };

    if (/\b(location|local|near me|relocat)\b/i.test(question)) {
        profile.location = truncate(user.location, 200);
    }

    if (/\b(language|languages|multilingual)\b/i.test(question)) {
        profile.languages = normalizeList(user.languages, 15);
    }

    const hasProfileData = profile.currentRole
        || profile.skills.length
        || profile.location
        || profile.languages?.length;

    return hasProfileData
        ? `Relevant profile details:\n${JSON.stringify(profile)}`
        : 'No current role or skills are available in the user profile.';
};

const getResumeContext = async (user, question) => {
    const resume = await Resume.findOne({
        user: user._id,
        isActive: true,
    })
        .sort({ createdAt: -1 })
        .select('title content atsScore atsReport updatedAt')
        .lean();

    if (!resume) {
        return 'No active resume is available for this user.';
    }

    const includeContent = !/\b(ats score|score|keyword|formatting|readability)\b/i.test(question);
    const atsReport = resume.atsReport || {};
    const context = {
        title: truncate(resume.title, 120),
        atsScore: Number.isFinite(Number(resume.atsScore)) ? Number(resume.atsScore) : null,
        atsReport: {
            keywords: normalizeList(atsReport.keywords),
            missingKeywords: normalizeList(atsReport.missingKeywords),
            suggestions: normalizeList(atsReport.suggestions, 10),
            formatting: truncate(atsReport.formatting, 500),
            readability: truncate(atsReport.readability, 500),
            overallFeedback: truncate(atsReport.overallFeedback, 1000),
        },
    };

    if (includeContent) {
        context.content = truncate(resume.content, 6000);
    }

    return `Most recent active resume:\n${JSON.stringify(context)}`;
};

const getAptitudeContext = async (user, question) => {
    const wantsReview = asksForQuestionReview(question);
    const fields = [
        'score',
        'totalQuestions',
        'percentage',
        'categoryBreakdown',
        'strongAreas',
        'improvementAreas',
        'careerPaths',
        'recommendations',
        'completedAt',
    ];
    if (wantsReview) fields.push('questions');

    const test = await AptitudeTest.findOne({
        user: user._id,
        status: 'completed',
    })
        .sort({ completedAt: -1, createdAt: -1 })
        .select(fields.join(' '))
        .lean();
    if (!test) {
        return 'No completed aptitude assessment is available for this user.';
    }

    const context = {
        score: test.score,
        totalQuestions: test.totalQuestions,
        percentage: test.percentage,
        categoryBreakdown: test.categoryBreakdown || {},
        strongAreas: normalizeList(test.strongAreas),
        improvementAreas: normalizeList(test.improvementAreas),
        careerPaths: Array.isArray(test.careerPaths) ? test.careerPaths.slice(0, 5) : [],
        recommendations: normalizeList(test.recommendations, 10),
        completedAt: test.completedAt,
    };

    if (wantsReview) {
        const review = buildQuestionReview(test.questions);
        context.questionReviewAvailable = review.questionReviewAvailable;
        context.questionReview = review.questionReviewAvailable
            ? review.questionReview
                .filter((item) => item.status !== 'correct')
                .slice(0, 20)
            : [];
        if (!review.questionReviewAvailable) {
            context.reviewNote = 'Saved answer review data is unavailable for this assessment.';
        }
    }

    return `Most recent completed aptitude assessment:\n${JSON.stringify(context)}`;
};

const getRoadmapContext = async (user) => {
    const roadmap = await Roadmap.findOne({
        user: user._id,
        isActive: true,
    })
        .sort({ createdAt: -1 })
        .select('targetRole currentRole currentSkills currentExperience roadmapLevel roadmapData progress updatedAt')
        .lean();

    if (!roadmap) {
        return 'No active career roadmap is available for this user.';
    }

    const planLevel = resolveSubscription(user).entitlements.roadmapLevel;
    const visibleRoadmapData = getVisibleRoadmapData(roadmap, planLevel);

    return `Most recent career roadmap (subscription-visible details only):\n${JSON.stringify({
        targetRole: truncate(roadmap.targetRole, 200),
        currentRole: truncate(roadmap.currentRole, 200),
        currentSkills: truncate(roadmap.currentSkills, 2000),
        currentExperience: truncate(roadmap.currentExperience, 1000),
        roadmapData: visibleRoadmapData,
        progress: {
            completedItems: normalizeList(roadmap.progress?.completedItems, 50),
            progressPercentage: Number(roadmap.progress?.progressPercentage) || 0,
        },
    })}`;
};

export const getCareerChatContext = async ({ user, question }) => {
    const sections = [];

    if (isPersonalizedCareerQuestion(question)) {
        sections.push(getProfileContext(user, question));
    }

    if (isResumeQuestion(question)) {
        sections.push(await getResumeContext(user, question));
    }

    if (isAptitudeQuestion(question)) {
        sections.push(await getAptitudeContext(user, question));
    }

    if (isRoadmapQuestion(question)) {
        sections.push(await getRoadmapContext(user));
    }

    return formatContext(sections);
};