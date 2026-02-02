const mongoose = require('mongoose');

const paiementLoyerSchema = new mongoose.Schema({
  box: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Box',
    required: [true, 'Le box est requis']
  },
  boutique: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boutique',
    required: [true, 'La boutique est requise']
  },
  mois: {
    type: Number,
    required: [true, 'Le mois est requis'],
    min: 1,
    max: 12
  },
  annee: {
    type: Number,
    required: [true, 'L\'année est requise']
  },
  montantDu: {
    type: Number,
    required: [true, 'Le montant dû est requis']
  },
  montantPaye: {
    type: Number,
    default: 0
  },
  devise: {
    type: String,
    default: 'MGA'
  },
  statut: {
    type: String,
    enum: ['en_attente', 'partiel', 'paye', 'en_retard'],
    default: 'en_attente'
  },
  dateLimite: {
    type: Date,
    required: [true, 'La date limite est requise']
  },
  paiements: [{
    montant: { type: Number, required: true },
    methode: {
      type: String,
      enum: ['especes', 'carte', 'mobile_money', 'virement', 'cheque']
    },
    reference: { type: String },
    datePaiement: { type: Date, default: Date.now },
    recuPar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    notes: { type: String }
  }],
  penalites: {
    montant: { type: Number, default: 0 },
    motif: { type: String }
  },
  notes: {
    type: String
  },
  dateCreation: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

paiementLoyerSchema.pre('save', function(next) {
  const totalPaye = this.paiements.reduce((sum, p) => sum + p.montant, 0);
  this.montantPaye = totalPaye;

  const totalDu = this.montantDu + (this.penalites.montant || 0);

  if (totalPaye >= totalDu) {
    this.statut = 'paye';
  } else if (totalPaye > 0) {
    this.statut = 'partiel';
  } else if (new Date() > this.dateLimite) {
    this.statut = 'en_retard';
  } else {
    this.statut = 'en_attente';
  }

  next();
});

paiementLoyerSchema.index({ box: 1, mois: 1, annee: 1 }, { unique: true });
paiementLoyerSchema.index({ boutique: 1 });
paiementLoyerSchema.index({ statut: 1 });
paiementLoyerSchema.index({ annee: 1, mois: 1 });

module.exports = mongoose.model('PaiementLoyer', paiementLoyerSchema);
