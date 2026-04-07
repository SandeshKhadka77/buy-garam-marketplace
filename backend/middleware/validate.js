import { body, validationResult } from 'express-validator';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((e) => e.msg).join(', ');
    console.error('[VALIDATE] Validation errors:', errorMessages);
    console.error('[VALIDATE] Request body:', req.body);
    res.status(400);
    throw new Error(errorMessages);
  }
  next();
};

// Validation rules for different routes
export const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['customer', 'vendor']).withMessage('Invalid role'),
  body('accountType').optional().isIn(['customer', 'seller']).withMessage('Invalid account type'),
  body('isSeller').optional().isIn([true, false, 'true', 'false']).withMessage('Invalid seller flag'),
];

export const loginRules = [
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

// Validation rules for product creation and update
export const productRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('price').custom((v) => v !== undefined && v !== null && v !== '')
    .withMessage('Price is required')
    .isFloat({ min: 0 }).withMessage('Price must be a valid number'),
  body('brand').trim().notEmpty().withMessage('Brand is required'),
  body('category').notEmpty().withMessage('Category is required'),
  body('countInStock').custom((v) => v !== undefined && v !== null && v !== '')
    .withMessage('Stock count is required')
    .isInt({ min: 0 }).withMessage('Stock count must be a valid number'),
  body('images').custom((val, { req }) => {
    const hasUploadedFiles = Array.isArray(req.files) && req.files.length > 0;
    if (hasUploadedFiles) return true;

    const hasImageUrls = Array.isArray(val)
      ? val.filter(Boolean).length > 0
      : Boolean(val);

    if (!hasImageUrls) {
      throw new Error('At least one image required');
    }

    return true;
  }),
];

