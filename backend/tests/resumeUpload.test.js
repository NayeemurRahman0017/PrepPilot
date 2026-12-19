import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import express from 'express';
import { analyzeUploadedResume } from '../controllers/resumeController.js';
import { resumeDocumentUpload } from '../middleware/upload.js';

const createResponse = () => {
    const response = {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    };

    return response;
};

test('uploaded resume analysis returns an ATS report without requiring a saved resume', async () => {
    const response = createResponse();

    await analyzeUploadedResume({
        file: {
            originalname: 'resume.txt',
            buffer: Buffer.from('Professional Summary\nSoftware engineer with React and Python experience.\nSkills\nReact, Python'),
        },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.data.filename, 'resume.txt');
    assert.equal(typeof response.body.data.score, 'number');
    assert.ok(response.body.data.report.keywords.includes('python'));
});

test('uploaded resume analysis returns a clear error when no file is provided', async () => {
    const response = createResponse();

    await analyzeUploadedResume({ file: undefined }, response);

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.code, 'FILE_REQUIRED');
});

test('uploaded resume analysis rejects invalid PDF content', async () => {
    const response = createResponse();

    await analyzeUploadedResume({
        file: {
            originalname: 'resume.pdf',
            buffer: Buffer.from('not a PDF'),
        },
    }, response);

    assert.equal(response.statusCode, 415);
    assert.equal(response.body.success, false);
    assert.equal(response.body.code, 'INVALID_FILE_CONTENT');
});

test('multipart upload middleware and ATS analysis work together over HTTP', async (context) => {
    const app = express();
    app.post('/api/resumes/analyze-upload', resumeDocumentUpload, analyzeUploadedResume);

    const server = createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    context.after(() => new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
    }));

    const endpoint = `http://127.0.0.1:${server.address().port}/api/resumes/analyze-upload`;
    const submitFile = async (filename, content) => {
        const formData = new FormData();
        formData.append('resume', new Blob([content]), filename);
        const result = await fetch(endpoint, { method: 'POST', body: formData });
        return { status: result.status, body: await result.json() };
    };

    const success = await submitFile(
        'uploaded-resume.txt',
        'Professional Summary\nExperienced engineer with React and Python skills.'
    );
    assert.equal(success.status, 200);
    assert.equal(success.body.success, true);
    assert.equal(success.body.data.filename, 'uploaded-resume.txt');
    assert.ok(success.body.data.report.keywords.includes('python'));

    const unsupported = await submitFile('uploaded-resume.exe', 'not a resume');
    assert.equal(unsupported.status, 415);
    assert.equal(unsupported.body.code, 'UNSUPPORTED_FILE_TYPE');
});