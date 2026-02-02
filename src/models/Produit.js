const mongoose = require('mongoose');

const produitSchema = new mongoose.Schema({
  nom: {
    type: String,
    required: [true, 'Le nom du produit est requis'],
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  prix: {
    type: Number,
    required: [true, 'Le prix est requis'],
    min: [0, 'Le prix ne peut pas être négatif']
  },
  prixPromo: {
    type: Number,
    min: [0, 'Le prix promo ne peut pas être négatif']
  },
  devise: {
    type: String,
    default: 'MGA'
  },
  categorie: {
    type: String,
    trim: true
  },
  sousCategorie: {
    type: String,
    trim: true
  },
  images: [{
    url: { type: String, required: true },
    principale: { type: Boolean, default: false }
  }],
  boutique: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boutique',
    required: [true, 'La boutique est requise']
  },
  reference: {
    type: String,
    trim: true
  },
  codeBarres: {
    type: String,
    trim: true
  },
  poids: {
    valeur: { type: Number },
    unite: { type: String, default: 'kg' }
  },
  stockMinimum: {
    type: Number,
    default: 5,
    min: [0, 'Le stock minimum ne peut pas être négatif']
  },
  disponibleLivraison: {
    type: Boolean,
    default: true
  },
  disponibleReservation: {
    type: Boolean,
    default: true
  },
  actif: {
    type: Boolean,
    default: true
  },
  dateCreation: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

produitSchema.index({ nom: 'text', description: 'text' });
produitSchema.index({ boutique: 1 });
produitSchema.index({ categorie: 1 });
produitSchema.index({ prix: 1 });
produitSchema.index({ reference: 1 });

module.exports = mongoose.model('Produit', produitSchema);
