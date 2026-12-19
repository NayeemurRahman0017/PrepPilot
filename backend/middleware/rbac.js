import { ADMIN_ROLES, ROLE_PERMISSIONS } from '../config/permissions.js';

export const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authenticated' });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Access denied. Required role: ${roles.join(' or ')}`
            });
        }

        next();
    };
};

export const requirePermission = (...permissions) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authenticated' });
        }

        if (req.user.role === 'superadmin') {
            return next();
        }

        const rolePermissions = ROLE_PERMISSIONS[req.user.role] || [];
        const hasPermission = permissions.some((perm) =>
            req.user.permissions?.includes(perm) || rolePermissions.includes(perm)
        );

        if (!hasPermission) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Insufficient permissions.'
            });
        }

        next();
    };
};

export const requireAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    if (!ADMIN_ROLES.includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Administrative privileges required.'
        });
    }

    next();
};

export const requireSuperAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    if (req.user.role !== 'superadmin') {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Super Admin privileges required.'
        });
    }

    next();
};

export const preventSelfRoleChange = (req, res, next) => {
    if (req.params.id === req.user._id.toString() && req.body.role) {
        return res.status(400).json({
            success: false,
            message: 'You cannot change your own role'
        });
    }
    next();
};

export const preventPrivilegedRoleAssignment = (req, res, next) => {
    const privilegedRoles = ['superadmin', 'moderator'];

    if (
        req.body.role &&
        privilegedRoles.includes(req.body.role) &&
        req.user.role !== 'superadmin'
    ) {
        return res.status(403).json({
            success: false,
            message: 'Only Super Admin can assign privileged roles'
        });
    }

    next();
};