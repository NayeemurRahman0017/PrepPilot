import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/useAuth';
import { aptitudeService } from '../services/aptitudeService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { RiGeminiFill } from "react-icons/ri";
import { MdDeleteOutline } from 'react-icons/md';
import { LuClipboardList } from 'react-icons/lu';
import { FiArrowUpRight, FiAward, FiCheck, FiChevronDown, FiMinusCircle, FiTarget, FiTrendingUp, FiX } from 'react-icons/fi';

const questionReviewFilters = [
    { value: 'all', label: 'All questions' },
    { value: 'correct', label: 'Correct' },
    { value: 'incorrect', label: 'Incorrect' },
    { value: 'unanswered', label: 'Unanswered' },
];

const assessmentCategories = [
    'Logical Reasoning',
    'Numerical Ability',
    'Verbal Ability',
    'Analytical Thinking',
    'Problem Solving',
    'Basic Technical Knowledge',
];

const questionStatusStyles = {
    correct: {
        label: 'Correct',
        className: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        Icon: FiCheck,
    },
    incorrect: {
        label: 'Incorrect',
        className: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300',
        Icon: FiX,
    },
    unanswered: {
        label: 'Unanswered',
        className: 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
        Icon: FiMinusCircle,
    },
};

const AptitudeTest = () => {
    const { user } = useAuth();
    const [test, setTest] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({});
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [results, setResults] = useState(null);
    const [history, setHistory] = useState([]);
    const [showHistory, setShowHistory] = useState(false);
    const [showStart, setShowStart] = useState(true);
    const [deletingTestId, setDeletingTestId] = useState(null);
    const [questionFilter, setQuestionFilter] = useState('all');

    const fetchHistory = useCallback(async () => {
        try {
            const response = await aptitudeService.getHistory();
            setHistory(response.data.data || []);
        } catch (err) {
            console.error('Error fetching history:', err);
        }
    }, []);

    // Load history on component mount
    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            fetchHistory();
        }, 0);

        return () => window.clearTimeout(timeoutId);
    }, [fetchHistory]);

    // Warn user if they try to leave during a test
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (!showStart && !results) {
                e.preventDefault();
                e.returnValue = 'You have an incomplete test. Are you sure you want to leave?';
                return 'You have an incomplete test. Are you sure you want to leave?';
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [showStart, results]);

    const handleViewHistory = () => {
        // Warn if test is in progress
        if (!showStart && !results) {
            const confirmed = window.confirm(
                'You have an incomplete test in progress. Your test will be abandoned if you leave.\n\nAre you sure you want to continue?'
            );
            if (!confirmed) return;
        }

        // Reset test state when viewing history
        if (!showStart && !results) {
            setTest(null);
            setQuestions([]);
            setAnswers({});
            setCurrentQuestion(0);
        }
        setShowHistory(!showHistory);
    };

    const handleSelectTest = (testResult) => {
        setResults(testResult);
        setShowStart(false);
        setShowHistory(false);
        setQuestionFilter('all');
    };

    const handleDeleteTest = async (testId) => {
        if (!window.confirm('Are you sure you want to delete this test?')) return;

        try {
            setDeletingTestId(testId);
            await aptitudeService.delete(testId);
            await fetchHistory();

            // If deleted test is currently viewing, reset results
            if (results?._id === testId) {
                setResults(null);
                setShowStart(true);
            }
        } catch (err) {
            console.error('Error deleting test:', err);
            setError('Failed to delete test');
        } finally {
            setDeletingTestId(null);
        }
    };

    const startTest = async () => {
        try {
            setLoading(true);
            setError('');
            const response = await aptitudeService.generate({
                userProfile: `${user?.name} - ${user?.email}`,
                skillLevel: 'Intermediate',
            });

            const data = response.data.data;
            setTest(data);
            setQuestions(data.questions);
            setShowStart(false);
        } catch (err) {
            console.error('Error starting test:', err);
            setError(err.response?.data?.message || 'Failed to generate AI test questions');
        } finally {
            setLoading(false);
        }
    };

    const handleAnswer = (questionIndex, answer) => {
        setAnswers({
            ...answers,
            [questionIndex]: answer,
        });
    };

    const handleNext = () => {
        if (currentQuestion < questions.length - 1) {
            setCurrentQuestion(currentQuestion + 1);
        }
    };

    const handlePrevious = () => {
        if (currentQuestion > 0) {
            setCurrentQuestion(currentQuestion - 1);
        }
    };

    const handleSubmit = async () => {
        const answerArray = questions.map((_, index) => answers[index] || '');
        const unansweredCount = answerArray.filter((answer) => !answer).length;

        const confirmation = unansweredCount
            ? `You have ${unansweredCount} unanswered question(s). Submit the assessment anyway?`
            : 'Are you sure you want to submit the test?';
        if (!window.confirm(confirmation)) return;

        try {
            setSubmitting(true);
            setError('');

            const response = await aptitudeService.submit({
                testId: test.testId,
                answers: answerArray,
            });

            setResults(response.data.data);
            setQuestionFilter('all');
            // Refresh history
            await fetchHistory();
        } catch (err) {
            console.error('Error submitting test:', err);
            setError(err.response?.data?.message || 'Failed to submit test');
        } finally {
            setSubmitting(false);
        }
    };

    const resetTest = () => {
        setTest(null);
        setQuestions([]);
        setAnswers({});
        setCurrentQuestion(0);
        setResults(null);
        setShowStart(true);
        setQuestionFilter('all');
    };

    const scorePercentage = Math.min(100, Math.max(0, Number(results?.percentage) || 0));
    const reviewQuestions = results?.questionReviewAvailable && Array.isArray(results.questionReview)
        ? results.questionReview
        : [];
    const reviewCounts = reviewQuestions.reduce((counts, question) => {
        counts[question.status] = (counts[question.status] || 0) + 1;
        return counts;
    }, { correct: 0, incorrect: 0, unanswered: 0 });
    const filteredReviewQuestions = questionFilter === 'all'
        ? reviewQuestions
        : reviewQuestions.filter((question) => question.status === questionFilter);

    if (loading) {
        return <LoadingSpinner fullScreen />;
    }

    return (
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-teal-600 dark:text-teal-400">
                        Know your strengths
                    </p>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
                        Aptitude Assessment
                    </h1>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        Evaluate your skills and discover your career path
                    </p>
                </div>
                <button
                    onClick={handleViewHistory}
                    className="btn btn-outline btn-neutral w-full text-sm sm:w-auto"
                >
                    {showHistory ? 'Hide History' : 'View History'}
                </button>
            </div>

            <ErrorMessage message={error} onDismiss={() => setError('')} />

            {/* Start Screen */}
            {showStart && (
                <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900 md:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)]">
                    <section className="relative overflow-hidden p-6 sm:p-9">
                        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-teal-100/70 blur-3xl dark:bg-teal-500/10" />
                        <div className="relative max-w-2xl">
                            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300">
                                <LuClipboardList className="h-6 w-6" aria-hidden="true" />
                            </span>
                            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-400">
                                Your strengths, in focus
                            </p>
                            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                                Career suitability assessment
                            </h2>
                            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base sm:leading-7">
                                Explore your strengths across multiple dimensions and get personalized career recommendations based on your results.
                            </p>
                            <div className="mt-4">
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Categories included
                                </p>
                                <ul className="flex flex-wrap gap-2" aria-label="Assessment categories">
                                    {assessmentCategories.map((category) => (
                                        <li
                                            key={category}
                                            className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
                                        >
                                            {category}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <button
                                onClick={startTest}
                                className="btn btn-primary mt-5 w-full sm:w-auto"
                            >
                                Start assessment
                                <span aria-hidden="true">→</span>
                            </button>
                        </div>
                    </section>
                    <aside className="grid grid-cols-1 gap-3 border-t border-slate-100 bg-slate-50/70 p-5 dark:border-slate-700 dark:bg-slate-950/50 sm:grid-cols-3 md:grid-cols-1 md:border-l md:border-t-0 sm:p-6">
                        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-sm font-bold text-teal-700 dark:bg-teal-500/10 dark:text-teal-300">20</span>
                            <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Questions</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Multiple choice</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-sm font-bold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">06</span>
                            <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Skill categories</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">A broad skills profile</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-sm font-bold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">20′</span>
                            <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Time to complete</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Around 15-20 minutes
                                </p>
                            </div>
                        </div>
                    </aside>
                </div>
            )}

            {/* Test Screen */}
            {!showStart && !results && questions.length > 0 && (
                <div className="card p-4 sm:p-6">
                    {/* Progress */}
                    <div className="mb-6">
                        <div className="mb-2 flex justify-between text-sm text-gray-600 dark:text-slate-400">
                            <span>Question {currentQuestion + 1} of {questions.length}</span>
                            <span>{Math.round((Object.keys(answers).length / questions.length) * 100)}% Complete</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-slate-700">
                            <div
                                className="bg-teal-600 h-2 rounded-full transition-all"
                                style={{ width: `${(Object.keys(answers).length / questions.length) * 100}%` }}
                            />
                        </div>
                    </div>

                    {/* Question */}
                    <div className="mb-6">
                        <div className="mb-3 flex items-center space-x-2">
                            <span className={`badge ${questions[currentQuestion].difficulty === 'Easy' ? 'bg-green-100 text-green-800 dark:bg-green-400/10 dark:text-green-300' :
                                questions[currentQuestion].difficulty === 'Medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-400/10 dark:text-yellow-300' :
                                    'bg-red-100 text-red-800 dark:bg-red-400/10 dark:text-red-300'
                                }`}>
                                {questions[currentQuestion].difficulty}
                            </span>
                            <span className="badge bg-teal-100 text-teal-800 dark:bg-teal-400/10 dark:text-teal-300">
                                {questions[currentQuestion].category}
                            </span>
                        </div>
                        <p className="mb-4 text-lg font-medium text-gray-900 dark:text-slate-100">
                            {questions[currentQuestion].question}
                        </p>
                        <div className="space-y-3">
                            {questions[currentQuestion].options.map((option, idx) => {
                                const letter = String.fromCharCode(65 + idx); // A, B, C, D
                                return (
                                    <button
                                        key={idx}
                                        onClick={() => handleAnswer(currentQuestion, letter)}
                                        className={`w-full rounded-lg border-2 p-3 text-left transition-all ${answers[currentQuestion] === letter
                                            ? 'border-teal-500 bg-teal-50 dark:bg-teal-500/10'
                                            : 'border-gray-200 hover:border-teal-300 hover:bg-gray-50 dark:border-slate-700 dark:hover:border-teal-400/50 dark:hover:bg-slate-800'
                                            }`}
                                    >
                                        <span className="font-medium text-gray-700 dark:text-slate-200">{letter}.</span>
                                        <span className="ml-2 text-gray-700 dark:text-slate-300">{option}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Navigation */}
                    <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
                        <button
                            onClick={() => {
                                if (window.confirm('Are you sure you want to abandon this test? Your progress will not be saved.')) {
                                    setTest(null);
                                    setQuestions([]);
                                    setAnswers({});
                                    setCurrentQuestion(0);
                                    setShowStart(true);
                                    setError('');
                                }
                            }}
                            className="btn btn-outline btn-neutral text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-400/10"
                        >
                            Abandon Test
                        </button>
                        <div className="flex flex-wrap justify-end gap-2">
                            <button
                                onClick={handlePrevious}
                                disabled={currentQuestion === 0}
                                className="btn btn-outline btn-neutral disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Previous
                            </button>
                            {currentQuestion === questions.length - 1 ? (
                                <button
                                    onClick={handleSubmit}
                                    disabled={submitting}
                                    className="btn btn-primary bg-green-600 hover:bg-green-700"
                                >
                                    {submitting ? <LoadingSpinner size="sm" /> : 'Submit Test'}
                                </button>
                            ) : (
                                <button
                                    onClick={handleNext}
                                    className="btn btn-primary"
                                >
                                    Next
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Results Screen */}
            {results && (
                <div className="space-y-5 animate-fade-in">
                    <section className="relative isolate overflow-hidden rounded-3xl border border-teal-100 bg-linear-to-br from-teal-50 via-white to-emerald-50 p-6 shadow-sm dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950 sm:p-8">
                        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 -z-10 h-72 w-72 rounded-full bg-emerald-200/50 blur-3xl dark:bg-emerald-600/10" />
                        <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
                            <div className="max-w-xl">
                                <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-teal-700 dark:border-teal-400/20 dark:bg-slate-800/80 dark:text-teal-300">
                                    <FiAward aria-hidden="true" />
                                    Assessment complete
                                </span>
                                <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                                    Your aptitude snapshot
                                </h2>
                                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base">
                                    {scorePercentage >= 80
                                        ? 'Excellent work. Your results show a strong foundation across your assessed skills.'
                                        : scorePercentage >= 60
                                            ? 'A solid start. Explore your strongest skills and the areas ready for your next step.'
                                            : 'Every result is a starting point. Use your skill profile to focus your next steps.'}
                                </p>
                                <div className="mt-6 flex flex-wrap items-center gap-3">
                                    <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-3.5 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                                        <FiCheck className="text-emerald-500" aria-hidden="true" />
                                        {results.score}/{results.totalQuestions} correct
                                    </span>
                                    <button onClick={resetTest} className="btn btn-primary">
                                        Take another test
                                        <FiArrowUpRight aria-hidden="true" />
                                    </button>
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-800/70 sm:flex-col sm:gap-2 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:dark:border-transparent sm:dark:bg-transparent">
                                <div className="relative grid h-28 w-28 place-items-center sm:h-36 sm:w-36">
                                    <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 120 120" role="img" aria-label={`Score: ${scorePercentage}%`}>
                                        <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="8" className="text-teal-100 dark:text-slate-700" />
                                        <circle
                                            cx="60"
                                            cy="60"
                                            r="52"
                                            fill="none"
                                            stroke="url(#aptitude-score-gradient)"
                                            strokeWidth="8"
                                            strokeLinecap="round"
                                            strokeDasharray={`${(scorePercentage / 100) * 326.73} 326.73`}
                                        />
                                        <defs>
                                            <linearGradient id="aptitude-score-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                                <stop offset="0%" stopColor="#0d9488" />
                                                <stop offset="100%" stopColor="#10b981" />
                                            </linearGradient>
                                        </defs>
                                    </svg>
                                    <div className="text-center">
                                        <p className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">{scorePercentage}%</p>
                                        <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">overall score</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
                        <section className="card p-5 sm:p-6">
                            <div className="mb-5 flex items-start justify-between gap-4">
                                <div>
                                    <p className="section-label">Your skill profile</p>
                                    <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Category performance</h3>
                                </div>
                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    {Object.keys(results.categoryBreakdown || {}).length} categories
                                </span>
                            </div>
                            <div className="space-y-5">
                                {results.categoryBreakdown && Object.entries(results.categoryBreakdown).map(([category, data]) => {
                                    const percentage = Math.min(100, Math.max(0, Number(data.percentage) || 0));
                                    const barColor = percentage >= 80 ? 'bg-emerald-500' : percentage >= 60 ? 'bg-teal-500' : 'bg-emerald-500';
                                    return (
                                        <div key={category}>
                                            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                                                <span className="font-medium text-slate-700 dark:text-slate-200">{category}</span>
                                                <span className="shrink-0 font-semibold tabular-nums text-slate-900 dark:text-white">
                                                    {data.correct}/{data.total}
                                                    <span className="ml-1.5 text-slate-500 dark:text-slate-400">· {percentage}%</span>
                                                </span>
                                            </div>
                                            <div
                                                className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                                                role="progressbar"
                                                aria-label={`${category} performance`}
                                                aria-valuenow={percentage}
                                                aria-valuemin="0"
                                                aria-valuemax="100"
                                            >
                                                <div className={`h-full rounded-full ${barColor}`} style={{ width: `${percentage}%` }} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>

                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
                            <section className="card p-5 sm:p-6">
                                <div className="mb-4 flex items-center gap-3">
                                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300">
                                        <FiTrendingUp aria-hidden="true" />
                                    </span>
                                    <div>
                                        <p className="section-label text-emerald-600! dark:text-emerald-400!">Build on these</p>
                                        <h3 className="font-bold text-slate-900 dark:text-white">Strong areas</h3>
                                    </div>
                                </div>
                                <ul className="space-y-2">
                                    {results.strongAreas?.length ? results.strongAreas.map((area, i) => (
                                        <li key={i} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                                            <FiCheck className="shrink-0 text-emerald-500" aria-hidden="true" />
                                            {area}
                                        </li>
                                    )) : <li className="text-sm text-slate-500 dark:text-slate-400">Your strengths will appear here after your next assessment.</li>}
                                </ul>
                            </section>
                            <section className="card p-5 sm:p-6">
                                <div className="mb-4 flex items-center gap-3">
                                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300">
                                        <FiTarget aria-hidden="true" />
                                    </span>
                                    <div>
                                        <p className="section-label text-amber-600! dark:text-amber-400!">Room to grow</p>
                                        <h3 className="font-bold text-slate-900 dark:text-white">Focus areas</h3>
                                    </div>
                                </div>
                                <ul className="space-y-2">
                                    {results.improvementAreas?.length ? results.improvementAreas.map((area, i) => (
                                        <li key={i} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                                            {area}
                                        </li>
                                    )) : <li className="text-sm text-slate-500 dark:text-slate-400">No specific focus areas were identified.</li>}
                                </ul>
                            </section>
                        </div>
                    </div>

                    <section className="card p-5 sm:p-6">
                        <div className="mb-5 flex items-start gap-3">
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-400/10 dark:text-teal-300">
                                <FiArrowUpRight aria-hidden="true" />
                            </span>
                            <div>
                                <p className="section-label">AI-guided directions</p>
                                <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Career paths to explore</h3>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Approximate fit estimates based on this aptitude assessment, not a guarantee.</p>
                            </div>
                        </div>
                        {results.aiInsightsGenerated && results.careerPaths?.length ? (
                            <div className="grid gap-3 md:grid-cols-2">
                                {results.careerPaths.map((path, i) => {
                                    const matchPercentage = Math.min(100, Math.max(0, Number(path.matchPercentage) || 0));
                                    return (
                                        <article key={i} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-teal-200 hover:bg-teal-50/50 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-teal-400/30 dark:hover:bg-teal-400/5 sm:p-5">
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <h4 className="font-semibold text-slate-900 dark:text-white">{path.title}</h4>
                                                    <p className="mt-1.5 text-sm leading-5 text-slate-600 dark:text-slate-400">{path.description}</p>
                                                </div>
                                                <span className="shrink-0 rounded-lg bg-white px-2.5 py-1.5 text-sm font-bold text-teal-700 shadow-sm dark:bg-slate-700 dark:text-teal-300">
                                                    {matchPercentage}%
                                                </span>
                                            </div>
                                            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                                                <div className="h-full rounded-full bg-linear-to-r from-teal-500 to-emerald-500" style={{ width: `${matchPercentage}%` }} />
                                            </div>
                                            {path.recommendedRoles?.length > 0 && (
                                                <div className="mt-4 flex flex-wrap gap-2">
                                                    {path.recommendedRoles.map((role, j) => (
                                                        <span key={j} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                            {role}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </article>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400">
                                {results.aiInsightsError || 'AI career suggestions were not generated for this result.'}
                            </p>
                        )}
                    </section>

                    <section className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-linear-to-br from-emerald-50 via-white to-teal-50 p-5 dark:border-emerald-400/20 dark:from-emerald-950/30 dark:via-slate-900 dark:to-teal-950/30 sm:p-6">
                        <div className="mb-4 flex items-center gap-3">
                            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-emerald-600 shadow-sm dark:bg-slate-800 dark:text-emerald-300">
                                <RiGeminiFill aria-hidden="true" />
                            </span>
                            <div>
                                <p className="section-label text-emerald-700! dark:text-emerald-300!">AI-generated next steps</p>
                                <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Personalized recommendations</h3>
                            </div>
                        </div>
                        {results.aiInsightsGenerated && results.recommendations?.length ? (
                            <ul className="grid gap-3 sm:grid-cols-2">
                                {results.recommendations.map((rec, i) => (
                                    <li key={i} className="flex items-start gap-3 rounded-xl border border-white/80 bg-white/70 p-3.5 text-sm leading-5 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">{i + 1}</span>
                                        {rec}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                {results.aiInsightsError || 'AI recommendations were not generated for this result.'}
                            </p>
                        )}
                    </section>

                    <section className="card p-5 sm:p-6">
                        <div className="mb-5">
                            <p className="section-label">Learn from your answers</p>
                            <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Question-wise review</h3>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                Review the questions, your submitted answers, and the saved answer key from this attempt.
                            </p>
                        </div>

                        {reviewQuestions.length > 0 ? (
                            <>
                                <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter question review">
                                    {questionReviewFilters.map(({ value, label }) => {
                                        const count = value === 'all' ? reviewQuestions.length : reviewCounts[value];
                                        return (
                                            <button
                                                key={value}
                                                type="button"
                                                onClick={() => setQuestionFilter(value)}
                                                aria-pressed={questionFilter === value}
                                                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${questionFilter === value
                                                    ? 'border-teal-500 bg-teal-600 text-white'
                                                    : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-teal-400/40 dark:hover:bg-slate-800'
                                                    }`}
                                            >
                                                {label}
                                                <span className={`rounded-full px-2 py-0.5 text-xs ${questionFilter === value
                                                    ? 'bg-white/20 text-white'
                                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                                    }`}>
                                                    {count}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="space-y-3">
                                    {filteredReviewQuestions.map((question) => {
                                        const status = questionStatusStyles[question.status] || questionStatusStyles.unanswered;
                                        const options = Array.isArray(question.options) ? question.options : [];

                                        return (
                                            <details
                                                key={question.questionNumber}
                                                className="group rounded-xl border border-slate-200 bg-white transition-colors open:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:open:border-slate-600"
                                            >
                                                <summary className="flex cursor-pointer list-none items-start gap-3 p-4 [&::-webkit-details-marker]:hidden">
                                                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                        {question.questionNumber}
                                                    </span>
                                                    <span className="min-w-0 flex-1 text-sm font-semibold leading-6 text-slate-900 dark:text-slate-100">
                                                        {question.question}
                                                    </span>
                                                    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold ${status.className}`}>
                                                        <status.Icon aria-hidden="true" />
                                                        <span className="hidden sm:inline">{status.label}</span>
                                                    </span>
                                                    <FiChevronDown className="mt-1 shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
                                                </summary>

                                                <div className="space-y-4 border-t border-slate-100 px-4 py-4 dark:border-slate-700 sm:px-5">
                                                    {options.length > 0 && (
                                                        <div>
                                                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Available options</p>
                                                            <ul className="grid gap-2 sm:grid-cols-2">
                                                                {options.map((option, index) => {
                                                                    const optionLetter = String.fromCharCode(65 + index);
                                                                    const isCorrectOption = optionLetter === question.correctAnswer;
                                                                    const isSelectedOption = optionLetter === question.userAnswer;
                                                                    const optionStyle = isCorrectOption
                                                                        ? 'border-emerald-500/25 bg-emerald-500/5 text-emerald-800 dark:text-emerald-300'
                                                                        : isSelectedOption
                                                                            ? 'border-rose-500/25 bg-rose-500/5 text-rose-800 dark:text-rose-300'
                                                                            : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300';
                                                                    return (
                                                                        <li key={optionLetter} className={`rounded-lg border px-3 py-2 text-sm ${optionStyle}`}>
                                                                            <span className="mr-2 font-semibold">{optionLetter}.</span>
                                                                            {option}
                                                                        </li>
                                                                    );
                                                                })}
                                                            </ul>
                                                        </div>
                                                    )}

                                                    <div className="rounded-xl border border-teal-500/15 bg-teal-500/5 p-3">
                                                        <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">Explanation</p>
                                                        <p className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-300">
                                                            {question.explanation || 'No explanation was saved for this question.'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </details>
                                        );
                                    })}
                                </div>

                                {filteredReviewQuestions.length === 0 && (
                                    <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                                        No questions match this filter.
                                    </p>
                                )}
                            </>
                        ) : (
                            <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400">
                                Question review is unavailable for this assessment because the original submitted-answer data was not saved.
                            </p>
                        )}
                    </section>
                </div>
            )}

            {/* Test History */}
            {showHistory && (
                <div className="card mt-6 p-5 sm:p-6">
                    <div className="mb-5 flex items-center justify-between gap-3">
                        <div>
                            <p className="section-label">Your progress</p>
                            <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Assessment history</h3>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{history.length} tests</span>
                    </div>

                    {history.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                            No test history yet. Complete an assessment to see your progress here.
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {history.map((item) => (
                                <div
                                    key={item._id}
                                    className={`flex items-start gap-3 rounded-xl border p-4 transition-colors ${results?._id === item._id
                                        ? 'border-teal-300 bg-teal-50/70 dark:border-teal-400/40 dark:bg-teal-400/5'
                                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
                                        }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleSelectTest(item)}
                                        className="min-w-0 flex-1 text-left"
                                    >
                                        <p className="font-semibold text-slate-900 dark:text-white">
                                            Assessment score
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                            {new Date(item.createdAt).toLocaleDateString()}
                                        </p>

                                        <span className={`mt-3 inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold ${item.percentage >= 70 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300' :
                                            item.percentage >= 50 ? 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300' :
                                                'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300'
                                            }`}>
                                            <FiTarget aria-hidden="true" />
                                            {item.percentage}% · {item.score}/{item.totalQuestions} correct
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDeleteTest(item._id)}
                                        disabled={deletingTestId === item._id}
                                        className="shrink-0 rounded-md p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-red-400/10 dark:hover:text-red-300"
                                        aria-label={`Delete test from ${new Date(item.createdAt).toLocaleDateString()}`}
                                        title="Delete test"
                                    >
                                        <MdDeleteOutline className="text-xl" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AptitudeTest;