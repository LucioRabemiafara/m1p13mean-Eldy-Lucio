const mongoose = require('mongoose');

const boutiqueSchema = new mongoose.Schema({
  nom: {
    type: String,
    required: [true, 'Le nom de la boutique est requis'],
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  logo: {
    type: String
  },
  categorie: {
    type: String,
    trim: true
  },
  gerant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Le gérant est requis']
  },
  boxes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Box'
  }],
  contact: {
    telephone: { type: String, trim: true },
    email: { type: String, trim: true },
    siteWeb: { type: String, trim: true }
  },
  horaires: {
    lundi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    mardi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    mercredi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    jeudi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    vendredi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    samedi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    dimanche: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: true } }
  },
  methodesGestionStock: {
    type: String,
    enum: ['FIFO', 'CMUP'],
    default: 'FIFO'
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

boutiqueSchema.index({ nom: 1 });
boutiqueSchema.index({ gerant: 1 });
boutiqueSchema.index({ categorie: 1 });

module.exports = mongoose.model('Boutique', boutiqueSchema);
