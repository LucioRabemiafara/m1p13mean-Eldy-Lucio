const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    enum: ['platform', 'payment', 'delivery', 'notifications', 'email']
  },
  platform: {
    name: {
      type: String,
      default: "Bazar'Be"
    },
    description: String,
    logo: String,
    favicon: String,
    contactEmail: String,
    contactPhone: String,
    address: String,
    socialLinks: {
      facebook: String,
      instagram: String,
      twitter: String,
      linkedin: String
    },
    commission: {
      type: Number,
      default: 5,
      min: 0,
      max: 100
    },
    serviceFee: {
      type: Number,
      default: 0
    },
    minOrderAmount: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'EUR'
    },
    locale: {
      type: String,
      default: 'fr-FR'
    },
    timezone: {
      type: String,
      default: 'Europe/Paris'
    },
    maintenanceMode: {
      enabled: {
        type: Boolean,
        default: false
      },
      message: String,
      allowedIPs: [String]
    }
  },
  payment: {
    methods: [{
      name: {
        type: String,
        enum: ['card', 'cash', 'paypal']
      },
      enabled: {
        type: Boolean,
        default: true
      },
      label: String,
      icon: String
    }],
    stripe: {
      enabled: {
        type: Boolean,
        default: false
      },
      publicKey: String,
      webhookSecret: String
    },
    paypal: {
      enabled: {
        type: Boolean,
        default: false
      },
      clientId: String
    },
    cashOnDelivery: {
      enabled: {
        type: Boolean,
        default: true
      },
      maxAmount: Number
    }
  },
  delivery: {
    enabled: {
      type: Boolean,
      default: true
    },
    methods: [{
      name: {
        type: String,
        enum: ['pickup', 'delivery', 'express']
      },
      enabled: {
        type: Boolean,
        default: true
      },
      label: String,
      description: String,
      fee: {
        type: Number,
        default: 0
      },
      freeThreshold: Number,
      estimatedTime: String
    }],
    zones: [{
      name: String,
      zipCodes: [String],
      fee: Number,
      available: Boolean
    }]
  },
  notifications: {
    email: {
      orderConfirmation: {
        type: Boolean,
        default: true
      },
      orderStatusUpdate: {
        type: Boolean,
        default: true
      },
      newShopRegistration: {
        type: Boolean,
        default: true
      },
      newTicket: {
        type: Boolean,
        default: true
      }
    },
    push: {
      enabled: {
        type: Boolean,
        default: false
      },
      vapidPublicKey: String
    }
  },
  email: {
    provider: {
      type: String,
      enum: ['smtp', 'sendgrid', 'mailgun'],
      default: 'smtp'
    },
    from: {
      name: String,
      email: String
    },
    replyTo: String,
    templates: {
      orderConfirmation: String,
      orderStatusUpdate: String,
      welcomeEmail: String,
      passwordReset: String
    }
  }
}, {
  timestamps: true,
  strict: false
});

// Static method to get settings by key
settingsSchema.statics.get = async function(key) {
  let settings = await this.findOne({ key });

  if (!settings) {
    // Create default settings
    settings = await this.create({ key });
  }

  return settings[key] || settings;
};

// Static method to update settings
settingsSchema.statics.set = async function(key, value) {
  const settings = await this.findOneAndUpdate(
    { key },
    { [key]: value },
    { new: true, upsert: true }
  );

  return settings;
};

// Static method to get all platform settings
settingsSchema.statics.getPlatformSettings = async function() {
  const platformSettings = await this.findOne({ key: 'platform' });
  const paymentSettings = await this.findOne({ key: 'payment' });
  const deliverySettings = await this.findOne({ key: 'delivery' });

  return {
    platform: platformSettings?.platform || {},
    payment: paymentSettings?.payment || {},
    delivery: deliverySettings?.delivery || {}
  };
};

// Static method to initialize default settings
settingsSchema.statics.initializeDefaults = async function() {
  const defaults = [
    {
      key: 'platform',
      platform: {
        name: "Bazar'Be",
        description: "Votre plateforme e-commerce Bazar'Be en ligne",
        commission: 5,
        serviceFee: 0,
        minOrderAmount: 0,
        currency: 'EUR',
        locale: 'fr-FR',
        timezone: 'Europe/Paris',
        maintenanceMode: { enabled: false }
      }
    },
    {
      key: 'payment',
      payment: {
        methods: [
          { name: 'card', enabled: true, label: 'Carte bancaire', icon: 'credit_card' },
          { name: 'cash', enabled: true, label: 'Espèces à la livraison', icon: 'payments' }
        ],
        stripe: { enabled: false },
        paypal: { enabled: false },
        cashOnDelivery: { enabled: true }
      }
    },
    {
      key: 'delivery',
      delivery: {
        enabled: true,
        methods: [
          { name: 'pickup', enabled: true, label: 'Retrait en boutique', fee: 0, estimatedTime: '1-2 heures' },
          { name: 'delivery', enabled: true, label: 'Livraison à domicile', fee: 5, freeThreshold: 50, estimatedTime: '24-48 heures' }
        ]
      }
    },
    {
      key: 'notifications',
      notifications: {
        email: {
          orderConfirmation: true,
          orderStatusUpdate: true,
          newShopRegistration: true,
          newTicket: true
        },
        push: { enabled: false }
      }
    },
    {
      key: 'email',
      email: {
        provider: 'smtp',
        from: { name: "Bazar'Be", email: 'noreply@example.com' }
      }
    }
  ];

  for (const setting of defaults) {
    await this.findOneAndUpdate(
      { key: setting.key },
      setting,
      { upsert: true }
    );
  }

  return true;
};

const Settings = mongoose.model('Settings', settingsSchema);

module.exports = Settings;
