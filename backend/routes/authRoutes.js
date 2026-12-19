import express from 'express';
import { issueAuthToken } from '../controllers/authController.js';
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

router.post('/register', express.json(), register);
router.post('/login', express.json(), login);
router.post('/token', express.json(), issueAuthToken);
router.get('/profile', protect, getProfile);
router.put('/profile', express.json(), protect, updateProfile);
router.put('/password', express.json(), protect, updatePassword);
router.put('/profile/image', express.json(), protect, updateProfileImage);
router.get('/stats', protect, getUserStats);
router.delete('/account', express.json(), protect, deleteAccount);
router.post('/logout', protect, logout);

export default router;