const Shop = require('../models/Shop');
const mongoose = require('mongoose');

/**
 * @desc Get delivery settings
 * @route GET /api/shop/delivery/settings
 * @access Shop Owner
 */
const getDeliverySettings = async (req, res) => {
  try {
    const shopId = req.user.shopId;

    const shop = await Shop.findById(shopId)
      .select('deliverySettings deliveryZones');

    res.json({
      success: true,
      data: {
        settings: shop?.deliverySettings || {
          offersDelivery: false,
          offersPickup: true,
          freeDeliveryThreshold: null,
          defaultDeliveryFee: 0,
          maxDeliveryDistance: null
        },
        zones: shop?.deliveryZones || []
      }
    });
  } catch (error) {
    console.error('Get delivery settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paramètres de livraison.'
    });
  }
};

/**
 * @desc Update delivery settings
 * @route PUT /api/shop/delivery/settings
 * @access Shop Owner
 */
const updateDeliverySettings = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const {
      offersDelivery,
      offersPickup,
      freeDeliveryThreshold,
      defaultDeliveryFee,
      maxDeliveryDistance
    } = req.body;

    const updateData = {};

    if (offersDelivery !== undefined) {
      updateData['deliverySettings.offersDelivery'] = offersDelivery;
    }
    if (offersPickup !== undefined) {
      updateData['deliverySettings.offersPickup'] = offersPickup;
    }
    if (freeDeliveryThreshold !== undefined) {
      updateData['deliverySettings.freeDeliveryThreshold'] = freeDeliveryThreshold;
    }
    if (defaultDeliveryFee !== undefined) {
      updateData['deliverySettings.defaultDeliveryFee'] = defaultDeliveryFee;
    }
    if (maxDeliveryDistance !== undefined) {
      updateData['deliverySettings.maxDeliveryDistance'] = maxDeliveryDistance;
    }

    const shop = await Shop.findByIdAndUpdate(
      shopId,
      updateData,
      { new: true }
    ).select('deliverySettings');

    res.json({
      success: true,
      message: 'Paramètres de livraison mis à jour.',
      data: { settings: shop.deliverySettings }
    });
  } catch (error) {
    console.error('Update delivery settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour des paramètres.'
    });
  }
};

/**
 * @desc Get delivery zones
 * @route GET /api/shop/delivery/zones
 * @access Shop Owner
 */
const getDeliveryZones = async (req, res) => {
  try {
    const shopId = req.user.shopId;

    const shop = await Shop.findById(shopId).select('deliveryZones');

    res.json({
      success: true,
      data: { zones: shop?.deliveryZones || [] }
    });
  } catch (error) {
    console.error('Get delivery zones error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des zones.'
    });
  }
};

/**
 * @desc Create delivery zone
 * @route POST /api/shop/delivery/zones
 * @access Shop Owner
 */
const createDeliveryZone = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const {
      name,
      type,
      postalCodes,
      cities,
      centerCoordinates,
      radiusKm,
      deliveryFee,
      minOrderAmount,
      estimatedTime,
      isActive
    } = req.body;

    // Validate required fields
    if (!name || !type) {
      return res.status(400).json({
        success: false,
        message: 'Le nom et le type de zone sont requis.'
      });
    }

    // Validate type-specific fields
    if (type === 'postal_codes' && (!postalCodes || postalCodes.length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'Au moins un code postal est requis.'
      });
    }

    if (type === 'cities' && (!cities || cities.length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'Au moins une ville est requise.'
      });
    }

    if (type === 'radius' && (!centerCoordinates || !radiusKm)) {
      return res.status(400).json({
        success: false,
        message: 'Les coordonnées du centre et le rayon sont requis.'
      });
    }

    const newZone = {
      _id: new mongoose.Types.ObjectId(),
      name,
      type,
      postalCodes: type === 'postal_codes' ? postalCodes : [],
      cities: type === 'cities' ? cities : [],
      centerCoordinates: type === 'radius' ? centerCoordinates : undefined,
      radiusKm: type === 'radius' ? radiusKm : undefined,
      deliveryFee: deliveryFee || 0,
      minOrderAmount: minOrderAmount || 0,
      estimatedTime: estimatedTime || '',
      isActive: isActive !== undefined ? isActive : true
    };

    const shop = await Shop.findByIdAndUpdate(
      shopId,
      { $push: { deliveryZones: newZone } },
      { new: true }
    ).select('deliveryZones');

    const createdZone = shop.deliveryZones.find(z => z._id.toString() === newZone._id.toString());

    res.status(201).json({
      success: true,
      message: 'Zone de livraison créée.',
      data: { zone: createdZone }
    });
  } catch (error) {
    console.error('Create delivery zone error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la zone.'
    });
  }
};

/**
 * @desc Update delivery zone
 * @route PUT /api/shop/delivery/zones/:id
 * @access Shop Owner
 */
const updateDeliveryZone = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const zoneId = req.params.id;
    const updateFields = req.body;

    // Find shop and zone
    const shop = await Shop.findById(shopId);
    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Boutique non trouvée.'
      });
    }

    const zoneIndex = shop.deliveryZones.findIndex(z => z._id.toString() === zoneId);
    if (zoneIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Zone de livraison non trouvée.'
      });
    }

    // Update zone fields
    const allowedFields = [
      'name', 'type', 'postalCodes', 'cities', 'centerCoordinates',
      'radiusKm', 'deliveryFee', 'minOrderAmount', 'estimatedTime', 'isActive'
    ];

    allowedFields.forEach(field => {
      if (updateFields[field] !== undefined) {
        shop.deliveryZones[zoneIndex][field] = updateFields[field];
      }
    });

    await shop.save();

    res.json({
      success: true,
      message: 'Zone de livraison mise à jour.',
      data: { zone: shop.deliveryZones[zoneIndex] }
    });
  } catch (error) {
    console.error('Update delivery zone error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la zone.'
    });
  }
};

/**
 * @desc Delete delivery zone
 * @route DELETE /api/shop/delivery/zones/:id
 * @access Shop Owner
 */
const deleteDeliveryZone = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const zoneId = req.params.id;

    const shop = await Shop.findByIdAndUpdate(
      shopId,
      { $pull: { deliveryZones: { _id: zoneId } } },
      { new: true }
    ).select('deliveryZones');

    res.json({
      success: true,
      message: 'Zone de livraison supprimée.',
      data: { zones: shop.deliveryZones }
    });
  } catch (error) {
    console.error('Delete delivery zone error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la zone.'
    });
  }
};

/**
 * @desc Calculate delivery fee for an address (public)
 * @route POST /api/delivery/calculate
 * @access Public
 */
const calculateDeliveryFee = async (req, res) => {
  try {
    const { shopIds, postalCode, city, coordinates } = req.body;

    if (!shopIds || !Array.isArray(shopIds) || shopIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Au moins une boutique est requise.'
      });
    }

    if (!postalCode && !city && !coordinates) {
      return res.status(400).json({
        success: false,
        message: 'Une adresse (code postal, ville ou coordonnées) est requise.'
      });
    }

    const results = [];

    for (const shopId of shopIds) {
      try {
        const shop = await Shop.findById(shopId)
          .select('name deliverySettings deliveryZones');

        if (!shop) {
          results.push({
            shopId,
            available: false,
            reason: 'Boutique non trouvée'
          });
          continue;
        }

        // Check if shop offers delivery
        if (!shop.deliverySettings?.offersDelivery) {
          results.push({
            shopId,
            shopName: shop.name,
            available: false,
            reason: 'Cette boutique ne propose pas la livraison',
            offersPickup: shop.deliverySettings?.offersPickup || true
          });
          continue;
        }

        // Find matching zone
        let matchedZone = null;

        for (const zone of shop.deliveryZones) {
          if (!zone.isActive) continue;

          let matches = false;

          switch (zone.type) {
            case 'postal_codes':
              if (postalCode && zone.postalCodes.includes(postalCode)) {
                matches = true;
              }
              break;

            case 'cities':
              if (city && zone.cities.some(c =>
                c.toLowerCase() === city.toLowerCase()
              )) {
                matches = true;
              }
              break;

            case 'radius':
              if (coordinates && zone.centerCoordinates) {
                const distance = calculateDistance(
                  zone.centerCoordinates.lat,
                  zone.centerCoordinates.lng,
                  coordinates.lat,
                  coordinates.lng
                );
                if (distance <= zone.radiusKm) {
                  matches = true;
                }
              }
              break;
          }

          if (matches) {
            matchedZone = zone;
            break;
          }
        }

        if (matchedZone) {
          results.push({
            shopId,
            shopName: shop.name,
            available: true,
            zone: {
              name: matchedZone.name,
              deliveryFee: matchedZone.deliveryFee,
              minOrderAmount: matchedZone.minOrderAmount,
              estimatedTime: matchedZone.estimatedTime
            },
            freeDeliveryThreshold: shop.deliverySettings?.freeDeliveryThreshold
          });
        } else {
          // Use default fee if no zone matches but delivery is offered
          if (shop.deliverySettings?.defaultDeliveryFee !== undefined) {
            results.push({
              shopId,
              shopName: shop.name,
              available: true,
              zone: null,
              deliveryFee: shop.deliverySettings.defaultDeliveryFee,
              freeDeliveryThreshold: shop.deliverySettings?.freeDeliveryThreshold
            });
          } else {
            results.push({
              shopId,
              shopName: shop.name,
              available: false,
              reason: 'Adresse hors zone de livraison',
              offersPickup: shop.deliverySettings?.offersPickup || true
            });
          }
        }
      } catch (err) {
        results.push({
          shopId,
          available: false,
          reason: 'Erreur lors du calcul'
        });
      }
    }

    res.json({
      success: true,
      data: { deliveryInfo: results }
    });
  } catch (error) {
    console.error('Calculate delivery fee error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du calcul des frais de livraison.'
    });
  }
};

/**
 * @desc Get shop delivery zones (public)
 * @route GET /api/delivery/shops/:shopId/zones
 * @access Public
 */
const getShopDeliveryZones = async (req, res) => {
  try {
    const { shopId } = req.params;

    const shop = await Shop.findById(shopId)
      .select('name deliverySettings deliveryZones');

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Boutique non trouvée.'
      });
    }

    // Filter active zones for public
    const activeZones = shop.deliveryZones.filter(z => z.isActive);

    res.json({
      success: true,
      data: {
        shopName: shop.name,
        settings: {
          offersDelivery: shop.deliverySettings?.offersDelivery || false,
          offersPickup: shop.deliverySettings?.offersPickup || true,
          freeDeliveryThreshold: shop.deliverySettings?.freeDeliveryThreshold,
          defaultDeliveryFee: shop.deliverySettings?.defaultDeliveryFee
        },
        zones: activeZones.map(zone => ({
          name: zone.name,
          type: zone.type,
          deliveryFee: zone.deliveryFee,
          minOrderAmount: zone.minOrderAmount,
          estimatedTime: zone.estimatedTime,
          // Don't expose detailed postal codes/cities for privacy
          coverage: zone.type === 'postal_codes'
            ? `${zone.postalCodes.length} codes postaux`
            : zone.type === 'cities'
              ? `${zone.cities.length} villes`
              : `Rayon de ${zone.radiusKm} km`
        }))
      }
    });
  } catch (error) {
    console.error('Get shop delivery zones error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des zones.'
    });
  }
};

/**
 * Helper function to calculate distance between two points
 * using Haversine formula
 */
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Radius of Earth in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

module.exports = {
  getDeliverySettings,
  updateDeliverySettings,
  getDeliveryZones,
  createDeliveryZone,
  updateDeliveryZone,
  deleteDeliveryZone,
  calculateDeliveryFee,
  getShopDeliveryZones
};
