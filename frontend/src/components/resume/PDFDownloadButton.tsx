import { PDFDownloadLink } from '@react-pdf/renderer';
import { MdOutlineFileDownload } from 'react-icons/md';
import ResumePdfDocument from './ResumePdfDocument';
import type { ResumeFormData } from './resumeFormUtils';

interface PDFDownloadButtonProps {
    title?: string;
    content?: string;
    form: ResumeFormData;
    template: string;
}

const PDFDownloadButton = ({
    title,
    content,
    form,
    template,
}: PDFDownloadButtonProps) => {
    const safeTitle = Array.from(String(title || 'Resume'), (character) => {
        const code = character.charCodeAt(0);

        return /[<>:"/\\|?*]/.test(character) || code < 32
            ? '-'
            : character;
    })
        .join('')
        .trim()
        .replace(/[. ]+$/g, '') || 'Resume';

    const fileName = `${safeTitle}.pdf`;

    const className = `flex h-9 w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg p-0 text-sm font-medium transition-colors sm:h-auto sm:w-auto sm:px-4 sm:py-2 ${
        content
            ? 'bg-blue-600 text-white shadow-md hover:bg-blue-700 hover:shadow-lg'
            : 'cursor-not-allowed bg-gray-300 text-gray-500'
    }`;

    if (!content) {
        return (
            <button
                type="button"
                disabled
                aria-label="Download resume as PDF"
                title="Download PDF"
                className={className}
            >
                <MdOutlineFileDownload className="h-5 w-5 shrink-0" />
                <span className="hidden sm:inline">Download PDF</span>
            </button>
        );
    }

    return (
        <PDFDownloadLink
            document={
                <ResumePdfDocument
                    form={form}
                    template={template}
                    title={title}
                />
            }
            fileName={fileName}
            aria-label="Download resume as PDF"
            title="Download PDF"
            className={className}
        >
            {({ loading, error }) => (
                <>
                    <MdOutlineFileDownload className="h-5 w-5 shrink-0" />

                    <span className="hidden sm:inline">
                        {error
                            ? 'PDF unavailable'
                            : loading
                              ? 'Preparing PDF…'
                              : 'Download PDF'}
                    </span>
                </>
            )}
        </PDFDownloadLink>
    );
};

export default PDFDownloadButton;
