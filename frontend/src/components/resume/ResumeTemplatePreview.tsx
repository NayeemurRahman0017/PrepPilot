import type { ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';

import type { ResumeFormData } from './resumeFormUtils';

interface SectionProps {
    title: string;
    children: ReactNode;
    className?: string;
}

interface ContactDetailsProps {
    personal: ResumeFormData['personal'];
    className?: string;
}

interface EntryProps {
    title?: string;
    subtitle?: string;
    dates?: string;
    location?: string;
    description?: string;
    link?: string;
}

interface ResumeTemplatePreviewProps {
    form: ResumeFormData;
    template?: string;
}

type ResumeSection =
    | 'summary'
    | 'experience'
    | 'education'
    | 'skills'
    | 'projects'
    | 'additional'
    | 'unmapped';

const hasValue = (value: unknown): boolean =>
    String(value || '').trim().length > 0;

const safeHttpUrl = (value: string | undefined): string => {
    try {
        const url = new URL(value || '');

        return ['http:', 'https:'].includes(url.protocol)
            ? url.href
            : '';
    } catch {
        return '';
    }
};

const Section = ({
    title,
    children,
    className = '',
}: SectionProps) => (
    <section className={`mb-5 ${className}`}>
        <h2 className="mb-2 border-b border-current/20 pb-1 text-[11px] font-bold uppercase tracking-[0.16em]">
            {title}
        </h2>

        {children}
    </section>
);

const ContactDetails = ({
    personal,
    className = '',
}: ContactDetailsProps) => {
    const details = [
        personal.email,
        personal.phone,
        personal.location,
        personal.linkedin,
        personal.website,
    ].filter(hasValue);

    return details.length > 0 ? (
        <div className={`flex flex-wrap gap-x-3 gap-y-1 text-xs ${className}`}>
            {details.map((detail, index) => (
                <span key={`${detail}-${index}`}>{detail}</span>
            ))}
        </div>
    ) : null;
};

const Entry = ({
    title,
    subtitle,
    dates,
    location,
    description,
    link,
}: EntryProps) => {
    const safeLink = safeHttpUrl(link);

    return (
        <article className="mb-3 last:mb-0">
            {(title || subtitle) && (
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="font-semibold">{title || subtitle}</p>

                    {dates && (
                        <p className="text-xs text-slate-500">{dates}</p>
                    )}
                </div>
            )}

            {title && subtitle && title !== subtitle && (
                <p className="text-sm text-slate-600">{subtitle}</p>
            )}

            {location && (
                <p className="text-xs text-slate-500">{location}</p>
            )}

            {safeLink && (
                <a
                    className="break-all text-xs text-blue-700 underline"
                    href={safeLink}
                    target="_blank"
                    rel="noreferrer"
                >
                    {link}
                </a>
            )}

            {hasValue(description) && (
                <p className="mt-1 whitespace-pre-line text-sm leading-5">
                    {description}
                </p>
            )}
        </article>
    );
};

const ResumeTemplatePreview = ({
    form,
    template = 'modern',
}: ResumeTemplatePreviewProps) => {
    const personal = form?.personal || {};
    const skills = (form?.skills || []).filter(hasValue);

    const experiences = (form?.experience || []).filter((entry) =>
        Object.values(entry).some(hasValue)
    );

    const education = (form?.education || []).filter((entry) =>
        Object.values(entry).some(hasValue)
    );

    const projects = (form?.projects || []).filter((entry) =>
        Object.values(entry).some(hasValue)
    );

    const additional = (form?.additional || []).filter((entry) =>
        Object.values(entry).some(hasValue)
    );

    const summary = hasValue(form?.summary) ? form.summary : '';

    const sectionTitleClass =
        template === 'classic'
            ? 'font-serif text-slate-900'
            : template === 'creative'
              ? 'text-purple-800'
              : template === 'technical'
                ? 'text-emerald-800'
                : template === 'modern'
                  ? 'text-blue-800'
                  : 'text-slate-800';

    const renderSection = (section: ResumeSection): ReactNode => {
        switch (section) {
            case 'summary':
                return (
                    summary && (
                        <Section
                            key={section}
                            title="Professional Summary"
                            className={sectionTitleClass}
                        >
                            <p className="whitespace-pre-line text-sm leading-5 text-slate-700">
                                {summary}
                            </p>
                        </Section>
                    )
                );

            case 'experience':
                return (
                    experiences.length > 0 && (
                        <Section
                            key={section}
                            title="Work Experience"
                            className={sectionTitleClass}
                        >
                            {experiences.map((entry, index) => (
                                <Entry
                                    key={`experience-${index}`}
                                    title={entry.title}
                                    subtitle={entry.employer}
                                    dates={[entry.startDate, entry.endDate]
                                        .filter(hasValue)
                                        .join(' - ')}
                                    location={entry.location}
                                    description={entry.description}
                                />
                            ))}
                        </Section>
                    )
                );

            case 'education':
                return (
                    education.length > 0 && (
                        <Section
                            key={section}
                            title="Education"
                            className={sectionTitleClass}
                        >
                            {education.map((entry, index) => (
                                <Entry
                                    key={`education-${index}`}
                                    title={entry.degree || entry.field}
                                    subtitle={entry.institution}
                                    dates={[entry.startDate, entry.endDate]
                                        .filter(hasValue)
                                        .join(' - ')}
                                    location={entry.location}
                                    description={[entry.field, entry.details]
                                        .filter(hasValue)
                                        .join('\n')}
                                />
                            ))}
                        </Section>
                    )
                );

            case 'skills':
                return (
                    skills.length > 0 && (
                        <Section
                            key={section}
                            title="Skills"
                            className={sectionTitleClass}
                        >
                            <div className="flex flex-wrap gap-1.5">
                                {skills.map((skill, index) => (
                                    <span
                                        key={`${skill}-${index}`}
                                        className={`rounded px-2 py-1 text-xs ${
                                            template === 'technical'
                                                ? 'bg-emerald-50 font-medium text-emerald-900'
                                                : template === 'creative'
                                                  ? 'bg-purple-100 text-purple-900'
                                                  : 'bg-slate-100 text-slate-700'
                                        }`}
                                    >
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </Section>
                    )
                );

            case 'projects':
                return (
                    projects.length > 0 && (
                        <Section
                            key={section}
                            title="Projects"
                            className={sectionTitleClass}
                        >
                            {projects.map((entry, index) => (
                                <Entry
                                    key={`project-${index}`}
                                    title={entry.name}
                                    subtitle={entry.role}
                                    link={entry.link}
                                    description={entry.description}
                                />
                            ))}
                        </Section>
                    )
                );

            case 'additional':
                return (
                    additional.length > 0 && (
                        <Section
                            key={section}
                            title="Additional Information"
                            className={sectionTitleClass}
                        >
                            {additional.map((entry, index) => (
                                <Entry
                                    key={`additional-${index}`}
                                    title={entry.name}
                                    subtitle={[entry.type, entry.issuer]
                                        .filter(hasValue)
                                        .join(' · ')}
                                    dates={entry.date}
                                    description={entry.details}
                                />
                            ))}
                        </Section>
                    )
                );

            case 'unmapped':
                return (
                    hasValue(form?.unmappedContent) && (
                        <Section
                            key={section}
                            title="Additional Details"
                            className={sectionTitleClass}
                        >
                            <div className="prose prose-sm max-w-none">
                                <ReactMarkdown>
                                    {form.unmappedContent}
                                </ReactMarkdown>
                            </div>
                        </Section>
                    )
                );

            default:
                return null;
        }
    };

    const renderSections = (sections: ResumeSection[]) =>
        sections.map(renderSection);

    const contact = <ContactDetails personal={personal} />;
    const headerName = personal.name || 'Your Name';

    const documentClass =
        'resume-document mx-auto min-h-[700px] w-full max-w-3xl bg-white text-[13px] leading-5 text-slate-800';

    const documentStyle = {
        backgroundColor: '#ffffff',
        color: '#1e293b',
        colorScheme: 'light' as const,
    };

    if (template === 'creative') {
        return (
            <article
                data-resume-template="creative"
                className={`${documentClass} grid sm:grid-cols-[minmax(180px,0.8fr)_2fr]`}
                style={documentStyle}
            >
                <aside className="bg-purple-800 p-6 text-white sm:p-8">
                    <h1 className="wrap-break-word text-3xl font-extrabold leading-tight">
                        {headerName}
                    </h1>

                    <ContactDetails
                        personal={personal}
                        className="mt-4 flex-col text-purple-100"
                    />

                    <div className="mt-8 [&_h2]:border-purple-300/50 [&_h2]:text-purple-100 [&_span]:bg-white/15! [&_span]:text-white!">
                        {renderSection('skills')}
                    </div>
                </aside>

                <div className="p-6 sm:p-9">
                    {renderSections([
                        'summary',
                        'experience',
                        'projects',
                        'education',
                        'additional',
                        'unmapped',
                    ])}
                </div>
            </article>
        );
    }

    if (template === 'two-column') {
        return (
            <article
                data-resume-template="two-column"
                className={`${documentClass} grid sm:grid-cols-[minmax(180px,0.75fr)_2fr]`}
                style={documentStyle}
            >
                <aside className="bg-indigo-50 p-6 text-slate-700 sm:p-7">
                    <h1 className="wrap-break-word text-2xl font-bold text-indigo-950">
                        {headerName}
                    </h1>

                    <ContactDetails
                        personal={personal}
                        className="mt-3 flex-col text-slate-600"
                    />

                    <div className="mt-7">
                        {renderSection('skills')}
                        {renderSection('education')}
                    </div>
                </aside>

                <div className="p-6 sm:p-9">
                    {renderSections([
                        'summary',
                        'experience',
                        'projects',
                        'additional',
                        'unmapped',
                    ])}
                </div>
            </article>
        );
    }

    if (template === 'technical') {
        return (
            <article
                className={`${documentClass} p-6 sm:p-10`}
                style={documentStyle}
            >
                <header className="border-b-2 border-emerald-700 pb-4">
                    <h1 className="text-3xl font-bold tracking-tight text-slate-950">
                        {headerName}
                    </h1>

                    <div className="mt-2 text-slate-600">{contact}</div>
                </header>

                <div className="mt-5 grid gap-x-8 sm:grid-cols-[1.4fr_1fr]">
                    <div>
                        {renderSections([
                            'skills',
                            'experience',
                            'projects',
                            'unmapped',
                        ])}
                    </div>

                    <div>
                        {renderSections([
                            'summary',
                            'education',
                            'additional',
                        ])}
                    </div>
                </div>
            </article>
        );
    }

    const isClassic = template === 'classic';
    const isMinimal = template === 'minimal';

    return (
        <article
            className={`${documentClass} p-7 sm:p-11 ${isClassic ? 'font-serif' : ''}`}
            style={documentStyle}
        >
            <header
                className={`pb-4 ${
                    isClassic
                        ? 'border-b-4 border-double border-slate-700 text-center'
                        : isMinimal
                          ? 'border-b border-slate-200'
                          : 'border-b-2 border-blue-700'
                }`}
            >
                <h1
                    className={`wrap-break-word text-3xl font-bold ${
                        isClassic
                            ? 'text-slate-950'
                            : isMinimal
                              ? 'font-light tracking-wide text-slate-950'
                              : 'text-blue-950'
                    }`}
                >
                    {headerName}
                </h1>

                <div
                    className={`mt-2 text-slate-600 ${
                        isClassic ? 'flex justify-center' : ''
                    }`}
                >
                    {contact}
                </div>
            </header>

            <div className="mt-5">
                {renderSections([
                    'summary',
                    'experience',
                    'education',
                    'skills',
                    'projects',
                    'additional',
                    'unmapped',
                ])}
            </div>
        </article>
    );
};

export default ResumeTemplatePreview;