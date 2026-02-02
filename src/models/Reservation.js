const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  numeroReservation: {
    type: String,
    unique: true,
    required: true
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Le client est requis']
  },
  produit: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Produit',
    required: [true, 'Le produit est requis']
  },
  boutique: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boutique',
    required: [true, 'La boutique est requise']
  },
  quantite: {
    type: Number,
    required: true,
    min: [1, 'La quantité doit être au moins 1']
  },
  prixUnitaire: {
    type: Number,
    required: true
  },
  prixTotal: {
    type: Number,
    required: true
  },
  devise: {
    type: String,
    default: 'MGA'
  },
  typePaiement: {
    type: String,
    enum: ['paiement_anticipe', 'paiement_recuperation'],
    required: [true, 'Le type de paiement est requis']
  },
  paiement: {
    statut: {
      type: String,
      enum: ['en_attente', 'acompte_paye', 'paye', 'rembourse'],
      default: 'en_attente'
    },
    methode: {
      type: String,
      enum: ['especes', 'carte', 'mobile_money', 'virement']
    },
    montantPaye: {
      type: Number,
      default: 0
    },
    montantRestant: {
      type: Number
    },
    reference: { type: String },
    datePaiement: { type: Date }
  },
  statut: {
    type: String,
    enum: ['en_attente', 'confirmee', 'prete', 'recuperee', 'annulee', 'expiree'],
    default: 'en_attente'
  },
  historiqueStatut: [{
    statut: { type: String, required: true },
    date: { type: Date, default: Date.now },
    commentaire: { type: String }
  }],
  dateReservation: {
    type: Date,
    default: Date.now
  },
  dateRecuperationPrevue: {
    type: Date,
    required: [true, 'La date de récupération prévue est requise']
  },
  dateRecuperationEffective: {
    type: Date
  },
  dateExpiration: {
    type: Date
  },
  vendeur: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendeur'
  },
  notes: {
    type: String
  }
}, {
  timestamps: true
});

reservationSchema.pre('save', async function(next) {
  if (!this.numeroReservation) {
    const count = await mongoose.model('Reservation').countDocuments();
    this.numeroReservation = `RES-${Date.now()}-${(count + 1).toString().padStart(6, '0')}`;
  }

  this.paiement.montantRestant = this.prixTotal - (this.paiement.montantPaye || 0);

  next();
});

reservationSchema.index({ numeroReservation: 1 }, { unique: true });
reservationSchema.index({ client: 1 });
reservationSchema.index({ boutique: 1 });
reservationSchema.index({ statut: 1 });
reservationSchema.index({ dateRecuperationPrevue: 1 });

module.exports = mongoose.model('Reservation', reservationSchema);
