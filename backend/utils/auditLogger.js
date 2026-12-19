import AuditLog from "../models/AuditLog.js";

export const logAction = async (req, action, target = {}) => {
    try {
        const actor = req.admin || req.user;
        await AuditLog.create({
            user: req.user?._id,
            admin: req.admin?._id,
            actorName: actor?.name,
            actorEmail: actor?.email,
            actorRole: actor?.role,
            action,
            targetType: target.type,
            targetId: target.id,
            targetName: target.name,
            details: target.details,
            ipAddress: req.ip || req.connection?.remoteAddress,
            userAgent: req.headers?.['user-agent']
        });
    } catch (error) {
        console.error('Audit log error:', error);
    }
};

export default { logAction };