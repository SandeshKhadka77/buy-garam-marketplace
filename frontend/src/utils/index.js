export const PROVINCES = [
  'Koshi Province', 'Madhesh Province', 'Bagmati Province',
  'Gandaki Province', 'Lumbini Province', 'Karnali Province', 'Sudurpashchim Province',
];

export const CITIES = {
  'Koshi Province': ['Biratnagar', 'Dharan', 'Itahari', 'Birtamod', 'Damak'],
  'Madhesh Province': ['Janakpur', 'Birgunj', 'Rajbiraj', 'Lahan', 'Jaleshwar'],
  'Bagmati Province': ['Kathmandu', 'Lalitpur', 'Bhaktapur', 'Bharatpur', 'Hetauda', 'Kirtipur'],
  'Gandaki Province': ['Pokhara', 'Baglung', 'Gorkha', 'Damauli', 'Waling'],
  'Lumbini Province': ['Butwal', 'Bhairahawa', 'Tulsipur', 'Nepalgunj', 'Kohalpur'],
  'Karnali Province': ['Birendranagar', 'Jumla', 'Dailekh', 'Salyan', 'Manma'],
  'Sudurpashchim Province': ['Dhangadhi', 'Mahendranagar', 'Dadeldhura', 'Darchula', 'Dipayal'],
};

export const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
export const CATEGORIES = ['Apparel', 'Accessories', 'Equipment'];
export const SUBCATEGORIES = ['Gaming', 'Sports', 'Gym'];

export const ATTRIBUTE_TEMPLATES = {
  'Electronics': [
    { key: 'storage', label: 'Storage', type: 'select', options: ['64GB', '128GB', '256GB', '512GB', '1TB'] },
    { key: 'ram', label: 'RAM', type: 'select', options: ['4GB', '6GB', '8GB', '12GB', '16GB'] },
    { key: 'connectivity', label: 'Connectivity', type: 'select', options: ['Wired', 'Wireless', 'Bluetooth', 'Wi-Fi'] },
    { key: 'warranty', label: 'Warranty', type: 'select', options: ['6 Months', '1 Year', '2 Years'] },
  ],
  'Fashion': [
    { key: 'gender', label: 'Gender', type: 'select', options: ['Men', 'Women', 'Unisex', 'Kids'] },
    { key: 'size', label: 'Size', type: 'select', options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
    { key: 'color', label: 'Color', type: 'text' },
    { key: 'material', label: 'Material', type: 'text' },
  ],
  'Grocery': [
    { key: 'weight', label: 'Pack Weight', type: 'text' },
    { key: 'pack_size', label: 'Pack Size', type: 'text' },
    { key: 'diet_type', label: 'Diet Type', type: 'select', options: ['Vegetarian', 'Non-Vegetarian', 'Vegan'] },
    { key: 'shelf_life', label: 'Shelf Life', type: 'text' },
  ],
  'Sports & Outdoors': [
    { key: 'sport_type', label: 'Sport Type', type: 'text' },
    { key: 'level', label: 'Player Level', type: 'select', options: ['Beginner', 'Intermediate', 'Advanced', 'Professional'] },
    { key: 'material', label: 'Material', type: 'text' },
    { key: 'usage', label: 'Usage', type: 'text' },
  ],
  'Home & Living': [
    { key: 'material', label: 'Material', type: 'text' },
    { key: 'dimensions', label: 'Dimensions', type: 'text' },
    { key: 'color', label: 'Color', type: 'text' },
  ],
  'Health & Beauty': [
    { key: 'skin_type', label: 'Skin Type', type: 'select', options: ['Dry', 'Normal', 'Oily', 'Combination', 'All'] },
    { key: 'concern', label: 'Primary Concern', type: 'text' },
    { key: 'volume', label: 'Volume', type: 'text' },
  ],
  'Kids & Toys': [
    { key: 'age_group', label: 'Age Group', type: 'select', options: ['0-2', '3-5', '6-8', '9-12', '13+'] },
    { key: 'material', label: 'Material', type: 'text' },
    { key: 'safety_certified', label: 'Safety Certified', type: 'select', options: ['Yes', 'No'] },
  ],
  'Automotive': [
    { key: 'vehicle_type', label: 'Vehicle Type', type: 'select', options: ['Car', 'Bike', 'Scooter', 'Universal'] },
    { key: 'compatibility', label: 'Compatibility', type: 'text' },
    { key: 'warranty', label: 'Warranty', type: 'select', options: ['No Warranty', '6 Months', '1 Year'] },
  ],
};

export const SUBCATEGORY_ATTRIBUTE_TEMPLATES = {
  Mobiles: [
    { key: 'storage', label: 'Storage', type: 'select', options: ['64GB', '128GB', '256GB', '512GB'] },
    { key: 'ram', label: 'RAM', type: 'select', options: ['4GB', '6GB', '8GB', '12GB'] },
    { key: 'battery', label: 'Battery', type: 'text' },
    { key: 'network', label: 'Network', type: 'select', options: ['4G', '5G'] },
  ],
  Computers: [
    { key: 'processor', label: 'Processor', type: 'text' },
    { key: 'ram', label: 'RAM', type: 'select', options: ['8GB', '16GB', '32GB'] },
    { key: 'storage', label: 'Storage', type: 'select', options: ['256GB SSD', '512GB SSD', '1TB SSD'] },
    { key: 'display_size', label: 'Display Size', type: 'text' },
  ],
  'Gaming Accessories': [
    { key: 'connectivity', label: 'Connectivity', type: 'select', options: ['Wired', 'Wireless', 'Bluetooth'] },
    { key: 'platform', label: 'Platform', type: 'select', options: ['PC', 'PlayStation', 'Xbox', 'Universal'] },
    { key: 'warranty', label: 'Warranty', type: 'select', options: ['6 Months', '1 Year', '2 Years'] },
    { key: 'rgb', label: 'RGB Lighting', type: 'select', options: ['Yes', 'No'] },
  ],
  Audio: [
    { key: 'connectivity', label: 'Connectivity', type: 'select', options: ['Wired', 'Wireless', 'Bluetooth'] },
    { key: 'battery_life', label: 'Battery Life', type: 'text' },
    { key: 'noise_cancellation', label: 'Noise Cancellation', type: 'select', options: ['Yes', 'No'] },
  ],
  "Men's Wear": [
    { key: 'size', label: 'Size', type: 'select', options: ['S', 'M', 'L', 'XL', 'XXL'] },
    { key: 'fit', label: 'Fit', type: 'select', options: ['Slim', 'Regular', 'Relaxed', 'Compression'] },
    { key: 'material', label: 'Material', type: 'text' },
    { key: 'color', label: 'Color', type: 'text' },
  ],
  "Women's Wear": [
    { key: 'size', label: 'Size', type: 'select', options: ['XS', 'S', 'M', 'L', 'XL'] },
    { key: 'fit', label: 'Fit', type: 'select', options: ['Slim', 'Regular', 'Relaxed'] },
    { key: 'material', label: 'Material', type: 'text' },
    { key: 'color', label: 'Color', type: 'text' },
  ],
  Shoes: [
    { key: 'size', label: 'Shoe Size', type: 'text' },
    { key: 'material', label: 'Material', type: 'text' },
    { key: 'sole_type', label: 'Sole Type', type: 'text' },
  ],
  Beverages: [
    { key: 'volume', label: 'Volume', type: 'text' },
    { key: 'pack_size', label: 'Pack Size', type: 'text' },
    { key: 'sugar_type', label: 'Sugar Type', type: 'select', options: ['Regular', 'Zero Sugar'] },
  ],
  Snacks: [
    { key: 'weight', label: 'Net Weight', type: 'text' },
    { key: 'flavor', label: 'Flavor', type: 'text' },
    { key: 'pack_size', label: 'Pack Size', type: 'text' },
  ],
  'Team Sports': [
    { key: 'sport_type', label: 'Sport Type', type: 'text' },
    { key: 'material', label: 'Material', type: 'text' },
    { key: 'level', label: 'Player Level', type: 'select', options: ['Beginner', 'Intermediate', 'Advanced', 'Professional'] },
  ],
  'Fitness Equipment': [
    { key: 'weight_range', label: 'Weight Range', type: 'text' },
    { key: 'material', label: 'Material', type: 'text' },
    { key: 'usage', label: 'Usage', type: 'select', options: ['Home', 'Commercial', 'Both'] },
  ],
  'Sports Accessories': [
    { key: 'sport_type', label: 'Sport Type', type: 'text' },
    { key: 'material', label: 'Material', type: 'text' },
    { key: 'usage', label: 'Usage', type: 'text' },
  ],
};

export const getAttributeTemplate = (departmentName) => ATTRIBUTE_TEMPLATES[departmentName] || [];

export const getAttributeTemplateForCategory = (departmentName, subCategoryName) => {
  if (subCategoryName && SUBCATEGORY_ATTRIBUTE_TEMPLATES[subCategoryName]) {
    return SUBCATEGORY_ATTRIBUTE_TEMPLATES[subCategoryName];
  }
  return getAttributeTemplate(departmentName);
};

export const parseAttributeString = (input) => {
  if (!input || typeof input !== 'string') return {};

  return Object.fromEntries(
    input
      .split(',')
      .map((segment) => segment.trim())
      .filter(Boolean)
      .map((segment) => {
        const [rawKey, ...rest] = segment.split(':');
        return [rawKey?.trim().toLowerCase(), rest.join(':').trim()];
      })
      .filter(([key, value]) => key && value)
  );
};

export const serializeAttributes = (attributes) =>
  Object.entries(attributes || {})
    .filter(([key, value]) => key && value)
    .map(([key, value]) => `${key}:${value}`)
    .join(', ');
export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'popular', label: 'Most Popular' },
];

export const SHIPPING_CHARGE = 150;
export const FREE_SHIPPING_THRESHOLD = 5000;

export const formatNPR = (n) =>
  new Intl.NumberFormat('ne-NP', {
    style: 'currency',
    currency: 'NPR',
    maximumFractionDigits: 0,
  }).format(n ?? 0);

export const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-NP', { day: 'numeric', month: 'short', year: 'numeric' });

export const resolveImageUrl = (src) => {
  if (!src) return '';
  if (/^(https?:)?\/\//i.test(src) || src.startsWith('data:') || src.startsWith('blob:')) {
    return src;
  }

  const normalized = src.startsWith('/') ? src : `/${src}`;
  const apiOrigin = import.meta.env.VITE_API_ORIGIN || (import.meta.env.DEV ? 'http://localhost:5000' : '');
  return `${apiOrigin}${normalized}`;
};

export const statusColor = (status) => {
  const map = {
    Pending: 'bg-amber-100 text-amber-700',
    Processing: 'bg-blue-100 text-blue-700',
    Shipped: 'bg-purple-100 text-purple-700',
    Delivered: 'bg-green-100 text-green-700',
    Cancelled: 'bg-red-100 text-red-600',
  };
  return map[status] || 'bg-gray-100 text-gray-600';
};

