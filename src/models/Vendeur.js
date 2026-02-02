const mongoose = require('mongoose');

const vendeurSchema = new mongoose.Schema({
  boutique: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boutique',
    required: [true, 'La boutique est requise']
  },
  matricule: {
    type: String,
    unique: true,
    trim: true
  },
  poste: {
    type: String,
    trim: true,
    default: 'Vendeur'
  },
  dateEmbauche: {
    type: Date,
    default: Date.now 
  },
  salaire: {
    montant: { type: Number },
    devise: { type: String, default: 'MGA' }
  },
  commission: {
    type: Number,
    default: 0,
    min: [0, 'La commission ne peut pas être négative'],
    max: [100, 'La commission ne peut pas dépasser 100%']
  },
  droits: {
    gererProduits: { type: Boolean, default: false },
    gererStock: { type: Boolean, default: false },
    faireVentes: { type: Boolean, default: true },
    voirStatistiques: { type: Boolean, default: false }
  },
  statistiques: {
    totalVentes: { type: Number, default: 0 },
    chiffreAffaires: { type: Number, default: 0 },
    nombreClients: { type: Number, default: 0 }
  },
  actif: {
    type: Boolean,
    default: true
  },
  dateCreation: {
    type: Date,
    default: Date.now
  },
  photo: {
    type: String
  },
}, {
  timestamps: true
});

vendeurSchema.index({ boutique: 1 });
vendeurSchema.index({ user: 1 });
vendeurSchema.index({ matricule: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Vendeur', vendeurSchema);
