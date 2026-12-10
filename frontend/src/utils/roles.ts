import {
    LuBriefcaseBusiness,
    LuCrown,
    LuShieldCheck,
    LuUserRound,
} from 'react-icons/lu';

export const ROLES = {
    superadmin: {
        label: 'Super Admin',
        color: 'error',
        icon: LuCrown,
    },
    moderator: {
        label: 'Moderator',
        color: 'warning',
        icon: LuShieldCheck,
    },
    jobposter: {
        label: 'Job Poster',
        color: 'info',
        icon: LuBriefcaseBusiness,
    },
    user: {
        label: 'User',
        color: 'ghost',
        icon: LuUserRound,
    },
};

export const STATUSES = {
    active: {
        label: 'Active',
        color: 'success',
    },
    inactive: {
        label: 'Inactive',
        color: 'ghost',
    },
    suspended: {
        label: 'Suspended',
        color: 'error',
    },
};

export const PERMISSION_GROUPS = {
    'User Management': [
        { key: 'user:view', label: 'View Users' },
        { key: 'user:create', label: 'Create Users' },
        { key: 'user:edit', label: 'Edit Users' },
        { key: 'user:delete', label: 'Delete Users' },
        { key: 'user:suspend', label: 'Suspend Users' },
        { key: 'user:reset_password', label: 'Reset Passwords' },
    ],

    'Job Management': [
        { key: 'job:view', label: 'View Jobs' },
        { key: 'job:create', label: 'Create Jobs' },
        { key: 'job:edit', label: 'Edit Jobs' },
        { key: 'job:delete', label: 'Delete Jobs' },
        { key: 'job:approve', label: 'Approve Jobs' },
        { key: 'job:moderate', label: 'Moderate Jobs' },
    ],

    'Application Management': [
        { key: 'application:view', label: 'View Applications' },
        { key: 'application:manage', label: 'Manage Applications' },
    ],

    'Content Moderation': [
        { key: 'content:moderate', label: 'Moderate Content' },
        { key: 'content:report_view', label: 'View Reports' },
    ],

    System: [
        { key: 'system:logs', label: 'View Logs' },
        { key: 'system:settings', label: 'Manage Settings' },
    ],
};

interface RoleUser {
    role?: string;
    permissions?: string[];
}

export const can = (
    user: RoleUser | null | undefined,
    permission: string
): boolean => {
    if (!user) return false;

    if (user.role === 'superadmin') return true;

    if (user.permissions?.includes(permission)) return true;

    if (user.role === 'jobposter') {
        return [
            'job:view',
            'job:create',
            'job:edit',
            'job:delete',
            'application:view',
        ].includes(permission);
    }

    return false;
};

export const isAdmin = (
    user: RoleUser | null | undefined
): boolean => {
    return ['superadmin', 'moderator'].includes(user?.role || '');
};