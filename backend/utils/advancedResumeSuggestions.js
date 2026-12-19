export const normalizeAdvancedResumeSuggestions = (parsed) => {
    const sectionNames = ['skills', 'experience', 'achievements', 'formatting', 'readability'];
    const suggestions = Object.fromEntries(sectionNames.map((section) => [
        section,
        (Array.isArray(parsed?.[section]) ? parsed[section] : [])
            .filter((item) => item
                && typeof item.finding === 'string'
                && item.finding.trim()
                && typeof item.recommendation === 'string'
                && item.recommendation.trim()
                && typeof item.impact === 'string'
                && item.impact.trim())
            .slice(0, 4)
            .map(({ finding, recommendation, impact }) => ({
                finding: finding.trim(),
                recommendation: recommendation.trim(),
                impact: impact.trim(),
            })),
    ]));

    if (typeof parsed?.summary !== 'string'
        || !parsed.summary.trim()
        || !sectionNames.some((section) => suggestions[section].length)) {
        throw new Error('Gemini returned an invalid advanced resume suggestions response');
    }

    return {
        summary: parsed.summary.trim(),
        ...suggestions,
    };
};
