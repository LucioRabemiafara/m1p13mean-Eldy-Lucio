const mongoose = require('mongoose');

const mouvementSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['vente', 'reservation', 'remboursement', 'annulation'],
    required: [true, 'Le type de mouvement est requis']
  },
  boutique: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boutique',
    required: [true, 'La boutique est requise']
  },
  vendeur: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendeur'
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  commande: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Commande'
  },
  reservation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Reservation'
  },
  produits: [{
    produit: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Produit'
    },
    nom: { type: String },
    quantite: { type: Number },
    prixUnitaire: { type: Number },
    prixTotal: { type: Number }
  }],
  montantTotal: {
    type: Number,
    required: true
  },
  devise: {
    type: String,
    default: 'MGA'
  },
  methodePaiement: {
    type: String,
    enum: ['especes', 'carte', 'mobile_money', 'virement']
  },
  reference: {
    type: String
  },
  notes: {
    type: String
  },
  dateMouvement: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

mouvementSchema.index({ boutique: 1 });
mouvementSchema.index({ vendeur: 1 });
mouvementSchema.index({ type: 1 });
mouvementSchema.index({ dateMouvement: -1 });
mouvementSchema.index({ boutique: 1, dateMouvement: -1 });

module.exports = mongoose.model('Mouvement', mouvementSchema);
