import express from 'express';
import {
    register,
    login,
    getProfile,
    logout,
    updateProfile,
    updatePassword,
    updateProfileImage,
    deleteAccount,
    getUserStats,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, updatePassword);
router.put('/profile/image', protect, updateProfileImage);
router.get('/stats', protect, getUserStats);
router.delete('/account', protect, deleteAccount);
router.post('/logout', protect, logout);

export default router;