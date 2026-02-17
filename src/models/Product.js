const mongoose = require('mongoose');

const variationOptionSchema = new mongoose.Schema({
  value: {
    type: String,
    required: true,
    trim: true
  },
  priceModifier: {
    type: Number,
    default: 0
  },
  stock: {
    type: Number,
    default: 0,
    min: 0
  },
  sku: {
    type: String,
    trim: true
  },
  image: {
    type: String,
    default: null
  }
}, { _id: true });

const variationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  options: [variationOptionSchema]
}, { _id: true });

const productSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: [true, 'Shop ID is required']
  },
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [200, 'Product name cannot exceed 200 characters']
  },
  slug: {
    type: String,
    lowercase: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: [5000, 'Description cannot exceed 5000 characters']
  },
  shortDescription: {
    type: String,
    trim: true,
    maxlength: [300, 'Short description cannot exceed 300 characters']
  },
  images: [{
    type: String
  }],
  categories: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  }],
  basePrice: {
    type: Number,
    required: [true, 'Base price is required'],
    min: [0, 'Price cannot be negative']
  },
  compareAtPrice: {
    type: Number,
    min: 0
  },
  variations: [variationSchema],
  stock: {
    type: Number,
    default: 0,
    min: [0, 'Stock cannot be negative']
  },
  sku: {
    type: String,
    trim: true
  },
  barcode: {
    type: String,
    trim: true
  },
  weight: {
    type: Number,
    min: 0
  },
  dimensions: {
    length: Number,
    width: Number,
    height: Number
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true
  }],
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  salesCount: {
    type: Number,
    default: 0
  },
  viewCount: {
    type: Number,
    default: 0
  },
  metadata: {
    type: Map,
    of: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
productSchema.index({ shopId: 1 });
productSchema.index({ categories: 1 });
productSchema.index({ isActive: 1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ basePrice: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ salesCount: -1 });
productSchema.index({ 'rating.average': -1 });
productSchema.index({ name: 'text', description: 'text', tags: 'text' });

// Virtual for checking if in stock
productSchema.virtual('inStock').get(function() {
  if (this.variations && this.variations.length > 0) {
    return this.variations.some(v =>
      v.options.some(o => o.stock > 0)
    );
  }
  return this.stock > 0;
});

// Virtual for total stock
productSchema.virtual('totalStock').get(function() {
  if (this.variations && this.variations.length > 0) {
    return this.variations.reduce((total, v) =>
      total + v.options.reduce((sum, o) => sum + o.stock, 0), 0
    );
  }
  return this.stock;
});

// Virtual for price range
productSchema.virtual('priceRange').get(function() {
  if (!this.variations || this.variations.length === 0) {
    return { min: this.basePrice, max: this.basePrice };
  }

  const prices = [];
  this.variations.forEach(v => {
    v.options.forEach(o => {
      prices.push(this.basePrice + o.priceModifier);
    });
  });

  return {
    min: Math.min(...prices),
    max: Math.max(...prices)
  };
});

// Virtual for main image
productSchema.virtual('mainImage').get(function() {
  return this.images && this.images.length > 0 ? this.images[0] : null;
});

// Pre-save middleware to generate slug
productSchema.pre('save', function(next) {
  if (this.isModified('name') || !this.slug) {
    const timestamp = Date.now().toString(36);
    this.slug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/--+/g, '-')
      + '-' + timestamp;
  }
  try{
    next();
  } catch(error){
    
  }
});

// Method to calculate final price with variation
productSchema.methods.calculatePrice = function(variationId, optionId) {
  if (!variationId || !optionId) return this.basePrice;

  const variation = this.variations.id(variationId);
  if (!variation) return this.basePrice;

  const option = variation.options.id(optionId);
  if (!option) return this.basePrice;

  return this.basePrice + (option.priceModifier || 0);
};

// Method to check stock for specific variation
productSchema.methods.checkStock = function(variationId, optionId, quantity = 1) {
  if (this.variations && this.variations.length > 0) {
    if (!variationId || !optionId) return false;

    const variation = this.variations.id(variationId);
    if (!variation) return false;

    const option = variation.options.id(optionId);
    if (!option) return false;

    return option.stock >= quantity;
  }

  return this.stock >= quantity;
};

// Method to reduce stock
productSchema.methods.reduceStock = function(quantity, variationId, optionId) {
  if (this.variations && this.variations.length > 0) {
    const variation = this.variations.id(variationId);
    if (variation) {
      const option = variation.options.id(optionId);
      if (option) {
        option.stock = Math.max(0, option.stock - quantity);
      }
    }
  } else {
    this.stock = Math.max(0, this.stock - quantity);
  }
};

// Static method for search
productSchema.statics.search = function(query, options = {}) {
  const { page = 1, limit = 20, shopId, categoryId, minPrice, maxPrice, inStock, sort } = options;

  const filter = {
    isActive: true,
    $text: { $search: query }
  };

  if (shopId) filter.shopId = shopId;
  if (categoryId) filter.categories = categoryId;
  if (minPrice !== undefined) filter.basePrice = { ...filter.basePrice, $gte: minPrice };
  if (maxPrice !== undefined) filter.basePrice = { ...filter.basePrice, $lte: maxPrice };

  let sortObj = { score: { $meta: 'textScore' } };
  if (sort) {
    if (sort === 'price_asc') sortObj = { basePrice: 1 };
    else if (sort === 'price_desc') sortObj = { basePrice: -1 };
    else if (sort === 'newest') sortObj = { createdAt: -1 };
    else if (sort === 'popular') sortObj = { salesCount: -1 };
  }

  return this.find(filter, { score: { $meta: 'textScore' } })
    .sort(sortObj)
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('shopId', 'name slug logo')
    .populate('categories', 'name slug');
};

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
