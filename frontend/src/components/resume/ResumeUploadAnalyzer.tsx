import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import { LuFileText, LuUpload, LuX } from 'react-icons/lu';

import LoadingSpinner from '../common/LoadingSpinner';
import { resumeService } from '../../services/resumeService';
import ATSScoreChart from './ATSScoreChart';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.txt'];

interface KeywordListProps {
    title: string;
    items?: string[];
    className?: string;
}

interface ResumeAnalysis {
    filename: string;
    score: number;
    report: {
        breakdown: Record<string, number>;
        breakdownMax: Record<string, number>;
        keywords: string[];
        suggestions?: string[];
        overallFeedback?: string;
        formatting?: string;
    };
}

interface ResumeAnalysisResponse {
    data: {
        data: ResumeAnalysis;
    };
}

const getFileError = (file: File | null): string => {
    if (!file) return 'Choose a resume file first.';

    const extension = file.name
        .slice(file.name.lastIndexOf('.'))
        .toLowerCase();

    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
        return 'Upload a PDF, DOCX, or TXT file.';
    }

    if (file.size > MAX_FILE_SIZE) {
        return 'The resume file must be 5 MB or smaller.';
    }

    if (file.size === 0) {
        return 'The selected file is empty.';
    }

    return '';
};

const KeywordList = ({
    title,
    items,
    className,
}: KeywordListProps) => {
    if (!items?.length) return null;

    return (
        <div>
            <h4 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                {title}
            </h4>

            <div className="flex flex-wrap gap-2">
                {items.map((item) => (
                    <span key={item} className={`badge ${className}`}>
                        {item}
                    </span>
                ))}
            </div>
        </div>
    );
};

const ResumeUploadAnalyzer = () => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [file, setFile] = useState<File | null>(null);
    const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [error, setError] = useState('');

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const nextFile = event.target.files?.[0] || null;

        setFile(nextFile);
        setAnalysis(null);
        setError(getFileError(nextFile));
    };

    const handleClearFile = () => {
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }

        setFile(null);
        setAnalysis(null);
        setError('');
    };

    const handleAnalyze = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const fileError = getFileError(file);

        if (fileError) {
            setError(fileError);
            return;
        }

        if (!file) return;

        try {
            setAnalyzing(true);
            setError('');

            const response =
                (await resumeService.analyzeUpload(
                    file
                )) as ResumeAnalysisResponse;

            setAnalysis(response.data.data);
        } catch (requestError: unknown) {
            const message =
                (
                    requestError as {
                        response?: {
                            data?: {
                                message?: string;
                            };
                        };
                    }
                )?.response?.data?.message ||
                'Failed to analyze the uploaded resume. Please try again.';

            setError(message);
        } finally {
            setAnalyzing(false);
        }
    };

    return (
        <section className="mb-6 rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-6 dark:border-blue-500/30 dark:bg-slate-900">
            <div className="flex items-start gap-3">
                <span className="rounded-xl bg-blue-50 p-2 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                    <LuFileText className="h-5 w-5" aria-hidden="true" />
                </span>

                <div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                        Analyze an existing resume
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
                        Upload a PDF, DOCX, or TXT file for an ATS-readiness
                        check. For job-specific compatibility, use the Job
                        Search matcher. Your file is analyzed temporarily and
                        isn't saved to your resume library.
                    </p>
                </div>
            </div>

            <form
                className="mt-4 grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                onSubmit={handleAnalyze}
            >
                <label
                    htmlFor="resume-upload-file"
                    className="mb-1.5 block text-sm font-medium text-slate-700 sm:col-start-1 sm:row-start-1 dark:text-slate-300"
                >
                    Resume file{' '}
                    <span className="font-normal text-slate-500">
                        (max 5 MB)
                    </span>
                </label>

                <div className="relative min-w-0 sm:col-start-1 sm:row-start-2">
                    <input
                        ref={fileInputRef}
                        id="resume-upload-file"
                        type="file"
                        accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                        onChange={handleFileChange}
                        aria-describedby="resume-upload-help"
                        className="block w-full min-w-0 cursor-pointer rounded-xl border border-slate-200 bg-slate-50 pr-12 text-sm text-slate-700 file:mr-4 file:cursor-pointer file:border-0 file:bg-blue-50 file:px-4 file:py-3 file:font-semibold file:text-blue-700 hover:file:bg-blue-100 hover:file:text-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:file:bg-blue-500/10 dark:file:text-blue-300 dark:hover:file:bg-blue-500/20 dark:hover:file:text-blue-200"
                    />

                    {file && (
                        <button
                            type="button"
                            onClick={handleClearFile}
                            disabled={analyzing}
                            aria-label="Clear selected resume file"
                            title="Clear selected file"
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        >
                            <LuX className="h-4 w-4" aria-hidden="true" />
                        </button>
                    )}
                </div>

                <p
                    id="resume-upload-help"
                    className="mt-1.5 text-xs text-slate-500 sm:col-start-1 sm:row-start-3 dark:text-slate-400"
                >
                    Scanned PDFs without selectable text aren't supported yet.
                </p>

                <button
                    type="submit"
                    disabled={!file || Boolean(getFileError(file)) || analyzing}
                    className="btn btn-primary inline-flex w-full items-center justify-center gap-2 sm:col-start-2 sm:row-start-2 sm:w-auto"
                >
                    {analyzing ? (
                        <>
                            <LoadingSpinner size="sm" />
                            Analyzing…
                        </>
                    ) : (
                        <>
                            <LuUpload
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                            Analyze uploaded file
                        </>
                    )}
                </button>
            </form>

            {error && (
                <p
                    className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
                    role="alert"
                >
                    {error}
                </p>
            )}

            {analysis && (
                <div
                    className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-700"
                    aria-live="polite"
                >
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                            Upload analysis
                        </h3>

                        <p className="break-all text-sm text-slate-500 dark:text-slate-400">
                            {analysis.filename}
                        </p>
                    </div>

                    <div className="mt-4 grid gap-5 md:grid-cols-[260px_minmax(0,1fr)]">
                        <ATSScoreChart
                            score={analysis.score}
                            size="md"
                            breakdown={analysis.report.breakdown}
                            breakdownMax={analysis.report.breakdownMax}
                        />

                        <div className="space-y-4">
                            <KeywordList
                                title="Skills found"
                                items={analysis.report.keywords}
                                className="bg-green-100 text-green-800 dark:bg-green-500/10 dark:text-green-300"
                            />

                            {analysis.report.suggestions?.length > 0 && (
                                <div>
                                    <h4 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                                        Suggestions
                                    </h4>

                                    <ul className="list-inside list-disc space-y-1 text-sm text-slate-600 dark:text-slate-400">
                                        {analysis.report.suggestions.map(
                                            (suggestion) => (
                                                <li key={suggestion}>
                                                    {suggestion}
                                                </li>
                                            )
                                        )}
                                    </ul>
                                </div>
                            )}

                            {analysis.report.overallFeedback && (
                                <p className="rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                    {analysis.report.overallFeedback}
                                </p>
                            )}

                            {analysis.report.formatting && (
                                <p className="text-sm leading-6 text-slate-600 dark:text-slate-400">
                                    {analysis.report.formatting}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
};

export default ResumeUploadAnalyzer;