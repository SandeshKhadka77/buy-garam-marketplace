import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import User from '../models/User.js';

export const protect = asyncHandler(async (req, res, next) => {
  const auth = req.headers.authorization;

  if (!auth?.startsWith('Bearer ')) {
    res.status(401);
    throw new Error('Not authorized');
  }

  // Bearer token
  const token = auth.split(' ')[1];
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  // Attach full user for downstream authorization checks (admin), EXCLUDING hashed password for security.
  req.user = await User.findById(decoded.id).select('-password');

  if (!req.user) {
    res.status(401);
    throw new Error('User not found');
  }

  next();
});

// Middleware to check if user is admin
export const admin = (req, res, next) => {
  if (!req.user?.isAdmin) {
    res.status(403);
    throw new Error('Admin access required');
  }
  next();
};

export const vendor = (req, res, next) => {
    if (req.user && (req.user.role === 'vendor' || req.user.role === 'superadmin')) {
        next();
    } else {
        res.status(403);
        throw new Error('Vendor access required');
    }
};

