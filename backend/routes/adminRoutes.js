import express from 'express';
import {
  adminLogin,
  getAdminProfile,
  adminLogout,
  changeAdminPassword,
  registerAdmin,
} from '../controllers/admin/adminAuthController.js';
import {
  getDashboardStats,
  getAllUsers,
  getUserDetails,
  deleteUser,
  toggleUserStatus,
  getAllResumes,
  deleteResume,
  getAllAptitudeTests,
  getAllAdmins,
  toggleAdminStatus,
  deleteAdmin,
} from '../controllers/admin/adminController.js';
import {
  getSuperAdminDashboard,
  getAllUsers as getAllManagedUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser as deleteManagedUser,
  toggleUserStatus as toggleManagedUserStatus,
  resetUserPassword,
  generateTemporaryPassword,
  getRolePermissions,
  updateUserPermissions,
  getModerators,
  getActivityLogs,
  bulkUpdateStatus,
} from '../controllers/admin/superAdminController.js';
import {
  getSupportTickets,
  replyToSupportTicketAsAdmin,
  updateSupportTicketStatus,
} from '../controllers/admin/supportController.js';
import {
  getSubscriptionAccounts,
  grantTestPremiumAccess,
} from '../controllers/admin/subscriptionController.js';
import { protectAdmin, requireRole } from '../middleware/adminAuth.js';

const router = express.Router();
const superAdminRouter = express.Router();

router.post('/auth/login', adminLogin);

router.use(protectAdmin);

superAdminRouter.use(requireRole('Admin', 'superadmin'));
superAdminRouter.get('/dashboard', getSuperAdminDashboard);
superAdminRouter.get('/users', getAllManagedUsers);
superAdminRouter.get('/users/:id', getUserById);
superAdminRouter.post('/users', createUser);
superAdminRouter.put('/users/:id', updateUser);
superAdminRouter.delete('/users/:id', deleteManagedUser);
superAdminRouter.put('/users/:id/status', toggleManagedUserStatus);
superAdminRouter.put('/users/:id/permissions', updateUserPermissions);
superAdminRouter.put('/users/bulk/status', bulkUpdateStatus);
superAdminRouter.post('/users/:id/reset-password', resetUserPassword);
superAdminRouter.post('/users/:id/temp-password', generateTemporaryPassword);
superAdminRouter.get('/moderators', getModerators);
superAdminRouter.get('/permissions', getRolePermissions);
superAdminRouter.get('/activity-logs', getActivityLogs);
router.use('/superadmin', superAdminRouter);

router.get('/auth/profile', getAdminProfile);
router.post('/auth/logout', adminLogout);
router.put('/auth/password', changeAdminPassword);

router.get('/dashboard', getDashboardStats);

router.get('/users', getAllUsers);
router.get('/users/:id', getUserDetails);
router.delete('/users/:id', deleteUser);
router.put('/users/:id/toggle-status', toggleUserStatus);

router.get('/resumes', getAllResumes);
router.delete('/resumes/:id', deleteResume);

router.get('/aptitude-tests', getAllAptitudeTests);
router.get('/support-tickets', getSupportTickets);
router.post('/support-tickets/:id/replies', replyToSupportTicketAsAdmin);
router.put('/support-tickets/:id/status', updateSupportTicketStatus);
router.get('/subscriptions', requireRole('Admin', 'superadmin'), getSubscriptionAccounts);
router.post(
  '/users/:id/subscription/test-grant',
  requireRole('Admin', 'superadmin'),
  grantTestPremiumAccess
);

router.post('/auth/register', requireRole('Admin'), registerAdmin);
router.get('/admins', requireRole('Admin'), getAllAdmins);
router.put('/admins/:id/toggle-status', requireRole('Admin'), toggleAdminStatus);
router.delete('/admins/:id', requireRole('Admin'), deleteAdmin);

export default router;