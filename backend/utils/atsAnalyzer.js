const MAX_SCORE = 100;


const WEIGHTS = {
    contact: 10,
    structure: 20,
    experience: 20,
    skills: 15,
    education: 10,
    achievements: 10,
    formatting: 10,
    readability: 5,
};

const STOPWORDS = new Set(`
a about above after again against all am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not now of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with you your yours yourself yourselves

also already always another anyone anything around because before being both cannot etc ever every everything however including indeed instead many maybe much often perhaps quite rather really since still therefore though together usually whether within

ability abilities candidate candidates company experience experienced job knowledge position preferred provide providing requirement requirements required responsibilities responsibility role seeking strong support team teams using work working works year years
`.split(/\s+/));

export const TECHNICAL_SKILLS = ['.net', 'account management', 'adobe illustrator', 'adobe photoshop', 'adobe xd', 'agile', 'ai', 'alibaba cloud', 'amazon web services', 'analytics', 'android', 'angular', 'ansible', 'apache airflow', 'apache flink', 'apache kafka', 'apache spark', 'api', 'argocd', 'artificial intelligence', 'asp.net', 'astro', 'auditing', 'aws', 'azure', 'azure devops', 'bash', 'bigquery', 'bookkeeping', 'bootstrap', 'c', 'c#', 'c++', 'canva', 'cassandra', 'ci/cd', 'circleci', 'clojure', 'cloud computing', 'cloudflare', 'computer vision', 'confluence', 'css', 'cybersecurity', 'cypress', 'dart', 'dast', 'data analysis', 'data entry', 'data management', 'data science', 'data visualization', 'database management', 'databricks', 'datadog', 'dbt', 'deep learning', 'devops', 'devsecops', 'django', 'docker', 'docker compose', 'dynamodb', 'elasticsearch', 'electron', 'elixir', 'ethical hacking', 'excel', 'express', 'express.js', 'f#', 'fastapi', 'figma', 'firebase', 'flask', 'flutter', 'gcp', 'git', 'github', 'github actions', 'gitlab', 'gitlab ci', 'go', 'golang', 'google cloud', 'google docs', 'google sheets', 'grafana', 'graphic design', 'graphql', 'hadoop', 'haskell', 'helm', 'hibernate', 'html', 'hugging face', 'information security', 'integration testing', 'ios', 'java', 'javascript', 'jenkins', 'jest', 'jira', 'js', 'jsonwebtoken', 'julia', 'junit', 'jwt', 'kanban', 'keras', 'kotlin', 'kubernetes', 'langchain', 'laravel', 'large language models', 'linux', 'llm', 'lua', 'machine learning', 'manual testing', 'matplotlib', 'microservices', 'microsoft excel', 'microsoft office', 'microsoft outlook', 'microsoft powerpoint', 'microsoft word', 'mocha', 'mongodb', 'mysql', 'natural language processing', 'neo4j', 'nest.js', 'nestjs', 'next.js', 'nextjs', 'nginx', 'nlp', 'node.js', 'numpy', 'oauth', 'objective-c', 'oci', 'openapi', 'openshift', 'oracle', 'oracle cloud', 'oracle cloud infrastructure', 'owasp', 'pandas', 'penetration testing', 'performance testing', 'perl', 'php', 'playwright', 'podman', 'postgresql', 'postman', 'power bi', 'prometheus', 'pulumi', 'pyspark', 'pytest', 'python', 'pytorch', 'r', 'react', 'react native', 'redis', 'redshift', 'redux', 'rest api', 'restful api', 'risk assessment', 'ruby', 'ruby on rails', 'rust', 'sass', 'sast', 'scala', 'scikit-learn', 'scrum', 'seaborn', 'selenium', 'serverless', 'siem', 'snowflake', 'solidity', 'spring', 'spring boot', 'sql', 'sql server', 'sqlite', 'svelte', 'swagger', 'swift', 'swiftui', 'tableau', 'tailwind css', 'tensorflow', 'terraform', 'testing', 'typescript', 'ui', 'unit testing', 'user experience', 'user interface', 'ux', 'vitest', 'vue', 'vue.js', 'vulnerability management', 'websocket', 'wordpress', 'xgboost'];

export const PROFESSIONAL_SKILLS = ['adaptability', 'administrative support', 'attention to detail', 'bookkeeping', 'branding', 'budgeting', 'business analysis', 'business development', 'change management', 'coaching', 'communication', 'conflict resolution', 'content creation', 'content marketing', 'copywriting', 'cpa marketing', 'creativity', 'critical thinking', 'customer relationship management', 'customer service', 'customer success', 'customer support', 'decision making', 'digital marketing', 'email marketing', 'financial analysis', 'financial reporting', 'forecasting', 'google ads', 'google analytics', 'human resources', 'interpersonal skills', 'inventory management', 'leadership', 'market research', 'marketing', 'negotiation', 'office administration', 'operations management', 'payroll', 'performance management', 'presentation skills', 'problem solving', 'procurement', 'product management', 'program management', 'project management', 'public speaking', 'recruitment', 'reporting', 'research', 'risk management', 'sales', 'salesforce', 'search engine optimization', 'seo', 'social media', 'stakeholder management', 'strategic planning', 'team leadership', 'teamwork', 'time management', 'training', 'vendor management', 'written communication'];

export const COMMON_SKILLS = [...new Set([
    ...TECHNICAL_SKILLS,
    ...PROFESSIONAL_SKILLS,
])];

const normalizeText = (value = '') =>
    String(value)
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .replace(/\u00a0/g, ' ')
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/\\([\\`*_{}\x5B\]()#+.!|>])/g, '$1')
        .trim();

const normalizeKeyword = (value = '') =>
    String(value)
        .toLowerCase()
        .replace(/[^\w+#.&/-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

const unique = (items = []) =>
    [...new Set(
        items
            .map(x => String(x).trim())
            .filter(Boolean)
    )];

const clamp = (value, min = 0, max = 100) => {
    const n = Number(value);
    return Number.isFinite(n)
        ? Math.min(Math.max(n, min), max)
        : min;
};

const safeScore = value => Math.round(clamp(value, 0, MAX_SCORE));

const wordCount = text =>
    normalizeText(text).split(/\s+/).filter(Boolean).length;

const containsKeyword = (text, keyword) => {
    const t = normalizeKeyword(text);
    const k = normalizeKeyword(keyword);

    if (!k) return false;

    if (k.length <= 3) {
        const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'i').test(t);
    }

    return t.includes(k);
};

const extractKnownSkills = text =>
    COMMON_SKILLS.filter(skill => containsKeyword(text, skill));

const detectSections = text => {
    const headings = normalizeText(text)
        .split('\n')
        .map(line => line.trim()
            .replace(/^#{1,6}\s*/, '')
            .replace(/^\*\*(.*?)\*\*$/, '$1')
            .replace(/^__(.*?)__$/, '$1')
            .replace(/:\s*$/, '')
            .toLowerCase());
    const hasHeading = pattern => headings.some(heading => pattern.test(heading));

    return {
        summary: hasHeading(/^(?:professional )?summary$|^profile$|^career objective$|^objective$|^about me$|^summary of qualifications$/),
        skills: hasHeading(/^(?:core |key |technical |professional )?skills$|^competencies$|^technical competencies$|^areas of expertise$/),
        experience: hasHeading(/^(?:work |professional )?experience$|^employment history$|^work history$|^career history$/),
        education: hasHeading(/^education$|^academic background$|^qualifications$|^academic qualifications$|^education and training$/),
    };
};

const detectContactInformation = text => {
    const firstLine = normalizeText(text)
        .split('\n')
        .map(line => line.trim())
        .find(line => line && !/^#{1,6}\s/.test(line) && !/^personal information$/i.test(line)) || '';
    const hasLabeledName = /\bname\s*:\s*\S/i.test(text);
    const hasHeaderName = /^[A-Z][A-Za-z'’.-]+(?:\s+[A-Z][A-Za-z'’.-]+)+$/.test(firstLine);

    return {
        hasName: hasLabeledName || hasHeaderName,
        hasEmail: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text),
        hasPhone: /(?:\+?\d[\d\s().-]{7,}\d)/.test(text),
    };
};

const detectFormatting = text => {
    const bullets = (text.match(/(?:^|\n)\s*[-•*▪◦●]\s+/g) || []).length;
    const excessiveSpecialCharacters =
        (text.match(/[■◆★☆<>|_]{3,}/g) || []).length > 0;
    return {
        hasBullets: bullets >= 2,
        possibleTables: /(?:^|\n)\s*\|.+\|.+/i.test(text),
        possibleColumns: (text.match(/(?:^|\n)[^\n]*\t[^\n]*/g) || []).length >= 3,
        excessiveSpecialCharacters,
    };
};

const detectAchievements = text => {
    const hasMetrics = /\b\d+(?:\.\d+)?\s*%|[$€£৳]\s?\d[\d,.]*|\b\d+(?:\.\d+)?\s+(?:users?|customers?|clients?|employees?|projects?|orders?|hours?|days?|weeks?|months?|years?)\b/i.test(text);
    const hasActionVerbs = /\b(increased|decreased|improved|reduced|saved|generated|delivered|managed|led|achieved|exceeded|grew|created|launched|optimized|implemented|resolved|trained)\b/i.test(text);
    return { hasMetrics, hasActionVerbs };
};


const calculateKeywordMatch = (resumeText, jobDescription) => {
    const lines = normalizeText(jobDescription).split('\n');
    const required = [], preferred = [];
    let mode = 'general';

    lines.forEach(line => {
        if (/\b(required|must have|essential|minimum)\b/i.test(line)) mode = 'required';
        else if (/\b(preferred|nice to have|bonus|desired)\b/i.test(line)) mode = 'preferred';
        extractKnownSkills(line).forEach(skill => {
            if (mode === 'required') required.push(skill);
            else if (mode === 'preferred') preferred.push(skill);
        });
    });

    const all = unique([...required, ...preferred]).slice(0, 50);
    const matched = all.filter(k => containsKeyword(resumeText, k));
    const matchPercentage = all.length ? Math.round((matched.length / all.length) * 100) : 0;

    return {
        matchPercentage,
        matched: matched.slice(0, 30),
        missing: all.filter(k => !matched.includes(k)).slice(0, 30),
        requiredMatched: required.filter(k => matched.includes(k)),
        requiredMissing: required.filter(k => !matched.includes(k)),
        preferredMatched: preferred.filter(k => matched.includes(k)),
        preferredMissing: preferred.filter(k => !matched.includes(k)),
    };
};

const calculateLocalATSScore = ({ text, jobDescription = '' }) => {
    const sections = detectSections(text);
    const contact = detectContactInformation(text);
    const formatting = detectFormatting(text);
    const achievements = detectAchievements(text);
    const words = wordCount(text);
    const hasJD = Boolean(normalizeText(jobDescription));
    const detectedSkills = extractKnownSkills(text);

    const keywordMatch = hasJD
        ? calculateKeywordMatch(text, jobDescription)
        : null;

    let contactScore =
        (contact.hasName ? 3 : 0) +
        (contact.hasEmail ? 4 : 0) +
        (contact.hasPhone ? 3 : 0);
    contactScore = Math.min(contactScore, WEIGHTS.contact);

    let structureScore =
        (sections.summary ? 5 : 0) +
        (sections.skills ? 5 : 0) +
        (sections.experience ? 5 : 0) +
        (sections.education ? 5 : 0);
    structureScore = Math.min(structureScore, WEIGHTS.structure);

    let experienceScore = sections.experience ? 5 : 0;
    if (sections.experience && /\b(?:19|20)\d{2}\b/.test(text)) experienceScore += 5;
    if (sections.experience && formatting.hasBullets) experienceScore += 5;
    if (sections.experience && achievements.hasActionVerbs) experienceScore += 5;

    experienceScore = Math.min(experienceScore, WEIGHTS.experience);

    const skillsScore = sections.skills
        ? Math.min(detectedSkills.length, WEIGHTS.skills)
        : 0;

    const hasEducationEvidence =
        /\b(?:bachelor|b\.?s\.?|master|m\.?s\.?|ph\.?d|doctorate|diploma|degree|university|college|certification|certificate)\b/i.test(text);
    const educationScore =
        (sections.education ? 5 : 0) +
        (sections.education && hasEducationEvidence ? 5 : 0);

    const achievementScore = achievements.hasMetrics ? WEIGHTS.achievements : 0;

    let formattingScore = WEIGHTS.formatting;

    if (formatting.possibleTables) formattingScore -= 4;
    if (formatting.possibleColumns) formattingScore -= 3;
    if (formatting.excessiveSpecialCharacters) formattingScore -= 2;
    if (!formatting.hasBullets && words > 150) formattingScore -= 1;

    formattingScore = clamp(
        formattingScore,
        0,
        WEIGHTS.formatting
    );

    let readabilityScore = 0;

    if (words >= 200 && words <= 1000) {
        readabilityScore = WEIGHTS.readability;
    } else if (words >= 120 && words <= 1200) {
        readabilityScore = 3;
    }

    const keywordScore = 0;

    const score = safeScore(
        contactScore +
        structureScore +
        keywordScore +
        experienceScore +
        skillsScore +
        educationScore +
        achievementScore +
        formattingScore +
        readabilityScore
    );

    return {
        score,
        breakdown: {
            contact: contactScore,
            structure: structureScore,
            keywords: keywordScore,
            experience: experienceScore,
            skills: skillsScore,
            education: educationScore,
            achievements: achievementScore,
            formatting: formattingScore,
            readability: readabilityScore,
        },
        breakdownMax: { ...WEIGHTS, keywords: 0 },
        sections,
        contact,
        formatting,
        achievements,
        wordCount: words,
        keywordMatch,
        resumeSkills: extractKnownSkills(text),
    };
};

const generateLocalSuggestions = ({ analysis, jobDescription = '' }) => {
    const { sections, contact, formatting, achievements, wordCount: words, keywordMatch, resumeSkills } = analysis;
    const suggestions = [];
    if (!contact.hasEmail) suggestions.push('Add a professional email address.');
    if (!contact.hasPhone) suggestions.push('Add a phone number.');
    if (!sections.summary) suggestions.push('Add a Professional Summary tailored to your target role.');
    if (!sections.skills) suggestions.push('Add a Skills section with relevant keywords.');
    if (!sections.experience) suggestions.push('Add Professional Experience section with dates and achievements.');
    if (!sections.education) suggestions.push('Add Education section.');
    if (!achievements.hasMetrics) suggestions.push('Add measurable achievements (percentages, revenue, etc).');
    if (!achievements.hasActionVerbs) suggestions.push('Start bullets with action verbs (managed, improved, increased, etc).');
    if (formatting.possibleTables) suggestions.push('Avoid tables for important information.');
    if (formatting.possibleColumns) suggestions.push('Use single-column layout, avoid tabs.');
    if (words < 200) suggestions.push('Add more relevant accomplishments.');
    if (words > 1200) suggestions.push('Shorten to prioritize key experience.');
    if (jobDescription && keywordMatch?.requiredMissing?.length) suggestions.push(`Add missing keywords: ${keywordMatch.requiredMissing.slice(0, 5).join(', ')}.`);
    return unique(suggestions).slice(0, 10);
};

const localAnalyzeResume = (content, jobDescription = '') => {
    const text = normalizeText(content);

    if (!text) {
        return {
            score: 0,
            report: {
                keywords: [],
                missingKeywords: [],
                suggestions: ['Add your resume content before running an ATS analysis.'],
                formatting: 'No resume content was provided.',
                readability: 'No resume content was available to evaluate.',
                overallFeedback: 'Unable to calculate an ATS score because the resume is empty.',
                breakdown: {
                    contact: 0,
                    structure: 0,
                    keywords: 0,
                    experience: 0,
                    achievements: 0,
                    formatting: 0,
                    readability: 0,
                },
                breakdownMax: { ...WEIGHTS, keywords: 0 },
                scoreType: 'ats-readiness',
                scoringVersion: 2,
            },
        };
    }

    const analysis = calculateLocalATSScore({
        text,
        jobDescription,
    });

    const hasJD = Boolean(normalizeText(jobDescription));
    const keywordMatch = analysis.keywordMatch;

    const formattingFeedback =
        analysis.formatting.possibleTables ||
            analysis.formatting.possibleColumns
            ? 'Potential parsing issues were detected in the extracted text. Prefer standard headings and a simple single-column layout.'
            : 'No obvious table or column patterns were found in the extracted text. Text analysis cannot fully verify the original page layout.';

    const overallFeedback = analysis.score >= 85
        ? 'Strong ATS-readiness signals for structure, content, and text parsing. This score cannot guarantee results in a specific employer system.'
        : analysis.score >= 70
            ? 'Good ATS foundation. Improve any missing sections, dated experience details, or measurable outcomes shown in the report.'
            : analysis.score >= 50
                ? 'Some ATS fundamentals are present, but the report identifies important areas to improve.'
                : 'Several ATS fundamentals are missing. Start with contact details, standard sections, and readable experience content.';

    return {
        score: analysis.score,
        report: {
            keywords: hasJD
                ? keywordMatch.matched
                : analysis.resumeSkills,

            missingKeywords: hasJD
                ? keywordMatch.missing.slice(0, 15)
                : [],

            suggestions: generateLocalSuggestions({
                analysis,
                jobDescription,
            }),

            formatting: formattingFeedback,

            readability:
                `Approximately ${analysis.wordCount} words. Use concise bullet points, clear headings, and achievement-focused statements.`,

            overallFeedback,

            breakdown: analysis.breakdown,

            breakdownMax: analysis.breakdownMax,

            scoreType: 'ats-readiness',

            scoringVersion: 2,

            keywordMatch: hasJD
                ? {
                    percentage: keywordMatch.matchPercentage,
                    requiredMatched: keywordMatch.requiredMatched,
                    requiredMissing: keywordMatch.requiredMissing,
                    preferredMatched: keywordMatch.preferredMatched,
                    preferredMissing: keywordMatch.preferredMissing,
                }
                : null,

            sections: analysis.sections,
        },
    };
};

export const analyzeResume = (content, jobDescription = '') =>
    localAnalyzeResume(content, jobDescription);

