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
  image: {
    type: String,
    default: null
  },
  icon: {
    type: String,
    default: null
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null
  },
  order: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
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
categorySchema.index({ parentId: 1 });
categorySchema.index({ order: 1 });
categorySchema.index({ isActive: 1 });

// Virtual for children categories
categorySchema.virtual('children', {
  ref: 'Category',
  localField: '_id',
  foreignField: 'parentId'
});

// Virtual for checking if has children
// categorySchema.virtual('hasChildren').get(function() {
//   return this.children && this.children.length > 0;
// });

// Virtual for full path (breadcrumb)
categorySchema.virtual('path').get(function() {
  // This needs to be populated manually during query
  return this._path || [this];
});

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
  } catch(error){
    
  }
});

// Pre-remove middleware to handle cascade
categorySchema.pre('deleteOne', { document: true, query: false }, async function(next) {
  // Update children to have no parent
  await mongoose.model('Category').updateMany(
    { parentId: this._id },
    { parentId: null }
  );

  // Remove category from products
  await mongoose.model('Product').updateMany(
    { categories: this._id },
    { $pull: { categories: this._id } }
  );
  try{
    next();
  } catch(error){

  }

});

// Static method to get category tree
categorySchema.statics.getTree = async function() {
  const categories = await this.find({ isActive: true }).sort({ order: 1, name: 1 });

  const buildTree = (parentId = null) => {
    return categories
      .filter(cat => {
        if (parentId === null) return cat.parentId === null;
        return cat.parentId && cat.parentId.toString() === parentId.toString();
      })
      .map(cat => ({
        ...cat.toObject(),
        children: buildTree(cat._id)
      }));
  };

  return buildTree();
};

// Static method to get category path (ancestors)
categorySchema.statics.getPath = async function(categoryId) {
  const path = [];
  let currentId = categoryId;

  while (currentId) {
    const category = await this.findById(currentId);
    if (!category) break;

    path.unshift(category);
    currentId = category.parentId;
  }

  return path;
};

// Static method to get all descendants
categorySchema.statics.getDescendants = async function(categoryId) {
  const descendants = [];
  const queue = [categoryId];

  while (queue.length > 0) {
    const currentId = queue.shift();
    const children = await this.find({ parentId: currentId, isActive: true });

    for (const child of children) {
      descendants.push(child);
      queue.push(child._id);
    }
  }

  return descendants;
};

// Method to get all product IDs including from descendants
categorySchema.methods.getAllProductIds = async function() {
  const Category = mongoose.model('Category');
  const Product = mongoose.model('Product');

  const descendants = await Category.getDescendants(this._id);
  const categoryIds = [this._id, ...descendants.map(d => d._id)];

  const products = await Product.find({ categories: { $in: categoryIds } }).select('_id');
  return products.map(p => p._id);
};

const Category = mongoose.model('Category', categorySchema);

module.exports = Category;
