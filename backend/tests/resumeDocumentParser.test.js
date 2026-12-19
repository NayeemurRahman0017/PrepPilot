import assert from 'node:assert/strict';
import PDFDocument from 'pdfkit';
import test from 'node:test';
import {
    extractResumeText,
    ResumeDocumentError,
} from '../utils/resumeDocumentParser.js';

const createPdf = async (text) => {
    const document = new PDFDocument();
    const chunks = [];
    const completed = new Promise((resolve, reject) => {
        document.on('data', chunk => chunks.push(chunk));
        document.on('end', () => resolve(Buffer.concat(chunks)));
        document.on('error', reject);
    });

    if (text) document.text(text);
    document.end();
    return completed;
};

const calculateCrc32 = buffer => {
    let crc = 0xffffffff;

    for (const byte of buffer) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit += 1) {
            crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
        }
    }

    return (crc ^ 0xffffffff) >>> 0;
};

const createZip = entries => {
    const localParts = [];
    const centralParts = [];
    let localOffset = 0;

    for (const [filename, value] of entries) {
        const name = Buffer.from(filename);
        const content = Buffer.from(value);
        const crc = calculateCrc32(content);
        const localHeader = Buffer.alloc(30);
        localHeader.writeUInt32LE(0x04034b50, 0);
        localHeader.writeUInt16LE(20, 4);
        localHeader.writeUInt16LE(0x0800, 6);
        localHeader.writeUInt32LE(crc, 14);
        localHeader.writeUInt32LE(content.length, 18);
        localHeader.writeUInt32LE(content.length, 22);
        localHeader.writeUInt16LE(name.length, 26);
        localParts.push(localHeader, name, content);

        const centralHeader = Buffer.alloc(46);
        centralHeader.writeUInt32LE(0x02014b50, 0);
        centralHeader.writeUInt16LE(20, 4);
        centralHeader.writeUInt16LE(20, 6);
        centralHeader.writeUInt16LE(0x0800, 8);
        centralHeader.writeUInt32LE(crc, 16);
        centralHeader.writeUInt32LE(content.length, 20);
        centralHeader.writeUInt32LE(content.length, 24);
        centralHeader.writeUInt16LE(name.length, 28);
        centralHeader.writeUInt32LE(localOffset, 42);
        centralParts.push(centralHeader, name);

        localOffset += localHeader.length + name.length + content.length;
    }

    const centralDirectory = Buffer.concat(centralParts);
    const endRecord = Buffer.alloc(22);
    endRecord.writeUInt32LE(0x06054b50, 0);
    endRecord.writeUInt16LE(entries.length, 8);
    endRecord.writeUInt16LE(entries.length, 10);
    endRecord.writeUInt32LE(centralDirectory.length, 12);
    endRecord.writeUInt32LE(localOffset, 16);

    return Buffer.concat([...localParts, centralDirectory, endRecord]);
};

const createDocx = () => createZip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml', '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Experienced DOCX engineer</w:t></w:r></w:p><w:sectPr/></w:body></w:document>'],
]);

test('extracts and normalizes UTF-8 TXT resume text', async () => {
    const result = await extractResumeText({
        originalname: 'resume.TXT',
        buffer: Buffer.from('Skills\r\nJavaScript\r\n'),
    });

    assert.equal(result, 'Skills\nJavaScript');
});

test('extracts text from a valid DOCX resume', async () => {
    const result = await extractResumeText({
        originalname: 'resume.docx',
        buffer: createDocx(),
    });

    assert.match(result, /Experienced DOCX engineer/);
});

test('extracts text from a valid PDF resume', async () => {
    const result = await extractResumeText({
        originalname: 'resume.pdf',
        buffer: await createPdf('Experienced PDF engineer'),
    });

    assert.match(result, /Experienced PDF engineer/);
});

test('reports clear errors for missing, empty, unsupported, or invalid documents', async () => {
    const cases = [
        [undefined, 'FILE_REQUIRED', 400],
        [{ originalname: 'empty.txt', buffer: Buffer.alloc(0) }, 'EMPTY_FILE', 400],
        [{ originalname: 'resume.doc', buffer: Buffer.from('resume') }, 'UNSUPPORTED_FILE_TYPE', 415],
        [{ originalname: 'resume.pdf', buffer: Buffer.from('not a PDF') }, 'INVALID_FILE_CONTENT', 415],
        [{ originalname: 'resume.txt', buffer: Buffer.from([0xff]) }, 'INVALID_TEXT_ENCODING', 422],
        [{ originalname: 'resume.txt', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) }, 'FILE_TOO_LARGE', 413],
    ];

    for (const [file, code, statusCode] of cases) {
        await assert.rejects(
            extractResumeText(file),
            error => error instanceof ResumeDocumentError
                && error.code === code
                && error.statusCode === statusCode
        );
    }
});

test('rejects PDFs that contain no selectable text', async () => {
    await assert.rejects(
        extractResumeText({
            originalname: 'scanned.pdf',
            buffer: await createPdf(''),
        }),
        error => error.code === 'NO_READABLE_TEXT' && error.statusCode === 422
    );
});