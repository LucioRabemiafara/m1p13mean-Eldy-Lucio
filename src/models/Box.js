const mongoose = require('mongoose');

const historiqueStatutSchema = new mongoose.Schema({
  statut: {
    type: String,
    enum: ['utilisable', 'non_utilisable'],
    required: true
  },
  motif: {
    type: String,
    required: function() { return this.statut === 'non_utilisable'; }
  },
  dateChangement: {
    type: Date,
    default: Date.now
  },
  modifiePar: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
});

const historiqueLoyerSchema = new mongoose.Schema({
  montant: {
    type: Number,
    required: true
  },
  dateModification: {
    type: Date,
    default: Date.now
  },
  modifiePar: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
});

const boxSchema = new mongoose.Schema({
  nom: {
    type: String,
    required: [true, 'Le nom du box est requis'],
    unique: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  superficie: {
    type: Number,
    min: [0, 'La superficie ne peut pas être négative']
  },
  etage: {
    type: Number,
    default: 0
  },
  equipements: [{
    nom: { type: String, required: true },
    disponible: { type: Boolean, default: true }
  }],
  galerie: [{
    url: { type: String, required: true },
    description: { type: String },
    ordre: { type: Number, default: 0 },
    dateAjout: { type: Date, default: Date.now }
  }],
  loyer: {
    montant: {
      type: Number,
      required: [true, 'Le montant du loyer est requis'],
      min: [0, 'Le loyer ne peut pas être négatif']
    },
    devise: {
      type: String,
      default: 'MGA'
    }
  },
  historiqueLoyer: [historiqueLoyerSchema],
  statut: {
    type: String,
    enum: ['utilisable', 'non_utilisable'],
    default: 'utilisable'
  },
  motifNonUtilisable: {
    type: String
  },
  historiqueStatut: [historiqueStatutSchema],
  boutique: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boutique',
    default: null
  },
  dateCreation: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

boxSchema.index({ nom: 1 }, { unique: true });
boxSchema.index({ statut: 1 });
boxSchema.index({ boutique: 1 });

module.exports = mongoose.model('Box', boxSchema);
