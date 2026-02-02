
const Boutique = require('../models/Boutique');

// Vérifie rôle boutique ET récupère sa boutique
const requireBoutiqueOwner = async (req, res, next) => {
  try {
    if (req.user?.role !== 'boutique') {
      return res.status(403).json({ 
        error: 'Accès réservé aux gérants de boutique' 
      });
    }

    // Trouve la boutique gérée par cet utilisateur
    const boutique = await Boutique.findOne({ 
      gerant: req.user.userId,
      actif: true 
    });

    if (!boutique) {
      return res.status(403).json({ 
        error: 'Aucune boutique active associée à ce compte' 
      });
    }

    req.boutique = boutique; // Attache la boutique à la requête
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { requireBoutiqueOwner };
