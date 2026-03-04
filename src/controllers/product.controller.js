const Product = require('../models/Product');
const Shop = require('../models/Shop');
const Category = require('../models/Category');
const CategoryProduct = require('../models/CategoryProduct');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');

/**
 * @desc Get all products (public)
 * @route GET /api/products
 * @access Public
 */
const getProducts = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const {
      search,
      category,
      shop,
      minPrice,
      maxPrice,
      inStock,
      featured,
      isActive,
      sort = '-createdAt'
    } = req.query;

    // Build filter
    const filter = {};

    // Handle isActive filter - default to true for public API
    if (isActive === 'false') {
      filter.isActive = false;
    } else if (isActive === 'true' || isActive === undefined) {
      filter.isActive = true;
    }

    // Only show products from approved shops (unless specific shop is requested)
    if (shop) {
      filter.shopId = shop;
    } else {
      const approvedShops = await Shop.find({ status: 'approved' }).select('_id');
      const approvedShopIds = approvedShops.map(s => s._id);
      if (approvedShopIds.length > 0) {
        filter.shopId = { $in: approvedShopIds };
      } else {
        // No approved shops, return empty
        return res.json({
          success: true,
          data: {
            products: [],
            pagination: { total: 0, page: 1, limit, totalPages: 0 }
          }
        });
      }
    }

    // Only use text search if search term is not empty
    if (search && search.trim()) {
      filter.$text = { $search: search.trim() };
    }

    if (category) {
      // Get products for this category
      const categoryDoc = await Category.findById(category);
      if (categoryDoc) {
        // Get product IDs from CategoryProduct
        const categoryProducts = await CategoryProduct.find({
          categoryId: categoryDoc._id
        }).select('productId');
        const productIds = categoryProducts.map(cp => cp.productId);
        if (productIds.length > 0) {
          filter._id = { $in: productIds };
        } else {
          // No products in this category
          return res.json({
            success: true,
            data: {
              products: [],
              pagination: { total: 0, page: 1, limit, totalPages: 0 }
            }
          });
        }
      }
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.basePrice = {};
      if (minPrice !== undefined) filter.basePrice.$gte = parseFloat(minPrice);
      if (maxPrice !== undefined) filter.basePrice.$lte = parseFloat(maxPrice);
    }

    if (inStock === 'true') {
      filter.$or = [
        { stock: { $gt: 0 } },
        { 'variations.options.stock': { $gt: 0 } }
      ];
    }

    if (featured === 'true') {
      filter.isFeatured = true;
    }

    // Build sort
    let sortObj = {};
    const hasTextSearch = search && search.trim();

    if (hasTextSearch && !sort) {
      sortObj = { score: { $meta: 'textScore' } };
    } else {
      switch (sort) {
        case 'price_asc':
          sortObj = { basePrice: 1 };
          break;
        case 'price_desc':
          sortObj = { basePrice: -1 };
          break;
        case 'popular':
          sortObj = { salesCount: -1 };
          break;
        case 'rating':
          sortObj = { 'rating.average': -1 };
          break;
        case 'newest':
        default:
          sortObj = { createdAt: -1 };
      }
    }

    // Execute query
    let query = Product.find(filter);

    if (hasTextSearch) {
      query = query.select({ score: { $meta: 'textScore' } });
    }

    const [products, total] = await Promise.all([
      query
        .populate('shopId', 'name slug logo')
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter)
    ]);

    // Fetch categories for each product
    const productIds = products.map(p => p._id);
    const categoryProducts = await CategoryProduct.find({
      productId: { $in: productIds }
    }).populate('categoryId', 'name slug');

    // Map categories to products
    const productsWithCategories = products.map(product => {
      const productCategories = categoryProducts
        .filter(cp => cp.productId.toString() === product._id.toString())
        .map(cp => cp.categoryId);
      return { ...product, categories: productCategories };
    });

    res.json({
      success: true,
      data: {
        products: productsWithCategories,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits.'
    });
  }
};

/**
 * @desc Get single product
 * @route GET /api/products/:id
 * @access Public
 */
const getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('shopId', 'name slug logo description contact hours address')
      .lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    // Check if shop is approved
    if (product.shopId.status && product.shopId.status !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'Produit non disponible.'
      });
    }

    // Get categories for this product
    const categoryProducts = await CategoryProduct.find({ productId: product._id })
      .populate('categoryId', 'name slug');
    const categories = categoryProducts.map(cp => cp.categoryId);
    product.categories = categories;

    // Increment view count
    await Product.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } });

    // Get related products (same shop or same categories)
    const categoryIds = categories.map(c => c._id);
    let relatedProductIds = [];

    if (categoryIds.length > 0) {
      const relatedCategoryProducts = await CategoryProduct.find({
        categoryId: { $in: categoryIds },
        productId: { $ne: product._id }
      }).select('productId').limit(20);
      relatedProductIds = relatedCategoryProducts.map(cp => cp.productId);
    }

    const relatedProducts = await Product.find({
      _id: { $ne: product._id },
      isActive: true,
      $or: [
        { shopId: product.shopId._id },
        { _id: { $in: relatedProductIds } }
      ]
    })
      .populate('shopId', 'name slug logo')
      .limit(8)
      .lean();

    res.json({
      success: true,
      data: {
        product,
        relatedProducts
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du produit.'
    });
  }
};

/**
 * @desc Get product by slug
 * @route GET /api/products/slug/:slug
 * @access Public
 */
const getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug })
      .populate('shopId', 'name slug logo description contact hours address status')
      .lean();

    if (!product || !product.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    if (product.shopId.status !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'Produit non disponible.'
      });
    }

    // Get categories for this product
    const categoryProducts = await CategoryProduct.find({ productId: product._id })
      .populate('categoryId', 'name slug');
    product.categories = categoryProducts.map(cp => cp.categoryId);

    await Product.findByIdAndUpdate(product._id, { $inc: { viewCount: 1 } });

    res.json({
      success: true,
      data: { product }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du produit.'
    });
  }
};

/**
 * @desc Search products
 * @route GET /api/products/search
 * @access Public
 */
const searchProducts = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;

    if (!q || q.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'La recherche doit contenir au moins 2 caractères.'
      });
    }

    const approvedShops = await Shop.find({ status: 'approved' }).select('_id');
    const approvedShopIds = approvedShops.map(s => s._id);

    const products = await Product.search(q, {
      page: parseInt(page),
      limit: parseInt(limit),
      shopId: { $in: approvedShopIds }
    });

    const total = await Product.countDocuments({
      isActive: true,
      shopId: { $in: approvedShopIds },
      $text: { $search: q }
    });

    res.json({
      success: true,
      data: {
        products,
        query: q,
        pagination: buildPaginationResponse(total, parseInt(page), parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche.'
    });
  }
};

/**
 * @desc Get featured products
 * @route GET /api/products/featured
 * @access Public
 */
const getFeaturedProducts = async (req, res) => {
  try {
    const { limit = 12 } = req.query;

    const approvedShops = await Shop.find({ status: 'approved' }).select('_id');
    const approvedShopIds = approvedShops.map(s => s._id);

    const products = await Product.find({
      isActive: true,
      isFeatured: true,
      shopId: { $in: approvedShopIds }
    })
      .populate('shopId', 'name slug logo')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    res.json({
      success: true,
      data: { products }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits.'
    });
  }
};

/**
 * @desc Get popular products
 * @route GET /api/products/popular
 * @access Public
 */
const getPopularProducts = async (req, res) => {
  try {
    const { limit = 12 } = req.query;

    const approvedShops = await Shop.find({ status: 'approved' }).select('_id');
    const approvedShopIds = approvedShops.map(s => s._id);

    const products = await Product.find({
      isActive: true,
      shopId: { $in: approvedShopIds }
    })
      .populate('shopId', 'name slug logo')
      .sort({ salesCount: -1 })
      .limit(parseInt(limit))
      .lean();

    res.json({
      success: true,
      data: { products }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits.'
    });
  }
};

/**
 * @desc Get new arrivals
 * @route GET /api/products/new
 * @access Public
 */
const getNewProducts = async (req, res) => {
  try {
    const { limit = 12 } = req.query;

    const approvedShops = await Shop.find({ status: 'approved' }).select('_id');
    const approvedShopIds = approvedShops.map(s => s._id);

    const products = await Product.find({
      isActive: true,
      shopId: { $in: approvedShopIds }
    })
      .populate('shopId', 'name slug logo')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    res.json({
      success: true,
      data: { products }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits.'
    });
  }
};

/**
 * @desc Get shops (public)
 * @route GET /api/products/shops
 * @access Public
 */
const getShops = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { category, search, featured } = req.query;

    const filter = { status: 'approved' };

    if (category) filter.category = category;
    if (featured === 'true') filter.isFeatured = true;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const [shops, total] = await Promise.all([
      Shop.find(filter)
        .populate('category', 'name')
        .sort({ 'rating.average': -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Shop.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        shops,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des boutiques.'
    });
  }
};

/**
 * @desc Get shop by ID/slug
 * @route GET /api/products/shops/:identifier
 * @access Public
 */
const getShop = async (req, res) => {
  try {
    const { identifier } = req.params;

    let shop;
    if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
      shop = await Shop.findOne({ _id: identifier, status: 'approved' })
        .populate('category', 'name')
        .lean();
    } else {
      shop = await Shop.findOne({ slug: identifier, status: 'approved' })
        .populate('category', 'name')
        .lean();
    }

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Boutique non trouvée.'
      });
    }

    // Get shop products
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);

    const [products, totalProducts] = await Promise.all([
      Product.find({ shopId: shop._id, isActive: true })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments({ shopId: shop._id, isActive: true })
    ]);

    // Fetch categories for each product
    const productIds = products.map(p => p._id);
    const categoryProducts = await CategoryProduct.find({
      productId: { $in: productIds }
    }).populate('categoryId', 'name slug');

    // Map categories to products
    const productsWithCategories = products.map(product => {
      const productCategories = categoryProducts
        .filter(cp => cp.productId.toString() === product._id.toString())
        .map(cp => cp.categoryId);
      return { ...product, categories: productCategories };
    });

    res.json({
      success: true,
      data: {
        shop,
        products: productsWithCategories,
        pagination: buildPaginationResponse(totalProducts, page, limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la boutique.'
    });
  }
};

/**
 * @desc Get categories (public)
 * @route GET /api/products/categories
 * @access Public
 */
const getCategories = async (req, res) => {
  try {
    const categories = await Category.find()
      .sort({ name: 1 });

    res.json({
      success: true,
      data: { categories }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des catégories.'
    });
  }
};

/**
 * @desc Get category by slug
 * @route GET /api/products/categories/:slug
 * @access Public
 */
const getCategory = async (req, res) => {
  try {
    const category = await Category.findOne({
      slug: req.params.slug
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie non trouvée.'
      });
    }

    res.json({
      success: true,
      data: {
        category
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la catégorie.'
    });
  }
};

module.exports = {
  getProducts,
  getProduct,
  getProductBySlug,
  searchProducts,
  getFeaturedProducts,
  getPopularProducts,
  getNewProducts,
  getShops,
  getShop,
  getCategories,
  getCategory
};
