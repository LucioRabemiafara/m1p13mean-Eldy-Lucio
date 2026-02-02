const mongoose = require('mongoose');

const mouvementStockSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['entree', 'sortie', 'ajustement'],
    required: true
  },
  quantite: {
    type: Number,
    required: true
  },
  prixUnitaire: {
    type: Number,
    required: true,
    min: [0, 'Le prix unitaire ne peut pas être négatif']
  },
  motif: {
    type: String,
    trim: true
  },
  reference: {
    type: String,
    trim: true
  },
  dateOperation: {
    type: Date,
    default: Date.now
  },
  effectuePar: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
});

const lotStockSchema = new mongoose.Schema({
  quantite: {
    type: Number,
    required: true,
    min: [0, 'La quantité ne peut pas être négative']
  },
  prixUnitaire: {
    type: Number,
    required: true,
    min: [0, 'Le prix unitaire ne peut pas être négatif']
  },
  dateEntree: {
    type: Date,
    default: Date.now
  },
  numeroLot: {
    type: String,
    trim: true
  },
  dateExpiration: {
    type: Date
  }
});

const stockSchema = new mongoose.Schema({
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
  quantiteTotale: {
    type: Number,
    default: 0,
    min: [0, 'La quantité totale ne peut pas être négative']
  },
  methodeGestion: {
    type: String,
    enum: ['FIFO', 'CMUP'],
    required: [true, 'La méthode de gestion est requise']
  },
  lots: [lotStockSchema],
  cmup: {
    type: Number,
    default: 0
  },
  valeurStock: {
    type: Number,
    default: 0
  },
  seuilAlerte: {
    type: Number,
    default: 5
  },
  enAlerte: {
    type: Boolean,
    default: false
  },
  historiqueMouvements: [mouvementStockSchema],
  dateCreation: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

stockSchema.methods.calculerCMUP = function() {
  if (this.lots.length === 0) {
    this.cmup = 0;
    return;
  }

  let totalValeur = 0;
  let totalQuantite = 0;

  this.lots.forEach(lot => {
    totalValeur += lot.quantite * lot.prixUnitaire;
    totalQuantite += lot.quantite;
  });

  this.cmup = totalQuantite > 0 ? totalValeur / totalQuantite : 0;
  this.valeurStock = totalValeur;
};

stockSchema.methods.ajouterStock = function(quantite, prixUnitaire, options = {}) {
  const lot = {
    quantite,
    prixUnitaire,
    numeroLot: options.numeroLot,
    dateExpiration: options.dateExpiration,
    dateEntree: new Date()
  };

  this.lots.push(lot);
  this.quantiteTotale += quantite;

  if (this.methodeGestion === 'CMUP') {
    this.calculerCMUP();
  }

  this.enAlerte = this.quantiteTotale <= this.seuilAlerte;

  this.historiqueMouvements.push({
    type: 'entree',
    quantite,
    prixUnitaire,
    motif: options.motif,
    reference: options.reference,
    effectuePar: options.effectuePar
  });
};

stockSchema.methods.retirerStock = function(quantite, options = {}) {
  if (quantite > this.quantiteTotale) {
    throw new Error('Quantité insuffisante en stock');
  }

  let quantiteRestante = quantite;
  let coutTotal = 0;

  if (this.methodeGestion === 'FIFO') {
    while (quantiteRestante > 0 && this.lots.length > 0) {
      const lot = this.lots[0];
      if (lot.quantite <= quantiteRestante) {
        coutTotal += lot.quantite * lot.prixUnitaire;
        quantiteRestante -= lot.quantite;
        this.lots.shift();
      } else {
        coutTotal += quantiteRestante * lot.prixUnitaire;
        lot.quantite -= quantiteRestante;
        quantiteRestante = 0;
      }
    }
  } 
  else if (this.methodeGestion === 'CMUP') {
    coutTotal = quantite * this.cmup;
    let quantiteTemp = quantite;
    for (let i = 0; i < this.lots.length && quantiteTemp > 0; i++) {
      if (this.lots[i].quantite <= quantiteTemp) {
        quantiteTemp -= this.lots[i].quantite;
        this.lots[i].quantite = 0;
      } else {
        this.lots[i].quantite -= quantiteTemp;
        quantiteTemp = 0;
      }
    }
    this.lots = this.lots.filter(lot => lot.quantite > 0);
  }

  this.quantiteTotale -= quantite;
  this.enAlerte = this.quantiteTotale <= this.seuilAlerte;

  if (this.methodeGestion === 'CMUP') {
    this.calculerCMUP();
  }

  this.historiqueMouvements.push({
    type: 'sortie',
    quantite,
    prixUnitaire: coutTotal / quantite,
    motif: options.motif,
    reference: options.reference,
    effectuePar: options.effectuePar
  });

  return coutTotal;
};

stockSchema.index({ produit: 1, boutique: 1 }, { unique: true });
stockSchema.index({ boutique: 1 });
stockSchema.index({ enAlerte: 1 });

module.exports = mongoose.model('Stock', stockSchema);
