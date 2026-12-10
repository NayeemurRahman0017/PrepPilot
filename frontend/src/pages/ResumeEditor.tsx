import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { resumeService } from '../services/resumeService';
import { aiService } from '../services/aiService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import ResumePreviewModal from '../components/resume/ResumePreviewModal';
import ATSScoreChart from '../components/resume/ATSScoreChart';
import ResumeForm from '../components/resume/ResumeForm';
import ResumeUploadAnalyzer from '../components/resume/ResumeUploadAnalyzer';
import { createEmptyResumeForm, hasRequiredPersonalDetails, parseResumeContent, serializeResumeForm, } from '../components/resume/resumeFormUtils';
import { DEFAULT_RESUME_TEMPLATE, RESUME_TEMPLATES } from '../components/resume/resumeTemplates';
import { LuChartNoAxesColumnIncreasing, LuEye, LuHistory, LuPlus, LuSave, LuWandSparkles, } from 'react-icons/lu';
import { MdDeleteOutline } from 'react-icons/md';

const getResumeTemplate = (template) =>
    RESUME_TEMPLATES.some((item) => item.id === template) ? template : DEFAULT_RESUME_TEMPLATE;

const CURRENT_ATS_SCORING_VERSION = 2;

const ResumeEditor = () => {
    const [resumes, setResumes] = useState([]);
    const [selectedResume, setSelectedResume] = useState(null);
    const [form, setForm] = useState(createEmptyResumeForm);
    const [content, setContent] = useState('');
    const [title, setTitle] = useState('');
    const [template, setTemplate] = useState(DEFAULT_RESUME_TEMPLATE);
    const [loading, setLoading] = useState(true);
    const [analyzing, setAnalyzing] = useState(false);
    const [isResumeContentDirty, setIsResumeContentDirty] = useState(false);
    const [error, setError] = useState('');
    const [atsReport, setAtsReport] = useState(null);
    const [advancedSuggestions, setAdvancedSuggestions] = useState(null);
    const [advancedSuggestionsLoading, setAdvancedSuggestionsLoading] = useState(false);
    const [advancedSuggestionsError, setAdvancedSuggestionsError] = useState('');
    const [rewriteProposal, setRewriteProposal] = useState(null);
    const [rewriteLocked, setRewriteLocked] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [compareResumeId, setCompareResumeId] = useState('');
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    const [deletingResumeId, setDeletingResumeId] = useState(null);
    const [restoringResumeId, setRestoringResumeId] = useState(null);

    const fetchResumes = useCallback(async () => {
        try {
            const response = await resumeService.getAll();
            const data = response.data.data || [];

            setResumes(data);

            if (data.length > 0) {
                const active = data.find((resume) => resume.isActive) || data[0];
                const resumeForm = parseResumeContent(active.content || '');

                setSelectedResume(active);
                setForm(resumeForm);
                setContent(serializeResumeForm(resumeForm));
                setTitle(active.title || '');
                setTemplate(getResumeTemplate(active.template));
                setAtsReport(active.atsReport?.scoringVersion === CURRENT_ATS_SCORING_VERSION
                    ? active.atsReport
                    : null);
                setIsResumeContentDirty(false);
                setAdvancedSuggestions(null);
            } else {
                setSelectedResume(null);
                setForm(createEmptyResumeForm());
                setContent('');
                setTitle('');
                setTemplate(DEFAULT_RESUME_TEMPLATE);
                setAtsReport(null);
                setIsResumeContentDirty(false);
                setAdvancedSuggestions(null);
            }

            setError('');
        } catch (err) {
            console.error('Error fetching resumes:', err);
            setError('Failed to load resumes');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void Promise.resolve().then(fetchResumes);
    }, [fetchResumes]);

    const handleSave = async () => {
        if (!hasRequiredPersonalDetails(form.personal)) {
            setError('Add your full name and email address in Personal details before saving');
            return false;
        }

        if (!content.trim()) {
            setError('Add at least one detail to your resume before saving');
            return false;
        }

        try {
            setLoading(true);

            if (selectedResume) {
                await resumeService.update(selectedResume._id, {
                    title: title || 'My Resume',
                    content,
                    template,
                });
            } else {
                const response = await resumeService.create({
                    title: title || 'My Resume',
                    content,
                    template,
                });

                setSelectedResume(response.data.data);
            }

            await fetchResumes();
            setAdvancedSuggestions(null);
            setRewriteProposal(null);
            setError('');
            return true;
        } catch (err) {
            console.error('Error saving resume:', err);
            setError('Failed to save resume');
            return false;
        } finally {
            setLoading(false);
        }
    };

    const handleAnalyze = async () => {
        if (!selectedResume) {
            setError('Please save your resume first');
            return;
        }

        if (isResumeContentDirty) {
            setError('Save your resume changes before running an ATS analysis');
            return;
        }

        try {
            setAnalyzing(true);

            const response = await resumeService.analyze(selectedResume._id);
            setAtsReport(response.data.data.report);

            await fetchResumes();
            setError('');
        } catch (err) {
            console.error('Error analyzing resume:', err);
            setError('Failed to analyze resume');
        } finally {
            setAnalyzing(false);
        }
    };

    const handleAdvancedSuggestions = async () => {
        if (!selectedResume) return;

        try {
            setAdvancedSuggestionsLoading(true);
            setAdvancedSuggestionsError('');
            const response = await resumeService.getAdvancedSuggestions(selectedResume._id);
            setAdvancedSuggestions(response.data.data.suggestions);
        } catch (err) {
            if (err.response?.status === 403 && err.response?.data?.code === 'FEATURE_NOT_AVAILABLE') {
                setAdvancedSuggestionsError('Advanced resume suggestions are included with Premium.');
            } else {
                setAdvancedSuggestionsError(
                    err.response?.data?.message || 'Failed to generate advanced suggestions'
                );
            }
        } finally {
            setAdvancedSuggestionsLoading(false);
        }
    };

    const handleAIWrite = async () => {
        if (!content.trim()) {
            setError('Please add some content first');
            return;
        }

        try {
            setLoading(true);
            setRewriteLocked(false);

            const response = await aiService.rewriteResume(
                'full',
                content,
                'professional'
            );

            const rewritten = response.data.data.rewritten;
            setRewriteProposal({ original: content, rewritten });
            setError('');
        } catch (err) {
            console.error('Error rewriting resume:', err);
            setRewriteLocked(err.response?.status === 403
                && err.response?.data?.code === 'FEATURE_NOT_AVAILABLE');
            setError(err.response?.data?.message || 'Failed to rewrite resume with AI');
        } finally {
            setLoading(false);
        }
    };

    const handleAcceptRewrite = () => {
        if (!rewriteProposal) return;
        const rewrittenForm = parseResumeContent(rewriteProposal.rewritten);
        setForm(rewrittenForm);
        setContent(serializeResumeForm(rewrittenForm));
        setIsResumeContentDirty(true);
        setAtsReport(null);
        setRewriteProposal(null);
        setRewriteLocked(false);
        setAdvancedSuggestions(null);
        setAdvancedSuggestionsError('');
    };

    const handleSelectVersion = (resume) => {
        const resumeForm = parseResumeContent(resume.content || '');
        setSelectedResume(resume);
        setForm(resumeForm);
        setContent(serializeResumeForm(resumeForm));
        setTitle(resume.title || '');
        setTemplate(getResumeTemplate(resume.template));
        setAtsReport(resume.atsReport?.scoringVersion === CURRENT_ATS_SCORING_VERSION
            ? resume.atsReport
            : null);
        setIsResumeContentDirty(false);
        setAdvancedSuggestions(null);
        setAdvancedSuggestionsError('');
        setRewriteProposal(null);
        setShowHistory(false);
    };

    const handleDeleteVersion = async (resume) => {
        const resumeTitle = resume.title || 'Untitled resume';
        if (!window.confirm(`Delete "${resumeTitle}", version ${resume.version}? This cannot be undone.`)) {
            return;
        }

        try {
            setDeletingResumeId(resume._id);
            await resumeService.delete(resume._id);
            await fetchResumes();
            setError('');
        } catch (err) {
            console.error('Error deleting resume version:', err);
            setError('Failed to delete resume version');
        } finally {
            setDeletingResumeId(null);
        }
    };

    const handleRestoreVersion = async (resume) => {
        if (!window.confirm(`Restore version ${resume.version} as a new version? Your existing history will not be overwritten.`)) {
            return;
        }

        try {
            setRestoringResumeId(resume._id);
            const response = await resumeService.restore(resume._id);
            await fetchResumes();
            handleSelectVersion(response.data.data);
            setError('');
        } catch (err) {
            console.error('Error restoring resume version:', err);
            setError(err.response?.data?.message || 'Failed to restore resume version');
        } finally {
            setRestoringResumeId(null);
        }
    };

    const handleNewResume = () => {
        if (
            (content.trim() || title.trim() || selectedResume)
            && !window.confirm(
                'Start a new resume? This clears the current editor. Saved resumes stay in your history, but unsaved changes will be lost.'
            )
        ) {
            return;
        }

        setSelectedResume(null);
        setForm(createEmptyResumeForm());
        setContent('');
        setTitle('');
        setTemplate(DEFAULT_RESUME_TEMPLATE);
        setAtsReport(null);
        setIsResumeContentDirty(false);
        setAdvancedSuggestions(null);
        setAdvancedSuggestionsError('');
        setRewriteProposal(null);
        setShowHistory(false);
        setShowPreviewModal(false);
        setError('');
    };

    const handlePreview = () => {
        if (!content.trim()) {
            setError('Please add some content to preview');
            return;
        }

        setShowPreviewModal(true);
    };

    const atsScore =
        selectedResume?.atsScore ?? atsReport?.score ?? 0;
    const comparisonResume = resumes.find((resume) => resume._id === compareResumeId);

    if (loading && resumes.length === 0) {
        return <LoadingSpinner fullScreen />;
    }

    return (
        <div className="resume-editor-page mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-400">
                        Your career story
                    </p>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-slate-100">
                        Resume Builder
                    </h1>

                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                        Create a polished, ATS-friendly resume that reflects your experience.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:flex">
                    <button
                        type="button"
                        onClick={handleNewResume}
                        className="btn btn-primary inline-flex w-full items-center justify-center gap-2 sm:w-auto"
                        disabled={loading}
                    >
                        <LuPlus className="h-4 w-4" aria-hidden="true" />
                        <span>New resume</span>
                    </button>
                    <button
                        type="button"
                        onClick={handlePreview}
                        className="btn btn-outline btn-neutral inline-flex w-full items-center justify-center gap-2 sm:w-auto"
                        disabled={!content.trim()}
                    >
                        <LuEye className="h-4 w-4" />
                        <span>Preview</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowHistory(!showHistory)}
                        className="btn btn-outline btn-neutral inline-flex w-full items-center justify-center gap-2 sm:w-auto"
                    >
                        <LuHistory className="h-4 w-4" />
                        {showHistory ? 'Hide History' : 'View History'}
                    </button>
                </div>
            </div>

            <ErrorMessage
                message={error}
                onDismiss={() => setError('')}
            />
            {rewriteLocked && (
                <Link to="/pricing" className="mb-4 inline-block text-sm font-semibold text-blue-700 underline">
                    Upgrade to Premium to use AI resume rewrite
                </Link>
            )}

            {rewriteProposal && (
                <section className="mb-5 rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-6" aria-labelledby="rewrite-review-heading">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 id="rewrite-review-heading" className="font-semibold text-slate-900">
                                Review AI rewrite
                            </h2>
                            <p className="mt-1 text-sm text-slate-600">
                                Your resume is unchanged until you accept this draft.
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <button type="button" className="btn btn-outline btn-neutral" onClick={() => setRewriteProposal(null)}>
                                Discard
                            </button>
                            <button type="button" className="btn btn-primary" onClick={handleAcceptRewrite}>
                                Accept rewrite
                            </button>
                        </div>
                    </div>
                    <div className="mt-4 grid gap-4 lg:grid-cols-2">
                        <div className="min-w-0 rounded-xl bg-slate-50 p-3">
                            <h3 className="mb-2 text-sm font-semibold text-slate-700">Current</h3>
                            <pre className="max-h-96 overflow-auto whitespace-pre-wrap wrap-break-word text-sm text-slate-600">{rewriteProposal.original}</pre>
                        </div>
                        <div className="min-w-0 rounded-xl bg-blue-50/70 p-3">
                            <h3 className="mb-2 text-sm font-semibold text-slate-700">AI draft</h3>
                            <pre className="max-h-96 overflow-auto whitespace-pre-wrap wrap-break-word text-sm text-slate-700">{rewriteProposal.rewritten}</pre>
                        </div>
                    </div>
                </section>
            )}

            <ResumeUploadAnalyzer />

            <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
                <div className="space-y-5 lg:col-span-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-6 dark:border-slate-700 dark:bg-slate-900">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-slate-300">
                                Resume Title
                            </label>

                            <input
                                type="text"
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600"
                                placeholder="e.g. Product Designer Resume"
                            />
                        </div>
                    </div>

                    <ResumeForm
                        value={form}
                        onChange={(nextForm) => {
                            setForm(nextForm);
                            setContent(serializeResumeForm(nextForm));
                            setIsResumeContentDirty(true);
                            setAtsReport(null);
                            setAdvancedSuggestions(null);
                            setAdvancedSuggestionsError('');
                            setRewriteProposal(null);
                        }}
                    />

                    <div className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex sm:flex-wrap sm:gap-3 sm:p-5 dark:border-slate-700 dark:bg-slate-900">

                        <button
                            type="button"
                            onClick={handleSave}
                            className="btn btn-primary inline-flex w-full items-center justify-center gap-2 sm:w-auto"
                            disabled={loading}
                        >
                            {loading ? (
                                <LoadingSpinner size="sm" />
                            ) : (
                                <>
                                    <LuSave className="h-4 w-4" />
                                    Save resume
                                </>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleAnalyze}
                            className="btn btn-outline btn-neutral inline-flex w-full items-center justify-center gap-2 sm:w-auto"
                            disabled={analyzing || !selectedResume || isResumeContentDirty}
                        >
                            {analyzing ? (
                                <LoadingSpinner size="sm" />
                            ) : (
                                <>
                                    <LuChartNoAxesColumnIncreasing className="h-4 w-4" />
                                    Analyze ATS
                                </>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleAIWrite}
                            className="btn btn-outline btn-neutral inline-flex w-full items-center justify-center gap-2 sm:w-auto"
                            disabled={loading || !content.trim()}
                        >
                            <LuWandSparkles className="h-4 w-4" />
                            AI improve · Premium
                        </button>
                    </div>
                </div>

                {/* Sidebar - ATS Report */}
                <div className="lg:col-span-1">
                    <div className="card p-4 sm:sticky sm:top-20 sm:p-6">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-blue-600 dark:text-blue-400">Resume insights</p>
                        <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-slate-100">
                            ATS Report
                        </h3>

                        {atsReport ? (
                            <div className="space-y-4">
                                <div className="flex justify-center rounded-xl border border-blue-100 bg-blue-50/70 p-5 sm:p-6 dark:border-blue-500/20 dark:bg-blue-500/5">
                                    <div className="w-full">
                                        <ATSScoreChart
                                            score={atsScore}
                                            size="lg"
                                            breakdown={atsReport.breakdown}
                                            breakdownMax={atsReport.breakdownMax}
                                        />
                                    </div>
                                </div>

                                {atsReport.keywords?.length > 0 && (
                                    <div>
                                        <p className="mb-2 text-sm font-medium text-gray-700 dark:text-slate-300">
                                            Keywords Found
                                        </p>

                                        <div className="flex flex-wrap gap-2">
                                            {atsReport.keywords.map((keyword, index) => (
                                                <span
                                                    key={index}
                                                    className="badge bg-green-100 text-green-800 dark:bg-green-500/10 dark:text-green-300"
                                                >
                                                    {keyword}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {atsReport.missingKeywords?.length > 0 && (
                                    <div>
                                        <p className="mb-2 text-sm font-medium text-gray-700 dark:text-slate-300">
                                            Missing Keywords
                                        </p>

                                        <div className="flex flex-wrap gap-2">
                                            {atsReport.missingKeywords.map((keyword, index) => (
                                                <span
                                                    key={index}
                                                    className="badge bg-red-100 text-red-800 dark:bg-red-500/10 dark:text-red-300"
                                                >
                                                    {keyword}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {atsReport.suggestions?.length > 0 && (
                                    <div>
                                        <p className="mb-2 text-sm font-medium text-gray-700 dark:text-slate-300">
                                            Suggestions
                                        </p>

                                        <ul className="list-inside list-disc space-y-1 text-sm text-gray-600 dark:text-slate-400">
                                            {atsReport.suggestions.map((suggestion, index) => (
                                                <li key={index}>{suggestion}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {atsReport.overallFeedback && (
                                    <div className="rounded-lg bg-gray-50 p-4 dark:bg-slate-800">
                                        <p className="mb-1 text-sm font-medium text-gray-700 dark:text-slate-300">
                                            Overall Feedback
                                        </p>

                                        <p className="text-sm text-gray-600 dark:text-slate-400">
                                            {atsReport.overallFeedback}
                                        </p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
                                {isResumeContentDirty
                                    ? 'Your resume has changed. Save it, then run Analyze ATS to refresh this report.'
                                    : 'Save your resume and click “Analyze ATS” to see feedback.'}
                            </p>
                        )}

                        <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-700">
                            <button
                                type="button"
                                onClick={handleAdvancedSuggestions}
                                disabled={advancedSuggestionsLoading || !selectedResume}
                                className="btn btn-outline btn-neutral w-full"
                            >
                                {advancedSuggestionsLoading
                                    ? 'Generating advanced suggestions…'
                                    : 'Advanced suggestions · Premium'}
                            </button>
                            {advancedSuggestionsError && (
                                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
                                    <p>{advancedSuggestionsError}</p>
                                    {advancedSuggestionsError.includes('included with Premium') && (
                                        <Link to="/pricing" className="mt-2 inline-block font-semibold underline">
                                            View Premium plans
                                        </Link>
                                    )}
                                </div>
                            )}
                            {advancedSuggestions && (
                                <div className="mt-4 space-y-4">
                                    <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                                        Advanced resume review
                                    </h4>
                                    <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                                        {advancedSuggestions.summary}
                                    </p>
                                    {[
                                        ['Skills', advancedSuggestions.skills],
                                        ['Experience', advancedSuggestions.experience],
                                        ['Achievements', advancedSuggestions.achievements],
                                        ['Formatting', advancedSuggestions.formatting],
                                        ['Readability', advancedSuggestions.readability],
                                    ].map(([section, items]) => items?.length > 0 && (
                                        <section key={section}>
                                            <h5 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                {section}
                                            </h5>
                                            <ul className="space-y-3">
                                                {items.map((item, index) => (
                                                    <li key={`${section}-${index}`} className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800">
                                                        <p className="font-medium text-slate-800 dark:text-slate-100">{item.finding}</p>
                                                        <p className="mt-1 text-slate-700 dark:text-slate-300">{item.recommendation}</p>
                                                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                            Potential impact: {item.impact}
                                                        </p>
                                                    </li>
                                                ))}
                                            </ul>
                                        </section>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Version History */}
            {showHistory && (
                <div className="card mt-6 p-4 sm:p-6">
                    <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-slate-100">
                        Version History
                    </h3>

                    {resumes.length === 0 ? (
                        <p className="text-sm text-gray-500 dark:text-slate-400">
                            No versions yet
                        </p>
                    ) : (
                        <>
                            <div className="mb-4 max-w-sm">
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Compare selected version with
                                    <select
                                        value={compareResumeId}
                                        onChange={(event) => setCompareResumeId(event.target.value)}
                                        className="input input-bordered w-full mt-1"
                                    >
                                        <option value="">Choose a version</option>
                                        {resumes.filter((resume) => resume._id !== selectedResume?._id).map((resume) => (
                                            <option key={resume._id} value={resume._id}>
                                                v{resume.version} · {resume.title}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </div>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                                {resumes.map((resume) => (
                                    <div
                                        key={resume._id}
                                        className={`flex min-w-0 items-start gap-2 rounded-xl border-2 p-3 transition-colors sm:p-4 ${selectedResume?._id === resume._id
                                            ? 'border-blue-200 bg-blue-50 dark:border-blue-500/30 dark:bg-blue-500/10'
                                            : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                                            }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => handleSelectVersion(resume)}
                                            className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                                        >
                                            <p className="truncate font-medium text-gray-900 dark:text-slate-100">
                                                {resume.title || 'Untitled resume'}
                                            </p>

                                            <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                                                v{resume.version} •{' '}
                                                {resume.createdAt && !Number.isNaN(Date.parse(resume.createdAt))
                                                    ? new Date(resume.createdAt).toLocaleDateString()
                                                    : 'Date unavailable'}
                                            </p>

                                            {resume.isActive && (
                                                <span className="mt-1 inline-block text-xs font-medium text-green-600 dark:text-green-400">
                                                    Current
                                                </span>
                                            )}
                                        </button>
                                        {!resume.isActive && (
                                            <button
                                                type="button"
                                                onClick={() => handleRestoreVersion(resume)}
                                                disabled={restoringResumeId === resume._id}
                                                className="mt-1 shrink-0 text-xs font-semibold text-blue-700 hover:underline disabled:opacity-50"
                                            >
                                                {restoringResumeId === resume._id ? 'Restoring…' : 'Restore'}
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteVersion(resume)}
                                            disabled={deletingResumeId === resume._id}
                                            aria-label={`Delete ${resume.title || 'untitled resume'}, version ${resume.version}`}
                                            title="Delete version"
                                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                                        >
                                            {deletingResumeId === resume._id
                                                ? <LoadingSpinner size="sm" />
                                                : <MdDeleteOutline className="text-xl" aria-hidden="true" />}
                                        </button>
                                    </div>
                                ))}
                            </div>
                            {comparisonResume && selectedResume && (
                                <div className="mt-5 grid gap-4 lg:grid-cols-2" aria-label="Resume version comparison">
                                    {[selectedResume, comparisonResume].map((resume) => (
                                        <section key={resume._id} className="min-w-0 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                                            <h4 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                v{resume.version} · {resume.title}
                                            </h4>
                                            <pre className="max-h-96 overflow-auto whitespace-pre-wrap wrap-break-word text-xs text-slate-600 dark:text-slate-400">
                                                {resume.content}
                                            </pre>
                                        </section>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            {showPreviewModal && (
                <ResumePreviewModal
                    content={content}
                    form={form}
                    title={title}
                    template={template}
                    onTemplateChange={setTemplate}
                    onSave={handleSave}
                    saving={loading}
                    onClose={() => setShowPreviewModal(false)}
                />
            )}
        </div>
    );
};

export default ResumeEditor;