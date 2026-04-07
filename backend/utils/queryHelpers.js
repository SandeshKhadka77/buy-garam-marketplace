export const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const appendAnd = (filter, condition) => {
  if (!condition) return;
  if (!filter.$and) filter.$and = [];
  filter.$and.push(condition);
};

export const buildProductFilter = (query, options = {}) => {
  const { includeInactive = false, includeUnapproved = false } = options;
  const filter = {};

  if (!includeInactive) filter.isActive = true;
  if (!includeUnapproved) {
    // Backward compatibility: older products may not yet have listingStatus populated.
    filter.$or = [{ listingStatus: 'Approved' }, { listingStatus: { $exists: false } }, { listingStatus: null }];
  }

  if (query.category) {
    filter.category = Array.isArray(query.category)
      ? { $in: query.category }
      : query.category;
  }
  if (query.subCategory) {
    filter.subCategory = Array.isArray(query.subCategory)
      ? { $in: query.subCategory }
      : query.subCategory;
  }

  if (query.brand) {
    const brands = Array.isArray(query.brand)
      ? query.brand
      : String(query.brand)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

    if (brands.length === 1) {
      filter.brand = new RegExp(`^${escapeRegex(brands[0])}$`, 'i');
    } else if (brands.length > 1) {
      filter.$or = [
        ...(filter.$or || []),
        ...brands.map((brand) => ({ brand: new RegExp(`^${escapeRegex(brand)}$`, 'i') })),
      ];
    }
  }

  if (query.tags) {
    const tags = Array.isArray(query.tags)
      ? query.tags
      : String(query.tags)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

    if (tags.length > 0) {
      filter.tags = { $in: tags.map((tag) => new RegExp(`^${escapeRegex(tag)}$`, 'i')) };
    }
  }

  if (query.vendor) {
    filter.vendor = Array.isArray(query.vendor)
      ? { $in: query.vendor }
      : query.vendor;
  }

  if (query.listingStatus) {
    const statuses = Array.isArray(query.listingStatus)
      ? query.listingStatus
      : String(query.listingStatus)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

    if (statuses.length === 1) {
      filter.listingStatus = statuses[0];
    } else if (statuses.length > 1) {
      filter.listingStatus = { $in: statuses };
    }

    // Explicit listingStatus filter overrides the default approved-or-missing compatibility rule.
    if (filter.$or) {
      delete filter.$or;
    }
  }

  if (query.specs) {
    const pairs = Array.isArray(query.specs)
      ? query.specs
      : String(query.specs)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

    pairs.forEach((pair) => {
      const [rawKey, ...rest] = pair.split(':');
      const rawValue = rest.join(':');
      const key = rawKey?.trim();
      const value = rawValue?.trim();
      if (!key || !value) return;

      appendAnd(filter, {
        [`attributes.${key}`]: new RegExp(`^${escapeRegex(value)}$`, 'i'),
      });
    });
  }

  if (query.featured === 'true') filter.isFeatured = true;
  if (query.inStock === 'true') filter.countInStock = { $gt: 0 };
  if (query.minRating) filter.rating = { $gte: Number(query.minRating) };
  if (query.minReviews) filter.numReviews = { $gte: Number(query.minReviews) };
  if (query.hasDiscount === 'true') {
    appendAnd(filter, { $expr: { $gt: ['$comparePrice', '$price'] } });
  }

  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) filter.price.$gte = Number(query.minPrice);
    if (query.maxPrice) filter.price.$lte = Number(query.maxPrice);
  }

  if (query.search) {
    const keyword = new RegExp(escapeRegex(query.search), 'i');

    // Broad keyword search across user-facing product fields.
    const searchOr = [
      { name: keyword },
      { description: keyword },
      { brand: keyword },
      { tags: keyword },
    ];

    if (filter.$or && filter.$or.length > 0) {
      // Preserve any existing OR-based filters (e.g., multi-brand selection).
      appendAnd(filter, { $or: filter.$or });
      appendAnd(filter, { $or: searchOr });
      delete filter.$or;
    } else {
      filter.$or = searchOr;
    }
  }

  return filter;
};

export const paginate = (query) => {
  // Clamp pagination to avoid invalid/expensive requests.
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 12));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const buildSort = (sortQuery) => {
  const sorts = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { rating: -1 },
    popular: { numReviews: -1 },
  };
  return sorts[sortQuery] || sorts.newest;
};

