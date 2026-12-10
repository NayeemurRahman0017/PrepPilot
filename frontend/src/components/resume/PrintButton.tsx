import type { RefObject } from 'react';
import { LuPrinter } from 'react-icons/lu';
import { printResumePreview } from './resumePrint';

interface PrintButtonProps {
    targetRef: RefObject<HTMLElement | null>;
    title?: string;
}

const PrintButton = ({
    targetRef,
    title,
}: PrintButtonProps) => {
    return (
        <button
            type="button"
            onClick={() => printResumePreview(targetRef, title || 'Resume')}
            aria-label="Print resume"
            title="Print"
            className="flex h-9 w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-green-600 p-0 text-sm font-medium text-white shadow-md transition-colors hover:bg-green-700 hover:shadow-lg sm:h-auto sm:w-auto sm:px-4 sm:py-2"
        >
            <LuPrinter className="h-5 w-5 shrink-0" />

            <span className="hidden sm:inline">Print</span>
        </button>
    );
};

export default PrintButton;