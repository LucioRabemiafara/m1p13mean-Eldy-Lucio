const Product = require('../models/Product');
const Shop = require('../models/Shop');
const StockMovement = require('../models/StockMovement');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');

/**
 * @desc Get products with stock levels
 * @route GET /api/shop/stock/products
 * @access Shop Owner
 */
const getProductsWithStock = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { filter: stockFilter, search } = req.query;
    const shopId = req.user.shopId;

    // Get shop stock settings
    const shop = await Shop.findById(shopId).select('stockSettings');
    const lowStockThreshold = shop?.stockSettings?.lowStockThreshold || 5;

    // Build filter
    const productFilter = { shopId };

    if (search) {
      productFilter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } }
      ];
    }

    // Get products
    const products = await Product.find(productFilter)
      .select('name images sku stock variations isActive')
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit);

    // Build stock items array (including variations)
    let stockItems = [];

    products.forEach(product => {
      if (product.variations && product.variations.length > 0) {
        // Product with variations
        product.variations.forEach(variation => {
          variation.options.forEach(option => {
            const stockLevel = option.stock;
            let status = 'in_stock';
            if (stockLevel === 0) status = 'out_of_stock';
            else if (stockLevel <= lowStockThreshold) status = 'low_stock';

            stockItems.push({
              productId: product._id,
              productName: product.name,
              productImage: product.images?.[0] || null,
              sku: option.sku || product.sku,
              variationId: variation._id,
              variationName: variation.name,
              optionId: option._id,
              optionValue: option.value,
              stock: stockLevel,
              status,
              isActive: product.isActive
            });
          });
        });
      } else {
        // Simple product
        const stockLevel = product.stock;
        let status = 'in_stock';
        if (stockLevel === 0) status = 'out_of_stock';
        else if (stockLevel <= lowStockThreshold) status = 'low_stock';

        stockItems.push({
          productId: product._id,
          productName: product.name,
          productImage: product.images?.[0] || null,
          sku: product.sku,
          variationId: null,
          variationName: null,
          optionId: null,
          optionValue: null,
          stock: stockLevel,
          status,
          isActive: product.isActive
        });
      }
    });

    // Apply stock filter
    if (stockFilter) {
      switch (stockFilter) {
        case 'in_stock':
          stockItems = stockItems.filter(item => item.status === 'in_stock');
          break;
        case 'low_stock':
          stockItems = stockItems.filter(item => item.status === 'low_stock');
          break;
        case 'out_of_stock':
          stockItems = stockItems.filter(item => item.status === 'out_of_stock');
          break;
      }
    }

    const total = await Product.countDocuments(productFilter);

    res.json({
      success: true,
      data: {
        stockItems,
        lowStockThreshold,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    console.error('Get products with stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits.'
    });
  }
};

/**
 * @desc Get stock movements for a product
 * @route GET /api/shop/stock/products/:id/movements
 * @access Shop Owner
 */
const getProductMovements = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { variationId, optionId, startDate, endDate } = req.query;
    const shopId = req.user.shopId;
    const productId = req.params.id;

    // Verify product belongs to shop
    const product = await Product.findOne({ _id: productId, shopId });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    const filter = {
      productId,
      shopId
    };

    if (variationId) filter.variationId = variationId;
    if (optionId) filter.optionId = optionId;

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const [movements, total] = await Promise.all([
      StockMovement.find(filter)
        .populate('createdBy', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      StockMovement.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        product: {
          _id: product._id,
          name: product.name,
          image: product.images?.[0]
        },
        movements,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    console.error('Get product movements error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l\'historique.'
    });
  }
};

/**
 * @desc Make stock adjustment
 * @route POST /api/shop/stock/products/:id/adjustment
 * @access Shop Owner
 */
const makeStockAdjustment = async (req, res) => {
  try {
    const { newStock, reason, note, variationId, optionId } = req.body;
    const shopId = req.user.shopId;
    const productId = req.params.id;

    // Validate newStock
    if (typeof newStock !== 'number' || newStock < 0) {
      return res.status(400).json({
        success: false,
        message: 'Le stock doit être un nombre positif.'
      });
    }

    // Find product
    const product = await Product.findOne({ _id: productId, shopId });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    let previousStock;
    let adjustmentType;

    if (variationId && optionId) {
      // Update variation stock
      const variation = product.variations.id(variationId);
      if (!variation) {
        return res.status(404).json({
          success: false,
          message: 'Variation non trouvée.'
        });
      }

      const option = variation.options.id(optionId);
      if (!option) {
        return res.status(404).json({
          success: false,
          message: 'Option non trouvée.'
        });
      }

      previousStock = option.stock;
      option.stock = newStock;
    } else {
      // Update simple product stock
      previousStock = product.stock;
      product.stock = newStock;
    }

    // Determine adjustment type
    const quantity = newStock - previousStock;
    if (quantity > 0) {
      adjustmentType = 'in';
    } else if (quantity < 0) {
      adjustmentType = 'out';
    } else {
      adjustmentType = 'adjustment';
    }

    await product.save();

    // Create stock movement
    await StockMovement.createMovement({
      productId,
      shopId,
      variationId: variationId || null,
      optionId: optionId || null,
      type: 'adjustment',
      quantity,
      previousStock,
      newStock,
      reason,
      reference: { type: 'manual' },
      createdBy: req.user._id,
      note
    });

    res.json({
      success: true,
      message: 'Stock mis à jour.',
      data: {
        previousStock,
        newStock,
        quantity
      }
    });
  } catch (error) {
    console.error('Stock adjustment error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajustement du stock.'
    });
  }
};

/**
 * @desc Get low stock products
 * @route GET /api/shop/stock/low-stock
 * @access Shop Owner
 */
const getLowStockProducts = async (req, res) => {
  try {
    const shopId = req.user.shopId;

    // Get shop settings
    const shop = await Shop.findById(shopId).select('stockSettings');
    const threshold = shop?.stockSettings?.lowStockThreshold || 5;

    // Find products with low stock
    const products = await Product.find({
      shopId,
      isActive: true,
      $or: [
        { stock: { $lte: threshold } },
        { 'variations.options.stock': { $lte: threshold } }
      ]
    }).select('name images sku stock variations');

    // Build low stock items
    const lowStockItems = [];

    products.forEach(product => {
      if (product.variations && product.variations.length > 0) {
        product.variations.forEach(variation => {
          variation.options.forEach(option => {
            if (option.stock <= threshold) {
              lowStockItems.push({
                productId: product._id,
                productName: product.name,
                productImage: product.images?.[0] || null,
                variationName: variation.name,
                optionValue: option.value,
                variationId: variation._id,
                optionId: option._id,
                stock: option.stock,
                isOutOfStock: option.stock === 0
              });
            }
          });
        });
      } else if (product.stock <= threshold) {
        lowStockItems.push({
          productId: product._id,
          productName: product.name,
          productImage: product.images?.[0] || null,
          variationName: null,
          optionValue: null,
          variationId: null,
          optionId: null,
          stock: product.stock,
          isOutOfStock: product.stock === 0
        });
      }
    });

    // Sort: out of stock first, then by stock ascending
    lowStockItems.sort((a, b) => {
      if (a.isOutOfStock && !b.isOutOfStock) return -1;
      if (!a.isOutOfStock && b.isOutOfStock) return 1;
      return a.stock - b.stock;
    });

    res.json({
      success: true,
      data: {
        items: lowStockItems,
        threshold,
        totalOutOfStock: lowStockItems.filter(i => i.isOutOfStock).length,
        totalLowStock: lowStockItems.filter(i => !i.isOutOfStock).length
      }
    });
  } catch (error) {
    console.error('Get low stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits en rupture.'
    });
  }
};

/**
 * @desc Get all recent movements
 * @route GET /api/shop/stock/movements
 * @access Shop Owner
 */
const getAllMovements = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { type, startDate, endDate } = req.query;
    const shopId = req.user.shopId;

    const filter = { shopId };

    if (type) filter.type = type;

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const [movements, total] = await Promise.all([
      StockMovement.find(filter)
        .populate('productId', 'name images')
        .populate('createdBy', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      StockMovement.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        movements,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    console.error('Get all movements error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des mouvements.'
    });
  }
};

/**
 * @desc Bulk update stock
 * @route POST /api/shop/stock/bulk-update
 * @access Shop Owner
 */
const bulkUpdateStock = async (req, res) => {
  try {
    const { updates, reason, note } = req.body;
    const shopId = req.user.shopId;

    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Aucune mise à jour fournie.'
      });
    }

    const results = [];
    const errors = [];

    for (const update of updates) {
      const { productId, variationId, optionId, newStock } = update;

      try {
        // Find product
        const product = await Product.findOne({ _id: productId, shopId });
        if (!product) {
          errors.push({ productId, error: 'Produit non trouvé' });
          continue;
        }

        let previousStock;

        if (variationId && optionId) {
          const variation = product.variations.id(variationId);
          if (!variation) {
            errors.push({ productId, error: 'Variation non trouvée' });
            continue;
          }

          const option = variation.options.id(optionId);
          if (!option) {
            errors.push({ productId, error: 'Option non trouvée' });
            continue;
          }

          previousStock = option.stock;
          option.stock = newStock;
        } else {
          previousStock = product.stock;
          product.stock = newStock;
        }

        await product.save();

        // Create movement
        await StockMovement.createMovement({
          productId,
          shopId,
          variationId: variationId || null,
          optionId: optionId || null,
          type: 'adjustment',
          quantity: newStock - previousStock,
          previousStock,
          newStock,
          reason: reason || 'Mise à jour en masse',
          reference: { type: 'manual' },
          createdBy: req.user._id,
          note
        });

        results.push({
          productId,
          variationId,
          optionId,
          previousStock,
          newStock
        });
      } catch (err) {
        errors.push({ productId, error: err.message });
      }
    }

    res.json({
      success: true,
      message: `${results.length} produits mis à jour.`,
      data: {
        updated: results,
        errors
      }
    });
  } catch (error) {
    console.error('Bulk update error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour en masse.'
    });
  }
};

/**
 * @desc Update stock settings
 * @route PUT /api/shop/stock/settings
 * @access Shop Owner
 */
const updateStockSettings = async (req, res) => {
  try {
    const { lowStockThreshold, enableLowStockAlerts, trackMovements } = req.body;
    const shopId = req.user.shopId;

    const updateData = {};
    if (lowStockThreshold !== undefined) {
      updateData['stockSettings.lowStockThreshold'] = lowStockThreshold;
    }
    if (enableLowStockAlerts !== undefined) {
      updateData['stockSettings.enableLowStockAlerts'] = enableLowStockAlerts;
    }
    if (trackMovements !== undefined) {
      updateData['stockSettings.trackMovements'] = trackMovements;
    }

    const shop = await Shop.findByIdAndUpdate(
      shopId,
      updateData,
      { new: true }
    ).select('stockSettings');

    res.json({
      success: true,
      message: 'Paramètres de stock mis à jour.',
      data: { stockSettings: shop.stockSettings }
    });
  } catch (error) {
    console.error('Update stock settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour des paramètres.'
    });
  }
};

/**
 * @desc Get stock settings
 * @route GET /api/shop/stock/settings
 * @access Shop Owner
 */
const getStockSettings = async (req, res) => {
  try {
    const shopId = req.user.shopId;

    const shop = await Shop.findById(shopId).select('stockSettings');

    res.json({
      success: true,
      data: {
        stockSettings: shop?.stockSettings || {
          lowStockThreshold: 5,
          enableLowStockAlerts: true,
          trackMovements: true
        }
      }
    });
  } catch (error) {
    console.error('Get stock settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paramètres.'
    });
  }
};

/**
 * @desc Calculate stock cost using FIFO method
 * @route GET /api/shop/stock/products/:id/fifo-cost
 * @access Shop Owner
 */
const calculateFIFOCost = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const productId = req.params.id;
    const { variationId, optionId } = req.query;

    // Verify product belongs to shop
    const product = await Product.findOne({ _id: productId, shopId });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    // Get current stock
    let currentStock;
    if (variationId && optionId) {
      const variation = product.variations?.id(variationId);
      const option = variation?.options?.id(optionId);
      currentStock = option?.stock || 0;
    } else {
      currentStock = product.stock || 0;
    }

    // Get incoming stock movements with cost
    const filter = {
      productId,
      shopId,
      type: 'in',
      unitCost: { $exists: true, $ne: null }
    };
    if (variationId) filter.variationId = variationId;
    if (optionId) filter.optionId = optionId;

    const inMovements = await StockMovement.find(filter)
      .sort({ createdAt: 1 });

    // Calculate FIFO cost - oldest items first
    let remainingStock = currentStock;
    let totalCost = 0;
    const costBreakdown = [];

    // Start from oldest movements
    for (const movement of inMovements) {
      if (remainingStock <= 0) break;

      const availableFromMovement = Math.min(movement.quantity, remainingStock);
      const costFromMovement = availableFromMovement * movement.unitCost;

      totalCost += costFromMovement;
      remainingStock -= availableFromMovement;

      costBreakdown.push({
        movementId: movement._id,
        date: movement.createdAt,
        quantity: availableFromMovement,
        unitCost: movement.unitCost,
        totalCost: costFromMovement
      });
    }

    const averageCost = currentStock > 0 ? totalCost / currentStock : 0;

    res.json({
      success: true,
      data: {
        method: 'fifo',
        productId,
        currentStock,
        totalCost: Math.round(totalCost * 100) / 100,
        averageCost: Math.round(averageCost * 100) / 100,
        breakdown: costBreakdown
      }
    });
  } catch (error) {
    console.error('Calculate FIFO cost error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du calcul du coût FIFO.'
    });
  }
};

/**
 * @desc Calculate stock cost using CMUP (Weighted Average) method
 * @route GET /api/shop/stock/products/:id/cmup-cost
 * @access Shop Owner
 */
const calculateCMUPCost = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const productId = req.params.id;
    const { variationId, optionId } = req.query;

    // Verify product belongs to shop
    const product = await Product.findOne({ _id: productId, shopId });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    // Get current stock
    let currentStock;
    if (variationId && optionId) {
      const variation = product.variations?.id(variationId);
      const option = variation?.options?.id(optionId);
      currentStock = option?.stock || 0;
    } else {
      currentStock = product.stock || 0;
    }

    // Get all stock movements with cost to calculate weighted average
    const filter = {
      productId,
      shopId,
      unitCost: { $exists: true, $ne: null }
    };
    if (variationId) filter.variationId = variationId;
    if (optionId) filter.optionId = optionId;

    const movements = await StockMovement.find(filter)
      .sort({ createdAt: 1 });

    // Calculate CMUP - weighted average of all incoming costs
    let runningStock = 0;
    let runningValue = 0;
    let currentCMUP = 0;
    const cmupHistory = [];

    for (const movement of movements) {
      if (movement.type === 'in') {
        // Add to stock
        const newValue = movement.quantity * movement.unitCost;
        runningValue += newValue;
        runningStock += movement.quantity;
        currentCMUP = runningStock > 0 ? runningValue / runningStock : 0;
      } else if (['out', 'order'].includes(movement.type)) {
        // Remove from stock at current CMUP
        const removedValue = Math.abs(movement.quantity) * currentCMUP;
        runningValue -= removedValue;
        runningStock -= Math.abs(movement.quantity);
      }

      cmupHistory.push({
        movementId: movement._id,
        date: movement.createdAt,
        type: movement.type,
        quantity: movement.quantity,
        unitCost: movement.unitCost,
        runningStock,
        cmup: Math.round(currentCMUP * 100) / 100
      });
    }

    const totalCost = currentStock * currentCMUP;

    res.json({
      success: true,
      data: {
        method: 'cmup',
        productId,
        currentStock,
        currentCMUP: Math.round(currentCMUP * 100) / 100,
        totalCost: Math.round(totalCost * 100) / 100,
        history: cmupHistory.slice(-10) // Last 10 entries
      }
    });
  } catch (error) {
    console.error('Calculate CMUP cost error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du calcul du coût CMUP.'
    });
  }
};

/**
 * @desc Get total stock valuation for shop
 * @route GET /api/shop/stock/valuation
 * @access Shop Owner
 */
const getStockValuation = async (req, res) => {
  try {
    const shopId = req.user.shopId;

    // Get shop's valuation method
    const shop = await Shop.findById(shopId).select('stockSettings');
    const method = shop?.stockSettings?.valuationMethod || 'fifo';

    // Get all products with stock
    const products = await Product.find({ shopId, isActive: true })
      .select('name images sku stock basePrice variations');

    let totalValue = 0;
    let totalItems = 0;
    const productValuations = [];

    for (const product of products) {
      let productValue = 0;
      let productStock = 0;

      if (product.variations && product.variations.length > 0) {
        // Product with variations
        for (const variation of product.variations) {
          for (const option of variation.options) {
            const stock = option.stock || 0;
            productStock += stock;

            // Get average cost from movements or use base price
            const movements = await StockMovement.find({
              productId: product._id,
              shopId,
              variationId: variation._id,
              optionId: option._id,
              type: 'in',
              unitCost: { $exists: true, $ne: null }
            });

            let avgCost;
            if (movements.length > 0) {
              const totalCost = movements.reduce((sum, m) => sum + (m.unitCost * m.quantity), 0);
              const totalQty = movements.reduce((sum, m) => sum + m.quantity, 0);
              avgCost = totalQty > 0 ? totalCost / totalQty : product.basePrice;
            } else {
              avgCost = product.basePrice;
            }

            productValue += stock * avgCost;
          }
        }
      } else {
        // Simple product
        productStock = product.stock || 0;

        const movements = await StockMovement.find({
          productId: product._id,
          shopId,
          type: 'in',
          unitCost: { $exists: true, $ne: null }
        });

        let avgCost;
        if (movements.length > 0) {
          const totalCost = movements.reduce((sum, m) => sum + (m.unitCost * m.quantity), 0);
          const totalQty = movements.reduce((sum, m) => sum + m.quantity, 0);
          avgCost = totalQty > 0 ? totalCost / totalQty : product.basePrice;
        } else {
          avgCost = product.basePrice;
        }

        productValue = productStock * avgCost;
      }

      if (productStock > 0) {
        totalValue += productValue;
        totalItems += productStock;

        productValuations.push({
          productId: product._id,
          name: product.name,
          image: product.images?.[0],
          sku: product.sku,
          stock: productStock,
          value: Math.round(productValue * 100) / 100,
          averageCost: productStock > 0 ? Math.round((productValue / productStock) * 100) / 100 : 0
        });
      }
    }

    // Sort by value descending
    productValuations.sort((a, b) => b.value - a.value);

    res.json({
      success: true,
      data: {
        method,
        totalItems,
        totalValue: Math.round(totalValue * 100) / 100,
        averageItemCost: totalItems > 0 ? Math.round((totalValue / totalItems) * 100) / 100 : 0,
        products: productValuations.slice(0, 20), // Top 20 by value
        totalProducts: productValuations.length
      }
    });
  } catch (error) {
    console.error('Get stock valuation error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du calcul de la valorisation du stock.'
    });
  }
};

/**
 * @desc Add stock with cost tracking
 * @route POST /api/shop/stock/products/:id/add
 * @access Shop Owner
 */
const addStockWithCost = async (req, res) => {
  try {
    const { quantity, unitCost, reason, note, variationId, optionId } = req.body;
    const shopId = req.user.shopId;
    const productId = req.params.id;

    if (typeof quantity !== 'number' || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'La quantité doit être un nombre positif.'
      });
    }

    // Find product
    const product = await Product.findOne({ _id: productId, shopId });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    // Get shop valuation method
    const shop = await Shop.findById(shopId).select('stockSettings');
    const valuationMethod = shop?.stockSettings?.valuationMethod || 'fifo';

    let previousStock;
    let newStock;

    if (variationId && optionId) {
      const variation = product.variations.id(variationId);
      if (!variation) {
        return res.status(404).json({
          success: false,
          message: 'Variation non trouvée.'
        });
      }

      const option = variation.options.id(optionId);
      if (!option) {
        return res.status(404).json({
          success: false,
          message: 'Option non trouvée.'
        });
      }

      previousStock = option.stock || 0;
      option.stock = previousStock + quantity;
      newStock = option.stock;
    } else {
      previousStock = product.stock || 0;
      product.stock = previousStock + quantity;
      newStock = product.stock;
    }

    await product.save();

    // Create stock movement with cost
    await StockMovement.createMovement({
      productId,
      shopId,
      variationId: variationId || null,
      optionId: optionId || null,
      type: 'in',
      quantity,
      previousStock,
      newStock,
      reason: reason || 'Ajout de stock',
      reference: { type: 'manual' },
      createdBy: req.user._id,
      note,
      unitCost: unitCost || null,
      totalCost: unitCost ? unitCost * quantity : null,
      valuationMethod
    });

    res.json({
      success: true,
      message: 'Stock ajouté avec succès.',
      data: {
        previousStock,
        newStock,
        quantity,
        unitCost,
        totalCost: unitCost ? unitCost * quantity : null
      }
    });
  } catch (error) {
    console.error('Add stock with cost error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout du stock.'
    });
  }
};

module.exports = {
  getProductsWithStock,
  getProductMovements,
  makeStockAdjustment,
  getLowStockProducts,
  getAllMovements,
  bulkUpdateStock,
  updateStockSettings,
  getStockSettings,
  calculateFIFOCost,
  calculateCMUPCost,
  getStockValuation,
  addStockWithCost
};
