import LoadingSpinner from '../common/LoadingSpinner';

interface Resume {
    _id: string;
    title: string;
    version: number;
    atsScore?: number;
    content?: string;
}

interface ResumeSummary {
    yearsOfExperience?: number;
    skills?: string[];
    targetRole?: string;
}

interface ResumeSelectorProps {
    resumes: Resume[];
    selectedResumeId: string;
    onSelectResume: (id: string) => void;
    onGenerate: () => void;
    onClose: () => void;
    loading: boolean;
    jobRole: string;
    setJobRole: (value: string) => void;
    jobDescription: string;
    setJobDescription: (value: string) => void;
    resumeSummary?: ResumeSummary | null;
}

const ResumeSelector = ({
    resumes,
    selectedResumeId,
    onSelectResume,
    onGenerate,
    onClose,
    loading,
    jobRole,
    setJobRole,
    jobDescription,
    setJobDescription,
    resumeSummary,
}: ResumeSelectorProps) => {
    const selectedResume = resumes.find(
        (r) => r._id === selectedResumeId
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-2xl max-h-[90vh] mx-4 overflow-y-auto rounded-2xl border border-base-300 bg-base-100 p-6 text-base-content shadow-2xl animate-slide-up sm:p-8">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold">Generate Questions from Resume</h2>
                    <button
                        onClick={onClose}
                        className="btn btn-ghost btn-sm btn-square text-base-content/60"
                        aria-label="Close resume selector"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="space-y-6">
                    {/* Resume Selection */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-base-content/70">
                            Select Resume
                        </label>
                        <div className="grid grid-cols-1 gap-2">
                            {resumes.length === 0 ? (
                                <p className="text-sm text-base-content/60">No resumes found. Please create a resume first.</p>
                            ) : (
                                resumes.map((resume) => (
                                    <button
                                        key={resume._id}
                                        onClick={() => onSelectResume(resume._id)}
                                        className={`w-full rounded-lg border-2 p-3 text-left transition-colors ${selectedResumeId === resume._id
                                            ? 'border-primary bg-primary/10 ring-1 ring-primary/40'
                                            : 'border-base-300 bg-base-200 hover:border-primary/50 hover:bg-base-300'
                                            }`}
                                        aria-pressed={selectedResumeId === resume._id}
                                    >
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <p className="font-medium">{resume.title}</p>
                                                <p className="text-xs text-base-content/60">
                                                    v{resume.version} • {resume.atsScore || 0}% ATS Score
                                                </p>
                                            </div>
                                            {selectedResumeId === resume._id && (
                                                <svg className="w-5 h-5 text-primary" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                                </svg>
                                            )}
                                        </div>
                                        <p className="mt-1 truncate text-xs text-base-content/60">
                                            {resume.content?.substring(0, 100)}...
                                        </p>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Resume Summary Preview */}
                    {selectedResume && (
                        <div className="rounded-lg border border-primary/30 bg-primary/10 p-4">
                            <h4 className="mb-2 text-sm font-medium text-primary">Resume Summary</h4>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                    <span className="text-base-content/60">Experience:</span>
                                    <span className="ml-1">
                                        {resumeSummary?.yearsOfExperience || 'N/A'} years
                                    </span>
                                </div>
                                <div>
                                    <span className="text-base-content/60">Skills:</span>
                                    <span className="ml-1">
                                        {resumeSummary?.skills?.length || 0} skills
                                    </span>
                                </div>
                            </div>
                            {resumeSummary?.skills?.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1">
                                    {resumeSummary.skills.slice(0, 5).map((skill, i) => (
                                        <span key={i} className="badge badge-outline border-primary/40 text-primary">
                                            {skill}
                                        </span>
                                    ))}
                                    {resumeSummary.skills.length > 5 && (
                                        <span className="badge badge-ghost text-base-content/70">
                                            +{resumeSummary.skills.length - 5} more
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Additional Options */}
                    <div className="grid grid-cols-1 gap-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-base-content/70">
                                Target Job Role (Optional)
                            </label>
                            <input
                                type="text"
                                value={jobRole}
                                onChange={(e) => setJobRole(e.target.value)}
                                className="input input-bordered w-full"
                                placeholder={resumeSummary?.targetRole || 'e.g., Full Stack Developer'}
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-base-content/70">
                                Job Description (Optional)
                            </label>
                            <textarea
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value)}
                                rows={3}
                                className="textarea textarea-bordered min-h-24 w-full"
                                placeholder="Paste job description for more targeted questions..."
                            />
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end gap-3 border-t border-base-300 pt-4">
                        <button
                            onClick={onClose}
                            className="btn btn-outline btn-neutral"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={onGenerate}
                            disabled={!selectedResumeId || loading}
                            className="btn btn-primary flex items-center"
                        >
                            {loading ? (
                                <>
                                    <LoadingSpinner size="sm" />
                                    <span className="ml-2">Generating...</span>
                                </>
                            ) : (
                                <>
                                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                                    </svg>
                                    Generate Questions
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ResumeSelector;