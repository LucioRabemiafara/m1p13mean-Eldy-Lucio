const mongoose = require('mongoose');

const banniereSchema = new mongoose.Schema({
  titre: {
    type: String,
    trim: true
  },
  sousTitre: {
    type: String,
    trim: true
  },
  image: {
    type: String,
    required: true
  },
  lien: {
    type: String
  },
  ordre: {
    type: Number,
    default: 0
  },
  actif: {
    type: Boolean,
    default: true
  },
  dateDebut: {
    type: Date
  },
  dateFin: {
    type: Date
  }
});

const promotionSchema = new mongoose.Schema({
  titre: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  image: {
    type: String
  },
  boutique: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boutique'
  },
  reduction: {
    type: Number
  },
  dateDebut: {
    type: Date,
    required: true
  },
  dateFin: {
    type: Date,
    required: true
  },
  actif: {
    type: Boolean,
    default: true
  }
});

const evenementSchema = new mongoose.Schema({
  titre: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  image: {
    type: String
  },
  date: {
    type: Date,
    required: true
  },
  lieu: {
    type: String
  },
  actif: {
    type: Boolean,
    default: true
  }
});

const landingPageSchema = new mongoose.Schema({
  nomCentreCommercial: {
    type: String,
    required: [true, 'Le nom du centre commercial est requis'],
    trim: true
  },
  slogan: {
    type: String,
    trim: true
  },
  logo: {
    type: String
  },
  description: {
    type: String,
    trim: true
  },
  bannieres: [banniereSchema],
  boutiquesEnAvant: [{
    boutique: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Boutique'
    },
    ordre: {
      type: Number,
      default: 0
    }
  }],
  promotions: [promotionSchema],
  evenements: [evenementSchema],
  horaires: {
    lundi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    mardi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    mercredi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    jeudi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    vendredi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    samedi: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: false } },
    dimanche: { ouverture: String, fermeture: String, ferme: { type: Boolean, default: true } }
  },
  contact: {
    adresse: {
      rue: { type: String, trim: true },
      ville: { type: String, trim: true },
      codePostal: { type: String, trim: true },
      pays: { type: String, trim: true, default: 'Madagascar' }
    },
    telephone: { type: String, trim: true },
    email: { type: String, trim: true },
    fax: { type: String, trim: true }
  },
  reseauxSociaux: {
    facebook: { type: String },
    instagram: { type: String },
    twitter: { type: String },
    linkedin: { type: String },
    youtube: { type: String }
  },
  localisation: {
    latitude: { type: Number },
    longitude: { type: Number },
    googleMapsUrl: { type: String }
  },
  seo: {
    metaTitre: { type: String },
    metaDescription: { type: String },
    motsCles: [{ type: String }]
  },
  actif: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('LandingPage', landingPageSchema);
