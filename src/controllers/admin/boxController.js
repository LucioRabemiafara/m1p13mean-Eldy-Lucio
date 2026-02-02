// controllers/boxController.js
const Box = require('../../models/Box');

// CREATE
exports.createBox = async (req, res, next) => {
  try {
    const boxData = {
      ...req.body,
      dateCreation: new Date()
    };

    // Si statut non_utilisable, ajouter à l'historique
    if (boxData.statut === 'non_utilisable' && boxData.motifNonUtilisable) {
      boxData.historiqueStatut = [{
        statut: 'non_utilisable',
        motif: boxData.motifNonUtilisable,
        dateChangement: new Date(),
        modifiePar: req.user.userId
      }];
    }

    // Initialiser l'historique de loyer si montant fourni
    if (boxData.loyer?.montant) {
      boxData.historiqueLoyer = [{
        montant: boxData.loyer.montant,
        dateModification: new Date(),
        modifiePar: req.user.userId
      }];
    }

    const box = await Box.create(boxData);
    
    await box.populate('boutique', 'nom gerant');
    await box.populate('historiqueStatut.modifiePar', 'nom email');
    await box.populate('historiqueLoyer.modifiePar', 'nom email');

    res.status(201).json({
      success: true,
      message: 'Box créé avec succès',
      data: box
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Ce nom de box existe déjà' });
    }
    next(error);
  }
};

// READ ALL avec filtres avancés
exports.getAllBoxes = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      statut, 
      boutique, 
      etage,
      minLoyer, 
      maxLoyer,
      disponible, // true = sans boutique assignée
      search 
    } = req.query;

    const filter = {};

    if (statut) filter.statut = statut;
    if (etage !== undefined) filter.etage = Number(etage);
    if (boutique) filter.boutique = boutique;
    if (disponible === 'true') filter.boutique = null;
    if (disponible === 'false') filter.boutique = { $ne: null };
    
    if (search) {
      filter.nom = new RegExp(search, 'i');
    }

    if (minLoyer !== undefined || maxLoyer !== undefined) {
      filter['loyer.montant'] = {};
      if (minLoyer) filter['loyer.montant'].$gte = Number(minLoyer);
      if (maxLoyer) filter['loyer.montant'].$lte = Number(maxLoyer);
    }

    const boxes = await Box.find(filter)
      .populate('boutique', 'nom gerant actif')
      .populate('historiqueStatut.modifiePar', 'nom role')
      .populate('historiqueLoyer.modifiePar', 'nom role')
      .sort({ dateCreation: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Box.countDocuments(filter);

    res.json({
      success: true,
      count: boxes.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: boxes
    });
  } catch (error) {
    next(error);
  }
};

// READ ONE
exports.getBoxById = async (req, res, next) => {
  try {
    const box = await Box.findById(req.params.id)
      .populate('boutique', 'nom description gerant contact')
      .populate('historiqueStatut.modifiePar', 'nom email role')
      .populate('historiqueLoyer.modifiePar', 'nom email role');

    if (!box) {
      return res.status(404).json({ error: 'Box non trouvé' });
    }

    res.json({
      success: true,
      data: box
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE avec gestion automatique des historiques
exports.updateBox = async (req, res, next) => {
  try {
    const box = await Box.findById(req.params.id);
    
    if (!box) {
      return res.status(404).json({ error: 'Box non trouvé' });
    }

    const updates = { ...req.body };
    const userId = req.user.userId;

    // Gestion du changement de loyer -> Ajout historique
    if (updates.loyer?.montant && updates.loyer.montant !== box.loyer.montant) {
      updates.$push = {
        historiqueLoyer: {
          montant: updates.loyer.montant,
          dateModification: new Date(),
          modifiePar: userId
        }
      };
    }

    // Gestion du changement de statut -> Ajout historique
    if (updates.statut && updates.statut !== box.statut) {
      const motif = updates.motifNonUtilisable || updates.motif;
      
      if (updates.statut === 'non_utilisable' && !motif) {
        return res.status(400).json({ 
          error: "Motif requis pour passer le statut à 'non_utilisable'" 
        });
      }

      if (!updates.$push) updates.$push = {};
      updates.$push.historiqueStatut = {
        statut: updates.statut,
        motif: motif || (updates.statut === 'utilisable' ? 'Remis en service' : 'Non spécifié'),
        dateChangement: new Date(),
        modifiePar: userId
      };

      // Mettre à jour le motifNonUtilisable si fourni
      if (updates.statut === 'non_utilisable' && motif) {
        updates.motifNonUtilisable = motif;
      }
    }

    // Mise à jour
    const updatedBox = await Box.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    )
    .populate('boutique', 'nom')
    .populate('historiqueStatut.modifiePar', 'nom')
    .populate('historiqueLoyer.modifiePar', 'nom');

    res.json({
      success: true,
      message: 'Box mis à jour avec succès',
      data: updatedBox
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Ce nom de box existe déjà' });
    }
    next(error);
  }
};

// DELETE (Soft delete - désactivation)
exports.deleteBox = async (req, res, next) => {
  try {
    // Vérifier si le box a une boutique assignée
    const box = await Box.findById(req.params.id);
    
    if (!box) {
      return res.status(404).json({ error: 'Box non trouvé' });
    }

    if (box.boutique) {
      return res.status(400).json({ 
        error: 'Impossible de supprimer un box assigné à une boutique. Dissociez-le d\'abord.' 
      });
    }

    // Soft delete : marquer comme non_utilisable
    const updatedBox = await Box.findByIdAndUpdate(
      req.params.id,
      {
        statut: 'non_utilisable',
        $push: {
          historiqueStatut: {
            statut: 'non_utilisable',
            motif: 'Suppression demandée par admin',
            dateChangement: new Date(),
            modifiePar: req.user.userId
          }
        }
      },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Box désactivé (soft delete)',
      data: updatedBox
    });
  } catch (error) {
    next(error);
  }
};

// Hard Delete (Suppression définitive - Admin uniquement)
exports.hardDeleteBox = async (req, res, next) => {
  try {
    const box = await Box.findById(req.params.id);
    
    if (!box) {
      return res.status(404).json({ error: 'Box non trouvé' });
    }

    if (box.boutique) {
      return res.status(400).json({ 
        error: 'Dissociez le box de la boutique avant suppression définitive' 
      });
    }

    await Box.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Box supprimé définitivement'
    });
  } catch (error) {
    next(error);
  }
};

// Méthode spéciale : Assigner/Désassigner une boutique
exports.assignBoutique = async (req, res, next) => {
  try {
    const { boutiqueId } = req.body;
    const box = await Box.findById(req.params.id);

    if (!box) {
      return res.status(404).json({ error: 'Box non trouvé' });
    }

    if (boutiqueId) {
      // Assigner
      if (box.statut === 'non_utilisable') {
        return res.status(400).json({ 
          error: 'Impossible d\'assigner un box non utilisable' 
        });
      }
      box.boutique = boutiqueId;
    } else {
      // Désassigner
      box.boutique = null;
    }

    await box.save();
    await box.populate('boutique', 'nom');

    res.json({
      success: true,
      message: boutiqueId ? 'Boutique assignée' : 'Boutique retirée',
      data: box
    });
  } catch (error) {
    next(error);
  }
};