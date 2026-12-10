const sections = {
    personal: 'PERSONAL INFORMATION',
    summary: 'PROFESSIONAL SUMMARY',
    education: 'EDUCATION',
    experience: 'WORK EXPERIENCE',
    skills: 'SKILLS',
    projects: 'PROJECTS',
    additional: 'ADDITIONAL INFORMATION',
};

export const createEmptyResumeForm = () => ({
    personal: {
        name: '',
        email: '',
        phone: '',
        location: '',
        linkedin: '',
        website: '',
    },
    summary: '',
    education: [],
    experience: [],
    skills: [],
    projects: [],
    additional: [],
    unmappedContent: '',
});

export const requiredPersonalFields = ['name', 'email'];

export const hasRequiredPersonalDetails = (personal) =>
    requiredPersonalFields.every((field) => String(personal[field] || '').trim());

const escapeMarkdown = (value) =>
    String(value || '').replace(/([\\`*_{}\x5B\]()#+.!|>])/g, '\\$1');

const unescapeMarkdown = (value) =>
    String(value || '').replace(/\\([\\`*_{}\x5B\]()#+.!|>])/g, '$1');

const formatFields = (fields) =>
    fields
        .filter(([, value]) => String(value || '').trim())
        .map(([label, value]) => `**${label}:** ${escapeMarkdown(value)}`)
        .join('\n');

const formatEntries = (entries, heading, fields, sectionName) => {
    const populatedEntries = entries.filter((entry) =>
        fields.some(([, key]) => String(entry[key] || '').trim())
    );

    if (populatedEntries.length === 0) return '';

    return `## ${sectionName}\n\n${populatedEntries
        .map((entry, index) => {
            const body = formatFields(fields.map(([label, key]) => [label, entry[key]]));
            return `### ${heading} ${index + 1}\n${body}`;
        })
        .join('\n\n')}`;
};

export const serializeResumeForm = (form) => {
    const output = [];
    const personalFields = [
        ['Name', form.personal.name],
        ['Email', form.personal.email],
        ['Phone', form.personal.phone],
        ['Location', form.personal.location],
        ['LinkedIn', form.personal.linkedin],
        ['Website', form.personal.website],
    ];
    const personalContent = formatFields(personalFields);

    if (personalContent) {
        output.push(`## ${sections.personal}\n\n${personalContent}`);
    }

    if (form.summary.trim()) {
        output.push(
            `## ${sections.summary}\n\n${escapeMarkdown(form.summary.trim())}`
        );
    }

    output.push(
        formatEntries(
            form.education,
            'Qualification',
            [
                ['Institution', 'institution'],
                ['Degree', 'degree'],
                ['Field of study', 'field'],
                ['Location', 'location'],
                ['Start date', 'startDate'],
                ['End date', 'endDate'],
                ['Details', 'details'],
            ],
            sections.education
        )
    );
    output.push(
        formatEntries(
            form.experience,
            'Position',
            [
                ['Job title', 'title'],
                ['Employer', 'employer'],
                ['Location', 'location'],
                ['Start date', 'startDate'],
                ['End date', 'endDate'],
                ['Responsibilities and achievements', 'description'],
            ],
            sections.experience
        )
    );

    const skills = form.skills.map((skill) => skill.trim()).filter(Boolean);
    if (skills.length > 0) {
        output.push(
            `## ${sections.skills}\n\n${skills
                .map((skill) => `- ${escapeMarkdown(skill)}`)
                .join('\n')}`
        );
    }

    output.push(
        formatEntries(
            form.projects,
            'Project',
            [
                ['Name', 'name'],
                ['Role', 'role'],
                ['Link', 'link'],
                ['Description', 'description'],
            ],
            sections.projects
        )
    );
    output.push(
        formatEntries(
            form.additional,
            'Additional item',
            [
                ['Type', 'type'],
                ['Name', 'name'],
                ['Issuer or organization', 'issuer'],
                ['Date', 'date'],
                ['Details', 'details'],
            ],
            sections.additional
        )
    );

    const serialized = output.filter(Boolean).join('\n\n');
    const unmappedContent = String(form.unmappedContent || '').trim();
    return [serialized, unmappedContent].filter(Boolean).join('\n\n');
};

const parseFields = (text) => {
    const result = {};
    let activeField = '';

    text.split('\n').forEach((line) => {
        const match = line.match(/^\*\*(.+?):\*\*\s*(.*)$/);

        if (match) {
            activeField = match[1];
            result[activeField] = unescapeMarkdown(match[2].trim());
        } else if (activeField) {
            result[activeField] += `${result[activeField] || line.trim() ? '\n' : ''}${unescapeMarkdown(line)}`;
        }
    });

    return result;
};

const toEntry = (text, fields) => {
    const parsed = parseFields(text);
    return Object.fromEntries(
        fields.map(([label, key]) => [key, parsed[label] || ''])
    );
};

const parseEntries = (text, fields) =>
    text
        .split(/^### .+$/m)
        .slice(1)
        .map((entry) => toEntry(entry, fields))
        .filter((entry) => Object.values(entry).some(Boolean));

export const parseResumeContent = (content) => {
    const form = createEmptyResumeForm();
    const rawContent = typeof content === 'string' ? content : '';
    const matches = [...rawContent.matchAll(/^## (.+)$/gm)];

    if (matches.length === 0) {
        form.unmappedContent = rawContent;
        return form;
    }

    const parsedSections = new Map(
        matches.map((match, index) => [
            match[1].trim().toUpperCase(),
            rawContent
                .slice(match.index + match[0].length, matches[index + 1]?.index ?? rawContent.length)
                .trim(),
        ])
    );
    const recognizedSections = new Set(Object.values(sections));
    form.unmappedContent = matches
        .map((match, index) => {
            const heading = match[1].trim().toUpperCase();
            if (recognizedSections.has(heading)) return '';
            return rawContent
                .slice(match.index, matches[index + 1]?.index ?? rawContent.length)
                .trim();
        })
        .filter(Boolean)
        .join('\n\n');

    const personal = parseFields(parsedSections.get(sections.personal) || '');
    form.personal = {
        name: personal.Name || '',
        email: personal.Email || '',
        phone: personal.Phone || '',
        location: personal.Location || '',
        linkedin: personal.LinkedIn || '',
        website: personal.Website || '',
    };
    form.summary = unescapeMarkdown(parsedSections.get(sections.summary) || '');
    form.education = parseEntries(parsedSections.get(sections.education) || '', [
        ['Institution', 'institution'],
        ['Degree', 'degree'],
        ['Field of study', 'field'],
        ['Location', 'location'],
        ['Start date', 'startDate'],
        ['End date', 'endDate'],
        ['Details', 'details'],
    ]);
    form.experience = parseEntries(parsedSections.get(sections.experience) || '', [
        ['Job title', 'title'],
        ['Employer', 'employer'],
        ['Location', 'location'],
        ['Start date', 'startDate'],
        ['End date', 'endDate'],
        ['Responsibilities and achievements', 'description'],
    ]);
    form.skills = (parsedSections.get(sections.skills) || '')
        .split('\n')
        .map((line) => unescapeMarkdown(line.replace(/^\s*[-*]\s*/, '').trim()))
        .filter(Boolean);
    form.projects = parseEntries(parsedSections.get(sections.projects) || '', [
        ['Name', 'name'],
        ['Role', 'role'],
        ['Link', 'link'],
        ['Description', 'description'],
    ]);
    form.additional = parseEntries(parsedSections.get(sections.additional) || '', [
        ['Type', 'type'],
        ['Name', 'name'],
        ['Issuer or organization', 'issuer'],
        ['Date', 'date'],
        ['Details', 'details'],
    ]);

    return form;
};
