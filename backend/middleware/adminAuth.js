import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import config from '../config/constants.js';

export const generateAdminToken = (adminId) => {
    return jwt.sign({ id: adminId, isAdmin: true }, config.ADMIN_JWT_SECRET, {
        expiresIn: '3d',
    });
};

export const protectAdmin = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.adminToken) {
        token = req.cookies.adminToken;
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Admin access denied. No token provided.',
        });
    }

    try {
        const decoded = jwt.verify(token, config.ADMIN_JWT_SECRET);

        if (!decoded.isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin privileges required.',
            });
        }

        const admin = await Admin.findById(decoded.id).select('-password');

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: 'Admin account not found',
            });
        }

        if (!admin.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Admin account is deactivated',
            });
        }

        req.admin = admin;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired admin token',
        });
    }
};

export const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.admin.role)) {
            return res.status(403).json({
                success: false,
                message: `Role ${req.admin.role} is not authorized for this action`,
            });
        }
        next();
    };
};