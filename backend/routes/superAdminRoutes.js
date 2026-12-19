import express from 'express';
import {
    getSuperAdminDashboard,
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
    toggleUserStatus,
    resetUserPassword,
    generateTemporaryPassword,
    getRolePermissions,
    updateUserPermissions,
    getModerators,
    getActivityLogs,
    bulkUpdateStatus,
} from '../controllers/admin/superAdminController.js';
import { protect } from '../middleware/auth.js';
import {
    requireSuperAdmin,
    requireAdmin,
    preventSelfRoleChange,
    preventPrivilegedRoleAssignment,
} from '../middleware/rbac.js';

const router = express.Router();

router.use(protect);

router.get('/dashboard', requireAdmin, getSuperAdminDashboard);

router.get('/users', requireAdmin, getAllUsers);
router.get('/users/:id', requireAdmin, getUserById);
router.post('/users', requireSuperAdmin, preventPrivilegedRoleAssignment, createUser);
router.put('/users/:id', requireSuperAdmin, preventSelfRoleChange, updateUser);
router.delete('/users/:id', requireSuperAdmin, deleteUser);
router.put('/users/:id/status', requireSuperAdmin, toggleUserStatus);
router.put('/users/:id/permissions', requireSuperAdmin, updateUserPermissions);
router.put('/users/bulk/status', requireSuperAdmin, bulkUpdateStatus);

router.post('/users/:id/reset-password', requireSuperAdmin, resetUserPassword);
router.post('/users/:id/temp-password', requireSuperAdmin, generateTemporaryPassword);

router.get('/moderators', requireSuperAdmin, getModerators);

router.get('/permissions', requireAdmin, getRolePermissions);

router.get('/activity-logs', requireAdmin, getActivityLogs);

export default router;