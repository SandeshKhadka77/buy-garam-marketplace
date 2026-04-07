import Product from '../models/Product.js';
import { buildProductFilter, buildSort, paginate, escapeRegex } from '../utils/queryHelpers.js';
import { getRequiredAttributes } from '../config/attributeRequirements.js';
import Category from '../models/Category.js';
import Vendor from '../models/Vendor.js';
import mongoose from 'mongoose';

const isDev = process.env.NODE_ENV === 'development';
const debugLog = (...args) => {
  if (isDev) console.log(...args);
};

const csvEscape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

const parseAttributes = (input) => {
  if (!input) return {};

  if (typeof input === 'object' && !Array.isArray(input)) {
    return Object.fromEntries(
      Object.entries(input)
        .map(([key, value]) => [String(key).trim().toLowerCase(), String(value).trim()])
        .filter(([key, value]) => key && value)
    );
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return {};

    try {
      const parsedJson = JSON.parse(trimmed);
      if (parsedJson && typeof parsedJson === 'object' && !Array.isArray(parsedJson)) {
        return Object.fromEntries(
          Object.entries(parsedJson)
            .map(([key, value]) => [String(key).trim().toLowerCase(), String(value).trim()])
            .filter(([key, value]) => key && value)
        );
      }
    } catch {
      // Fallback to comma-separated pairs such as: color:Black,size:M
    }

    return Object.fromEntries(
      trimmed
        .split(',')
        .map((pair) => pair.split(':'))
        .map(([key, ...rest]) => [key?.trim().toLowerCase(), rest.join(':').trim()])
        .filter(([key, value]) => key && value)
    );
  }

  return {};
};

const parseListField = (input) => {
  if (input === undefined || input === null) return [];
  if (Array.isArray(input)) {
    return input.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return [];

    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // fallback to delimited parsing
    }

    return trimmed
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const toPlainAttributes = (attributes) => {
  if (!attributes) return {};
  if (attributes instanceof Map) return Object.fromEntries(attributes);
  if (typeof attributes === 'object') return { ...attributes };
  return {};
};

const validateRequiredAttributes = async ({ categoryId, subCategoryId, attributes }) => {
  const [categoryDoc, subCategoryDoc] = await Promise.all([
    categoryId ? Category.findById(categoryId).select('name') : null,
    subCategoryId ? Category.findById(subCategoryId).select('name') : null,
  ]);

  const requiredKeys = getRequiredAttributes({
    categoryName: categoryDoc?.name,
    subCategoryName: subCategoryDoc?.name,
  });

  if (requiredKeys.length === 0) {
    return null;
  }

  const missing = requiredKeys.filter((key) => !attributes[key]);
  if (missing.length === 0) {
    return null;
  }

  const targetName = subCategoryDoc?.name || categoryDoc?.name || 'selected category';
  return `Missing required attributes for ${targetName}: ${missing.join(', ')}`;
};

const computeMissingRequiredAttributes = (product) => {
  const categoryName = product.category?.name;
  const subCategoryName = product.subCategory?.name;
  const requiredKeys = getRequiredAttributes({ categoryName, subCategoryName });
  if (requiredKeys.length === 0) return [];

  const attributes = toPlainAttributes(product.attributes);
  return requiredKeys.filter((key) => !attributes[key]);
};

const withQualityDiagnostics = (doc) => {
  const product = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const missingRequiredAttributes = computeMissingRequiredAttributes(product);
  return {
    ...product,
    missingRequiredAttributes,
    hasMissingRequiredAttributes: missingRequiredAttributes.length > 0,
  };
};

export const createProduct = async (req, res) => {
  try {
    debugLog('[PRODUCT] ========== CREATE REQUEST RECEIVED ==========');
    debugLog('[PRODUCT] Body keys:', Object.keys(req.body));
    debugLog('[PRODUCT] Files:', req.files ? `${req.files.length} files` : 'No files');
    debugLog('[PRODUCT] User:', req.user ? `ID: ${req.user._id}` : 'No user');
    
    const { name, description, coreFeatures, availableColors, price, comparePrice, countInStock, sku, category, subCategory, tags, attributes, brand, isFeatured, isActive, variants, listingStatus } = req.body;
    const vendorId = req.user.vendor;

    if (!vendorId) {
      return res.status(403).json({
        success: false,
        message: 'User is not a vendor. Product creation forbidden.',
      });
    }

    debugLog('[PRODUCT] Request body:', {
      name, description, price, countInStock, category, brand,
      imagesCount: req.body.images?.length,
      filesCount: req.files?.length,
    });

    // Validate required fields
    if (
      !name ||
      !description ||
      price === undefined ||
      price === null ||
      price === '' ||
      !brand ||
      !category ||
      countInStock === undefined ||
      countInStock === null ||
      countInStock === ''
    ) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: name, description, price, brand, category, countInStock'
      });
    }

    // Prefer uploaded files; otherwise accept direct image URLs from the form payload.
    let images = [];

    // If images come from file uploads
    if (req.files && req.files.length > 0) {
      images = req.files.map(file => `/${file.path.replace(/\\/g, "/")}`);
      debugLog('[PRODUCT] Using uploaded files:', images);
    }
    // If images come as URLs from form
    else if (req.body.images) {
      const imageArray = Array.isArray(req.body.images) 
        ? req.body.images 
        : [req.body.images];
      images = imageArray.filter(Boolean);
      debugLog('[PRODUCT] Using image URLs:', images);
    }

    if (!images || images.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one image is required'
      });
    }

    // Handle tags as string or array
    let processedTags = [];
    if (tags) {
      if (typeof tags === 'string') {
        processedTags = tags.split(',').map(tag => tag.trim()).filter(Boolean);
      } else if (Array.isArray(tags)) {
        processedTags = tags.filter(Boolean);
      }
    }

    const normalizedCategory = mongoose.isValidObjectId(category) ? category : null;
    const normalizedSubCategory = mongoose.isValidObjectId(subCategory) ? subCategory : null;

    if (!normalizedCategory) {
      return res.status(400).json({
        success: false,
        message: 'Valid category is required',
      });
    }

    const parsedAttributes = parseAttributes(attributes);
    const requiredError = await validateRequiredAttributes({
      categoryId: normalizedCategory,
      subCategoryId: normalizedSubCategory,
      attributes: parsedAttributes,
    });

    if (requiredError) {
      return res.status(400).json({
        success: false,
        message: requiredError,
      });
    }

    const nextListingStatus = listingStatus === 'Draft' ? 'Draft' : 'Pending Review';

    const product = new Product({
      vendor: vendorId,
      name,
      description,
      coreFeatures: parseListField(coreFeatures),
      availableColors: parseListField(availableColors),
      price: Number(price),
      comparePrice: Number(comparePrice) || 0,
      countInStock: Number(countInStock),
      sku,
      category: normalizedCategory,
      subCategory: normalizedSubCategory,
      brand,
      images,
      variants: variants ? JSON.parse(variants) : [],
      isFeatured: Boolean(isFeatured) || false,
      isActive: isActive !== false,
      listingStatus: nextListingStatus,
      moderation: {
        reviewedBy: null,
        reviewedAt: null,
        note: nextListingStatus === 'Draft' ? 'Saved as draft by vendor.' : '',
        rejectionReason: '',
      },
      tags: processedTags,
      attributes: parsedAttributes,
      // Generate slug explicitly
      slug: name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, ''),
    });

    await product.save();
    debugLog('[PRODUCT] Product created:', product._id);
    
    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product
    });
  } catch (error) {
    if (isDev) console.error('[PRODUCT] Error:', error.message);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, coreFeatures, availableColors, price, comparePrice, countInStock, sku, category, subCategory, tags, attributes, existingImages, brand, isFeatured, isActive, listingStatus } = req.body;
    const existingProduct = await Product.findById(id).select('category subCategory attributes');

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    let images = [];

    // Handle new uploaded files
    if (req.files && req.files.length > 0) {
      images = req.files.map(file => `/${file.path.replace(/\\/g, "/")}`);
    }

    // Merge with existing images if provided
    if (existingImages) {
      const existingArray = Array.isArray(existingImages) ? existingImages : [existingImages];
      images = [...existingArray.filter(Boolean), ...images];
    }

    // Handle tags as string or array
    let processedTags = [];
    if (tags) {
      if (typeof tags === 'string') {
        processedTags = tags.split(',').map(tag => tag.trim()).filter(Boolean);
      } else if (Array.isArray(tags)) {
        processedTags = tags.filter(Boolean);
      }
    }

    const normalizedCategory = category && mongoose.isValidObjectId(category) ? category : undefined;
    const normalizedSubCategory = subCategory
      ? (mongoose.isValidObjectId(subCategory) ? subCategory : null)
      : undefined;

    const nextCategory = normalizedCategory || existingProduct.category;
    const nextSubCategory = normalizedSubCategory !== undefined ? normalizedSubCategory : existingProduct.subCategory;
    const nextAttributes = attributes !== undefined
      ? parseAttributes(attributes)
      : toPlainAttributes(existingProduct.attributes);

    const requiredError = await validateRequiredAttributes({
      categoryId: nextCategory,
      subCategoryId: nextSubCategory,
      attributes: nextAttributes,
    });

    if (requiredError) {
      return res.status(400).json({
        success: false,
        message: requiredError,
      });
    }

    const nextListingStatus = listingStatus === 'Draft' ? 'Draft' : 'Pending Review';

    const updateData = {
      name,
      description,
      coreFeatures: coreFeatures !== undefined ? parseListField(coreFeatures) : undefined,
      availableColors: availableColors !== undefined ? parseListField(availableColors) : undefined,
      price,
      comparePrice,
      countInStock,
      sku,
      category: normalizedCategory,
      subCategory: normalizedSubCategory,
      brand,
      isFeatured: isFeatured !== undefined ? isFeatured : undefined,
      isActive: isActive !== undefined ? isActive : undefined,
      tags: processedTags,
      attributes: attributes !== undefined ? nextAttributes : undefined,
      listingStatus: nextListingStatus,
      moderation: {
        reviewedBy: null,
        reviewedAt: null,
        note: nextListingStatus === 'Draft'
          ? 'Draft updated by vendor.'
          : 'Listing updated by vendor and sent for review.',
        rejectionReason: '',
      },
      ...(images.length > 0 && { images }),
      // Generate slug if name is being updated
      ...(name && {
        slug: name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
      })
    };

    // Drop undefined fields so partial updates do not overwrite existing values.
    Object.keys(updateData).forEach(key => updateData[key] === undefined && delete updateData[key]);

    const product = await Product.findByIdAndUpdate(id, updateData, { new: true });

    res.json({
      success: true,
      message: 'Product updated successfully',
      product
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const adminUpdateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const existingProduct = await Product.findById(id);

    if (!existingProduct) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const allowedFields = ['isFeatured', 'isActive'];
    const requestedKeys = Object.keys(req.body || {});
    const disallowed = requestedKeys.filter((key) => !allowedFields.includes(key));

    if (disallowed.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Super admin governance update only supports: ${allowedFields.join(', ')}. Disallowed: ${disallowed.join(', ')}`,
      });
    }

    const updateData = {};
    if (req.body.isFeatured !== undefined) updateData.isFeatured = Boolean(req.body.isFeatured);
    if (req.body.isActive !== undefined) updateData.isActive = Boolean(req.body.isActive);

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ success: false, message: 'No governance fields provided to update' });
    }

    const product = await Product.findByIdAndUpdate(id, updateData, { new: true })
      .populate('category', 'name slug')
      .populate('subCategory', 'name slug')
      .populate('vendor', 'name');

    return res.json({ success: true, message: 'Governance flags updated', product });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const moderateProductListing = async (req, res) => {
  try {
    const { id } = req.params;
    const { listingStatus, note, rejectionReason } = req.body;

    if (!['Pending Review', 'Approved', 'Rejected'].includes(listingStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid listing status' });
    }

    if (listingStatus === 'Rejected' && !String(rejectionReason || '').trim()) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required' });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    product.listingStatus = listingStatus;
    product.moderation = {
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
      note: String(note || '').trim(),
      rejectionReason: listingStatus === 'Rejected' ? String(rejectionReason || '').trim() : '',
    };

    await product.save();

    return res.json({
      success: true,
      message: `Listing marked as ${listingStatus}`,
      product,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const getProducts = async (req, res) => {
  try {
    const normalizedQuery = { ...req.query };
    const selectedDepartment = normalizedQuery.department || normalizedQuery.category || '';

    if (selectedDepartment) {
      normalizedQuery.category = selectedDepartment;
    }

    // Accept category/department as slug or ObjectId and include direct children.
    if (normalizedQuery.category) {
      const categoryMatchQuery = [{ slug: normalizedQuery.category }];
      if (mongoose.isValidObjectId(normalizedQuery.category)) {
        categoryMatchQuery.push({ _id: normalizedQuery.category });
      }

      const matchedCategory = await Category.findOne({
        $or: categoryMatchQuery,
      }).select('_id');

      if (matchedCategory) {
        const childCategories = await Category.find({ parent: matchedCategory._id }).select('_id');
        const categoryIds = [matchedCategory._id, ...childCategories.map((c) => c._id)].map(String);
        normalizedQuery.category = categoryIds;
      }
    }

    // Support multiple brands and tags from comma-separated URL values.
    if (typeof normalizedQuery.brand === 'string' && normalizedQuery.brand.includes(',')) {
      normalizedQuery.brand = normalizedQuery.brand.split(',').map((item) => item.trim()).filter(Boolean);
    }
    if (typeof normalizedQuery.tags === 'string' && normalizedQuery.tags.includes(',')) {
      normalizedQuery.tags = normalizedQuery.tags.split(',').map((item) => item.trim()).filter(Boolean);
    }
    if (typeof normalizedQuery.specs === 'string' && normalizedQuery.specs.includes(',')) {
      normalizedQuery.specs = normalizedQuery.specs.split(',').map((item) => item.trim()).filter(Boolean);
    }

    // Seller filter by vendor names or ids.
    if (normalizedQuery.seller) {
      const sellers = String(normalizedQuery.seller).split(',').map((item) => item.trim()).filter(Boolean);
      const sellerRegex = sellers.map((name) => new RegExp(`^${escapeRegex(name)}$`, 'i'));
      const matchedVendors = await Vendor.find({
        $or: [
          { _id: { $in: sellers.filter((value) => mongoose.isValidObjectId(value)) } },
          { name: { $in: sellerRegex } },
        ],
      }).select('_id');

      if (matchedVendors.length > 0) {
        normalizedQuery.vendor = matchedVendors.map((vendor) => String(vendor._id));
      }
      delete normalizedQuery.seller;
    }

    if (normalizedQuery.fastDispatch === 'true' || normalizedQuery.maxDispatchHours) {
      const maxHours = Number(normalizedQuery.maxDispatchHours || 24);
      const dispatchVendors = await Vendor.find({
        isActive: true,
        'business.shippingSlaHours': { $lte: Number.isFinite(maxHours) && maxHours > 0 ? maxHours : 24 },
      }).select('_id');

      const dispatchIds = dispatchVendors.map((item) => String(item._id));
      if (dispatchIds.length > 0) {
        normalizedQuery.vendor = normalizedQuery.vendor
          ? Array.from(new Set([...(Array.isArray(normalizedQuery.vendor) ? normalizedQuery.vendor : [normalizedQuery.vendor]), ...dispatchIds]))
          : dispatchIds;
      } else {
        normalizedQuery.vendor = ['000000000000000000000000'];
      }
      delete normalizedQuery.fastDispatch;
      delete normalizedQuery.maxDispatchHours;
    }

    if (normalizedQuery.trustedSeller === 'true') {
      const trustedVendors = await Vendor.find({ isActive: true, rating: { $gte: 4 }, numReviews: { $gte: 10 } }).select('_id');
      const trustedIds = trustedVendors.map((item) => String(item._id));

      if (trustedIds.length > 0) {
        normalizedQuery.vendor = normalizedQuery.vendor
          ? Array.from(new Set([...(Array.isArray(normalizedQuery.vendor) ? normalizedQuery.vendor : [normalizedQuery.vendor]), ...trustedIds]))
          : trustedIds;
      } else {
        normalizedQuery.vendor = ['000000000000000000000000'];
      }
      delete normalizedQuery.trustedSeller;
    }

    // Support multiple subcategory values (slug/objectId) for marketplace-style filtering.
    if (normalizedQuery.subCategory) {
      const rawSubCategories = Array.isArray(normalizedQuery.subCategory)
        ? normalizedQuery.subCategory
        : String(normalizedQuery.subCategory).split(',').map((item) => item.trim()).filter(Boolean);

      const orQuery = rawSubCategories.flatMap((value) => {
        const match = [{ slug: value }];
        if (mongoose.isValidObjectId(value)) match.push({ _id: value });
        return match;
      });

      if (orQuery.length > 0) {
        const matchedSubCategories = await Category.find({ $or: orQuery }).select('_id');
        if (matchedSubCategories.length > 0) {
          normalizedQuery.subCategory = matchedSubCategories.map((category) => String(category._id));
        }
      }
    }

    const filter = buildProductFilter(normalizedQuery);
    const sort = buildSort(normalizedQuery.sort);
    const { page, limit, skip } = paginate(normalizedQuery);

    const products = await Product.find(filter)
      .populate('category', 'name slug parent')
      .populate('subCategory', 'name slug parent')
      .populate('vendor', 'name rating numReviews')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const total = await Product.countDocuments(filter);

    // Build facet options with broader context than selected brand/tag/subcategory.
    const facetQuery = {
      ...normalizedQuery,
      page: undefined,
      limit: undefined,
      sort: undefined,
      brand: undefined,
      tags: undefined,
      subCategory: undefined,
      seller: undefined,
      vendor: undefined,
      specs: undefined,
    };
    Object.keys(facetQuery).forEach((key) => facetQuery[key] === undefined && delete facetQuery[key]);
    const facetFilter = buildProductFilter(facetQuery);

    const [allCategories, categoryCounts, subCategoryCounts, brandCounts, tagCounts, sellerCounts, specCounts, priceBuckets] = await Promise.all([
      Category.find({}).select('_id name slug parent').lean(),
      Product.aggregate([
        { $match: facetFilter },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
      Product.aggregate([
        { $match: { ...facetFilter, subCategory: { $ne: null } } },
        { $group: { _id: '$subCategory', count: { $sum: 1 } } },
      ]),
      Product.aggregate([
        { $match: facetFilter },
        { $group: { _id: '$brand', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 40 },
      ]),
      Product.aggregate([
        { $match: facetFilter },
        { $unwind: '$tags' },
        { $group: { _id: '$tags', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 30 },
      ]),
      Product.aggregate([
        { $match: facetFilter },
        { $group: { _id: '$vendor', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ]),
      Product.aggregate([
        { $match: facetFilter },
        {
          $project: {
            attrs: {
              $objectToArray: {
                $ifNull: ['$attributes', {}],
              },
            },
          },
        },
        { $unwind: '$attrs' },
        {
          $group: {
            _id: { key: '$attrs.k', value: '$attrs.v' },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 120 },
      ]),
      Product.aggregate([
        { $match: facetFilter },
        {
          $group: {
            _id: null,
            under1000: { $sum: { $cond: [{ $lt: ['$price', 1000] }, 1, 0] } },
            between1k5k: { $sum: { $cond: [{ $and: [{ $gte: ['$price', 1000] }, { $lte: ['$price', 5000] }] }, 1, 0] } },
            between5k10k: { $sum: { $cond: [{ $and: [{ $gt: ['$price', 5000] }, { $lte: ['$price', 10000] }] }, 1, 0] } },
            above10k: { $sum: { $cond: [{ $gt: ['$price', 10000] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const categoryCountMap = new Map(categoryCounts.map((row) => [String(row._id), row.count]));
    const subCategoryCountMap = new Map(subCategoryCounts.map((row) => [String(row._id), row.count]));

    const roots = allCategories.filter((category) => !category.parent);
    const childrenByParent = allCategories.reduce((map, category) => {
      if (!category.parent) return map;
      const key = String(category.parent);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(category);
      return map;
    }, new Map());

    const departments = roots.map((root) => {
      const rootId = String(root._id);
      const children = childrenByParent.get(rootId) || [];
      const totalCount = (categoryCountMap.get(rootId) || 0) + children.reduce((sum, child) => {
        const childId = String(child._id);
        return sum + (categoryCountMap.get(childId) || 0) + (subCategoryCountMap.get(childId) || 0);
      }, 0);

      return {
        _id: root._id,
        name: root.name,
        slug: root.slug,
        count: totalCount,
      };
    }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    const selectedRoot = roots.find((root) => {
      const rootId = String(root._id);
      return root.slug === selectedDepartment || rootId === selectedDepartment;
    });

    const subCategoryPool = selectedRoot
      ? (childrenByParent.get(String(selectedRoot._id)) || [])
      : allCategories.filter((category) => !!category.parent);

    const subCategories = subCategoryPool
      .map((category) => {
        const categoryId = String(category._id);
        return {
          _id: category._id,
          name: category.name,
          slug: category.slug,
          count: (categoryCountMap.get(categoryId) || 0) + (subCategoryCountMap.get(categoryId) || 0),
        };
      })
      .filter((category) => category.count > 0)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    const brands = brandCounts.map((row) => ({
      name: row._id,
      count: row.count,
    }));

    const tags = tagCounts.map((row) => ({
      name: row._id,
      count: row.count,
    }));

    const sellerIds = sellerCounts.map((row) => row._id).filter(Boolean);
    const sellerMeta = await Vendor.find({ _id: { $in: sellerIds } }).select('name rating numReviews').lean();
    const sellerLookup = new Map(sellerMeta.map((seller) => [String(seller._id), seller]));
    const sellers = sellerCounts
      .map((row) => {
        const seller = sellerLookup.get(String(row._id));
        if (!seller) return null;
        return {
          id: String(seller._id),
          name: seller.name,
          count: row.count,
          rating: seller.rating || 0,
          numReviews: seller.numReviews || 0,
        };
      })
      .filter(Boolean);

    const specificationMap = specCounts.reduce((acc, item) => {
      const key = String(item._id.key || '').trim();
      const value = String(item._id.value || '').trim();
      if (!key || !value) return acc;
      if (!acc[key]) acc[key] = [];
      acc[key].push({
        value,
        count: item.count,
        token: `${key}:${value}`,
      });
      return acc;
    }, {});

    const specifications = Object.entries(specificationMap)
      .map(([key, values]) => ({
        key,
        label: key.replace(/[_-]/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
        values: values.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value)).slice(0, 10),
      }))
      .slice(0, 8);

    const priceRangeCounts = priceBuckets[0] || {
      under1000: 0,
      between1k5k: 0,
      between5k10k: 0,
      above10k: 0,
    };

    res.json({
      products,
      page,
      pages: Math.ceil(total / limit),
      total,
      facets: {
        departments,
        subCategories,
        brands,
        tags,
        sellers,
        specifications,
        priceRanges: [
          { key: 'under1000', label: 'Under NPR 1,000', min: '', max: '1000', count: priceRangeCounts.under1000 },
          { key: 'between1k5k', label: 'NPR 1,000 - 5,000', min: '1000', max: '5000', count: priceRangeCounts.between1k5k },
          { key: 'between5k10k', label: 'NPR 5,000 - 10,000', min: '5000', max: '10000', count: priceRangeCounts.between5k10k },
          { key: 'above10k', label: 'Above NPR 10,000', min: '10000', max: '', count: priceRangeCounts.above10k },
        ],
        // Legacy compatibility for old clients/components.
        categories: departments,
        brandNames: brands.map((item) => item.name),
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Get all products for the currently authenticated vendor.
 * This is used for the vendor dashboard.
 */
export const getMyProducts = async (req, res) => {
    try {
      const vendorId = req.user.vendor;
      if (!vendorId) {
        return res.status(403).json({ message: 'User is not a vendor.' });
      }
  
      const filter = { vendor: vendorId };
      const sort = buildSort(req.query.sort);
      const { page, limit, skip } = paginate(req.query);
  
      // Add search functionality
      if (req.query.search) {
        const keyword = new RegExp(escapeRegex(req.query.search), 'i');
        filter.$or = [{ name: keyword }, { brand: keyword }, { slug: keyword }];
      }

      if (req.query.listingStatus) {
        const statuses = String(req.query.listingStatus)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);
        if (statuses.length === 1) {
          filter.listingStatus = statuses[0];
        } else if (statuses.length > 1) {
          filter.listingStatus = { $in: statuses };
        }
      }

      if (req.query.stockStatus === 'in') {
        filter.countInStock = { $gt: 0 };
      }
      if (req.query.stockStatus === 'out') {
        filter.countInStock = { $lte: 0 };
      }
      if (req.query.stockStatus === 'low') {
        filter.countInStock = { $gt: 0, $lte: 5 };
      }
  
      const products = await Product.find(filter)
        .populate('category', 'name slug')
        .populate('subCategory', 'name slug')
        .sort(sort)
        .skip(skip)
        .limit(limit);
  
      const total = await Product.countDocuments(filter);
  
      res.json({
        products,
        page,
        pages: Math.ceil(total / limit),
        total,
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
};

export const quickUpdateMyProductOps = async (req, res) => {
  try {
    const vendorId = req.user.vendor;
    if (!vendorId) {
      return res.status(403).json({ message: 'User is not a vendor.' });
    }

    const { id } = req.params;
    const { price, countInStock, isActive } = req.body || {};

    const product = await Product.findOne({ _id: id, vendor: vendorId });
    if (!product) {
      return res.status(404).json({ message: 'Product not found for vendor.' });
    }

    if (price !== undefined) {
      const parsedPrice = Number(price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({ message: 'Price must be a valid non-negative number.' });
      }
      product.price = parsedPrice;
    }

    if (countInStock !== undefined) {
      const parsedStock = Number(countInStock);
      if (!Number.isFinite(parsedStock) || parsedStock < 0) {
        return res.status(400).json({ message: 'Stock must be a valid non-negative number.' });
      }
      product.countInStock = Math.floor(parsedStock);
    }

    if (isActive !== undefined) {
      product.isActive = Boolean(isActive);
    }

    await product.save();

    const populated = await Product.findById(product._id)
      .populate('category', 'name slug')
      .populate('subCategory', 'name slug');

    return res.json({
      success: true,
      message: 'Operational fields updated successfully',
      product: populated,
    });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
};

export const bulkUpdateMyProducts = async (req, res) => {
  try {
    const vendorId = req.user.vendor;
    if (!vendorId) {
      return res.status(403).json({ message: 'User is not a vendor.' });
    }

    const { ids, action, value } = req.body || {};
    const productIds = Array.isArray(ids) ? ids.filter(Boolean) : [];
    if (!productIds.length) {
      return res.status(400).json({ message: 'At least one product id is required.' });
    }

    const baseFilter = { _id: { $in: productIds }, vendor: vendorId };

    if (action === 'setActive') {
      await Product.updateMany(baseFilter, { $set: { isActive: Boolean(value) } });
      return res.json({ success: true, message: `Updated ${productIds.length} product(s) visibility.` });
    }

    if (action === 'delete') {
      await Product.deleteMany(baseFilter);
      return res.json({ success: true, message: `Deleted selected product(s).` });
    }

    return res.status(400).json({ message: 'Unsupported bulk action.' });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
};

export const getProductById = async (req, res) => {
  try {
    const lookup = String(req.params.id || '').trim();
    let product = null;

    if (mongoose.isValidObjectId(lookup)) {
      product = await Product.findById(lookup)
        .populate('category', 'name slug')
        .populate('subCategory', 'name slug')
        .populate('vendor', 'name rating numReviews business.shippingSlaHours');
    }

    if (!product) {
      product = await Product.findOne({ slug: lookup })
        .populate('category', 'name slug')
        .populate('subCategory', 'name slug')
        .populate('vendor', 'name rating numReviews business.shippingSlaHours');
    }

    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }
    res.json(product);
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug });
    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }
    res.json(product);
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }
    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const createReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const lookup = String(req.params.id || '').trim();
    let product = null;

    if (mongoose.isValidObjectId(lookup)) {
      product = await Product.findById(lookup);
    }

    if (!product) {
      product = await Product.findOne({ slug: lookup });
    }

    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }

    if (!product.isActive || product.listingStatus !== 'Approved') {
      res.status(400).json({ message: 'Reviews are allowed only for approved active products' });
      return;
    }

    const alreadyReviewed = product.reviews.some(
      (r) => r.user.toString() === req.user._id.toString()
    );

    if (alreadyReviewed) {
      res.status(400).json({ message: 'You have already reviewed this product' });
      return;
    }

    const review = {
      user: req.user._id,
      name: req.user.name,
      rating: Number(rating),
      comment
    };

    product.reviews.push(review);
    product.numReviews = product.reviews.length;
    product.rating = Number(
      (product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length).toFixed(1)
    );

    await product.save();
    res.status(201).json({
      success: true,
      message: 'Review added successfully',
      product
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const getTopProducts = async (req, res) => {
  try {
    const products = await Product.find({ isActive: true, listingStatus: 'Approved' })
      .sort({ rating: -1, numReviews: -1 })
      .limit(10);

    res.json(products);
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const getAdminProducts = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const search = req.query.search || '';
    const category = req.query.category || '';
    const subCategory = req.query.subCategory || '';
    const missingSpecsOnly = req.query.missingSpecs === 'true';
    const maxStock = Number(req.query.maxStock || 0);
    const sort = buildSort(req.query.sort);

    const filter = {};
    if (search) filter.$or = [{ name: new RegExp(search, 'i') }, { sku: new RegExp(search, 'i') }];
    if (category) filter.category = category;
    if (subCategory) filter.subCategory = subCategory;
    if (Number.isFinite(maxStock) && maxStock > 0) filter.countInStock = { $lte: maxStock };
    if (req.query.listingStatus) filter.listingStatus = req.query.listingStatus;

    const baseQuery = Product.find(filter)
      .populate('category', 'name slug')
      .populate('subCategory', 'name slug')
      .sort(sort);

    let products = [];
    let total = 0;

    if (missingSpecsOnly) {
      // This branch computes quality gaps first, then paginates the filtered result set.
      const allMatching = await baseQuery;
      const withDiagnostics = allMatching
        .map(withQualityDiagnostics)
        .filter((product) => product.hasMissingRequiredAttributes);

      total = withDiagnostics.length;
      products = withDiagnostics.slice(skip, skip + limit);
    } else {
      const [pagedProducts, totalCount] = await Promise.all([
        baseQuery.skip(skip).limit(limit),
        Product.countDocuments(filter),
      ]);

      total = totalCount;
      products = pagedProducts.map(withQualityDiagnostics);
    }

    res.json({
      products,
      total,
      page,
      pages: Math.ceil(total / limit),
      quality: {
        missingSpecsOnPage: products.filter((product) => product.hasMissingRequiredAttributes).length,
        missingSpecsOnly,
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const exportAdminMissingSpecsCsv = async (req, res) => {
  try {
    const search = req.query.search || '';
    const category = req.query.category || '';
    const subCategory = req.query.subCategory || '';
    const maxStock = Number(req.query.maxStock || 0);
    const sort = buildSort(req.query.sort);

    const filter = {};
    if (search) filter.$or = [{ name: new RegExp(search, 'i') }, { sku: new RegExp(search, 'i') }];
    if (category) filter.category = category;
    if (subCategory) filter.subCategory = subCategory;
    if (Number.isFinite(maxStock) && maxStock > 0) filter.countInStock = { $lte: maxStock };

    const products = await Product.find(filter)
      .populate('category', 'name slug')
      .populate('subCategory', 'name slug')
      .populate('vendor', 'name')
      .sort(sort);

    const missingOnly = products
      .map(withQualityDiagnostics)
      .filter((product) => product.hasMissingRequiredAttributes);

    const headers = [
      'Product ID',
      'Name',
      'Brand',
      'Department',
      'Subcategory',
      'Vendor',
      'Price',
      'Stock',
      'Missing Required Attributes',
      'SKU',
      'Created At',
    ];

    const rows = missingOnly.map((product) => [
      product._id,
      product.name,
      product.brand,
      product.category?.name || '',
      product.subCategory?.name || '',
      product.vendor?.name || '',
      Number(product.price || 0),
      Number(product.countInStock || 0),
      product.missingRequiredAttributes.join('; '),
      product.sku || '',
      product.createdAt ? new Date(product.createdAt).toISOString() : '',
    ]);

    const csv = [
      headers.map(csvEscape).join(','),
      ...rows.map((row) => row.map(csvEscape).join(',')),
    ].join('\n');

    const date = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=missing-specs-products-${date}.csv`);
    res.status(200).send(`\uFEFF${csv}`);
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
