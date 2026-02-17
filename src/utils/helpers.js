const crypto = require('crypto');

/**
 * Generate a unique order number
 * @returns {String} Order number in format: ORD-YYYYMMDD-XXXXX
 */
const generateOrderNumber = () => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${dateStr}-${random}`;
};

/**
 * Generate a unique promo code
 * @param {Number} length - Code length (default: 8)
 * @returns {String} Promo code
 */
const generatePromoCode = (length = 8) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

/**
 * Generate a password reset token
 * @returns {Object} Token and hashed version
 */
const generateResetToken = () => {
  const token = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  return { token, hashedToken };
};

/**
 * Hash a reset token for comparison
 * @param {String} token - Plain text token
 * @returns {String} Hashed token
 */
const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Calculate pagination parameters
 * @param {Number} page - Current page (1-based)
 * @param {Number} limit - Items per page
 * @returns {Object} skip and limit values
 */
const getPagination = (page = 1, limit = 10) => {
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
  const skip = (pageNum - 1) * limitNum;

  return { skip, limit: limitNum, page: pageNum };
};

/**
 * Build pagination response
 * @param {Number} total - Total items count
 * @param {Number} page - Current page
 * @param {Number} limit - Items per page
 * @returns {Object} Pagination metadata
 */
const buildPaginationResponse = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);

  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  };
};

/**
 * Slugify a string
 * @param {String} text - Text to slugify
 * @returns {String} Slugified text
 */
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

/**
 * Format price for display
 * @param {Number} price - Price in cents or units
 * @param {String} currency - Currency code (default: EUR)
 * @returns {String} Formatted price
 */
const formatPrice = (price, currency = 'EUR') => {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency
  }).format(price);
};

/**
 * Calculate discount amount
 * @param {Number} subtotal - Subtotal amount
 * @param {Object} promotion - Promotion object
 * @returns {Number} Discount amount
 */
const calculateDiscount = (subtotal, promotion) => {
  if (!promotion || !promotion.isActive) return 0;

  const now = new Date();
  if (promotion.startDate > now || promotion.endDate < now) return 0;
  if (promotion.minPurchase && subtotal < promotion.minPurchase) return 0;

  let discount = 0;

  if (promotion.type === 'percentage') {
    discount = (subtotal * promotion.value) / 100;
  } else if (promotion.type === 'fixed') {
    discount = promotion.value;
  }

  // Apply max discount limit if set
  if (promotion.maxDiscount && discount > promotion.maxDiscount) {
    discount = promotion.maxDiscount;
  }

  // Discount cannot exceed subtotal
  return Math.min(discount, subtotal);
};

/**
 * Sanitize object by removing undefined/null values
 * @param {Object} obj - Object to sanitize
 * @returns {Object} Sanitized object
 */
const sanitizeObject = (obj) => {
  return Object.entries(obj).reduce((acc, [key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      acc[key] = value;
    }
    return acc;
  }, {});
};

/**
 * Build MongoDB sort object from query string
 * @param {String} sortString - Sort string (e.g., "-createdAt,name")
 * @returns {Object} MongoDB sort object
 */
const buildSortObject = (sortString) => {
  if (!sortString) return { createdAt: -1 };

  const sortFields = sortString.split(',');
  const sortObj = {};

  sortFields.forEach(field => {
    if (field.startsWith('-')) {
      sortObj[field.substring(1)] = -1;
    } else {
      sortObj[field] = 1;
    }
  });

  return sortObj;
};

/**
 * Check if value is valid MongoDB ObjectId
 * @param {String} id - ID to validate
 * @returns {Boolean}
 */
const isValidObjectId = (id) => {
  const ObjectId = require('mongoose').Types.ObjectId;
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id;
};

/**
 * Get date range for analytics
 * @param {String} period - Period type (today, week, month, year)
 * @returns {Object} startDate and endDate
 */
const getDateRange = (period) => {
  const now = new Date();
  let startDate;

  switch (period) {
    case 'today':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case 'week':
      startDate = new Date(now.setDate(now.getDate() - 7));
      break;
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'year':
      startDate = new Date(now.getFullYear(), 0, 1);
      break;
    default:
      startDate = new Date(now.setDate(now.getDate() - 30));
  }

  return {
    startDate,
    endDate: new Date()
  };
};

module.exports = {
  generateOrderNumber,
  generatePromoCode,
  generateResetToken,
  hashToken,
  getPagination,
  buildPaginationResponse,
  slugify,
  formatPrice,
  calculateDiscount,
  sanitizeObject,
  buildSortObject,
  isValidObjectId,
  getDateRange
};
