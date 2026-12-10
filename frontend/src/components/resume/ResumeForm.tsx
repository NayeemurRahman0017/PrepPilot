import { useState } from 'react';
import { LuArrowLeft, LuArrowRight, LuAward, LuBriefcaseBusiness, LuCheck, LuCircleCheck, LuFileText, LuFolderKanban, LuGraduationCap, LuLightbulb, LuPlus, LuSparkles, LuTrash2, LuUserRound, } from 'react-icons/lu';
import { hasRequiredPersonalDetails } from './resumeFormUtils';
import { useTheme } from '../../context/useTheme';

const sections = [
    {
        id: 'personal',
        title: 'Personal details',
        shortTitle: 'Personal',
        description: 'How employers can get in touch with you.',
        icon: LuUserRound,
    },
    {
        id: 'summary',
        title: 'Professional summary',
        shortTitle: 'Summary',
        description: 'A few lines that introduce your experience and strengths.',
        icon: LuFileText,
    },
    {
        id: 'education',
        title: 'Education',
        shortTitle: 'Education',
        description: 'Your academic background, training, and qualifications.',
        icon: LuGraduationCap,
    },
    {
        id: 'experience',
        title: 'Work experience',
        shortTitle: 'Experience',
        description: 'Roles where you have made a meaningful impact.',
        icon: LuBriefcaseBusiness,
    },
    {
        id: 'skills',
        title: 'Skills',
        shortTitle: 'Skills',
        description: 'The strengths and tools you bring to the role.',
        icon: LuSparkles,
    },
    {
        id: 'projects',
        title: 'Projects',
        shortTitle: 'Projects',
        description: 'Work that demonstrates what you can do.',
        icon: LuFolderKanban,
    },
    {
        id: 'additional',
        title: 'Additional information',
        shortTitle: 'More',
        description: 'Certifications, courses, languages, awards, and more.',
        icon: LuAward,
    },
];

const entryFields = {
    education: [
        { label: 'Institution', key: 'institution', placeholder: 'University or school' },
        { label: 'Degree or qualification', key: 'degree', placeholder: 'Bachelor of Science' },
        { label: 'Field of study', key: 'field', placeholder: 'Computer science' },
        { label: 'Location', key: 'location', placeholder: 'City, country' },
        { label: 'Start date', key: 'startDate', placeholder: 'Sep 2020' },
        { label: 'End date', key: 'endDate', placeholder: 'May 2024 or Present' },
        {
            label: 'Highlights',
            key: 'details',
            placeholder: 'Relevant coursework, honors, or achievements',
            multiline: true,
            fullWidth: true,
        },
    ],
    experience: [
        { label: 'Job title', key: 'title', placeholder: 'Software engineer' },
        { label: 'Employer', key: 'employer', placeholder: 'Company name' },
        { label: 'Location', key: 'location', placeholder: 'City or remote' },
        { label: 'Start date', key: 'startDate', placeholder: 'Jan 2022' },
        { label: 'End date', key: 'endDate', placeholder: 'Present' },
        {
            label: 'Impact and achievements',
            key: 'description',
            placeholder: 'Describe your contributions. Use a new line for each accomplishment.',
            multiline: true,
            fullWidth: true,
        },
    ],
    projects: [
        { label: 'Project name', key: 'name', placeholder: 'Project name' },
        { label: 'Your role', key: 'role', placeholder: 'Developer, designer, founder...' },
        { label: 'Project link', key: 'link', placeholder: 'https://your-project.com', fullWidth: true },
        {
            label: 'Description',
            key: 'description',
            placeholder: 'What did you build, and what was the result?',
            multiline: true,
            fullWidth: true,
        },
    ],
    additional: [
        { label: 'Type', key: 'type', placeholder: 'Certification, course, language...' },
        { label: 'Name', key: 'name', placeholder: 'Item or credential name' },
        { label: 'Issuer or organization', key: 'issuer', placeholder: 'Organization name' },
        { label: 'Date', key: 'date', placeholder: '2024' },
        {
            label: 'Details',
            key: 'details',
            placeholder: 'Add a credential ID, level, or other relevant details',
            multiline: true,
            fullWidth: true,
        },
    ],
};

const emptyEntries = {
    education: { institution: '', degree: '', field: '', location: '', startDate: '', endDate: '', details: '' },
    experience: { title: '', employer: '', location: '', startDate: '', endDate: '', description: '' },
    projects: { name: '', role: '', link: '', description: '' },
    additional: { type: '', name: '', issuer: '', date: '', details: '' },
};

const sectionGuidance = {
    personal: {
        tip: 'Keep contact details professional and current. A city and region are enough; you do not need to include a street address.',
    },
    summary: {
        tip: 'Lead with your role or specialty, then highlight relevant experience and the value you bring. Keep it specific to the work you want.',
        example: 'Role + experience + strengths + the kind of impact you make',
    },
    education: {
        tip: 'Put your most relevant or recent qualification first. If you have substantial work experience, detailed coursework is usually unnecessary.',
        example: 'Degree · Institution · Location · Dates · Relevant honors',
    },
    experience: {
        tip: 'Lead with an action, explain the scope of your work, and finish with the result. Add real numbers when you know them—never guess.',
        example: 'Improved [process or outcome] by [verified amount] by [action you took].',
    },
    skills: {
        tip: 'Prioritize skills relevant to the roles you want. Be precise: name the tool, method, or capability rather than a broad claim.',
        example: 'For example: SQL · User research · Budget forecasting · Spanish (fluent)',
    },
    projects: {
        tip: 'Explain the problem, your contribution, and the outcome. Include a link only if it is current and appropriate to share.',
        example: 'Built [what] for [who or what need], using [tools], resulting in [outcome].',
    },
    additional: {
        tip: 'Use this space for credentials, languages, volunteering, publications, awards, or other relevant details not covered elsewhere.',
        example: 'Choose a clear type, then include the issuer, date, and any useful context.',
    },
};

const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600';
const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300';

const Field = ({ id, label, value, onChange, placeholder, type = 'text', multiline = false, hint = '', required = false }) => (
    <label className="block min-w-0">
        <span className={labelClass}>
            {label}
            {required && <span className="ml-1 text-red-600 dark:text-red-400" aria-hidden="true">*</span>}
            {required && <span className="sr-only"> (required)</span>}
        </span>
        {multiline ? (
            <textarea
                id={id}
                value={value || ''}
                onChange={(event) => onChange(event.target.value)}
                className={`${inputClass} min-w-0 min-h-28 resize-y leading-6`}
                placeholder={placeholder}
                rows={4}
                required={required}
            />
        ) : (
            <input
                id={id}
                type={type}
                value={value || ''}
                onChange={(event) => onChange(event.target.value)}
                className={`${inputClass} min-w-0`}
                placeholder={placeholder}
                required={required}
            />
        )}
        {hint && <span className="mt-1.5 block text-xs text-slate-500 dark:text-slate-400">{hint}</span>}
    </label>
);

const hasEntryContent = (entry) =>
    Object.values(entry).some((item) => String(item || '').trim());

const hasContent = (section, value) => {
    if (section.id === 'personal') {
        return hasRequiredPersonalDetails(value.personal);
    }

    if (section.id === 'summary') return Boolean(value.summary.trim());
    if (section.id === 'skills') return value.skills.some((skill) => skill.trim());

    return value[section.id].some(hasEntryContent);
};

const SectionNavigation = ({ activeId, onSelect, value, completedCount }) => (
    <nav aria-label="Resume sections" className="min-w-0">
        <div className="mb-3 hidden px-3 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400 lg:block dark:text-slate-500">
            Your sections
        </div>
        <div className="flex max-w-full snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-2 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">
            {sections.map((section, index) => {
                const active = section.id === activeId;
                const complete = hasContent(section, value);
                const Icon = section.icon;

                return (
                    <button
                        key={section.id}
                        type="button"
                        onClick={() => onSelect(section.id)}
                        aria-current={active ? 'step' : undefined}
                        className={`group flex shrink-0 snap-start items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all lg:w-full lg:border-transparent lg:px-3 lg:py-3 ${active
                            ? 'border-blue-200 bg-blue-50 text-blue-800 shadow-sm lg:border-blue-100 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-200 lg:dark:border-blue-500/30'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 lg:bg-transparent lg:hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 lg:dark:bg-transparent lg:dark:hover:bg-slate-800/70'
                            }`}
                    >
                        <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active
                                ? 'bg-blue-600 text-white'
                                : complete
                                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300'
                                    : 'bg-slate-100 text-slate-500 group-hover:bg-white dark:bg-slate-700 dark:text-slate-300 dark:group-hover:bg-slate-600'
                                }`}
                        >
                            {complete && !active ? (
                                <LuCircleCheck className="h-4.5 w-4.5" />
                            ) : (
                                <Icon className="h-4.5 w-4.5" />
                            )}
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block whitespace-nowrap text-sm font-medium lg:whitespace-normal">
                                <span className="mr-1.5 text-xs text-slate-400 lg:hidden dark:text-slate-500">{index + 1}.</span>
                                <span className="lg:hidden">{section.shortTitle}</span>
                                <span className="hidden lg:inline">{section.title}</span>
                            </span>
                            <span className={`mt-0.5 hidden text-xs lg:block ${active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`}>
                                {complete
                                    ? section.id === 'summary' || section.id === 'personal'
                                        ? 'Added'
                                        : `${value[section.id].filter((item) =>
                                            typeof item === 'string' ? item.trim() : hasEntryContent(item)
                                        ).length} added`
                                    : section.id === 'personal'
                                        ? 'Required'
                                        : 'Optional'}
                            </span>
                        </span>
                        {complete && active && (
                            <span className="hidden text-xs font-medium text-blue-600 lg:block dark:text-blue-400">Added</span>
                        )}
                    </button>
                );
            })}
        </div>
        <p className="mt-3 hidden px-3 text-xs leading-5 text-slate-400 lg:block dark:text-slate-500">
            Personal details are required. All other sections are optional.
        </p>
        <span className="sr-only">{completedCount} of {sections.length} sections started</span>
    </nav>
);

const EntryCard = ({ section, index, item, onChange, onRemove }) => {
    const config = entryFields[section];
    const headingField = config.find((field) => ['title', 'degree', 'name'].includes(field.key));
    const heading =
        (section === 'additional' && (item.name || item.type)) ||
        (headingField && item[headingField.key]) ||
        `${sections.find((entry) => entry.id === section)?.shortTitle} ${index + 1}`;

    return (
        <article className="rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5 dark:border-slate-800">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{heading}</h3>
                </div>
                <button
                    type="button"
                    onClick={onRemove}
                    className="ml-3 inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                    aria-label={`Remove ${heading}`}
                >
                    <LuTrash2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Remove</span>
                </button>
            </div>
            <div className="grid gap-x-4 gap-y-4 p-4 sm:grid-cols-2 sm:p-5">
                {config.map((field) => (
                    <div key={field.key} className={`min-w-0 ${field.fullWidth ? 'sm:col-span-2' : ''}`}>
                        <Field
                            id={`${section}-${index}-${field.key}`}
                            label={field.label}
                            value={item[field.key]}
                            onChange={(next) => onChange(field.key, next)}
                            placeholder={field.placeholder}
                            multiline={field.multiline}
                        />
                    </div>
                ))}
            </div>
        </article>
    );
};

const ResumeForm = ({ value, onChange }) => {
    const { isDark } = useTheme();
    const [activeId, setActiveId] = useState('personal');
    const activeIndex = sections.findIndex((section) => section.id === activeId);
    const activeSection = sections[activeIndex];
    const ActiveIcon = activeSection.icon;
    const guidance = sectionGuidance[activeId];
    const completedCount = sections.filter((section) => hasContent(section, value)).length;
    const progress = Math.round((completedCount / sections.length) * 100);

    const updateSection = (section, nextValue) =>
        onChange({ ...value, [section]: nextValue });

    const updatePersonal = (key, fieldValue) => {
        onChange({ ...value, personal: { ...value.personal, [key]: fieldValue } });
    };

    const addEntry = (section) => {
        updateSection(section, [...value[section], { ...emptyEntries[section] }]);
    };

    const updateEntry = (section, index, key, fieldValue) => {
        updateSection(
            section,
            value[section].map((entry, entryIndex) =>
                entryIndex === index ? { ...entry, [key]: fieldValue } : entry
            )
        );
    };

    const removeEntry = (section, index) => {
        updateSection(
            section,
            value[section].filter((_, entryIndex) => entryIndex !== index)
        );
    };

    const renderPersonal = () => (
        <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
                <Field
                    id="personal-name"
                    label="Full name"
                    value={value.personal.name}
                    onChange={(next) => updatePersonal('name', next)}
                    placeholder="e.g. Jordan Taylor"
                    hint="Use the name you want employers to see."
                    required
                />
            </div>
            <Field
                id="personal-email"
                label="Email address"
                value={value.personal.email}
                onChange={(next) => updatePersonal('email', next)}
                placeholder="you@example.com"
                type="email"
                required
            />
            <Field
                id="personal-phone"
                label="Phone number"
                value={value.personal.phone}
                onChange={(next) => updatePersonal('phone', next)}
                placeholder="+1 (555) 000-0000"
                type="tel"
            />
            <Field
                id="personal-location"
                label="Location"
                value={value.personal.location}
                onChange={(next) => updatePersonal('location', next)}
                placeholder="City, country"
            />
            <Field
                id="personal-linkedin"
                label="LinkedIn profile"
                value={value.personal.linkedin}
                onChange={(next) => updatePersonal('linkedin', next)}
                placeholder="linkedin.com/in/yourname"
                type="url"
            />
            <div className="sm:col-span-2">
                <Field
                    id="personal-website"
                    label="Website or portfolio"
                    value={value.personal.website}
                    onChange={(next) => updatePersonal('website', next)}
                    placeholder="yourportfolio.com"
                    type="url"
                />
            </div>
        </div>
    );

    const renderSummary = () => (
        <div className="space-y-3">
            <Field
                id="professional-summary"
                label="Your professional introduction"
                value={value.summary}
                onChange={(next) => onChange({ ...value, summary: next })}
                placeholder="Experienced product designer with 6+ years of turning complex problems into intuitive digital experiences..."
                multiline
                hint="Focus on your experience, strengths, and the value you bring. You can refine this later."
            />
            <div className="flex flex-col gap-1 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between dark:text-slate-500">
                <span>Keep it focused and easy to scan.</span>
                <span>{value.summary.length} characters</span>
            </div>
        </div>
    );

    const renderSkills = () => (
        <div>
            <p className="mb-4 text-sm leading-6 text-slate-500 dark:text-slate-400">
                Add technical tools, industry knowledge, and people skills. Keep each skill concise.
            </p>
            <div className="space-y-2.5">
                {value.skills.map((skill, index) => (
                    <div key={index} className="flex min-w-0 items-center gap-2">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                            {String(index + 1).padStart(2, '0')}
                        </span>
                        <input
                            value={skill}
                            onChange={(event) =>
                                updateSection(
                                    'skills',
                                    value.skills.map((item, itemIndex) =>
                                        itemIndex === index ? event.target.value : item
                                    )
                                )
                            }
                            className={`${inputClass} min-w-0`}
                            aria-label={`Skill ${index + 1}`}
                            placeholder="e.g. Stakeholder management"
                        />
                        <button
                            type="button"
                            onClick={() => removeEntry('skills', index)}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                            aria-label={`Remove skill ${index + 1}`}
                        >
                            <LuTrash2 className="h-4 w-4" />
                        </button>
                    </div>
                ))}
            </div>
            <button
                type="button"
                onClick={() => updateSection('skills', [...value.skills, ''])}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-500/50 dark:hover:bg-blue-500/10 dark:hover:text-blue-300"
            >
                <LuPlus className="h-4 w-4" />
                Add a skill
            </button>
        </div>
    );

    const renderEntries = () => (
        <div className="space-y-4">
            {value[activeId].map((item, index) => (
                <EntryCard
                    key={index}
                    section={activeId}
                    index={index}
                    item={item}
                    onChange={(key, next) => updateEntry(activeId, index, key, next)}
                    onRemove={() => removeEntry(activeId, index)}
                />
            ))}
            <button
                type="button"
                onClick={() => addEntry(activeId)}
                className="group flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-4 text-sm font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:border-blue-500/50 dark:hover:bg-blue-500/10 dark:hover:text-blue-300"
            >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition group-hover:text-blue-600 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:text-blue-300">
                    <LuPlus className="h-4 w-4" />
                </span>
                Add {activeId === 'education' ? 'qualification' : activeId === 'experience' ? 'position' : activeId === 'projects' ? 'project' : 'item'}
            </button>
        </div>
    );

    let sectionContent;
    if (activeId === 'personal') sectionContent = renderPersonal();
    else if (activeId === 'summary') sectionContent = renderSummary();
    else if (activeId === 'skills') sectionContent = renderSkills();
    else sectionContent = renderEntries();

    return (
        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="relative overflow-hidden border-b border-slate-200 bg-linear-to-br from-slate-50 via-white to-blue-50/70 px-4 py-5 sm:px-7 sm:py-7 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
                <div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full bg-blue-100/40 blur-3xl dark:bg-blue-500/10" />
                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300">
                            <LuSparkles className="h-3.5 w-3.5" />
                            Resume builder
                        </div>
                        <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
                            Build a resume that feels like you
                        </h2>
                        <p className="mt-1.5 max-w-xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                            Add your details section by section. Personal details are required; skip anything else that doesn’t fit.
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/80 bg-white/80 px-4 py-3 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <div
                            className="flex h-12 w-12 items-center justify-center rounded-full"
                            style={{
                                background: `conic-gradient(#2563eb ${progress}%, ${isDark ? '#334155' : '#e2e8f0'} ${progress}% 100%)`,
                            }}
                            role="img"
                            aria-label={`${progress}% of sections started`}
                        >
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-800 dark:bg-slate-700 dark:text-slate-100">
                                {progress}%
                            </div>
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {completedCount} of {sections.length} sections
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">started · personal details required</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid min-w-0 lg:grid-cols-[230px_minmax(0,1fr)]">
                <div className="min-w-0 border-b border-slate-200 bg-slate-50/70 p-2.5 sm:p-4 lg:border-b-0 lg:border-r lg:p-4 dark:border-slate-700 dark:bg-slate-950/50">
                    <SectionNavigation
                        activeId={activeId}
                        onSelect={setActiveId}
                        value={value}
                        completedCount={completedCount}
                    />
                </div>

                <div className="min-w-0 p-3 sm:p-7">
                    <div className="mb-6 flex items-start gap-3.5">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20">
                            <ActiveIcon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                                    {activeSection.title}
                                </h3>
                                <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${activeId === 'personal'
                                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300'
                                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                    }`}>
                                    {activeId === 'personal' ? 'Required' : 'Optional'}
                                </span>
                            </div>
                            <p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">
                                {activeSection.description}
                            </p>
                        </div>
                        {hasContent(activeSection, value) && (
                            <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 sm:inline-flex">
                                <LuCheck className="h-3.5 w-3.5" />
                                Added
                            </span>
                        )}
                    </div>

                    <aside className="mb-6 rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 sm:p-4.5 dark:border-amber-500/20 dark:bg-amber-500/5">
                        <div className="flex items-start gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-amber-600 shadow-sm ring-1 ring-amber-100 dark:bg-slate-800 dark:text-amber-300 dark:ring-amber-500/20">
                                <LuLightbulb className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                                <p className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                                    A helpful tip
                                </p>
                                <p className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-300">
                                    {guidance.tip}
                                </p>
                                {guidance.example && (
                                    <p className="mt-2 border-l-2 border-amber-300 pl-3 text-xs leading-5 text-slate-600 dark:border-amber-500/50 dark:text-slate-400">
                                        <span className="font-semibold text-slate-700 dark:text-slate-300">Try this pattern: </span>
                                        {guidance.example}
                                    </p>
                                )}
                            </div>
                        </div>
                    </aside>

                    {sectionContent}

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-x-2 gap-y-3 border-t border-slate-100 pt-5 sm:flex-nowrap dark:border-slate-800">
                        <button
                            type="button"
                            onClick={() => setActiveId(sections[activeIndex - 1].id)}
                            disabled={activeIndex === 0}
                            className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent sm:flex-none sm:gap-2 sm:px-3 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        >
                            <LuArrowLeft className="h-4 w-4" />
                            Previous
                        </button>
                        <span className="order-first w-full text-center text-xs font-medium text-slate-400 sm:order-0 sm:w-auto dark:text-slate-500">
                            Section {activeIndex + 1} of {sections.length}
                        </span>
                        {activeIndex < sections.length - 1 ? (
                            <button
                                type="button"
                                onClick={() => setActiveId(sections[activeIndex + 1].id)}
                                className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 sm:flex-none sm:gap-2 sm:px-4"
                            >
                                Continue
                                <LuArrowRight className="h-4 w-4" />
                            </button>
                        ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                                <LuCircleCheck className="h-4 w-4" />
                                You're all set
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {value.unmappedContent?.trim() && (
                <div className="border-t border-amber-200 bg-amber-50/60 p-4 sm:p-6 dark:border-amber-500/20 dark:bg-amber-500/5">
                    <label htmlFor="resume-unmapped-content" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                        Existing content not assigned to a section
                    </label>
                    <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                        This text was kept from your previous resume because it didn’t match a builder section. It is not part of Additional information. Edit it here or copy details into the sections above.
                    </p>
                    <textarea
                        id="resume-unmapped-content"
                        value={value.unmappedContent}
                        onChange={(event) => updateSection('unmappedContent', event.target.value)}
                        rows={5}
                        className={`${inputClass} mt-3 min-h-28 resize-y leading-6`}
                        aria-label="Existing content not assigned to a resume section"
                    />
                </div>
            )}
        </div>
    );
};

export default ResumeForm;
