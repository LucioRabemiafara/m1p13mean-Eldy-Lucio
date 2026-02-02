const mongoose = require('mongoose');

const ligneCommandeSchema = new mongoose.Schema({
  produit: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Produit',
    required: true
  },
  boutique: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boutique',
    required: true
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
  vendeur: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendeur'
  }
});

const commandeSchema = new mongoose.Schema({
  numeroCommande: {
    type: String,
    unique: true,
    required: true
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Le client est requis']
  },
  lignes: [ligneCommandeSchema],
  sousTotal: {
    type: Number,
    required: true,
    min: [0, 'Le sous-total ne peut pas être négatif']
  },
  fraisLivraison: {
    type: Number,
    default: 0,
    min: [0, 'Les frais de livraison ne peuvent pas être négatifs']
  },
  remise: {
    type: Number,
    default: 0,
    min: [0, 'La remise ne peut pas être négative']
  },
  total: {
    type: Number,
    required: true,
    min: [0, 'Le total ne peut pas être négatif']
  },
  devise: {
    type: String,
    default: 'MGA'
  },
  adresseLivraison: {
    nom: { type: String, required: true },
    telephone: { type: String, required: true },
    rue: { type: String, required: true },
    ville: { type: String, required: true },
    codePostal: { type: String },
    pays: { type: String, default: 'Madagascar' },
    instructions: { type: String }
  },
  statut: {
    type: String,
    enum: ['en_attente', 'confirmee', 'en_preparation', 'expediee', 'en_livraison', 'livree', 'annulee', 'retournee'],
    default: 'en_attente'
  },
  historiqueStatut: [{
    statut: { type: String, required: true },
    date: { type: Date, default: Date.now },
    commentaire: { type: String }
  }],
  paiement: {
    methode: {
      type: String,
      enum: ['especes', 'carte', 'mobile_money', 'virement'],
      required: true
    },
    statut: {
      type: String,
      enum: ['en_attente', 'paye', 'rembourse', 'echoue'],
      default: 'en_attente'
    },
    reference: { type: String },
    datePaiement: { type: Date }
  },
  dateLivraisonEstimee: {
    type: Date
  },
  dateLivraisonEffective: {
    type: Date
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

commandeSchema.pre('save', async function(next) {
  if (!this.numeroCommande) {
    const count = await mongoose.model('Commande').countDocuments();
    this.numeroCommande = `CMD-${Date.now()}-${(count + 1).toString().padStart(6, '0')}`;
  }
  next();
});

commandeSchema.index({ numeroCommande: 1 }, { unique: true });
commandeSchema.index({ client: 1 });
commandeSchema.index({ statut: 1 });
commandeSchema.index({ 'paiement.statut': 1 });
commandeSchema.index({ dateCreation: -1 });

module.exports = mongoose.model('Commande', commandeSchema);
