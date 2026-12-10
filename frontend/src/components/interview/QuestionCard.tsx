import { useState } from 'react';
import { IoMdPin } from 'react-icons/io';
import { MdDeleteOutline } from 'react-icons/md';
import { FaBookmark, FaRegBookmark } from 'react-icons/fa6';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface InterviewQuestion {
    _id: string;
    questionText: string;
    difficulty: string;
    questionType: string;
    isPinned: boolean;
    answer?: string;
    conceptExplanation?: string;
}

interface QuestionCardProps {
    question: InterviewQuestion;
    onDelete: (id: string) => void;
    onPin: (id: string) => void;
    onExplainConcept: (concept: string) => void;
}

const formatAnswerMarkdown = (answer?: string): string => {
    const markdown = String(answer || '').trim();

    if (!markdown || markdown.includes('```')) return markdown;

    const codeMarker = markdown.match(
        /\b(javascript|js|jsx|typescript|tsx|python|java|html|css|json|bash)\s+(?=(?:\/\/|import\s|export\s|const\s|let\s|var\s|function\s|class\s|def\s|<))/i
    );

    if (!codeMarker) return markdown;

    const codeStart = codeMarker.index;

    if (codeStart === undefined) return markdown;

    const language = codeMarker[1].toLowerCase();
    const explanation = markdown.slice(0, codeStart).trimEnd();
    const code = markdown.slice(codeStart + codeMarker[0].length).trim();

    return `${explanation}\n\n\`\`\`${language}\n${code}\n\`\`\``;
};

const QuestionCard = ({
    question,
    onDelete,
    onPin,
    onExplainConcept,
}: QuestionCardProps) => {
    const [showSuggestedAnswer, setShowSuggestedAnswer] = useState(false);

    const getDifficultyColor = (difficulty: string) => {
        switch (difficulty) {
            case 'easy': return 'bg-green-100 text-green-800 dark:bg-green-500/10 dark:text-green-300';
            case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-amber-500/10 dark:text-amber-300';
            case 'hard': return 'bg-red-100 text-red-800 dark:bg-red-500/10 dark:text-red-300';
            default: return 'bg-gray-100 text-gray-800 dark:bg-slate-700 dark:text-slate-200';
        }
    };

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'technical': return 'bg-blue-100 text-blue-800 dark:bg-blue-500/10 dark:text-blue-300';
            case 'behavioral': return 'bg-purple-100 text-purple-800 dark:bg-purple-500/10 dark:text-purple-300';
            case 'system-design': return 'bg-orange-100 text-orange-800 dark:bg-orange-500/10 dark:text-orange-300';
            default: return 'bg-gray-100 text-gray-800 dark:bg-slate-700 dark:text-slate-200';
        }
    };

    return (
        <article className={`mb-3 rounded-2xl border border-slate-200 border-l-4 border-l-blue-500 bg-white p-4 shadow-sm transition duration-200 hover:shadow-md sm:p-5 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600 ${question.isPinned ? 'border-blue-300 bg-blue-50/20 dark:border-blue-500/50 dark:bg-blue-500/5' : ''
            }`}>
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-2 mb-2 flex-wrap">
                        {question.isPinned && (
                            <span className="badge flex items-center bg-blue-100 text-blue-800 dark:bg-blue-500/10 dark:text-blue-300">
                                <IoMdPin className='mr-1' />
                                Pinned
                            </span>
                        )}
                        <span className={`badge ${getDifficultyColor(question.difficulty)}`}>
                            {question.difficulty}
                        </span>
                        <span className={`badge ${getTypeColor(question.questionType)}`}>
                            {question.questionType}
                        </span>
                    </div>

                    <h3 className="mb-2 text-sm font-semibold leading-6 text-slate-950 sm:text-base">{question.questionText}</h3>

                    {question.answer && (
                        <div className="mt-2">
                            <button
                                type="button"
                                onClick={() => setShowSuggestedAnswer(!showSuggestedAnswer)}
                                className="rounded-md text-sm font-semibold text-blue-700 transition-colors hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                                aria-expanded={showSuggestedAnswer}
                            >
                                {showSuggestedAnswer ? 'Hide Answer' : 'Show Answer'}
                            </button>

                            {showSuggestedAnswer && (
                                <div className="prose prose-sm mt-3 max-w-none rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-slate-700 dark:prose-invert dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-slate-200">
                                    <p className="not-prose mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">AI suggested answer</p>
                                    <ReactMarkdown
                                        components={{
                                            code({ inline, className, children, ...props }: any) {
                                                const language = /language-(\w+)/.exec(className || '')?.[1] || 'text';

                                                if (!inline) {
                                                    return (
                                                        <SyntaxHighlighter
                                                            language={language}
                                                            style={vscDarkPlus}
                                                            customStyle={{
                                                                margin: '1rem 0',
                                                                border: '1px solid #3c3c3c',
                                                                borderRadius: '6px',
                                                                background: '#1e1e1e',
                                                                padding: '1rem',
                                                                fontSize: '0.875rem',
                                                                lineHeight: '1.5rem',
                                                            }}
                                                            codeTagProps={{ className: 'font-mono' }}
                                                            {...props}
                                                        >
                                                            {String(children).replace(/\n$/, '')}
                                                        </SyntaxHighlighter>
                                                    );
                                                }

                                                return (
                                                    <code
                                                        className={`${className || ''} rounded bg-green-100 px-1 py-0.5 font-mono text-green-900 dark:bg-green-500/15 dark:text-green-200`}
                                                        {...props}
                                                    >
                                                        {children}
                                                    </code>
                                                );
                                            },
                                        }}
                                    >
                                        {formatAnswerMarkdown(question.answer)}
                                    </ReactMarkdown>
                                </div>
                            )}
                        </div>
                    )}

                </div>

                <div className="flex shrink-0 gap-1">
                    <button
                        type="button"
                        onClick={() => onPin(question._id)}
                        aria-label={question.isPinned ? 'Unpin question' : 'Pin question'}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${question.isPinned
                            ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-300 dark:hover:bg-blue-500/20'
                            : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                            }`}
                        title={question.isPinned ? 'Unpin' : 'Pin'}
                    >
                        {question.isPinned ? (
                            <FaBookmark className="text-current" />
                        ) : (
                            <FaRegBookmark className="text-current" />
                        )}

                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(question._id)}
                        aria-label="Delete question"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                        title="Delete"
                    >
                        <MdDeleteOutline className="text-xl" />
                    </button>
                </div>
            </div>

            <div className="mt-4 animate-fade-in">
                {/* Concept Explanation */}
                {question.conceptExplanation && (
                    <div>
                        <button
                            onClick={() => onExplainConcept(question.conceptExplanation!)}
                            className="rounded-md text-sm font-semibold text-blue-700 transition-colors hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                            📚 Explain Concept
                        </button>
                    </div>
                )}
            </div>
        </article>
    );
};

export default QuestionCard;