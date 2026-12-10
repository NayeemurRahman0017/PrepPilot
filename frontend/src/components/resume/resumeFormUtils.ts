const sections = {
    personal: 'PERSONAL INFORMATION',
    summary: 'PROFESSIONAL SUMMARY',
    education: 'EDUCATION',
    experience: 'WORK EXPERIENCE',
    skills: 'SKILLS',
    projects: 'PROJECTS',
    additional: 'ADDITIONAL INFORMATION',
};

export interface PersonalDetails {
    name: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    website: string;
}

export interface EducationEntry {
    institution: string;
    degree: string;
    field: string;
    location: string;
    startDate: string;
    endDate: string;
    details: string;
}

export interface ExperienceEntry {
    title: string;
    employer: string;
    location: string;
    startDate: string;
    endDate: string;
    description: string;
}

export interface ProjectEntry {
    name: string;
    role: string;
    link: string;
    description: string;
}

export interface AdditionalEntry {
    type: string;
    name: string;
    issuer: string;
    date: string;
    details: string;
}

export interface ResumeFormData {
    personal: PersonalDetails;
    summary: string;
    education: EducationEntry[];
    experience: ExperienceEntry[];
    skills: string[];
    projects: ProjectEntry[];
    additional: AdditionalEntry[];
    unmappedContent: string;
}

type FieldDefinition = [string, string];

const createEmptyEntry = <T extends object>(): T =>
    ({} as T);

export const createEmptyResumeForm = (): ResumeFormData => ({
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

export const requiredPersonalFields = ['name', 'email'] as const;

export const hasRequiredPersonalDetails = (
    personal: PersonalDetails
): boolean =>
    requiredPersonalFields.every((field) =>
        String(personal[field] || '').trim()
    );

const escapeMarkdown = (value: unknown): string =>
    String(value || '').replace(
        /([\\`*_{}\x5B\]()#+.!|>])/g,
        '\\$1'
    );

const unescapeMarkdown = (value: unknown): string =>
    String(value || '').replace(
        /\\([\\`*_{}\x5B\]()#+.!|>])/g,
        '$1'
    );

const formatFields = (
    fields: [string, unknown][]
): string =>
    fields
        .filter(([, value]) => String(value || '').trim())
        .map(([label, value]) => `**${label}:** ${escapeMarkdown(value)}`)
        .join('\n');

const formatEntries = <T extends object>(
    entries: T[],
    heading: string,
    fields: FieldDefinition[],
    sectionName: string
): string => {
    const populatedEntries = entries.filter((entry) =>
        fields.some(([, key]) =>
            String((entry as Record<string, unknown>)[key] || '').trim()
        )
    );

    if (populatedEntries.length === 0) return '';

    return `## ${sectionName}\n\n${populatedEntries
        .map((entry, index) => {
            const record = entry as Record<string, unknown>;

            const body = formatFields(
                fields.map(([label, key]) => [label, record[key]])
            );

            return `### ${heading} ${index + 1}\n${body}`;
        })
        .join('\n\n')}`;
};

export const serializeResumeForm = (
    form: ResumeFormData
): string => {
    const output: string[] = [];

    const personalFields: [string, unknown][] = [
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

const parseFields = (text: string): Record<string, string> => {
    const result: Record<string, string> = {};
    let activeField = '';

    text.split('\n').forEach((line) => {
        const match = line.match(/^\*\*(.+?):\*\*\s*(.*)$/);

        if (match) {
            activeField = match[1];
            result[activeField] = unescapeMarkdown(match[2].trim());
        } else if (activeField) {
            result[activeField] += `${
                result[activeField] || line.trim() ? '\n' : ''
            }${unescapeMarkdown(line)}`;
        }
    });

    return result;
};

const toEntry = <T extends object>(
    text: string,
    fields: FieldDefinition[]
): T => {
    const parsed = parseFields(text);

    return Object.fromEntries(
        fields.map(([label, key]) => [key, parsed[label] || ''])
    ) as T;
};

const parseEntries = <T extends object>(
    text: string,
    fields: FieldDefinition[]
): T[] =>
    text
        .split(/^### .+$/m)
        .slice(1)
        .map((entry) => toEntry<T>(entry, fields))
        .filter((entry) => Object.values(entry).some(Boolean));

export const parseResumeContent = (
    content: string
): ResumeFormData => {
    const form = createEmptyResumeForm();
    const rawContent = typeof content === 'string' ? content : '';

    const matches = [...rawContent.matchAll(/^## (.+)$/gm)];

    if (matches.length === 0) {
        form.unmappedContent = rawContent;
        return form;
    }

    const parsedSections = new Map<string, string>(
        matches.map((match, index) => [
            match[1].trim().toUpperCase(),
            rawContent
                .slice(
                    match.index! + match[0].length,
                    matches[index + 1]?.index ?? rawContent.length
                )
                .trim(),
        ])
    );

    const recognizedSections = new Set(Object.values(sections));

    form.unmappedContent = matches
        .map((match, index) => {
            const heading = match[1].trim().toUpperCase();

            if (recognizedSections.has(heading as typeof sections[keyof typeof sections])) {
                return '';
            }

            return rawContent
                .slice(
                    match.index!,
                    matches[index + 1]?.index ?? rawContent.length
                )
                .trim();
        })
        .filter(Boolean)
        .join('\n\n');

    const personal = parseFields(
        parsedSections.get(sections.personal) || ''
    );

    form.personal = {
        name: personal.Name || '',
        email: personal.Email || '',
        phone: personal.Phone || '',
        location: personal.Location || '',
        linkedin: personal.LinkedIn || '',
        website: personal.Website || '',
    };

    form.summary = unescapeMarkdown(
        parsedSections.get(sections.summary) || ''
    );

    form.education = parseEntries<EducationEntry>(
        parsedSections.get(sections.education) || '',
        [
            ['Institution', 'institution'],
            ['Degree', 'degree'],
            ['Field of study', 'field'],
            ['Location', 'location'],
            ['Start date', 'startDate'],
            ['End date', 'endDate'],
            ['Details', 'details'],
        ]
    );

    form.experience = parseEntries<ExperienceEntry>(
        parsedSections.get(sections.experience) || '',
        [
            ['Job title', 'title'],
            ['Employer', 'employer'],
            ['Location', 'location'],
            ['Start date', 'startDate'],
            ['End date', 'endDate'],
            ['Responsibilities and achievements', 'description'],
        ]
    );

    form.skills = (parsedSections.get(sections.skills) || '')
        .split('\n')
        .map((line) =>
            unescapeMarkdown(line.replace(/^\s*[-*]\s*/, '').trim())
        )
        .filter(Boolean);

    form.projects = parseEntries<ProjectEntry>(
        parsedSections.get(sections.projects) || '',
        [
            ['Name', 'name'],
            ['Role', 'role'],
            ['Link', 'link'],
            ['Description', 'description'],
        ]
    );

    form.additional = parseEntries<AdditionalEntry>(
        parsedSections.get(sections.additional) || '',
        [
            ['Type', 'type'],
            ['Name', 'name'],
            ['Issuer or organization', 'issuer'],
            ['Date', 'date'],
            ['Details', 'details'],
        ]
    );

    return form;
};