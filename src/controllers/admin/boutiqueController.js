// controllers/boutiqueController.js
const Boutique = require('../models/Boutique');

// CREATE
exports.createBoutique = async (req, res, next) => {
  try {
    const boutique = new Boutique({
      ...req.body,
      dateCreation: new Date()
    });

    await boutique.save();
    
    // Populate pour la réponse
    const populatedBoutique = await Boutique.findById(boutique._id)
      .populate('gerant', 'nom email role')
      .populate('boxes', 'nom reference');

    res.status(201).json({
      success: true,
      message: 'Boutique créée avec succès',
      data: populatedBoutique
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ 
        error: 'Une boutique avec ce nom existe déjà' 
      });
    }
    next(error);
  }
};

// READ ALL (avec filtres et pagination)
exports.getAllBoutiques = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, actif, categorie, search } = req.query;
    
    // Construction du filtre
    const filter = {};
    if (actif !== undefined) filter.actif = actif === 'true';
    if (categorie) filter.categorie = new RegExp(categorie, 'i');
    if (search) {
      filter.nom = new RegExp(search, 'i');
    }

    const boutiques = await Boutique.find(filter)
      .populate('gerant', 'nom email')
      .populate('boxes', 'nom reference')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ dateCreation: -1 });

    const count = await Boutique.countDocuments(filter);

    res.json({
      success: true,
      count: boutiques.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: boutiques
    });
  } catch (error) {
    next(error);
  }
};

// READ ONE
exports.getBoutiqueById = async (req, res, next) => {
  try {
    const boutique = await Boutique.findById(req.params.id)
      .populate('gerant', 'nom email telephone')
      .populate('boxes', 'nom reference prix statut');

    if (!boutique) {
      return res.status(404).json({ error: 'Boutique non trouvée' });
    }

    res.json({
      success: true,
      data: boutique
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE
exports.updateBoutique = async (req, res, next) => {
  try {
    // Empêcher la modification de la date de création
    delete req.body.dateCreation;
    delete req.body._id;

    const boutique = await Boutique.findByIdAndUpdate(
      req.params.id,
      req.body,
      { 
        new: true, 
        runValidators: true,
        context: 'query'
      }
    ).populate('gerant', 'nom email')
     .populate('boxes', 'nom reference');

    if (!boutique) {
      return res.status(404).json({ error: 'Boutique non trouvée' });
    }

    res.json({
      success: true,
      message: 'Boutique mise à jour avec succès',
      data: boutique
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Ce nom de boutique est déjà utilisé' });
    }
    next(error);
  }
};

// DELETE (Soft delete - désactivation)
exports.deleteBoutique = async (req, res, next) => {
  try {
    // Option 1: Soft delete (recommandé)
    const boutique = await Boutique.findByIdAndUpdate(
      req.params.id,
      { actif: false },
      { new: true }
    );

    if (!boutique) {
      return res.status(404).json({ error: 'Boutique non trouvée' });
    }

    res.json({
      success: true,
      message: 'Boutique désactivée avec succès',
      data: boutique
    });

    // Option 2: Hard delete (décommenter si vraiment nécessaire)
    // await Boutique.findByIdAndDelete(req.params.id);
    // res.json({ success: true, message: 'Boutique supprimée définitivement' });

  } catch (error) {
    next(error);
  }
};

// Hard delete (Admin uniquement - à utiliser avec précaution)
exports.hardDeleteBoutique = async (req, res, next) => {
  try {
    const boutique = await Boutique.findByIdAndDelete(req.params.id);
    
    if (!boutique) {
      return res.status(404).json({ error: 'Boutique non trouvée' });
    }

    res.json({
      success: true,
      message: 'Boutique supprimée définitivement'
    });
  } catch (error) {
    next(error);
  }
};