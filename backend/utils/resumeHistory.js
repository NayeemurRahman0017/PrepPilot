export const getResumeFamilyId = (resume) =>
    resume.resumeFamilyId || resume._id;

export const getResumeIdsToRetain = (resumes, activeResumeId, limit) => {
    const resumeIds = resumes.map((resume) => resume._id.toString());
    if (limit === null) return new Set(resumeIds);

    const activeId = activeResumeId.toString();
    return new Set([
        activeId,
        ...resumeIds.filter((id) => id !== activeId),
    ].slice(0, limit));
};
