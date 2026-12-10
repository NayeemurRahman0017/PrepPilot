import { useRef } from 'react';

import PrintButton from './PrintButton';
import PDFDownloadButton from './PDFDownloadButton';
import ResumeTemplatePreview from './ResumeTemplatePreview';
import { RESUME_TEMPLATES } from './resumeTemplates';

import type { ResumeFormData } from './resumeFormUtils';

import {
    MdOutlineClose,
    MdOutlineRemoveRedEye,
} from 'react-icons/md';

interface ResumePreviewModalProps {
    content: string;
    form: ResumeFormData;
    title?: string;
    template: string;
    onTemplateChange: (template: string) => void;
    onSave: () => Promise<boolean>;
    saving: boolean;
    onClose: () => void;
}

const ResumePreviewModal = ({
    content,
    form,
    title,
    template,
    onTemplateChange,
    onSave,
    saving,
    onClose,
}: ResumePreviewModalProps) => {
    const previewRef = useRef<HTMLElement>(null);

    const selectedTemplate =
        RESUME_TEMPLATES.find((item) => item.id === template) ||
        RESUME_TEMPLATES[0];

    const handleSave = async () => {
        const saved = await onSave();

        if (saved) onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-950/50 p-2 backdrop-blur-sm sm:p-4">
            <div className="flex h-[calc(100dvh-1rem)] max-h-[calc(100dvh-1rem)] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl dark:bg-slate-900">
                <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-linear-to-r from-blue-50 to-indigo-50 px-2 py-2.5 sm:gap-3 sm:px-6 sm:py-3 dark:border-slate-700 dark:from-slate-900 dark:to-slate-800">
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                        <MdOutlineRemoveRedEye className="shrink-0 text-2xl text-blue-600" />

                        <div className="min-w-0">
                            <h2 className="truncate font-bold text-slate-900 dark:text-slate-100">
                                Resume Preview
                            </h2>

                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                {title || 'Untitled resume'}
                            </p>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                        <PrintButton
                            targetRef={previewRef}
                            title={title || 'Resume'}
                        />

                        <PDFDownloadButton
                            title={title || 'Resume'}
                            content={content}
                            form={form}
                            template={template}
                        />

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close resume preview"
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                        >
                            <MdOutlineClose className="text-2xl" />
                        </button>
                    </div>
                </header>

                <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden lg:grid-cols-[270px_minmax(0,1fr)] lg:grid-rows-1">
                    <aside className="max-h-[38dvh] overflow-y-auto border-b border-slate-200 bg-slate-50 p-3 sm:p-4 lg:max-h-none lg:border-b-0 lg:border-r lg:p-5 dark:border-slate-700 dark:bg-slate-950/60">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            Choose a template
                        </h3>

                        <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                            Switch templates anytime to see your information rearranged.
                        </p>

                        <div
                            aria-label="Resume templates"
                            className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-2 touch-pan-x lg:mt-4 lg:grid lg:grid-cols-1 lg:overflow-x-visible lg:pb-0"
                        >
                            {RESUME_TEMPLATES.map((item) => {
                                const isSelected = item.id === template;
                                const TemplateIcon = item.preview;

                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => onTemplateChange(item.id)}
                                        aria-pressed={isSelected}
                                        className={`w-[min(78vw,260px)] shrink-0 snap-start rounded-xl border p-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:p-3 lg:w-auto lg:shrink ${
                                            isSelected
                                                ? 'border-blue-500 bg-blue-50 shadow-sm dark:bg-blue-500/10'
                                                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
                                        }`}
                                    >
                                        <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-slate-900 sm:gap-2 sm:text-sm dark:text-slate-100">
                                            <TemplateIcon
                                                className="shrink-0 text-base text-blue-600 sm:text-lg"
                                                aria-hidden="true"
                                            />

                                            <span className="min-w-0 wrap-break-word">
                                                {item.name}
                                            </span>
                                        </span>

                                        {isSelected && (
                                            <span className="mt-1 inline-block text-[10px] font-medium text-blue-700 dark:text-blue-300">
                                                Selected
                                            </span>
                                        )}

                                        <span className="mt-1 block text-[11px] leading-4 text-slate-600 sm:text-xs dark:text-slate-400">
                                            {item.description}
                                        </span>

                                        <span className="mt-1.5 block text-[11px] text-slate-500 dark:text-slate-500">
                                            Best for: {item.bestFor}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={saving}
                            className="btn btn-primary mt-2 w-full justify-center disabled:cursor-not-allowed disabled:opacity-60 lg:mt-4"
                        >
                            {saving
                                ? 'Saving…'
                                : `Save with ${selectedTemplate.name}`}
                        </button>
                    </aside>

                    <main
                        ref={previewRef}
                        className="min-h-0 min-w-0 overflow-auto bg-slate-200 p-2 sm:p-4 lg:p-8 dark:bg-slate-800"
                    >
                        <ResumeTemplatePreview
                            form={form}
                            template={template}
                        />
                    </main>
                </div>
            </div>
        </div>
    );
};

export default ResumePreviewModal;