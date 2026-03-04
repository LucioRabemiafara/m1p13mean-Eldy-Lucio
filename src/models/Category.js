const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    trim: true,
    maxlength: [100, 'Category name cannot exceed 100 characters']
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  metadata: {
    productsCount: {
      type: Number,
      default: 0
    },
    shopsCount: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes (slug already indexed via unique: true)
categorySchema.index({ name: 1 });

// Pre-save middleware to generate slug
categorySchema.pre('save', function(next) {
  if (this.isModified('name') || !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/--+/g, '-');
  }
  try{
    next();
  } catch(error){}

});

// Pre-remove middleware to handle cascade
categorySchema.pre('deleteOne', { document: true, query: false }, async function(next) {
  // Remove all CategoryProduct associations for this category
  await mongoose.model('CategoryProduct').deleteMany({ categoryId: this._id });
  try{
    next();
  } catch(error){}

});

// Static method to get all categories
categorySchema.statics.getAll = async function() {
  return this.find().sort({ name: 1 });
};

// Method to get all product IDs for this category
categorySchema.methods.getAllProductIds = async function() {
  const CategoryProduct = mongoose.model('CategoryProduct');

  const categoryProducts = await CategoryProduct.find({
    categoryId: this._id
  }).select('productId');

  return categoryProducts.map(cp => cp.productId);
};

// Method to get products for this category
categorySchema.methods.getProducts = async function(options = {}) {
  const CategoryProduct = mongoose.model('CategoryProduct');
  return CategoryProduct.getProductsByCategory(this._id, options);
};

// Method to add product to this category
categorySchema.methods.addProduct = async function(productId, options = {}) {
  const CategoryProduct = mongoose.model('CategoryProduct');
  return CategoryProduct.addProductToCategory(this._id, productId, options);
};

// Method to remove product from this category
categorySchema.methods.removeProduct = async function(productId) {
  const CategoryProduct = mongoose.model('CategoryProduct');
  return CategoryProduct.removeProductFromCategory(this._id, productId);
};

const Category = mongoose.model('Category', categorySchema);

module.exports = Category;
