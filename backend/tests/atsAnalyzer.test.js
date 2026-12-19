import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeResume, COMMON_SKILLS } from '../utils/atsAnalyzer.js';

test('ATS analyzer detects additional technical skills', () => {
    const resume = `
        Skills
        React Native, Flutter, Rust, Go, TensorFlow, PyTorch, Snowflake,
        Kubernetes, Terraform, Selenium, Cypress, Azure, OWASP, Astro,
        Datadog, Grafana, Pytest, CircleCI, Ruby on Rails, Hugging Face,
        Conflict Resolution, Coaching, Budgeting, Public Speaking
    `;

    const result = analyzeResume(resume);
    const keywords = result.report.keywords;

    for (const skill of [
        'react native',
        'flutter',
        'rust',
        'go',
        'tensorflow',
        'pytorch',
        'snowflake',
        'kubernetes',
        'terraform',
        'selenium',
        'cypress',
        'azure',
        'owasp',
        'astro',
        'datadog',
        'grafana',
        'pytest',
        'circleci',
        'ruby on rails',
        'hugging face',
        'conflict resolution',
        'coaching',
        'budgeting',
        'public speaking',
    ]) {
        assert.ok(keywords.includes(skill), `Expected resume skills to include ${skill}`);
    }
});

test('ATS job matching includes required and preferred expanded skills', () => {
    const resume = `
        Professional Summary
        Software engineer experienced with React Native and Kubernetes.
        Skills
        Azure, Terraform
    `;
    const jobDescription = `
        Required: React Native, Kubernetes, Azure
        Preferred: Terraform, TensorFlow
    `;

    const result = analyzeResume(resume, jobDescription);

    assert.ok(result.report.keywordMatch.requiredMatched.includes('react native'));
    assert.ok(result.report.keywordMatch.requiredMatched.includes('kubernetes'));
    assert.ok(result.report.keywordMatch.requiredMatched.includes('azure'));
    assert.deepEqual(result.report.keywordMatch.requiredMissing, []);
    assert.ok(result.report.keywordMatch.preferredMatched.includes('terraform'));
    assert.ok(result.report.keywordMatch.preferredMissing.includes('tensorflow'));
});

test('COMMON_SKILLS exposes the expanded skill dictionary', () => {
    assert.ok(COMMON_SKILLS.includes('react native'));
    assert.ok(COMMON_SKILLS.includes('natural language processing'));
    assert.ok(COMMON_SKILLS.includes('penetration testing'));
});

test('ATS analysis recognizes punctuation escaped in Builder resume content', () => {
    const builderContent = '## PERSONAL INFORMATION\n\n**Name:** Celina Name\n**Email:** celina07@yahoo\\.com\n**Phone:** 01234567890';
    const extractedPdfText = 'Celina Name\nEmail: celina07@yahoo.com\nPhone: 01234567890';

    const builderAnalysis = analyzeResume(builderContent);
    const pdfAnalysis = analyzeResume(extractedPdfText);

    assert.equal(builderAnalysis.report.breakdown.contact, 10);
    assert.equal(builderAnalysis.score, pdfAnalysis.score);
    assert.ok(!builderAnalysis.report.suggestions.includes('Add a professional email address.'));
});

test('ATS readiness uses a transparent 100-point rubric independent of job matching', () => {
    const resume = `
        Professional Summary
        Software engineer with a focus on reliable web applications.
        Work Experience
        Software Engineer
        2021 - 2025
        - Improved service response time by 25%.
        Education
        Bachelor of Science, Example University
        Skills
        React, TypeScript, SQL
    `;

    const readiness = analyzeResume(resume);
    const withJobDescription = analyzeResume(resume, 'Required: Python, Django, PostgreSQL');
    const breakdownTotal = Object.values(readiness.report.breakdown)
        .reduce((total, points) => total + points, 0);
    const maximumTotal = Object.values(readiness.report.breakdownMax)
        .reduce((total, points) => total + points, 0);

    assert.equal(readiness.report.scoreType, 'ats-readiness');
    assert.equal(readiness.score, withJobDescription.score);
    assert.equal(breakdownTotal, readiness.score);
    assert.equal(maximumTotal, 100);
    assert.equal(readiness.report.breakdown.keywords, 0);
    assert.ok(withJobDescription.report.keywordMatch.requiredMissing.includes('python'));
});

test('ATS readiness does not award achievement points for metric words without numbers', () => {
    const result = analyzeResume('Work Experience\nProjects and customers');

    assert.equal(result.report.breakdown.achievements, 0);
});

test('ATS readiness only credits standard sections when they appear as headings', () => {
    const result = analyzeResume('I have experience with React and my skills include JavaScript.');

    assert.equal(result.report.breakdown.structure, 0);
    assert.equal(result.report.breakdown.experience, 0);
    assert.equal(result.report.breakdown.skills, 0);
});
