const CategoryProduct = require('../models/CategoryProduct');
const Category = require('../models/Category');
const Product = require('../models/Product');

/**
 * Get all category-product associations
 */
const getAll = async (req, res) => {
  try {
    const { page = 1, limit = 20, categoryId, productId } = req.query;

    const filter = {};
    if (categoryId) filter.categoryId = categoryId;
    if (productId) filter.productId = productId;

    const [associations, total] = await Promise.all([
      CategoryProduct.find(filter)
        .populate('categoryId', 'name slug')
        .populate('productId', 'name slug basePrice images')
        .sort({ order: 1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit)),
      CategoryProduct.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        associations,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des associations.',
      error: error.message
    });
  }
};

/**
 * Get products by category
 */
const getProductsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { page = 1, limit = 20, sort = 'order' } = req.query;

    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie non trouvée.'
      });
    }

    const associations = await CategoryProduct.getProductsByCategory(categoryId, {
      page: parseInt(page),
      limit: parseInt(limit),
      sort
    });

    const total = await CategoryProduct.countDocuments({ categoryId });

    res.json({
      success: true,
      data: {
        category,
        products: associations.map(a => ({
          ...a.productId.toObject(),
          order: a.order,
          isFeatured: a.isFeatured
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits.',
      error: error.message
    });
  }
};

/**
 * Get categories by product
 */
const getCategoriesByProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    const associations = await CategoryProduct.getCategoriesByProduct(productId);

    res.json({
      success: true,
      data: {
        product,
        categories: associations.map(a => ({
          ...a.categoryId.toObject(),
          order: a.order,
          isFeatured: a.isFeatured
        }))
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des catégories.',
      error: error.message
    });
  }
};

/**
 * Add product to category
 */
const addProductToCategory = async (req, res) => {
  try {
    const { categoryId, productId, order = 0, isFeatured = false } = req.body;

    const [category, product] = await Promise.all([
      Category.findById(categoryId),
      Product.findById(productId)
    ]);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie non trouvée.'
      });
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    const association = await CategoryProduct.addProductToCategory(
      categoryId,
      productId,
      { order, isFeatured }
    );

    res.status(201).json({
      success: true,
      message: 'Produit ajouté à la catégorie.',
      data: { association }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout du produit.',
      error: error.message
    });
  }
};

/**
 * Remove product from category
 */
const removeProductFromCategory = async (req, res) => {
  try {
    const { categoryId, productId } = req.params;

    const association = await CategoryProduct.removeProductFromCategory(categoryId, productId);

    if (!association) {
      return res.status(404).json({
        success: false,
        message: 'Association non trouvée.'
      });
    }

    res.json({
      success: true,
      message: 'Produit retiré de la catégorie.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression.',
      error: error.message
    });
  }
};

/**
 * Update association (order, isFeatured)
 */
const updateAssociation = async (req, res) => {
  try {
    const { categoryId, productId } = req.params;
    const { order, isFeatured } = req.body;

    const updateData = {};
    if (order !== undefined) updateData.order = order;
    if (isFeatured !== undefined) updateData.isFeatured = isFeatured;

    const association = await CategoryProduct.findOneAndUpdate(
      { categoryId, productId },
      updateData,
      { new: true }
    );

    if (!association) {
      return res.status(404).json({
        success: false,
        message: 'Association non trouvée.'
      });
    }

    res.json({
      success: true,
      message: 'Association mise à jour.',
      data: { association }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour.',
      error: error.message
    });
  }
};

/**
 * Bulk add products to category
 */
const bulkAddToCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { productIds } = req.body;

    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie non trouvée.'
      });
    }

    const result = await CategoryProduct.bulkAddToCategory(categoryId, productIds);

    res.status(201).json({
      success: true,
      message: `${result.upsertedCount} produit(s) ajouté(s) à la catégorie.`,
      data: { result }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout en masse.',
      error: error.message
    });
  }
};

/**
 * Reorder products in category
 */
const reorderProducts = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { productOrders } = req.body; // Array of { productId, order }

    const operations = productOrders.map(({ productId, order }) => ({
      updateOne: {
        filter: { categoryId, productId },
        update: { order }
      }
    }));

    await CategoryProduct.bulkWrite(operations);

    res.json({
      success: true,
      message: 'Ordre des produits mis à jour.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors du réordonnement.',
      error: error.message
    });
  }
};

module.exports = {
  getAll,
  getProductsByCategory,
  getCategoriesByProduct,
  addProductToCategory,
  removeProductFromCategory,
  updateAssociation,
  bulkAddToCategory,
  reorderProducts
};
