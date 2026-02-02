// controllers/produitController.js
const Produit = require('../../models/Produit');

// CREATE
exports.createProduit = async (req, res, next) => {
  try {
    // Force l'attribution à la boutique du gérant connecté
    const produitData = {
      ...req.body,
      boutique: req.boutique._id // Sécurité : ignore toute boutiqueId envoyée
    };

    // Définit la première image comme principale si aucune spécifiée
    if (produitData.images?.length > 0 && !produitData.images.some(img => img.principale)) {
      produitData.images[0].principale = true;
    }

    const produit = await Produit.create(produitData);
    
    await produit.populate('boutique', 'nom');

    res.status(201).json({
      success: true,
      message: 'Produit créé avec succès',
      data: produit
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ 
        error: 'Une référence ou code-barres identique existe déjà' 
      });
    }
    next(error);
  }
};

// READ ALL (avec recherche et filtres)
exports.getProduits = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      search, 
      categorie, 
      actif,
      minPrix, 
      maxPrix,
      stockFaible // filtre stock < stockMinimum
    } = req.query;

    // Filtre de base : uniquement les produits de cette boutique
    const filter = { boutique: req.boutique._id };

    if (actif !== undefined) filter.actif = actif === 'true';
    if (categorie) filter.categorie = new RegExp(categorie, 'i');
    
    // Recherche textuelle (nom + description)
    if (search) {
      filter.$text = { $search: search };
    }

    // Filtre prix
    if (minPrix !== undefined || maxPrix !== undefined) {
      filter.prix = {};
      if (minPrix !== undefined) filter.prix.$gte = Number(minPrix);
      if (maxPrix !== undefined) filter.prix.$lte = Number(maxPrix);
    }

    // Stock faible (alerte)
    if (stockFaible === 'true') {
      filter.$expr = { $lte: ['$stock', '$stockMinimum'] };
    }

    const produits = await Produit.find(filter)
      .sort(search ? { score: { $meta: 'textScore' } } : { dateCreation: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Produit.countDocuments(filter);

    res.json({
      success: true,
      count: produits.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: produits
    });
  } catch (error) {
    next(error);
  }
};

// READ ONE
exports.getProduitById = async (req, res, next) => {
  try {
    const produit = await Produit.findOne({
      _id: req.params.id,
      boutique: req.boutique._id // Vérifie propriété
    });

    if (!produit) {
      return res.status(404).json({ error: 'Produit non trouvé' });
    }

    res.json({
      success: true,
      data: produit
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE
exports.updateProduit = async (req, res, next) => {
  try {
    // Empêche de changer la boutique
    delete req.body.boutique;
    delete req.body._id;

    const produit = await Produit.findOneAndUpdate(
      { 
        _id: req.params.id, 
        boutique: req.boutique._id // Sécurité : uniquement ses produits
      },
      req.body,
      { new: true, runValidators: true }
    );

    if (!produit) {
      return res.status(404).json({ error: 'Produit non trouvé ou non autorisé' });
    }

    res.json({
      success: true,
      message: 'Produit mis à jour',
      data: produit
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Conflit de référence/code-barres' });
    }
    next(error);
  }
};

// DELETE (Soft delete)
exports.deleteProduit = async (req, res, next) => {
  try {
    const produit = await Produit.findOneAndUpdate(
      { 
        _id: req.params.id, 
        boutique: req.boutique._id 
      },
      { actif: false },
      { new: true }
    );

    if (!produit) {
      return res.status(404).json({ error: 'Produit non trouvé' });
    }

    res.json({
      success: true,
      message: 'Produit désactivé',
      data: produit
    });
  } catch (error) {
    next(error);
  }
};

// DELETE HARD (optionnel - suppression définitive)
exports.hardDeleteProduit = async (req, res, next) => {
  try {
    const produit = await Produit.findOneAndDelete({
      _id: req.params.id,
      boutique: req.boutique._id
    });

    if (!produit) {
      return res.status(404).json({ error: 'Produit non trouvé' });
    }

    res.json({
      success: true,
      message: 'Produit supprimé définitivement'
    });
  } catch (error) {
    next(error);
  }
};