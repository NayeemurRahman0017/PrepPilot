import User from '../../models/User.js';
import AuditLog from '../../models/AuditLog.js';
import SupportTicket from '../../models/SupportTicket.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '../../config/permissions.js';
import { logAction } from '../../utils/auditLogger.js';
import { cancelStripeSubscription } from '../../utils/stripeBilling.js';
import crypto from 'crypto';
import { validateStrongPassword } from '../../utils/passwordValidation.js';

const isSuperAdminActor = (req) =>
    req.admin
        ? ['Admin', 'superadmin'].includes(req.admin.role)
        : req.user?.role === 'superadmin';

// ==================== DASHBOARD ====================

export const getSuperAdminDashboard = async (req, res) => {
    try {
        const [
            totalUsers,
            activeUsers,
            suspendedUsers,
            inactiveUsers,
            roleCounts,
            recentActivity,
            newUsersThisWeek,
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ status: 'active' }),
            User.countDocuments({ status: 'suspended' }),
            User.countDocuments({ status: 'inactive' }),
            User.aggregate([
                { $group: { _id: '$role', count: { $sum: 1 } } },
            ]),
            AuditLog.find().sort({ createdAt: -1 }).limit(10).lean(),
            User.countDocuments({
                createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
            }),
        ]);

        res.status(200).json({
            success: true,
            data: {
                overview: {
                    totalUsers,
                    activeUsers,
                    suspendedUsers,
                    inactiveUsers,
                    newUsersThisWeek,
                },
                roleDistribution: roleCounts,
                recentActivity,
            },
        });
    } catch (error) {
        console.error('Dashboard Error:', error);
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// ==================== USER MANAGEMENT ====================

export const getAllUsers = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const search = req.query.search || '';
        const role = req.query.role || '';
        const status = req.query.status || '';
        const skip = (page - 1) * limit;

        const query = {};
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
            ];
        }
        if (role) query.role = role;
        if (status) query.status = status;

        const [users, total] = await Promise.all([
            User.find(query)
                .select('-password -passwordResetToken -passwordResetExpires')
                .populate('createdBy', 'name email')
                .populate('createdByAdmin', 'name email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            User.countDocuments(query),
        ]);

        res.status(200).json({
            success: true,
            data: users,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

export const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('-password -passwordResetToken -passwordResetExpires')
            .populate('createdBy', 'name email')
            .populate('createdByAdmin', 'name email');

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        res.status(200).json({ success: true, data: user });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

export const createUser = async (req, res) => {
    try {
        const { name, email, password, role, permissions, status } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Name, email and password are required',
            });
        }

        const passwordError = validateStrongPassword(password);
        if (passwordError) {
            return res.status(400).json({
                success: false,
                message: passwordError,
            });
        }

        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: 'Email already registered',
            });
        }

        const privilegedRoles = ['superadmin', 'moderator'];
        if (privilegedRoles.includes(role) && !isSuperAdminActor(req)) {
            return res.status(403).json({
                success: false,
                message: 'Only Super Admin can create privileged accounts',
            });
        }

        const finalRole = role || 'user';
        const finalPermissions =
            permissions && permissions.length > 0
                ? permissions
                : ROLE_PERMISSIONS[finalRole] || [];

        const user = await User.create({
            name,
            email,
            password,
            role: finalRole,
            permissions: finalPermissions,
            status: status || 'active',
            createdBy: req.user?._id,
            createdByAdmin: req.admin?._id,
            mustChangePassword: true,
        });

        await logAction(req, 'USER_CREATED', {
            type: 'user',
            id: user._id,
            name: user.name,
            details: { role: user.role, email: user.email },
        });

        res.status(201).json({
            success: true,
            message: 'User created successfully',
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                permissions: user.permissions,
                status: user.status,
            },
        });
    } catch (error) {
        console.error('Create User Error:', error);
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

export const updateUser = async (req, res) => {
    try {
        const { name, email, role, permissions, status, suspendedReason } = req.body;

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (req.user && req.params.id === req.user._id.toString() && role && role !== user.role) {
            return res.status(400).json({
                success: false,
                message: 'You cannot change your own role',
            });
        }

        const privilegedRoles = ['superadmin', 'moderator'];
        if (
            role &&
            role !== user.role &&
            privilegedRoles.includes(role) &&
            !isSuperAdminActor(req)
        ) {
            return res.status(403).json({
                success: false,
                message: 'Only Super Admin can assign privileged roles',
            });
        }

        if (user.role === 'superadmin' && role && role !== 'superadmin') {
            const superadminCount = await User.countDocuments({ role: 'superadmin' });
            if (superadminCount <= 1) {
                return res.status(400).json({
                    success: false,
                    message: 'Cannot change role of the last Super Admin',
                });
            }
        }

        const oldRole = user.role;
        const oldStatus = user.status;

        if (name) user.name = name;
        if (email) user.email = email;
        if (role) {
            user.role = role;
            if (!permissions) {
                user.permissions = ROLE_PERMISSIONS[role] || [];
            }
        }
        if (permissions) user.permissions = permissions;
        if (status) user.status = status;
        if (suspendedReason) user.suspendedReason = suspendedReason;
        if (role === 'jobposter') {
            user.requestedRole = 'jobposter';
            user.roleRequestStatus = 'approved';
        } else if (role) {
            user.requestedRole = role === 'user' ? null : user.requestedRole;
            if (role !== 'jobposter' && user.roleRequestStatus === 'pending') {
                user.roleRequestStatus = 'rejected';
            }
        }

        await user.save();

        if (role && role !== oldRole) {
            await logAction(req, 'USER_ROLE_CHANGED', {
                type: 'user',
                id: user._id,
                name: user.name,
                details: { from: oldRole, to: role },
            });
        }

        if (status && status !== oldStatus) {
            const action =
                status === 'suspended'
                    ? 'USER_SUSPENDED'
                    : status === 'active'
                        ? 'USER_ACTIVATED'
                        : 'USER_STATUS_CHANGED';
            await logAction(req, action, {
                type: 'user',
                id: user._id,
                name: user.name,
                details: { from: oldStatus, to: status },
            });
        }

        if (name || email) {
            await logAction(req, 'USER_UPDATED', {
                type: 'user',
                id: user._id,
                name: user.name,
            });
        }

        res.status(200).json({
            success: true,
            message: 'User updated successfully',
            data: user,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

export const deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('+subscription.stripeSubscriptionId');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (req.user && req.params.id === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: 'You cannot delete your own account',
            });
        }

        if (user.role === 'superadmin') {
            const count = await User.countDocuments({ role: 'superadmin' });
            if (count <= 1) {
                return res.status(400).json({
                    success: false,
                    message: 'Cannot delete the last Super Admin',
                });
            }
        }

        await cancelStripeSubscription(user.subscription?.stripeSubscriptionId);
        await logAction(req, 'USER_DELETED', {
            type: 'user',
            id: user._id,
            name: user.name,
            details: { role: user.role, email: user.email },
        });

        await SupportTicket.deleteMany({ user: user._id });
        await user.deleteOne();

        res.status(200).json({
            success: true,
            message: 'User deleted successfully',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

export const toggleUserStatus = async (req, res) => {
    try {
        const { status, reason } = req.body;
        const validStatuses = ['active', 'inactive', 'suspended'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Status must be one of: ${validStatuses.join(', ')}`,
            });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (req.user && req.params.id === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: 'You cannot change your own status',
            });
        }

        const oldStatus = user.status;
        user.status = status;
        if (reason) user.suspendedReason = reason;

        await user.save();

        const action =
            status === 'suspended'
                ? 'USER_SUSPENDED'
                : status === 'active'
                    ? 'USER_ACTIVATED'
                    : 'USER_STATUS_CHANGED';

        await logAction(req, action, {
            type: 'user',
            id: user._id,
            name: user.name,
            details: { from: oldStatus, to: status, reason },
        });

        res.status(200).json({
            success: true,
            message: `User ${status} successfully`,
            data: { status: user.status },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// ==================== PASSWORD MANAGEMENT ====================

export const resetUserPassword = async (req, res) => {
    try {
        const { newPassword } = req.body;

        if (!newPassword) {
            return res.status(400).json({
                success: false,
                message: 'New password is required',
            });
        }
        const passwordError = validateStrongPassword(newPassword);
        if (passwordError) {
            return res.status(400).json({
                success: false,
                message: passwordError,
            });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (user.role === 'superadmin' && !isSuperAdminActor(req)) {
            return res.status(403).json({
                success: false,
                message: 'Only Super Admin can reset Super Admin passwords',
            });
        }

        user.password = newPassword;
        user.mustChangePassword = true;
        await user.save();

        await logAction(req, 'USER_PASSWORD_RESET', {
            type: 'user',
            id: user._id,
            name: user.name,
        });

        res.status(200).json({
            success: true,
            message: 'Password reset successfully. User must change password on next login.',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

export const generateTemporaryPassword = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const randomPart = crypto.randomBytes(8).toString('base64').replace(/[^a-zA-Z0-9]/g, 'A').slice(0, 8);
        const tempPassword = 'Aa1!' + randomPart;

        user.password = tempPassword;
        user.mustChangePassword = true;
        await user.save();

        await logAction(req, 'USER_PASSWORD_RESET', {
            type: 'user',
            id: user._id,
            name: user.name,
            details: { type: 'temporary' },
        });

        res.status(200).json({
            success: true,
            message: 'Temporary password generated',
            data: {
                email: user.email,
                temporaryPassword: tempPassword,
                instruction: 'Share this password securely. User must change it on first login.',
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// ==================== ROLE & PERMISSION MANAGEMENT ====================

export const getRolePermissions = async (req, res) => {
    try {
        res.status(200).json({
            success: true,
            data: {
                permissions: PERMISSIONS,
                rolePermissions: ROLE_PERMISSIONS,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

export const updateUserPermissions = async (req, res) => {
    try {
        const { permissions } = req.body;

        if (!Array.isArray(permissions)) {
            return res.status(400).json({
                success: false,
                message: 'Permissions must be an array',
            });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (user.role === 'superadmin' && !isSuperAdminActor(req)) {
            return res.status(403).json({
                success: false,
                message: 'Only Super Admin can modify Super Admin permissions',
            });
        }

        user.permissions = permissions;
        await user.save();

        await logAction(req, 'PERMISSION_UPDATED', {
            type: 'permission',
            id: user._id,
            name: user.name,
            details: { permissions },
        });

        res.status(200).json({
            success: true,
            message: 'Permissions updated successfully',
            data: { permissions: user.permissions },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// ==================== MODERATORS MANAGEMENT ====================

export const getModerators = async (req, res) => {
    try {
        const moderators = await User.find({
            role: { $in: ['moderator', 'superadmin'] },
        })
            .select('-password -passwordResetToken -passwordResetExpires')
            .populate('createdBy', 'name email')
            .populate('createdByAdmin', 'name email')
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, data: moderators });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// ==================== ACTIVITY LOGS ====================

export const getActivityLogs = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const action = req.query.action || '';
        const skip = (page - 1) * limit;

        const query = {};
        if (action) query.action = action;

        const [logs, total] = await Promise.all([
            AuditLog.find(query)
                .populate('user', 'name email role')
                .populate('admin', 'name email role')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            AuditLog.countDocuments(query),
        ]);

        res.status(200).json({
            success: true,
            data: logs,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// ==================== BULK OPERATIONS ====================

export const bulkUpdateStatus = async (req, res) => {
    try {
        const { userIds, status } = req.body;

        if (!Array.isArray(userIds) || !status) {
            return res.status(400).json({
                success: false,
                message: 'userIds array and status are required',
            });
        }

        const filteredIds = req.user
            ? userIds.filter((id) => id !== req.user._id.toString())
            : userIds;

        const result = await User.updateMany(
            { _id: { $in: filteredIds } },
            { status }
        );

        await logAction(req, 'USER_STATUS_CHANGED', {
            type: 'user',
            details: { count: result.modifiedCount, status, bulk: true },
        });

        res.status(200).json({
            success: true,
            message: `${result.modifiedCount} users updated`,
            data: result,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};