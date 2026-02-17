const mongoose = require('mongoose');

const bannerSchema = new mongoose.Schema({
  image: {
    type: String,
    required: true
  },
  title: {
    type: String,
    trim: true
  },
  subtitle: {
    type: String,
    trim: true
  },
  link: {
    type: String,
    trim: true
  },
  linkText: {
    type: String,
    trim: true
  },
  order: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { _id: true });

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  image: String,
  date: Date,
  endDate: Date,
  location: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { _id: true });

const landingPageSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['platform', 'shop'],
    required: [true, 'Le type de page est requis']
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    default: null
  },

  // Hero section
  hero: {
    enabled: {
      type: Boolean,
      default: true
    },
    title: {
      type: String,
      trim: true
    },
    subtitle: {
      type: String,
      trim: true
    },
    backgroundImage: String,
    ctaText: {
      type: String,
      trim: true
    },
    ctaLink: {
      type: String,
      trim: true
    }
  },

  // Banners/Carousel
  banners: [bannerSchema],

  // Platform specific content
  platformContent: {
    generalInfo: {
      hours: {
        type: String,
        trim: true
      },
      address: {
        type: String,
        trim: true
      },
      phone: {
        type: String,
        trim: true
      },
      email: {
        type: String,
        trim: true
      },
      description: {
        type: String,
        trim: true
      }
    },
    featuredShops: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop'
    }],
    featuredCategories: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    }],
    featuredEvents: [eventSchema],
    socialLinks: {
      facebook: String,
      instagram: String,
      twitter: String,
      youtube: String,
      linkedin: String
    },
    seo: {
      metaTitle: {
        type: String,
        trim: true
      },
      metaDescription: {
        type: String,
        trim: true
      },
      keywords: [{
        type: String,
        trim: true
      }]
    }
  },

  // Shop specific content
  shopContent: {
    useExternalUrl: {
      type: Boolean,
      default: false
    },
    externalUrl: {
      type: String,
      trim: true
    },
    aboutUs: {
      type: String,
      trim: true
    },
    featuredProducts: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product'
    }],
    promotionalText: {
      type: String,
      trim: true
    },
    theme: {
      primaryColor: {
        type: String,
        default: '#3B82F6'
      },
      secondaryColor: {
        type: String,
        default: '#1E40AF'
      },
      accentColor: {
        type: String,
        default: '#F59E0B'
      },
      fontFamily: {
        type: String,
        default: 'Inter'
      }
    },
    showReviews: {
      type: Boolean,
      default: true
    },
    showLocation: {
      type: Boolean,
      default: true
    },
    showContact: {
      type: Boolean,
      default: true
    },
    customSections: [{
      title: String,
      content: String,
      image: String,
      order: Number,
      isActive: { type: Boolean, default: true }
    }]
  },

  isPublished: {
    type: Boolean,
    default: false
  },
  publishedAt: Date,
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
landingPageSchema.index({ type: 1 });
landingPageSchema.index({ shopId: 1 }, { unique: true, sparse: true });
landingPageSchema.index({ isPublished: 1 });

// Compound index to ensure only one platform landing page
landingPageSchema.index(
  { type: 1 },
  { unique: true, partialFilterExpression: { type: 'platform' } }
);

// Virtual for active banners
landingPageSchema.virtual('activeBanners').get(function() {
  if (!this.banners) return [];
  return this.banners
    .filter(b => b.isActive)
    .sort((a, b) => a.order - b.order);
});

// Virtual for upcoming events
landingPageSchema.virtual('upcomingEvents').get(function() {
  if (!this.platformContent?.featuredEvents) return [];
  const now = new Date();
  return this.platformContent.featuredEvents
    .filter(e => e.isActive && (!e.date || new Date(e.date) >= now))
    .sort((a, b) => new Date(a.date) - new Date(b.date));
});

/**
 * Publish landing page
 * @param {ObjectId} userId - User publishing the page
 */
landingPageSchema.methods.publish = function(userId) {
  this.isPublished = true;
  this.publishedAt = new Date();
  this.lastModifiedBy = userId;
  return this;
};

/**
 * Unpublish landing page
 * @param {ObjectId} userId - User unpublishing the page
 */
landingPageSchema.methods.unpublish = function(userId) {
  this.isPublished = false;
  this.lastModifiedBy = userId;
  return this;
};

/**
 * Add banner
 * @param {Object} bannerData - Banner data
 */
landingPageSchema.methods.addBanner = function(bannerData) {
  const maxOrder = this.banners.length > 0
    ? Math.max(...this.banners.map(b => b.order))
    : -1;

  this.banners.push({
    ...bannerData,
    order: bannerData.order !== undefined ? bannerData.order : maxOrder + 1
  });

  return this;
};

/**
 * Remove banner
 * @param {ObjectId} bannerId - Banner ID to remove
 */
landingPageSchema.methods.removeBanner = function(bannerId) {
  this.banners = this.banners.filter(b => b._id.toString() !== bannerId.toString());
  return this;
};

/**
 * Reorder banners
 * @param {Array} newOrder - Array of banner IDs in new order
 */
landingPageSchema.methods.reorderBanners = function(newOrder) {
  newOrder.forEach((bannerId, index) => {
    const banner = this.banners.id(bannerId);
    if (banner) {
      banner.order = index;
    }
  });
  return this;
};

// Static method to get or create platform landing page
landingPageSchema.statics.getPlatformLanding = async function() {
  let landing = await this.findOne({ type: 'platform' })
    .populate('platformContent.featuredShops', 'name logo slug')
    .populate('platformContent.featuredCategories', 'name slug image');

  if (!landing) {
    landing = await this.create({
      type: 'platform',
      hero: {
        enabled: true,
        title: "Bienvenue à Bazar'Be",
        subtitle: 'Découvrez nos boutiques et offres exceptionnelles'
      },
      platformContent: {
        generalInfo: {
          hours: 'Lun-Sam: 10h-20h, Dim: 10h-19h',
          address: '',
          phone: '',
          email: ''
        }
      }
    });
  }

  return landing;
};

// Static method to get or create shop landing page
landingPageSchema.statics.getShopLanding = async function(shopId) {
  let landing = await this.findOne({ type: 'shop', shopId })
    .populate('shopContent.featuredProducts', 'name images basePrice slug');

  if (!landing) {
    landing = await this.create({
      type: 'shop',
      shopId,
      hero: { enabled: true },
      shopContent: {
        useExternalUrl: false,
        showReviews: true,
        showLocation: true,
        showContact: true
      }
    });
  }

  return landing;
};

// Static method to get published shop landings for directory
landingPageSchema.statics.getPublishedShopLandings = async function() {
  return this.find({
    type: 'shop',
    isPublished: true
  })
    .populate('shopId', 'name logo slug category')
    .select('shopId hero.title shopContent.theme');
};

const LandingPage = mongoose.model('LandingPage', landingPageSchema);

module.exports = LandingPage;
