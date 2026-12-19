export const PERMISSIONS = {

    USER_VIEW: 'user:view',
    USER_CREATE: 'user:create',
    USER_EDIT: 'user:edit',
    USER_DELETE: 'user:delete',
    USER_SUSPEND: 'user:suspend',
    USER_RESET_PASSWORD: 'user:reset_password',

    JOB_VIEW: 'job:view',
    JOB_CREATE: 'job:create',
    JOB_EDIT: 'job:edit',
    JOB_DELETE: 'job:delete',
    JOB_APPROVE: 'job:approve',
    JOB_MODERATE: 'job:moderate',

    APPLICATION_VIEW: 'application:view',
    APPLICATION_MANAGE: 'application:manage',

    CONTENT_MODERATE: 'content:moderate',
    CONTENT_REPORT_VIEW: 'content:report_view',

    ADMIN_CREATE: 'admin:create',
    ADMIN_MANAGE: 'admin:manage',

    SYSTEM_LOGS: 'system:logs',
    SYSTEM_SETTINGS: 'system:settings',
};

export const ROLE_PERMISSIONS = {
    superadmin: ['*'],
    moderator: [
        PERMISSIONS.USER_VIEW,
        PERMISSIONS.JOB_VIEW,
        PERMISSIONS.JOB_MODERATE,
        PERMISSIONS.APPLICATION_VIEW,
        PERMISSIONS.CONTENT_MODERATE,
        PERMISSIONS.CONTENT_REPORT_VIEW,
    ],
    jobposter: [
        PERMISSIONS.JOB_VIEW,
        PERMISSIONS.JOB_CREATE,
        PERMISSIONS.JOB_EDIT,
        PERMISSIONS.JOB_DELETE,
        PERMISSIONS.APPLICATION_VIEW,
    ],
    user: [],
};

export const ADMIN_ROLES = ['superadmin', 'moderator'];