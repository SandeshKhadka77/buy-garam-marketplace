import express from 'express';
import {
  getCart,
  addToCart,
  removeFromCart,
  moveToWishlist,
} from '../controllers/cartController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.route('/').get(protect, getCart).post(protect, addToCart);
router.route('/:productId').delete(protect, removeFromCart);
router.route('/move-to-wishlist').post(protect, moveToWishlist);

export default router;

