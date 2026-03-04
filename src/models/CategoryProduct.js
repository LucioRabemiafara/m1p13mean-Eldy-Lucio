const mongoose = require('mongoose');

const categoryProductSchema = new mongoose.Schema({
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Category ID is required']
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'Product ID is required']
  },
  order: {
    type: Number,
    default: 0
  },
  isFeatured: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound unique index to prevent duplicate category-product pairs
categoryProductSchema.index({ categoryId: 1, productId: 1 }, { unique: true });

// Indexes for efficient queries
categoryProductSchema.index({ categoryId: 1, order: 1 });
categoryProductSchema.index({ productId: 1 });
categoryProductSchema.index({ isFeatured: 1 });

// Virtual to populate category
categoryProductSchema.virtual('category', {
  ref: 'Category',
  localField: 'categoryId',
  foreignField: '_id',
  justOne: true
});

// Virtual to populate product
categoryProductSchema.virtual('product', {
  ref: 'Product',
  localField: 'productId',
  foreignField: '_id',
  justOne: true
});

// Static method to get products by category
categoryProductSchema.statics.getProductsByCategory = async function(categoryId, options = {}) {
  const { page = 1, limit = 20, sort = 'order' } = options;

  let sortObj = { order: 1 };
  if (sort === 'newest') sortObj = { createdAt: -1 };
  if (sort === 'featured') sortObj = { isFeatured: -1, order: 1 };

  return this.find({ categoryId })
    .sort(sortObj)
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('productId');
};

// Static method to get categories by product
categoryProductSchema.statics.getCategoriesByProduct = async function(productId) {
  return this.find({ productId })
    .sort({ order: 1 })
    .populate('categoryId');
};

// Static method to add product to category
categoryProductSchema.statics.addProductToCategory = async function(categoryId, productId, options = {}) {
  const { order = 0, isFeatured = false } = options;

  return this.findOneAndUpdate(
    { categoryId, productId },
    { categoryId, productId, order, isFeatured },
    { upsert: true, new: true }
  );
};

// Static method to remove product from category
categoryProductSchema.statics.removeProductFromCategory = async function(categoryId, productId) {
  return this.findOneAndDelete({ categoryId, productId });
};

// Static method to bulk add products to category
categoryProductSchema.statics.bulkAddToCategory = async function(categoryId, productIds) {
  const operations = productIds.map((productId, index) => ({
    updateOne: {
      filter: { categoryId, productId },
      update: { $setOnInsert: { categoryId, productId, order: index } },
      upsert: true
    }
  }));

  return this.bulkWrite(operations);
};

const CategoryProduct = mongoose.model('CategoryProduct', categoryProductSchema);

module.exports = CategoryProduct;
