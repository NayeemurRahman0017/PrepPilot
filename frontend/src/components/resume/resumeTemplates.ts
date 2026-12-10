import {
    LuAlignLeft,
    LuCodeXml,
    LuColumns2,
    LuFileText,
    LuPalette,
    LuScrollText,
} from 'react-icons/lu';

import type { IconType } from 'react-icons';

export interface ResumeTemplate {
    id: string;
    name: string;
    description: string;
    preview: IconType;
    color: string;
    bestFor: string;
}

export const RESUME_TEMPLATES: ResumeTemplate[] = [
    {
        id: 'modern',
        name: 'Modern Professional',
        description: 'Clean, modern layout with a blue accent theme',
        preview: LuFileText,
        color: 'blue',
        bestFor: 'Tech, Engineering, Startups',
    },
    {
        id: 'classic',
        name: 'Classic Executive',
        description: 'Timeless traditional serif format',
        preview: LuScrollText,
        color: 'gray',
        bestFor: 'Finance, Legal, Consulting',
    },
    {
        id: 'creative',
        name: 'Creative Designer',
        description: 'Bold, colorful, portfolio-focused',
        preview: LuPalette,
        color: 'purple',
        bestFor: 'Design, Marketing, Creative',
    },
    {
        id: 'minimal',
        name: 'Minimalist',
        description: 'Ultra-clean, single-column, elegant',
        preview: LuAlignLeft,
        color: 'slate',
        bestFor: 'Academics, Research, Writing',
    },
    {
        id: 'technical',
        name: 'Technical Focus',
        description: 'Skills-first layout optimized for ATS',
        preview: LuCodeXml,
        color: 'green',
        bestFor: 'Developers, Data Science, DevOps',
    },
    {
        id: 'two-column',
        name: 'Two-Column Pro',
        description: 'Sidebar with skills/contact, main content area',
        preview: LuColumns2,
        color: 'indigo',
        bestFor: 'Product, Business, General',
    },
];

export const DEFAULT_RESUME_TEMPLATE = 'modern';