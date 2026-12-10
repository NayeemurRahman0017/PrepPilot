import { useState } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { aiService } from '../../services/aiService';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorMessage from '../common/ErrorMessage';

const QAGenerator = () => {
    const [role, setRole] = useState('');
    const [experience, setExperience] = useState('3');
    const [topics, setTopics] = useState('');
    const [skills, setSkills] = useState('');
    const [jobDescription, setJobDescription] = useState('');
    const [difficulty, setDifficulty] = useState('beginner');
    const [questionCount, setQuestionCount] = useState(5);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [qaData, setQaData] = useState(null);
    const [premiumLocked, setPremiumLocked] = useState(false);

    const handleGenerate = async () => {
        if (!role.trim()) {
            setError('Please enter a job role');
            return;
        }

        try {
            setLoading(true);
            setError('');
            setPremiumLocked(false);

            const response = await aiService.generateQA({
                role: role.trim(),
                experience: parseInt(experience) || 3,
                topicsToFocus: topics.trim() || 'JavaScript, React, Node.js',
                skills: skills.split(',').map((skill) => skill.trim()).filter(Boolean),
                jobDescription: jobDescription.trim(),
                difficulty,
                numberOfQuestions: parseInt(questionCount) || 5,
            });

            setQaData(response.data.data);
        } catch (err) {
            console.error('Error generating QA:', err);
            setPremiumLocked(err.response?.status === 403
                && err.response?.data?.code === 'FEATURE_NOT_AVAILABLE');
            setError(err.response?.data?.message || 'Failed to generate questions');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="mb-1 block text-sm font-medium text-base-content/70">
                        Job Role *
                    </label>
                    <input
                        type="text"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="input input-bordered w-full"
                        placeholder="e.g., Full Stack Developer"
                    />
                </div>
                <div>
                    <label className="mb-1 block text-sm font-medium text-base-content/70">
                        Years of Experience
                    </label>
                    <select
                        value={experience}
                        onChange={(e) => setExperience(e.target.value)}
                        className="select select-bordered w-full"
                    >
                        <option value="0">Fresher (0-1 years)</option>
                        <option value="2">Junior (1-3 years)</option>
                        <option value="4">Mid (3-6 years)</option>
                        <option value="7">Senior (6-10 years)</option>
                        <option value="11">Lead (10+ years)</option>
                    </select>
                </div>
            </div>

            <div>
                <label className="mb-1 block text-sm font-medium text-base-content/70">
                    Topics to Focus
                </label>
                <input
                    type="text"
                    value={topics}
                    onChange={(e) => setTopics(e.target.value)}
                    className="input input-bordered w-full"
                    placeholder="e.g., JavaScript, React, Node.js, System Design"
                />
            </div>

            <div>
                <label className="mb-1 block text-sm font-medium text-base-content/70">
                    Skills (comma-separated)
                </label>
                <input
                    type="text"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    className="input input-bordered w-full"
                    placeholder="e.g., React, REST APIs, PostgreSQL"
                />
            </div>

            <div>
                <label className="mb-1 block text-sm font-medium text-base-content/70">
                    Job Description
                </label>
                <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    className="textarea textarea-bordered min-h-28 w-full"
                    placeholder="Paste the role requirements to tailor the questions"
                />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <label className="mb-1 block text-sm font-medium text-base-content/70">
                        Difficulty
                    </label>
                    <select
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value)}
                        className="select select-bordered w-full"
                    >
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-sm font-medium text-base-content/70">
                        Number of Questions
                    </label>
                    <select
                        value={questionCount}
                        onChange={(e) => setQuestionCount(e.target.value)}
                        className="select select-bordered w-full"
                    >
                        {[3, 5, 8, 10, 15, 20].map((num) => (
                            <option key={num} value={num}>{num} Questions</option>
                        ))}
                    </select>
                </div>
            </div>

            <ErrorMessage message={error} onDismiss={() => setError('')} />
            {premiumLocked && (
                <Link to="/pricing" className="inline-block text-sm font-semibold text-blue-700 underline">
                    Upgrade to Premium to generate custom interview questions
                </Link>
            )}

            <button
                onClick={handleGenerate}
                disabled={loading}
                className="btn btn-primary w-full flex items-center justify-center"
            >
                {loading ? (
                    <>
                        <LoadingSpinner size="sm" />
                        <span className="ml-2">Generating Questions...</span>
                    </>
                ) : (
                    'Generate Questions & Answers'
                )}
            </button>

            {/* Display Results */}
            {qaData && qaData.length > 0 && (
                <div className="mt-6 space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                        Generated Questions ({qaData.length})
                    </h3>
                    {qaData.map((item, index) => (
                        <div key={index} className="card p-4">
                            <div className="flex items-start space-x-3">
                                <span className="shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                                    {index + 1}
                                </span>
                                <div className="flex-1">
                                    <h4 className="font-medium text-gray-900 mb-2">{item.question}</h4>
                                    <p className="mb-2 text-xs capitalize text-gray-500">
                                        {item.category || 'technical'} · {item.difficulty || difficulty}
                                    </p>
                                    <details className="mt-2">
                                        <summary className="text-sm text-blue-600 cursor-pointer hover:text-blue-700">
                                            Show Answer
                                        </summary>
                                        <div className="prose prose-sm mt-2 max-w-none rounded-lg bg-gray-50 p-3 text-gray-700">
                                            <ReactMarkdown
                                                components={{
                                                    code({ inline, className, children, ...props }) {
                                                        const language = /language-(\w+)/.exec(className || '')?.[1] || 'text';

                                                        if (!inline) {
                                                            return (
                                                                <SyntaxHighlighter
                                                                    language={language}
                                                                    style={vscDarkPlus}
                                                                    customStyle={{
                                                                        margin: '1rem 0',
                                                                        borderRadius: '6px',
                                                                        padding: '1rem',
                                                                        fontSize: '0.875rem',
                                                                        lineHeight: '1.5rem',
                                                                    }}
                                                                    {...props}
                                                                >
                                                                    {String(children).replace(/\n$/, '')}
                                                                </SyntaxHighlighter>
                                                            );
                                                        }

                                                        return (
                                                            <code className="rounded bg-blue-100 px-1 py-0.5 font-mono text-blue-900" {...props}>
                                                                {children}
                                                            </code>
                                                        );
                                                    },
                                                }}
                                            >
                                                {String(item.answer || '')}
                                            </ReactMarkdown>
                                        </div>
                                    </details>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default QAGenerator;