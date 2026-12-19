import crypto from 'crypto';
import { generateCandidateMatchWithGemini } from './geminiHelper.js';

const clampPercentage = (value) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return null;
    return Math.min(100, Math.max(0, Math.round(number)));
};

const cleanTextArray = (value) => {
    if (!Array.isArray(value)) return [];
    return value
        .filter((item) => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 10);
};

export const hashCandidateEvidence = (value) => crypto
    .createHash('sha256')
    .update(String(value || ''))
    .digest('hex');

export const getCandidateProfileSnapshot = (user) => {
    if (!user) return {};
    return {
        jobTitle: user.jobTitle || '',
        bio: user.bio || '',
        skills: Array.isArray(user.skills) ? user.skills : [],
        languages: Array.isArray(user.languages) ? user.languages : [],
    };
};

export const normalizeCandidateMatch = (result) => {
    if (!result || typeof result !== 'object') {
        throw new TypeError('Candidate matching returned an invalid result');
    }

    const overallMatchPercentage = clampPercentage(
        result.overallMatchPercentage ?? result.overallScore
    );
    if (overallMatchPercentage === null) {
        throw new TypeError('Candidate matching returned an invalid overall percentage');
    }

    const sourceBreakdown = result.breakdown || {};
    const breakdown = {
        skills: clampPercentage(sourceBreakdown.skills ?? sourceBreakdown.technicalSkills) ?? 0,
        experience: clampPercentage(sourceBreakdown.experience ?? sourceBreakdown.workExperience) ?? 0,
        education: clampPercentage(sourceBreakdown.education) ?? 0,
        jobRequirements: clampPercentage(
            sourceBreakdown.jobRequirements ??
            (sourceBreakdown.responsibilities !== undefined && sourceBreakdown.otherRequirements !== undefined
                ? ((sourceBreakdown.responsibilities + sourceBreakdown.otherRequirements) / 2)
                : sourceBreakdown.responsibilities)
        ) ?? 0,
    };

    return {
        overallMatchPercentage,
        breakdown,
        explanation: typeof result.explanation === 'string'
            ? result.explanation.trim().slice(0, 2000)
            : '',
        strengths: cleanTextArray(result.strengths),
        missingOrWeakRequirements: cleanTextArray(
            result.missingOrWeakRequirements ?? result.improvements
        ),
    };
};

export const assessCandidateMatch = async ({
    resumeContent = '',
    profile = {},
    job,
}) => {
    if (!job || typeof job !== 'object') {
        throw new TypeError('A job record is required for candidate matching');
    }

    const evidenceParts = [
        typeof resumeContent === 'string' ? resumeContent : '',
        profile.jobTitle ? `Professional title: ${profile.jobTitle}` : '',
        Array.isArray(profile.skills) && profile.skills.length
            ? `Candidate skills: ${profile.skills.join(', ')}`
            : '',
        profile.bio ? `Professional summary: ${profile.bio}` : '',
    ];

    const result = await generateCandidateMatchWithGemini({
        resumeContent: evidenceParts.filter(Boolean).join('\n\n'),
        profile,
        job,
    });

    return normalizeCandidateMatch({
        ...result,
        strengths: result.strengths,
        missingOrWeakRequirements:
            result.missingOrWeakRequirements ?? result.improvements,
    });
};