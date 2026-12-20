import { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import { sessionService } from '../services/sessionService';
import { questionService } from '../services/questionService';
import { resumeService } from '../services/resumeService';
import { aiService } from '../services/aiService';
import { subscriptionService } from '../services/subscriptionService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { SkeletonBlock } from '../components/common/SkeletonBlock';
import ErrorMessage from '../components/common/ErrorMessage';
import SessionList from '../components/interview/SessionList';
import QuestionCard from '../components/interview/QuestionCard';
import ConceptExplainer from '../components/interview/ConceptExplainer';
import ResumeSelector from '../components/interview/ResumeSelector';
import SessionForm from '../components/interview/SessionForm';
import QAGenerator from '../components/interview/QAGenerator';
import { FaPlus } from 'react-icons/fa6';
import { IoMdPin } from 'react-icons/io';

const QuestionLoadingSkeleton = () => (
    <div className="space-y-3" role="status" aria-label="Loading more questions" aria-busy="true">
        <span className="sr-only">Loading more questions…</span>
        {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5">
                <div className="flex gap-2">
                    <SkeletonBlock className="block h-5 w-16 rounded-full" />
                    <SkeletonBlock className="block h-5 w-20 rounded-full" />
                </div>
                <SkeletonBlock className="block h-4 w-4/5" />
                <SkeletonBlock className="block h-3 w-28" />
            </div>
        ))}
    </div>
);

const InterviewPrep = () => {
    const { user } = useAuth();
    const [sessions, setSessions] = useState([]);
    const [selectedSession, setSelectedSession] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [resumes, setResumes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [loadingMoreQuestions, setLoadingMoreQuestions] = useState(false);
    const [completing, setCompleting] = useState(false);
    const [error, setError] = useState('');
    const [generationErrorId, setGenerationErrorId] = useState(0);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [selectedQuestion, setSelectedQuestion] = useState(null);
    const [showConceptExplainer, setShowConceptExplainer] = useState(false);
    const [concept, setConcept] = useState('');
    const [showResumeSelector, setShowResumeSelector] = useState(false);
    const [selectedResumeId, setSelectedResumeId] = useState('');
    const [jobRole, setJobRole] = useState('');
    const [jobDescription, setJobDescription] = useState('');
    const [resumeSummary, setResumeSummary] = useState(null);
    const [canLoadMoreQuestions, setCanLoadMoreQuestions] = useState(false);

    useEffect(() => {
        fetchSessions();
        fetchResumes();
    }, []);

    useEffect(() => {
        let cancelled = false;
        subscriptionService.getStatus()
            .then((response) => {
                if (!cancelled) {
                    setCanLoadMoreQuestions(
                        response.data.data.entitlements.customInterviewQuestions
                    );
                }
            })
            .catch((requestError) => {
                if (!cancelled) {
                    console.error('Unable to verify interview question limit:', requestError);
                    setError('Unable to verify your interview question limit. Please try again.');
                }
            });
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        if (error && generationErrorId > 0) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [error, generationErrorId]);

    useEffect(() => {
        if (selectedSession) {
            fetchQuestions(selectedSession._id);
        }
    }, [selectedSession]);

    const fetchSessions = async () => {
        try {
            setLoading(true);
            const response = await sessionService.getAll();
            const data = response.data.data || [];
            setSessions(data);
            if (data.length > 0 && !selectedSession) {
                setSelectedSession(data[0]);
            }
            setError('');
        } catch (err) {
            console.error('Error fetching sessions:', err);
            setError('Failed to load interview sessions');
        } finally {
            setLoading(false);
        }
    };

    const fetchResumes = async () => {
        try {
            const response = await resumeService.getAll();
            const data = response.data.data || [];
            setResumes(data);
            if (data.length > 0) {
                const active = data.find(r => r.isActive) || data[0];
                setSelectedResumeId(active._id);
            }
        } catch (err) {
            console.error('Error fetching resumes:', err);
        }
    };

    const fetchQuestions = async (sessionId) => {
        try {
            setLoading(true);
            const response = await questionService.getBySession(sessionId);
            const data = response.data.data || [];
            setQuestions(data);
            setError('');
        } catch (err) {
            console.error('Error fetching questions:', err);
            setError('Failed to load questions');
        } finally {
            setLoading(false);
        }
    };

    const showGenerationError = (message) => {
        setShowResumeSelector(false);
        setError(message);
        setGenerationErrorId((current) => current + 1);
    };

    const handleGenerateFromResume = async () => {
        if (!selectedResumeId) {
            setError('Please select a resume first');
            return;
        }

        try {
            setGenerating(true);
            setError('');

            // Generate questions directly from the selected resume.
            const response = await aiService.generateQuestionsFromResume({
                resumeId: selectedResumeId,
                jobRole: jobRole || 'General',
                jobDescription: jobDescription || '',
                questionCount: 10,
            });

            const generatedQuestions = response.data.data.questions;

            // Create a new session
            const sessionData = {
                title: `Interview Prep - ${new Date().toLocaleDateString()}`,
                jobRole: jobRole || resumeSummary?.targetRole || 'General',
                jobDescription: jobDescription || 'Based on resume analysis',
                resumeId: selectedResumeId,
                status: 'in-progress',
            };

            const sessionResponse = await sessionService.create(sessionData);
            const newSession = sessionResponse.data.data;

            // Add questions to session
            for (const q of generatedQuestions) {
                await questionService.create(newSession._id, {
                    questionText: q.questionText,
                    answer: q.answer,
                    questionType: q.questionType,
                    difficulty: q.difficulty,
                });
            }

            // Refresh data
            await fetchSessions();
            setSelectedSession(newSession);
            await fetchQuestions(newSession._id);
            setShowResumeSelector(false);
            setError('');
        } catch (err) {
            console.error('Error generating questions:', err);
            showGenerationError(
                err.response?.data?.message ||
                (err.code === 'ECONNABORTED'
                    ? 'Question generation is taking longer than expected. Please try again.'
                    : '') ||
                'Failed to generate questions from resume'
            );
        } finally {
            setGenerating(false);
        }
    };

    const handleGenerateMoreQuestions = async () => {
        if (!selectedSession) return;
        if (!canLoadMoreQuestions) {
            showGenerationError('Loading more interview questions is a Premium feature. Upgrade to Premium to generate more.');
            return;
        }
        if (!selectedSession.resume) {
            showGenerationError('A resume must be attached to this session to generate more questions.');
            return;
        }

        try {
            setLoadingMoreQuestions(true);
            setError('');
            await sessionService.generateQuestions(selectedSession._id);
            await fetchQuestions(selectedSession._id);
        } catch (err) {
            console.error('Error generating more questions:', err);
            showGenerationError(
                err.response?.data?.message ||
                (err.code === 'ECONNABORTED'
                    ? 'Question generation is taking longer than expected. Please try again.'
                    : '') ||
                'Failed to generate more questions'
            );
        } finally {
            setLoadingMoreQuestions(false);
        }
    };

    const handleCreateSession = async (sessionData) => {
        try {
            setLoading(true);
            const response = await sessionService.create(sessionData);
            const newSession = response.data.data;
            setSessions([newSession, ...sessions]);
            setSelectedSession(newSession);
            setShowCreateForm(false);
            setError('');
        } catch (err) {
            console.error('Error creating session:', err);
            setError('Failed to create interview session');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteSession = async (sessionId) => {
        if (!window.confirm('Are you sure you want to delete this session?')) return;

        try {
            setLoading(true);
            await sessionService.delete(sessionId);
            const updatedSessions = sessions.filter((s) => s._id !== sessionId);
            setSessions(updatedSessions);
            if (selectedSession?._id === sessionId) {
                setSelectedSession(updatedSessions[0] || null);
            }
            setError('');
        } catch (err) {
            console.error('Error deleting session:', err);
            setError('Failed to delete session');
        } finally {
            setLoading(false);
        }
    };

    const handleCompleteSession = async () => {
        if (!selectedSession || selectedSession.status === 'completed') return;

        try {
            setCompleting(true);
            const response = await sessionService.update(selectedSession._id, {
                status: 'completed',
            });
            const updatedSession = response.data.data;

            setSessions((currentSessions) => currentSessions.map((session) =>
                session._id === updatedSession._id ? updatedSession : session
            ));
            setSelectedSession(updatedSession);
            setError('');
        } catch (err) {
            console.error('Error completing session:', err);
            setError('Failed to complete interview session');
        } finally {
            setCompleting(false);
        }
    };

    const handleUpdateQuestion = async (questionId, updates) => {
        try {
            setLoading(true);
            const response = await questionService.update(questionId, updates);
            const updatedQuestion = response.data.data;
            setQuestions(questions.map((q) =>
                q._id === questionId ? updatedQuestion : q
            ));
            setError('');
        } catch (err) {
            console.error('Error updating question:', err);
            setError('Failed to update question');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteQuestion = async (questionId) => {
        if (!window.confirm('Are you sure you want to delete this question?')) return;

        try {
            setLoading(true);
            await questionService.delete(questionId);
            setQuestions(questions.filter((q) => q._id !== questionId));
            setError('');
        } catch (err) {
            console.error('Error deleting question:', err);
            setError('Failed to delete question');
        } finally {
            setLoading(false);
        }
    };

    const handleExplainConcept = async (conceptText) => {
        setConcept(conceptText);
        setShowConceptExplainer(true);
    };

    const handlePinQuestion = async (questionId) => {
        try {
            const question = questions.find((q) => q._id === questionId);

            if (question?.isPinned) {
                await handleUpdateQuestion(questionId, { isPinned: false });
                return;
            }

            await Promise.all(
                questions.map((q) =>
                    q.isPinned ? questionService.update(q._id, { isPinned: false }) : Promise.resolve()
                )
            );
            await handleUpdateQuestion(questionId, { isPinned: true });
        } catch (err) {
            console.error('Error pinning question:', err);
            setError('Failed to pin question');
        }
    };

    if (loading && sessions.length === 0) {
        return <LoadingSpinner fullScreen />;
    }

    return (
        <div className="interview-prep-page mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-teal-600 dark:text-teal-400">Practice with purpose</p>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">Interview Preparation</h1>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Practice with AI-generated questions based on your resume</p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                        onClick={() => setShowResumeSelector(true)}
                        className="btn btn-primary inline-flex items-center justify-center gap-2"
                        disabled={resumes.length === 0}
                    >
                        <span>Generate from Resume</span>
                    </button>
                    <button
                        disabled
                        onClick={() => setShowCreateForm(true)}
                        className="btn btn-outline btn-neutral inline-flex items-center justify-center gap-2"
                        title='Coming Soon..'
                    >
                        <FaPlus className='text-lg' />

                        <span>New Session</span>
                    </button>
                </div>
            </div>

            {error && (
                <div>
                    <ErrorMessage message={error} onDismiss={() => setError('')} />
                </div>
            )}

            <details className="collapse collapse-arrow mb-5 rounded-2xl border border-primary/20 bg-linear-to-br from-base-100 via-base-100 to-primary/10 shadow-sm">
                <summary className="collapse-title cursor-pointer pr-12 font-semibold text-base-content">
                    Custom interview questions <span className="ml-2 text-xs font-semibold text-primary">Premium</span>
                </summary>
                <div className="collapse-content">
                    <p className="mb-5 text-sm text-base-content/70">
                        Tailor questions to a role, job description, skills, experience level, and difficulty.
                    </p>
                    <QAGenerator />
                </div>
            </details>

            <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-4 lg:gap-6">
                {/* Sessions Sidebar */}
                <div className="min-w-0 lg:col-span-1">
                    <SessionList
                        sessions={sessions}
                        selectedSession={selectedSession}
                        onSelectSession={setSelectedSession}
                        onDeleteSession={handleDeleteSession}
                    />
                </div>

                {/* Questions Area */}
                <div className="min-w-0 lg:col-span-3">
                    {selectedSession ? (
                        <div className="space-y-4">
                            {/* Session Header */}
                            <div className="overflow-hidden rounded-2xl border border-primary/20 bg-linear-to-br from-base-100 via-base-100 to-primary/10 p-4 shadow-sm sm:p-6">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0">
                                        <h2 className="text-xl font-bold text-base-content">{selectedSession.title}</h2>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            <span className="badge bg-teal-100 text-teal-800 dark:bg-teal-500/10 dark:text-teal-300">
                                                {selectedSession.jobRole}
                                            </span>
                                            <span className={`badge ${selectedSession.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-500/10 dark:text-green-300' :
                                                selectedSession.status === 'in-progress' ? 'bg-teal-100 text-teal-800 dark:bg-teal-500/10 dark:text-teal-300' :
                                                    'bg-gray-100 text-gray-800 dark:bg-slate-700 dark:text-slate-200'
                                                }`}>
                                                {selectedSession.status}
                                            </span>
                                            {selectedSession.company && (
                                                <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                                                    {selectedSession.company}
                                                </span>
                                            )}
                                        </div>
                                        <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                                            <div>
                                                <span className="text-base-content/70">Experience:</span>
                                                <span className="ml-1 text-base-content">
                                                    {resumeSummary?.yearsOfExperience || 'N/A'} years
                                                </span>
                                            </div>
                                            <div>
                                                <span className="text-base-content/70">Skills:</span>
                                                <span className="ml-1 text-base-content">
                                                    {resumeSummary?.skills?.length || 0} skills
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2 sm:justify-end">
                                        {selectedSession.status === 'completed' ? (
                                            <span className="badge bg-green-100 px-3 py-2 text-center text-sm text-green-800 dark:bg-green-500/10 dark:text-green-300">
                                                Session completed
                                            </span>
                                        ) : (
                                            <button
                                                onClick={handleCompleteSession}
                                                className="btn btn-success text-sm"
                                                disabled={completing}
                                            >
                                                {completing ? 'Completing...' : 'Complete Session'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Questions List */}
                            {questions.length === 0 ? (
                                <div className="card p-6 text-center sm:p-12">
                                    <div className="flex flex-col items-center">
                                        <svg className="mb-4 h-16 w-16 text-gray-300 dark:text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <p className="text-lg text-gray-500 dark:text-slate-400">No questions yet</p>
                                        <p className="mt-2 text-sm text-gray-400 dark:text-slate-500">
                                            Click "Generate from Resume" to create personalized interview questions
                                        </p>
                                        {resumes.length > 0 && (
                                            <button
                                                onClick={() => setShowResumeSelector(true)}
                                                className="btn btn-primary mt-4"
                                            >
                                                Generate Questions from Resume
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {/* Pinned Questions */}
                                    {questions.filter((q) => q.isPinned).length > 0 && (
                                        <div>
                                            <h3 className="mb-3 flex items-center text-sm font-medium text-gray-500 dark:text-slate-400">
                                                <IoMdPin className='mr-1 text-lg' />
                                                Pinned Questions
                                            </h3>
                                            {questions
                                                .filter((q) => q.isPinned)
                                                .map((question) => (
                                                    <QuestionCard
                                                        key={question._id}
                                                        question={question}
                                                        onUpdate={handleUpdateQuestion}
                                                        onDelete={handleDeleteQuestion}
                                                        onPin={handlePinQuestion}
                                                        onExplainConcept={handleExplainConcept}
                                                    />
                                                ))}
                                        </div>
                                    )}

                                    {/* All Questions */}
                                    <div>
                                        <h3 className="mb-3 text-sm font-medium text-gray-500 dark:text-slate-400">
                                            All Questions ({questions.length})
                                        </h3>
                                        {questions
                                            .filter((q) => !q.isPinned)
                                            .map((question) => (
                                                <QuestionCard
                                                    key={question._id}
                                                    question={question}
                                                    onUpdate={handleUpdateQuestion}
                                                    onDelete={handleDeleteQuestion}
                                                    onPin={handlePinQuestion}
                                                    onExplainConcept={handleExplainConcept}
                                                />
                                            ))}
                                    </div>
                                    {loadingMoreQuestions ? (
                                        <QuestionLoadingSkeleton />
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={handleGenerateMoreQuestions}
                                            className="btn btn-outline w-full"
                                        >
                                            Load More
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="card p-6 text-center sm:p-12">
                            <p className="text-lg text-gray-500 dark:text-slate-400">Select an interview session to begin</p>
                            <p className="mt-2 text-sm text-gray-400 dark:text-slate-500">
                                Create a new session or generate questions from your resume
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Resume Selector Modal */}
            {showResumeSelector && (
                <ResumeSelector
                    resumes={resumes}
                    selectedResumeId={selectedResumeId}
                    onSelectResume={setSelectedResumeId}
                    onGenerate={handleGenerateFromResume}
                    onClose={() => setShowResumeSelector(false)}
                    loading={generating}
                    jobRole={jobRole}
                    setJobRole={setJobRole}
                    jobDescription={jobDescription}
                    setJobDescription={setJobDescription}
                    resumeSummary={resumeSummary}
                />
            )}

            {/* Session Form Modal */}
            {showCreateForm && (
                <SessionForm
                    onSubmit={handleCreateSession}
                    onClose={() => setShowCreateForm(false)}
                    loading={loading}
                />
            )}

            {/* Concept Explainer Modal */}
            {showConceptExplainer && (
                <ConceptExplainer
                    concept={concept}
                    onClose={() => {
                        setShowConceptExplainer(false);
                        setConcept('');
                    }}
                />
            )}
        </div>
    );
};

export default InterviewPrep;