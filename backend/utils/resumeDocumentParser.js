import { extname } from 'node:path';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const PDF_SIGNATURE = Buffer.from('%PDF-');
const DOCX_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

export class ResumeDocumentError extends Error {
    constructor(message, statusCode, code, options = {}) {
        super(message, options);
        this.name = 'ResumeDocumentError';
        this.statusCode = statusCode;
        this.code = code;
    }
}

const getExtension = filename => extname(String(filename || '')).toLowerCase();

const hasPdfSignature = buffer =>
    buffer.subarray(0, Math.min(buffer.length, 1024)).includes(PDF_SIGNATURE);

const hasDocxSignature = buffer =>
    buffer.length >= DOCX_SIGNATURE.length &&
    buffer.subarray(0, DOCX_SIGNATURE.length).equals(DOCX_SIGNATURE);

const extractPdfText = async buffer => {
    if (!hasPdfSignature(buffer)) {
        throw new ResumeDocumentError(
            'The selected file is not a valid PDF.',
            415,
            'INVALID_FILE_CONTENT'
        );
    }

    let parser;
    try {
        parser = new PDFParse({ data: buffer });
        const result = await parser.getText();
        return result.text;
    } catch (error) {
        throw new ResumeDocumentError(
            'Unable to read this PDF. It may be damaged or password-protected.',
            422,
            'UNREADABLE_PDF',
            { cause: error }
        );
    } finally {
        if (parser) await parser.destroy();
    }
};

const extractDocxText = async buffer => {
    if (!hasDocxSignature(buffer)) {
        throw new ResumeDocumentError(
            'The selected file is not a valid DOCX document.',
            415,
            'INVALID_FILE_CONTENT'
        );
    }

    try {
        const result = await mammoth.extractRawText({ buffer });
        return result.value;
    } catch (error) {
        throw new ResumeDocumentError(
            'Unable to read this DOCX document. Make sure it is not damaged.',
            422,
            'UNREADABLE_DOCX',
            { cause: error }
        );
    }
};

const extractTextFile = buffer => {
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch (error) {
        throw new ResumeDocumentError(
            'The TXT file must use UTF-8 text encoding.',
            422,
            'INVALID_TEXT_ENCODING',
            { cause: error }
        );
    }
};

export const extractResumeText = async file => {
    if (!file || !Buffer.isBuffer(file.buffer)) {
        throw new ResumeDocumentError(
            'Choose a resume file to analyze.',
            400,
            'FILE_REQUIRED'
        );
    }

    if (file.buffer.length === 0) {
        throw new ResumeDocumentError(
            'The selected file is empty.',
            400,
            'EMPTY_FILE'
        );
    }

    if (file.buffer.length > MAX_FILE_SIZE) {
        throw new ResumeDocumentError(
            'The resume file must be 5 MB or smaller.',
            413,
            'FILE_TOO_LARGE'
        );
    }

    const extension = getExtension(file.originalname);
    let text;

    if (extension === '.pdf') {
        text = await extractPdfText(file.buffer);
    } else if (extension === '.docx') {
        text = await extractDocxText(file.buffer);
    } else if (extension === '.txt') {
        text = extractTextFile(file.buffer);
    } else {
        throw new ResumeDocumentError(
            'Unsupported file type. Upload a PDF, DOCX, or TXT resume.',
            415,
            'UNSUPPORTED_FILE_TYPE'
        );
    }

    const normalizedText = String(text || '')
        .replace(/\u0000/g, '')
        .replace(/\r\n?/g, '\n')
        .replace(/(?:^|\n)\s*--\s*\d+\s+of\s+\d+\s*--\s*(?=\n|$)/g, '\n')
        .trim();

    if (!normalizedText) {
        throw new ResumeDocumentError(
            'No readable text was found. Scanned PDFs are not supported yet.',
            422,
            'NO_READABLE_TEXT'
        );
    }

    return normalizedText;
};