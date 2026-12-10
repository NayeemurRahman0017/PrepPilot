export const printResumePreview = (
    targetRef: { current: HTMLElement | null },
    title = 'Resume'
): void => {
    const resume = targetRef?.current?.querySelector('.resume-document');

    if (!resume) {
        alert('No resume preview to print');
        return;
    }

    const printCopy = resume.cloneNode(true) as HTMLElement;

    printCopy.classList.add('resume-print-copy');

    const printStyles = document.createElement('style');
    const previousTitle = document.title;

    printStyles.textContent = `
        @media print {
            @page { size: A4; margin: 12mm; }
            html, body { margin: 0 !important; padding: 0 !important; background: white !important; }
            *, *::before, *::after {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
            }
            body > :not(.resume-print-copy) { display: none !important; }
            body > .resume-print-copy {
                display: block !important;
                width: 100% !important;
                max-width: none !important;
                min-height: 0 !important;
                margin: 0 !important;
                box-shadow: none !important;
                break-inside: auto;
            }
            .resume-print-copy[data-resume-template="creative"] {
                display: grid !important;
                grid-template-columns: minmax(0, 0.8fr) minmax(0, 2fr) !important;
            }
            .resume-print-copy[data-resume-template="two-column"] {
                display: grid !important;
                grid-template-columns: minmax(0, 0.75fr) minmax(0, 2fr) !important;
            }
            .resume-print-copy a { color: inherit; text-decoration: none; }
        }
    `;

    const cleanup = (): void => {
        printCopy.remove();
        printStyles.remove();
        document.title = previousTitle;
        window.removeEventListener('afterprint', cleanup);
    };

    document.title = title;
    document.head.appendChild(printStyles);
    document.body.appendChild(printCopy);

    window.addEventListener('afterprint', cleanup);

    try {
        window.print();
    } catch (error) {
        cleanup();
        throw error;
    }
};