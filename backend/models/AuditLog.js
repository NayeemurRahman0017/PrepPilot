import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
        admin: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin',
        },
        actorName: String,
        actorEmail: String,
        actorRole: String,
        action: {
            type: String,
            required: true,
            enum: [
                'USER_CREATED',
                'USER_UPDATED',
                'USER_DELETED',
                'USER_ROLE_CHANGED',
                'USER_STATUS_CHANGED',
                'USER_PASSWORD_RESET',
                'USER_SUSPENDED',
                'USER_ACTIVATED',
                'JOB_CREATED',
                'JOB_UPDATED',
                'JOB_DELETED',
                'JOB_APPROVED',
                'JOB_REJECTED',
                'APPLICATION_STATUS_UPDATED',
                'LOGIN_SUCCESS',
                'LOGIN_FAILED',
                'LOGOUT',
                'PERMISSION_UPDATED',
                'ADMIN_CREATED',
                'ADMIN_DELETED',
            ],
        },
        targetType: {
            type: String,
            enum: ['user', 'job', 'application', 'admin', 'permission', 'system'],
        },
        targetId: mongoose.Schema.Types.ObjectId,
        targetName: String,
        details: mongoose.Schema.Types.Mixed,
        ipAddress: String,
        userAgent: String,
    },
    { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ user: 1, createdAt: -1 });
auditLogSchema.index({ action: 1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;