import type { ReactNode } from 'react';
import {
    Document,
    Link,
    Page,
    StyleSheet,
    Text,
    View,
} from '@react-pdf/renderer';

import type { ResumeFormData } from './resumeFormUtils';

interface ResumePdfDocumentProps {
    form: ResumeFormData;
    template: string;
    title?: string;
}

interface SectionProps {
    title: string;
    styles: ReturnType<typeof getStyles>;
    children: ReactNode;
}

interface EntryProps {
    title?: string;
    subtitle?: string;
    dates?: string;
    location?: string;
    description?: string;
    link?: string;
    styles: ReturnType<typeof getStyles>;
}

const hasValue = (value: unknown): boolean =>
    String(value || '').trim().length > 0;

const getAccent = (template: string): string =>
    ({
        modern: '#1d4ed8',
        classic: '#334155',
        creative: '#7e22ce',
        minimal: '#475569',
        technical: '#047857',
        'two-column': '#4338ca',
    })[template] || '#1d4ed8';

const getStyles = (template: string, accent: string) =>
    StyleSheet.create({
        page: {
            paddingTop: 44,
            paddingBottom: 48,
            paddingHorizontal: 48,
            fontFamily: template === 'classic' ? 'Times-Roman' : 'Helvetica',
            fontSize: 10,
            lineHeight: 1.4,
            color: '#334155',
        },
        header: {
            borderBottomWidth: 2,
            borderBottomColor: accent,
            paddingBottom: 12,
            marginBottom: 18,
        },
        name: {
            fontSize: 24,
            fontWeight: 'bold',
            color: accent,
            marginBottom: 6,
        },
        contacts: {
            color: '#475569',
            fontSize: 9,
            lineHeight: 1.5,
        },
        section: {
            marginBottom: 14,
        },
        sectionTitle: {
            fontSize: 10,
            fontWeight: 'bold',
            color: accent,
            textTransform: 'uppercase',
            letterSpacing: 1,
            borderBottomWidth: 0.6,
            borderBottomColor: '#cbd5e1',
            paddingBottom: 3,
            marginBottom: 7,
        },
        entry: {
            marginBottom: 8,
        },
        entryTitle: {
            fontWeight: 'bold',
            color: '#1e293b',
        },
        entryMeta: {
            color: '#64748b',
            fontSize: 9,
        },
        body: {
            marginTop: 2,
            lineHeight: 1.45,
        },
        skill: {
            marginBottom: 2,
        },
        link: {
            color: accent,
            textDecoration: 'underline',
        },
    });

const Section = ({ title, styles, children }: SectionProps) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle} wrap={false}>
            {title}
        </Text>
        {children}
    </View>
);

const Entry = ({
    title,
    subtitle,
    dates,
    location,
    description,
    link,
    styles,
}: EntryProps) => {
    const safeLink = /^https?:\/\//i.test(String(link || '').trim())
        ? String(link).trim()
        : '';

    return (
        <View style={styles.entry}>
            {[title, subtitle].filter(hasValue).map((value, index) => (
                <Text
                    key={`${value}-${index}`}
                    style={index === 0 ? styles.entryTitle : styles.entryMeta}
                >
                    {value}
                </Text>
            ))}

            {[dates, location].filter(hasValue).length > 0 && (
                <Text style={styles.entryMeta}>
                    {[dates, location].filter(hasValue).join(' | ')}
                </Text>
            )}

            {safeLink && (
                <Link src={safeLink} style={styles.link}>
                    {link}
                </Link>
            )}

            {hasValue(description) && (
                <Text style={styles.body}>{description}</Text>
            )}
        </View>
    );
};

const cleanMarkdown = (value: unknown): string =>
    String(value || '')
        .replace(/\r\n?/g, '\n')
        .replace(/^\s{0,3}#{1,6}\s*/gm, '')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1 ($2)')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/__(.*?)__/g, '$1')
        .replace(/[*_`]/g, '')
        .replace(/^\s*[-*+]\s+/gm, '- ');

const ResumePdfDocument = ({
    form,
    template,
    title,
}: ResumePdfDocumentProps) => {
    const personal = form?.personal || {};
    const accent = getAccent(template);
    const styles = getStyles(template, accent);

    const contacts = [
        personal.email,
        personal.phone,
        personal.location,
        personal.linkedin,
        personal.website,
    ].filter(hasValue);

    const experience = (form?.experience || []).filter((entry) =>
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

    const skills = (form?.skills || []).filter(hasValue);
    const unmappedContent = cleanMarkdown(form?.unmappedContent).trim();

    return (
        <Document title={title || 'Resume'}>
            <Page size="A4" style={styles}>
                <View style={styles.header}>
                    <Text style={styles.name}>
                        {personal.name || 'Your Name'}
                    </Text>

                    {contacts.length > 0 && (
                        <Text style={styles.contacts}>
                            {contacts.join(' | ')}
                        </Text>
                    )}
                </View>

                {hasValue(form?.summary) && (
                    <Section title="Professional Summary" styles={styles}>
                        <Text>{form.summary}</Text>
                    </Section>
                )}

                {experience.length > 0 && (
                    <Section title="Work Experience" styles={styles}>
                        {experience.map((entry, index) => (
                            <Entry
                                key={`experience-${index}`}
                                title={entry.title}
                                subtitle={entry.employer}
                                dates={[entry.startDate, entry.endDate]
                                    .filter(hasValue)
                                    .join(' - ')}
                                location={entry.location}
                                description={entry.description}
                                styles={styles}
                            />
                        ))}
                    </Section>
                )}

                {education.length > 0 && (
                    <Section title="Education" styles={styles}>
                        {education.map((entry, index) => (
                            <Entry
                                key={`education-${index}`}
                                title={[entry.degree, entry.field]
                                    .filter(hasValue)
                                    .join(' - ')}
                                subtitle={entry.institution}
                                dates={[entry.startDate, entry.endDate]
                                    .filter(hasValue)
                                    .join(' - ')}
                                location={entry.location}
                                description={entry.details}
                                styles={styles}
                            />
                        ))}
                    </Section>
                )}

                {skills.length > 0 && (
                    <Section title="Skills" styles={styles}>
                        {skills.map((skill, index) => (
                            <Text
                                key={`skill-${index}`}
                                style={styles.skill}
                            >
                                - {skill}
                            </Text>
                        ))}
                    </Section>
                )}

                {projects.length > 0 && (
                    <Section title="Projects" styles={styles}>
                        {projects.map((entry, index) => (
                            <Entry
                                key={`project-${index}`}
                                title={entry.name}
                                subtitle={entry.role}
                                link={entry.link}
                                description={entry.description}
                                styles={styles}
                            />
                        ))}
                    </Section>
                )}

                {additional.length > 0 && (
                    <Section title="Additional Information" styles={styles}>
                        {additional.map((entry, index) => (
                            <Entry
                                key={`additional-${index}`}
                                title={entry.name}
                                subtitle={[entry.type, entry.issuer]
                                    .filter(hasValue)
                                    .join(' | ')}
                                dates={entry.date}
                                description={entry.details}
                                styles={styles}
                            />
                        ))}
                    </Section>
                )}

                {unmappedContent && (
                    <Section title="Additional Details" styles={styles}>
                        <Text>{unmappedContent}</Text>
                    </Section>
                )}
            </Page>
        </Document>
    );
};

export default ResumePdfDocument;