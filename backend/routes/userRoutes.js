import express from 'express';
import { register, login, getProfile, updateProfile, getAllUsers, getUserById, updateUser, deleteUser, forgotPassword, resetPassword } from '../controllers/userController.js';
import { refreshToken, logoutUser } from '../controllers/tokenController.js';
import { protect, admin } from '../middleware/auth.js';
import { registerRules, loginRules, validate } from '../middleware/validate.js';

const router = express.Router();

router.post('/register', registerRules, validate, register);
router.post('/login', loginRules, validate, login);
router.post('/logout', logoutUser);
router.post('/refresh-token', refreshToken);
router.post('/forgot-password', forgotPassword);
router.patch('/reset-password/:token', resetPassword);
router.route('/profile').get(protect, getProfile).put(protect, updateProfile);
router.get('/', protect, admin, getAllUsers);
router.route('/:id').get(protect, admin, getUserById).put(protect, admin, updateUser).delete(protect, admin, deleteUser);

export default router;

