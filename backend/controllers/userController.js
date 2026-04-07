/**
 * userController.js
 *
 * Request handlers for API routes in backend/controllers/userController.js.
 */
import asyncHandler from 'express-async-handler';
import crypto from 'crypto';
import User from '../models/User.js';
import { generateAccessToken, generateRefreshToken } from '../utils/generateToken.js';
import { escapeRegex, paginate } from '../utils/queryHelpers.js';
import sendEmail from '../utils/email.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, accountType, portal, isSeller } = req.body;
  const wantsVendor = role === 'vendor' || accountType === 'seller' || portal === 'seller' || isSeller === true || isSeller === 'true';
  const safeRole = wantsVendor ? 'vendor' : 'customer';

  const user = await User.create({
    name,
    email,
    password,
    role: safeRole,
    isAdmin: false,
  });

  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.status(201).json({
    _id: user._id,
    name: user.name,
    email: user.email,
    isAdmin: user.isAdmin,
    role: user.role,
    vendor: user.vendor,
    accessToken,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, portal, accountType } = req.body;
  const requestedPortal = portal || accountType;

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid credentials');
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error('Account disabled');
  }

  if (requestedPortal === 'seller' && user.role !== 'vendor') {
    res.status(403);
    throw new Error('This account is not registered as a seller. Please sign up as seller first.');
  }

  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.json({
    _id: user._id,
    name: user.name,
    email: user.email,
    isAdmin: user.isAdmin,
    role: user.role,
    vendor: user.vendor,
    accessToken,
  });
});

export const getProfile = asyncHandler(async (req, res) => {
  res.json(req.user.toSafeObject());
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const { name, phone, avatar, password } = req.body;

  if (name) user.name = name;
  if (phone) user.phone = phone;
  if (avatar) user.avatar = avatar;
  if (password) user.password = password;

  const updated = await user.save();
  res.json(updated.toSafeObject());
});

// Admin
export const getAllUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 20 });
  const search = req.query.search;
  const role = req.query.role;

  const filter = search
    ? {
      $or: [
        { name: new RegExp(escapeRegex(search), 'i') },
        { email: new RegExp(escapeRegex(search), 'i') }
      ]
    }
    : {};

  if (role && ['customer', 'vendor', 'admin'].includes(role)) {
    filter.role = role;
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({ users, total, page, pages: Math.ceil(total / limit) });
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) { res.status(404); throw new Error('User not found'); }
  res.json(user.toSafeObject());
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) { res.status(404); throw new Error('User not found'); }

  user.name = req.body.name ?? user.name;
  user.email = req.body.email ?? user.email;
  user.isAdmin = req.body.isAdmin ?? user.isAdmin;
  user.isActive = req.body.isActive ?? user.isActive;
  user.role = req.body.role ?? user.role;

  if (user.role === 'admin') {
    user.isAdmin = true;
  }

  const updated = await user.save();
  res.json(updated.toSafeObject());
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) { res.status(404); throw new Error('User not found'); }
  if (user.isAdmin) { res.status(400); throw new Error('Cannot delete admin user'); }

  await user.deleteOne();
  res.json({ message: 'User removed' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  // 1) Get user based on POSTed email
  const user = await User.findOne({ email: req.body.email });
  if (!user) {
    res.status(404);
    throw new Error('There is no user with that email address.');
  }

  // 2) Generate the random reset token
  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  // 3) Send it to user's email
  const resetURL = `${req.protocol}://${req.get('host')}/api/users/reset-password/${resetToken}`;

  const message = `Forgot your password? Submit a PATCH request with your new password and passwordConfirm to: ${resetURL}.\nIf you didn't forget your password, please ignore this email!`;

  try {
    await sendEmail({
      email: user.email,
      subject: 'Your password reset token (valid for 10 min)',
      html: `<p>${message}</p>`, // A more user-friendly HTML email should be created
    });

    res.status(200).json({
      status: 'success',
      message: 'Token sent to email!',
    });
  } catch (err) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });

    res.status(500);
    throw new Error('There was an error sending the email. Try again later!');
  }
});

export const resetPassword = asyncHandler(async (req, res) => {
  // 1) Get user based on the token
  const hashedToken = crypto
    .createHash('sha256')
    .update(req.params.token)
    .digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  // 2) If token has not expired, and there is user, set the new password
  if (!user) {
    res.status(400);
    throw new Error('Token is invalid or has expired');
  }
  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // 3) Log the user in, send JWT
  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.json({
    _id: user._id,
    name: user.name,
    email: user.email,
    isAdmin: user.isAdmin,
    role: user.role,
    vendor: user.vendor,
    accessToken,
  });
});

