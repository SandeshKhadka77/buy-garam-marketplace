import asyncHandler from 'express-async-handler';
import Category from '../models/Category.js';

// @desc    Create a category
// @route   POST /api/categories
// @access  Private/Admin
export const createCategory = asyncHandler(async (req, res) => {
  const { name, parent } = req.body;

  const category = new Category({ name });

  if (parent) {
    const parentCategory = await Category.findById(parent);
    if (parentCategory) {
      category.parent = parent;
      category.ancestors = [...parentCategory.ancestors, { _id: parentCategory._id, name: parentCategory.name, slug: parentCategory.slug }];
    }
  }

  const createdCategory = await category.save();
  res.status(201).json(createdCategory);
});

// @desc    Get all categories
// @route   GET /api/categories
// @access  Public
export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({}).sort({ name: 1 }).lean();

  const roots = categories
    .filter((category) => !category.parent)
    .map((category) => ({
      ...category,
      children: categories.filter((child) => String(child.parent) === String(category._id)),
    }));

  res.json({
    categories,
    roots,
  });
});

