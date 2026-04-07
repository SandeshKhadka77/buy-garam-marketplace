const SUBCATEGORY_REQUIRED_ATTRIBUTES = {
  Mobiles: ['storage', 'ram', 'network'],
  Computers: ['processor', 'ram', 'storage'],
  'Gaming Accessories': ['connectivity', 'platform', 'warranty'],
  Audio: ['connectivity'],
  "Men's Wear": ['size', 'fit', 'material'],
  "Women's Wear": ['size', 'fit', 'material'],
  Shoes: ['size', 'material'],
  Beverages: ['volume', 'pack_size'],
  Snacks: ['weight', 'pack_size'],
  'Team Sports': ['sport_type', 'material'],
  'Fitness Equipment': ['weight_range', 'usage'],
  'Sports Accessories': ['sport_type'],
  Appliances: ['warranty', 'power_rating', 'dimensions'],
  Furniture: ['material', 'dimensions', 'assembly_required'],
  Decor: ['material', 'dimensions'],
  Skincare: ['skin_type', 'volume', 'expiry_date'],
  Haircare: ['hair_type', 'volume', 'expiry_date'],
  Makeup: ['shade', 'volume', 'expiry_date'],
  'Baby Care': ['age_group', 'volume', 'expiry_date'],
  'Educational Toys': ['age_group', 'material', 'safety_certified'],
  'Ride-ons': ['age_group', 'weight_limit', 'safety_certified'],
  'Car Accessories': ['vehicle_type', 'compatibility', 'warranty'],
  'Bike Accessories': ['vehicle_type', 'compatibility', 'warranty'],
};

const CATEGORY_REQUIRED_ATTRIBUTES = {
  Electronics: ['warranty'],
  Fashion: ['material'],
  Grocery: ['pack_size'],
  'Sports & Outdoors': ['material'],
  'Home & Living': ['material'],
  'Health & Beauty': ['volume'],
  'Kids & Toys': ['age_group'],
  Automotive: ['compatibility'],
};

export const getRequiredAttributes = ({ categoryName, subCategoryName }) => {
  if (subCategoryName && SUBCATEGORY_REQUIRED_ATTRIBUTES[subCategoryName]) {
    return SUBCATEGORY_REQUIRED_ATTRIBUTES[subCategoryName];
  }

  if (categoryName && CATEGORY_REQUIRED_ATTRIBUTES[categoryName]) {
    return CATEGORY_REQUIRED_ATTRIBUTES[categoryName];
  }

  return [];
};

