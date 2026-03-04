const { body, param, query, validationResult } = require('express-validator');

/**
 * Process validation errors
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Erreurs de validation',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }

  next();
};

// Auth validation rules
const authValidation = {
  register: [
    body('email')
      .isEmail()
      .withMessage('Email invalide')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Le mot de passe doit contenir au moins 6 caractères'),
    body('firstName')
      .trim()
      .notEmpty()
      .withMessage('Prénom requis')
      .isLength({ max: 50 })
      .withMessage('Prénom trop long'),
    body('lastName')
      .trim()
      .notEmpty()
      .withMessage('Nom requis')
      .isLength({ max: 50 })
      .withMessage('Nom trop long'),
    validate
  ],

  login: [
    body('email')
      .isEmail()
      .withMessage('Email invalide')
      .normalizeEmail(),
    body('password')
      .notEmpty()
      .withMessage('Mot de passe requis'),
    validate
  ],

  forgotPassword: [
    body('email')
      .isEmail()
      .withMessage('Email invalide')
      .normalizeEmail(),
    validate
  ],

  resetPassword: [
    body('token')
      .notEmpty()
      .withMessage('Token requis'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Le mot de passe doit contenir au moins 6 caractères'),
    validate
  ]
};

// Product validation rules
const productValidation = {
  create: [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Nom du produit requis')
      .isLength({ max: 200 })
      .withMessage('Nom trop long'),
    body('basePrice')
      .isFloat({ min: 0 })
      .withMessage('Prix invalide'),
    body('description')
      .optional()
      .isLength({ max: 5000 })
      .withMessage('Description trop longue'),
    body('stock')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Stock invalide'),
    body('categories')
      .optional()
      .isArray()
      .withMessage('Catégories doit être un tableau'),
    body('categories.*')
      .optional()
      .isMongoId()
      .withMessage('ID de catégorie invalide'),
    validate
  ],

  update: [
    param('id')
      .isMongoId()
      .withMessage('ID produit invalide'),
    body('name')
      .optional()
      .trim()
      .isLength({ max: 200 })
      .withMessage('Nom trop long'),
    body('basePrice')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Prix invalide'),
    validate
  ]
};

// Order validation rules
const orderValidation = {
  create: [
    body('items')
      .isArray({ min: 1 })
      .withMessage('Le panier ne peut pas être vide'),
    body('items.*.productId')
      .isMongoId()
      .withMessage('ID produit invalide'),
    body('items.*.quantity')
      .isInt({ min: 1 })
      .withMessage('Quantité invalide'),
    body('deliveryMethod')
      .isIn(['pickup', 'delivery'])
      .withMessage('Méthode de livraison invalide'),
    body('deliveryAddress')
      .if(body('deliveryMethod').equals('delivery'))
      .notEmpty()
      .withMessage('Adresse de livraison requise'),
    body('payment.method')
      .isIn(['card', 'cash', 'paypal'])
      .withMessage('Méthode de paiement invalide'),
    validate
  ],

  updateStatus: [
    param('id')
      .isMongoId()
      .withMessage('ID commande invalide'),
    body('status')
      .isIn(['confirmed', 'preparing', 'ready', 'shipped', 'delivered', 'cancelled'])
      .withMessage('Statut invalide'),
    validate
  ]
};

// Shop validation rules
const shopValidation = {
  create: [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Nom de la boutique requis')
      .isLength({ max: 100 })
      .withMessage('Nom trop long'),
    body('description')
      .optional()
      .isLength({ max: 2000 })
      .withMessage('Description trop longue'),
    body('contact.email')
      .optional()
      .isEmail()
      .withMessage('Email de contact invalide'),
    validate
  ],

  update: [
    body('name')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Nom trop long'),
    body('description')
      .optional()
      .isLength({ max: 2000 })
      .withMessage('Description trop longue'),
    validate
  ]
};

// Category validation rules
const categoryValidation = {
  create: [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Nom de la catégorie requis')
      .isLength({ max: 100 })
      .withMessage('Nom trop long'),
    body('description')
      .optional()
      .isLength({ max: 500 })
      .withMessage('Description trop longue'),
    validate
  ]
};

// Promotion validation rules
const promotionValidation = {
  create: [
    body('code')
      .optional()
      .trim()
      .isLength({ min: 3, max: 20 })
      .withMessage('Code entre 3 et 20 caractères'),
    body('type')
      .isIn(['percentage', 'fixed'])
      .withMessage('Type de promotion invalide'),
    body('value')
      .isFloat({ min: 0 })
      .withMessage('Valeur invalide'),
    body('startDate')
      .isISO8601()
      .withMessage('Date de début invalide'),
    body('endDate')
      .isISO8601()
      .withMessage('Date de fin invalide'),
    validate
  ]
};

// Ticket validation rules
const ticketValidation = {
  create: [
    body('subject')
      .trim()
      .notEmpty()
      .withMessage('Sujet requis')
      .isLength({ max: 200 })
      .withMessage('Sujet trop long'),
    body('message')
      .trim()
      .notEmpty()
      .withMessage('Message requis')
      .isLength({ max: 2000 })
      .withMessage('Message trop long'),
    body('category')
      .optional()
      .isIn(['order', 'product', 'payment', 'delivery', 'refund', 'other'])
      .withMessage('Catégorie invalide'),
    validate
  ],

  reply: [
    param('id')
      .isMongoId()
      .withMessage('ID ticket invalide'),
    body('message')
      .trim()
      .notEmpty()
      .withMessage('Message requis')
      .isLength({ max: 2000 })
      .withMessage('Message trop long'),
    validate
  ]
};

// Pagination validation
const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Numéro de page invalide'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limite invalide (1-100)'),
  validate
];

// MongoDB ID validation
const mongoIdValidation = (paramName = 'id') => [
  param(paramName)
    .isMongoId()
    .withMessage('ID invalide'),
  validate
];

// CategoryProduct validation rules
const categoryProductValidation = {
  add: [
    body('categoryId')
      .isMongoId()
      .withMessage('ID catégorie invalide'),
    body('productId')
      .isMongoId()
      .withMessage('ID produit invalide'),
    body('order')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Ordre invalide'),
    body('isFeatured')
      .optional()
      .isBoolean()
      .withMessage('isFeatured doit être un booléen'),
    validate
  ],
  update: [
    body('order')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Ordre invalide'),
    body('isFeatured')
      .optional()
      .isBoolean()
      .withMessage('isFeatured doit être un booléen'),
    validate
  ],
  bulk: [
    body('productIds')
      .isArray({ min: 1 })
      .withMessage('productIds doit être un tableau non vide'),
    body('productIds.*')
      .isMongoId()
      .withMessage('ID produit invalide'),
    validate
  ],
  reorder: [
    body('productOrders')
      .isArray({ min: 1 })
      .withMessage('productOrders doit être un tableau non vide'),
    body('productOrders.*.productId')
      .isMongoId()
      .withMessage('ID produit invalide'),
    body('productOrders.*.order')
      .isInt({ min: 0 })
      .withMessage('Ordre invalide'),
    validate
  ]
};

// Vendor request validation rules
const vendorRequestValidation = {
  create: [
    body('shopInfo.name')
      .trim()
      .notEmpty()
      .withMessage('Nom de la boutique requis')
      .isLength({ max: 100 })
      .withMessage('Nom de la boutique trop long'),
    body('shopInfo.description')
      .optional()
      .isLength({ max: 2000 })
      .withMessage('Description trop longue'),
    body('professionalContact.phone')
      .trim()
      .notEmpty()
      .withMessage('Téléphone professionnel requis'),
    body('professionalContact.email')
      .optional()
      .isEmail()
      .withMessage('Email professionnel invalide'),
    body('businessInfo.registrationNumber')
      .trim()
      .notEmpty()
      .withMessage('Numéro d\'immatriculation requis'),
    body('businessInfo.registrationType')
      .optional()
      .isIn(['siret', 'rc', 'other'])
      .withMessage('Type d\'immatriculation invalide'),
    body('commercialAddress.street')
      .trim()
      .notEmpty()
      .withMessage('Adresse commerciale requise'),
    body('commercialAddress.city')
      .trim()
      .notEmpty()
      .withMessage('Ville requise'),
    body('commercialAddress.zipCode')
      .trim()
      .notEmpty()
      .withMessage('Code postal requis'),
    validate
  ],
  message: [
    param('id')
      .isMongoId()
      .withMessage('ID demande invalide'),
    body('content')
      .trim()
      .notEmpty()
      .withMessage('Message requis')
      .isLength({ max: 2000 })
      .withMessage('Message trop long'),
    validate
  ]
};

module.exports = {
  validate,
  authValidation,
  productValidation,
  orderValidation,
  shopValidation,
  categoryValidation,
  categoryProductValidation,
  promotionValidation,
  ticketValidation,
  paginationValidation,
  mongoIdValidation,
  vendorRequestValidation
};
