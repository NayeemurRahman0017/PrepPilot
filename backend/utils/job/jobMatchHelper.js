import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import config from '../../config/constants.js';
import { parseResumeText } from './resumeParser.js';

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const getModel = () => {
    return genAI.getGenerativeModel({
        model: process.env.GEMINI_MODEL || 'gemini-3.6-flash',
        generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
    });
};

// Fast rule-based scoring before invoking the AI model for semantic adjustments.
const computeRuleBasedMatch = (resumeProfile, job) => {
    const jobDescription = (
        (job.job_description || '') +
        ' ' +
        (job.job_highlights?.Qualifications || []).join(' ') +
        ' ' +
        (job.job_highlights?.Responsibilities || []).join(' ')
    ).toLowerCase();

    const jobTitle = (job.job_title || '').toLowerCase();

    const userSkills = [
        ...(resumeProfile.skills.technical || []),
        ...(resumeProfile.skills.tools || []),
    ].map((s) => s.toLowerCase());

    const matchedSkills = userSkills.filter((skill) => {
        if (!skill) return false;
        return jobDescription.includes(skill) || jobTitle.includes(skill);
    });

    // Keep the skill dictionary focused on common technical requirements for a meaningful match signal.
    const commonSkills = [
        'javascript', 'typescript', 'react', 'node', 'python', 'java', 'c++', 'c#', 'php', 'ruby', 'go', 'rust', 'swift', 'kotlin', 'mongodb', 'postgresql', 'mysql', 'redis', 'elasticsearch', 'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'html', 'css', 'tailwind', 'bootstrap', 'sass', 'django', 'flask', 'express', 'next.js', 'nuxt', 'vue', 'angular', 'graphql', 'rest', 'grpc', 'websocket', 'git', 'jenkins', 'github actions', 'ci/cd', 'figma', 'sketch', 'adobe xd', 'tensorflow', 'pytorch', 'pandas', 'numpy', 'scikit-learn', 'machine learning', 'deep learning', 'nlp', 'computer vision',
    ];

    const requiredSkills = commonSkills.filter((s) => jobDescription.includes(s));
    const missingSkills = requiredSkills.filter(
        (s) => !userSkills.some((us) => us.includes(s) || s.includes(us))
    );

    const skillsScore = requiredSkills.length > 0
        ? Math.round((matchedSkills.length / requiredSkills.length) * 100)
        : 50;

    const userYears = resumeProfile.yearsOfExperience || 0;
    const requiredYearsMatch = jobDescription.match(/(\d+)\+?\s*(?:years|yrs)/);
    const requiredYears = requiredYearsMatch ? parseInt(requiredYearsMatch[1]) : 0;

    let experienceScore = 100;
    if (requiredYears > 0) {
        if (userYears >= requiredYears) experienceScore = 100;
        else if (userYears >= requiredYears * 0.7) experienceScore = 70;
        else if (userYears >= requiredYears * 0.5) experienceScore = 50;
        else experienceScore = 30;
    }

    const jobEducation = jobDescription.includes('bachelor') || jobDescription.includes("bachelor's")
        ? 'bachelor'
        : jobDescription.includes('master')
            ? 'master'
            : jobDescription.includes('phd')
                ? 'phd'
                : '';

    const userHasBachelor = (resumeProfile.education || []).some(
        (e) =>
            /bachelor|b\.?s|b\.?a|b\.?tech|b\.?e/i.test(e.degree || '')
    );
    const userHasMaster = (resumeProfile.education || []).some(
        (e) => /master|m\.?s|m\.?a|m\.?tech/i.test(e.degree || '')
    );

    let educationScore = 70;
    if (jobEducation === 'bachelor' && userHasBachelor) educationScore = 100;
    else if (jobEducation === 'master' && userHasMaster) educationScore = 100;
    else if (jobEducation === 'master' && userHasBachelor) educationScore = 60;
    else if (!jobEducation) educationScore = 75;

    // Compare responsibility keywords to the candidate's prior work history for overlap.
    const userExperienceText = (resumeProfile.experience || [])
        .map((e) => `${e.title} ${e.description || ''} ${(e.achievements || []).join(' ')}`)
        .join(' ')
        .toLowerCase();

    const responsibilities = job.job_highlights?.Responsibilities || [];
    let responsibilitiesScore = 60;
    if (responsibilities.length > 0) {
        const matched = responsibilities.filter((r) => {
            const words = r.toLowerCase().split(/\s+/).filter((w) => w.length > 4);
            return words.some((w) => userExperienceText.includes(w));
        });
        responsibilitiesScore = Math.round((matched.length / responsibilities.length) * 100);
    }

    const otherScore = 75;

    const w = config.MATCH_SCORE_WEIGHTS;
    const overallScore = Math.round(
        (skillsScore * w.technicalSkills +
            experienceScore * w.workExperience +
            educationScore * w.education +
            responsibilitiesScore * w.responsibilities +
            otherScore * w.otherRequirements) /
        100
    );

    return {
        overallScore,
        breakdown: {
            technicalSkills: skillsScore,
            workExperience: experienceScore,
            education: educationScore,
            responsibilities: responsibilitiesScore,
            otherRequirements: otherScore,
        },
        matchedSkills: matchedSkills.slice(0, 15),
        missingSkills: missingSkills.slice(0, 15),
    };
};

// Use the AI model only as a semantic adjustment layer on top of the deterministic scoring.
const computeAIMatch = async (resumeProfile, job, ruleResult, strictAI = false) => {
    try {
        const model = getModel();

        const prompt = `You are an expert technical recruiter. Analyze the match between this resume and job.

RESUME SUMMARY:
Name: ${resumeProfile.name || 'Candidate'}
Experience: ${resumeProfile.yearsOfExperience || 0} years
Skills: ${(resumeProfile.skills.technical || []).join(', ')}
Tools: ${(resumeProfile.skills.tools || []).join(', ')}
Recent Roles: ${(resumeProfile.experience || []).slice(0, 2).map(e => `${e.title} at ${e.company}`).join('; ')}
Education: ${(resumeProfile.education || []).map(e => e.degree).join(', ')}

JOB:
Title: ${job.job_title}
Company: ${job.employer_name}
Location: ${job.job_city || job.job_country}
Description: ${(job.job_description || '').substring(0, 2000)}
Qualifications: ${(job.job_highlights?.Qualifications || []).join('; ')}
Responsibilities: ${(job.job_highlights?.Responsibilities || []).join('; ')}

Initial rule-based score: ${ruleResult.overallScore}%

Return a JSON object only (no markdown):
{
  "adjustedScore": 78,
  "explanation": "2-3 sentence explanation of why this is/isn't a good match",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "improvements": ["gap 1", "gap 2"],
  "recommendations": ["actionable rec 1", "actionable rec 2"]
}

The adjustedScore should be the rule score adjusted by ±15 max based on semantic understanding.`;

        const result = await model.generateContent(prompt);
        const text = result.response.text();
        const cleanText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        const jsonMatch = cleanText.match(/\{[\s\S]*\}/);

        if (!jsonMatch) throw new Error('Invalid AI response');

        const aiResult = JSON.parse(jsonMatch[0]);

        // Blend the deterministic rule score with the AI-adjusted score, keeping the final value bounded.
        const blendedScore = Math.round(
            ruleResult.overallScore * 0.7 + (aiResult.adjustedScore || ruleResult.overallScore) * 0.3
        );

        return {
            ...ruleResult,
            overallScore: Math.min(100, Math.max(0, blendedScore)),
            explanation: aiResult.explanation || '',
            strengths: aiResult.strengths || [],
            improvements: aiResult.improvements || [],
            recommendations: aiResult.recommendations || [],
        };
    } catch (error) {
        console.error('AI Match Error:', error.message);
        if (strictAI) throw error;
        return {
            ...ruleResult,
            explanation: `Based on your skills and experience, this role appears to be a ${getMatchLabel(ruleResult.overallScore)}.`,
            strengths: ruleResult.matchedSkills.slice(0, 3),
            improvements: ruleResult.missingSkills.slice(0, 3),
            recommendations: ruleResult.missingSkills.slice(0, 2).map(s => `Consider learning ${s}`),
        };
    }
};

const getMatchLabel = (score) => {
    if (score >= 80) return 'excellent match';
    if (score >= 60) return 'good match';
    if (score >= 40) return 'moderate match';
    return 'low match';
};

export const matchResumeToJob = async (resumeContent, job, options = {}) => {
    const { skipAI = false, strictAI = false } = options;

    // Parse the resume once and reuse the extracted profile for both scoring paths.
    const resumeProfile = parseResumeText(resumeContent);

    const ruleResult = computeRuleBasedMatch(resumeProfile, job);

    if (skipAI) {
        return {
            ...ruleResult,
            explanation: `Rule-based match: ${getMatchLabel(ruleResult.overallScore)}`,
            strengths: ruleResult.matchedSkills.slice(0, 3),
            improvements: ruleResult.missingSkills.slice(0, 3),
            recommendations: [],
        };
    }

    return await computeAIMatch(resumeProfile, job, ruleResult, strictAI);
};

export const getMatchCategory = (score) => {
    if (score >= 80) return { label: 'Excellent Match', color: 'green' };
    if (score >= 60) return { label: 'Good Match', color: 'blue' };
    if (score >= 40) return { label: 'Moderate Match', color: 'yellow' };
    return { label: 'Low Match', color: 'red' };
};

export default { matchResumeToJob, getMatchCategory };