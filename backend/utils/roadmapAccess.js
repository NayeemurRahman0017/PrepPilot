export const toBasicRoadmapData = (roadmapData = {}) => {
    const stages = Object.entries(roadmapData.roadmap || {})
        .slice(0, 2)
        .map(([key, stage]) => [
            key,
            {
                title: stage.title || key,
                skills: Array.isArray(stage.skills) ? stage.skills.slice(0, 5) : [],
                actions: Array.isArray(stage.actions) ? stage.actions.slice(0, 3) : [],
                resources: Array.isArray(stage.resources) ? stage.resources.slice(0, 2) : [],
            },
        ]);

    return {
        title: roadmapData.title || 'Career roadmap',
        summary: roadmapData.summary || '',
        overview: roadmapData.overview || {},
        skillGap: {
            existingSkills: roadmapData.skillGap?.existingSkills || [],
            requiredSkills: roadmapData.skillGap?.requiredSkills || [],
            skillGap: roadmapData.skillGap?.skillGap || [],
            prioritySkills: [],
        },
        roadmap: Object.fromEntries(stages),
    };
};

export const getVisibleRoadmapData = (roadmap, planLevel) =>
    planLevel === 'advanced' && roadmap.roadmapLevel === 'advanced'
        ? roadmap.roadmapData
        : toBasicRoadmapData(roadmap.roadmapData);

export const serializeRoadmapForPlan = (roadmap, planLevel) => {
    const data = typeof roadmap.toObject === 'function' ? roadmap.toObject() : { ...roadmap };
    const roadmapData = getVisibleRoadmapData(data, planLevel);
    const validActions = new Set(
        Object.values(roadmapData.roadmap || {}).flatMap((stage) => stage.actions || [])
    );
    const completedItems = (data.progress?.completedItems || [])
        .filter((item) => validActions.has(item));
    const totalItems = validActions.size;

    return {
        ...data,
        roadmapLevel: planLevel === 'advanced' && data.roadmapLevel === 'advanced'
            ? 'advanced'
            : 'basic',
        roadmapData,
        progress: {
            ...data.progress,
            completedItems,
            progressPercentage: totalItems
                ? Math.round((completedItems.length / totalItems) * 100)
                : 0,
        },
    };
};
