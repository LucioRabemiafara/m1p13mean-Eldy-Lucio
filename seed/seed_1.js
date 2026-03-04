const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('../src/models/User');
const Shop = require('../src/models/Shop');
const Product = require('../src/models/Product');
const Category = require('../src/models/Category');
const Order = require('../src/models/Order');
const Promotion = require('../src/models/Promotion');
const Settings = require('../src/models/Settings');
const Box = require('../src/models/Box');
const Cart = require('../src/models/Cart');
const Ticket = require('../src/models/Ticket');
const Notification = require('../src/models/Notification');
const VendorRequest = require('../src/models/VendorRequest');
const StockMovement = require('../src/models/StockMovement');
const RentPayment = require('../src/models/RentPayment');
const ShopRequest = require('../src/models/ShopRequest');
const LandingPage = require('../src/models/LandingPage');
const Seller = require('../src/models/Seller');
const Reservation = require('../src/models/Reservation');
const Coupon = require('../src/models/Coupon');
const CategoryProduct = require('../src/models/CategoryProduct');

const MONGODB_URI = process.env.MONGODB_URI;

// Database connection
const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connected for seeding');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Clear existing data
const clearData = async () => {
  console.log('Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Shop.deleteMany({}),
    Product.deleteMany({}),
    Category.deleteMany({}),
    Order.deleteMany({}),
    Promotion.deleteMany({}),
    Settings.deleteMany({}),
    Box.deleteMany({}),
    Cart.deleteMany({}),
    Ticket.deleteMany({}),
    Notification.deleteMany({}),
    VendorRequest.deleteMany({}),
    StockMovement.deleteMany({}),
    RentPayment.deleteMany({}),
    ShopRequest.deleteMany({}),
    LandingPage.deleteMany({}),
    Seller.deleteMany({}),
    Reservation.deleteMany({}),
    Coupon.deleteMany({}),
    CategoryProduct.deleteMany({})
  ]);
  console.log('Data cleared');
};

// Seed categories (12 categories)
const seedCategories = async () => {
  console.log('Seeding categories...');

  const categories = await Category.create([
    { name: 'Mode & Vêtements', description: 'Vêtements, chaussures et accessoires', order: 1, isFeatured: true },
    { name: 'Électronique', description: 'Smartphones, ordinateurs et gadgets', order: 2, isFeatured: true },
    { name: 'Maison & Décoration', description: 'Mobilier et articles de décoration', order: 3, isFeatured: true },
    { name: 'Beauté & Bien-être', description: 'Cosmétiques et soins', order: 4, isFeatured: true },
    { name: 'Alimentation', description: 'Épicerie fine et produits locaux', order: 5 },
    { name: 'Sports & Loisirs', description: 'Équipements sportifs et jeux', order: 6 },
    { name: 'Bijoux & Montres', description: 'Bijoux, montres et accessoires', order: 7 },
    { name: 'Enfants & Bébés', description: 'Vêtements et jouets pour enfants', order: 8 },
    { name: 'Livres & Papeterie', description: 'Livres, fournitures et articles de bureau', order: 9 },
    { name: 'Auto & Moto', description: 'Accessoires et équipements automobiles', order: 10 }
  ]);

  // Add subcategories
  const modeCategory = categories.find(c => c.name === 'Mode & Vêtements');
  await Category.create([
    { name: 'Femme', parentId: modeCategory._id, order: 1 },
    { name: 'Homme', parentId: modeCategory._id, order: 2 },
    { name: 'Chaussures', parentId: modeCategory._id, order: 3 },
    { name: 'Accessoires', parentId: modeCategory._id, order: 4 }
  ]);

  const electroCategory = categories.find(c => c.name === 'Électronique');
  await Category.create([
    { name: 'Smartphones', parentId: electroCategory._id, order: 1 },
    { name: 'Ordinateurs', parentId: electroCategory._id, order: 2 },
    { name: 'TV & Audio', parentId: electroCategory._id, order: 3 },
    { name: 'Accessoires Tech', parentId: electroCategory._id, order: 4 }
  ]);

  console.log(`Created ${categories.length} main categories with subcategories`);
  return categories;
};

// Seed users (12 users: 2 admins, 10 shop owners, 10 clients = 12 mais on va simplifier à 12 utilisateurs variés)
const seedUsers = async () => {
  console.log('Seeding users...');

  const plainPassword = 'password123';

  const users = await User.create([
    // Admins (2)
    {
      email: 'admin@centrecommercial.fr',
      password: plainPassword,
      firstName: 'Admin',
      lastName: "Bazar'Be",
      role: 'admin',
      isActive: true,
      isEmailVerified: true
    },
    {
      email: 'admin2@centrecommercial.fr',
      password: plainPassword,
      firstName: 'Sarah',
      lastName: 'Admin',
      role: 'admin',
      isActive: true,
      isEmailVerified: true
    },
    // Shop owners (10)
    {
      email: 'boutique.mode@example.com',
      password: plainPassword,
      firstName: 'Marie',
      lastName: 'Dupont',
      role: 'shop',
      phone: '0612345678',
      isActive: true,
      isEmailVerified: true
    },
    {
      email: 'tech.store@example.com',
      password: plainPassword,
      firstName: 'Jean',
      lastName: 'Martin',
      role: 'shop',
      phone: '0623456789',
      isActive: true,
      isEmailVerified: true
    },
    {
      email: 'deco.maison@example.com',
      password: plainPassword,
      firstName: 'Sophie',
      lastName: 'Bernard',
      role: 'shop',
      phone: '0634567890',
      isActive: true,
      isEmailVerified: true
    },
    {
      email: 'beaute.zen@example.com',
      password: plainPassword,
      firstName: 'Isabelle',
      lastName: 'Moreau',
      role: 'shop',
      phone: '0645678901',
      isActive: true,
      isEmailVerified: true
    },
    {
      email: 'epicerie.fine@example.com',
      password: plainPassword,
      firstName: 'Paul',
      lastName: 'Leroy',
      role: 'shop',
      phone: '0656789012',
      isActive: true,
      isEmailVerified: true
    },
    {
      email: 'sport.passion@example.com',
      password: plainPassword,
      firstName: 'Thomas',
      lastName: 'Petit',
      role: 'shop',
      phone: '0667890123',
      isActive: true,
      isEmailVerified: true
    },
    {
      email: 'bijoux.luxe@example.com',
      password: plainPassword,
      firstName: 'Claire',
      lastName: 'Dubois',
      role: 'shop',
      phone: '0678901234',
      isActive: true,
      isEmailVerified: true
    },
    {
      email: 'kids.paradise@example.com',
      password: plainPassword,
      firstName: 'Anne',
      lastName: 'Roux',
      role: 'shop',
      phone: '0689012345',
      isActive: true,
      isEmailVerified: true
    },
    {
      email: 'librairie.culture@example.com',
      password: plainPassword,
      firstName: 'Marc',
      lastName: 'Girard',
      role: 'shop',
      phone: '0690123456',
      isActive: true,
      isEmailVerified: true
    },
    {
      email: 'auto.accessoires@example.com',
      password: plainPassword,
      firstName: 'Laurent',
      lastName: 'Fournier',
      role: 'shop',
      phone: '0601234567',
      isActive: true,
      isEmailVerified: true
    },
    // Clients (10)
    {
      email: 'client1@example.com',
      password: plainPassword,
      firstName: 'Pierre',
      lastName: 'Durand',
      role: 'client',
      phone: '0712345678',
      isActive: true,
      isEmailVerified: true,
      addresses: [
        { label: 'Domicile', street: '123 Rue de la Paix', city: 'Paris', zipCode: '75001', isDefault: true }
      ]
    },
    {
      email: 'client2@example.com',
      password: plainPassword,
      firstName: 'Claire',
      lastName: 'Moreau',
      role: 'client',
      phone: '0723456789',
      isActive: true,
      isEmailVerified: true,
      addresses: [
        { label: 'Domicile', street: '45 Avenue des Champs', city: 'Lyon', zipCode: '69001', isDefault: true }
      ]
    },
    {
      email: 'client3@example.com',
      password: plainPassword,
      firstName: 'Lucas',
      lastName: 'Blanc',
      role: 'client',
      phone: '0734567890',
      isActive: true,
      isEmailVerified: true,
      addresses: [
        { label: 'Domicile', street: '78 Boulevard Haussmann', city: 'Paris', zipCode: '75008', isDefault: true }
      ]
    },
    {
      email: 'client4@example.com',
      password: plainPassword,
      firstName: 'Emma',
      lastName: 'Fontaine',
      role: 'client',
      phone: '0745678901',
      isActive: true,
      isEmailVerified: true,
      addresses: [
        { label: 'Domicile', street: '12 Rue du Commerce', city: 'Marseille', zipCode: '13001', isDefault: true }
      ]
    },
    {
      email: 'client5@example.com',
      password: plainPassword,
      firstName: 'Hugo',
      lastName: 'Garnier',
      role: 'client',
      phone: '0756789012',
      isActive: true,
      isEmailVerified: true,
      addresses: [
        { label: 'Domicile', street: '34 Allée des Roses', city: 'Toulouse', zipCode: '31000', isDefault: true }
      ]
    },
    {
      email: 'client6@example.com',
      password: plainPassword,
      firstName: 'Chloé',
      lastName: 'Mercier',
      role: 'client',
      phone: '0767890123',
      isActive: true,
      isEmailVerified: true,
      addresses: [
        { label: 'Domicile', street: '56 Place Bellecour', city: 'Lyon', zipCode: '69002', isDefault: true }
      ]
    },
    {
      email: 'client7@example.com',
      password: plainPassword,
      firstName: 'Nathan',
      lastName: 'Bonnet',
      role: 'client',
      phone: '0778901234',
      isActive: true,
      isEmailVerified: true,
      addresses: [
        { label: 'Bureau', street: '89 Rue de la République', city: 'Nice', zipCode: '06000', isDefault: true }
      ]
    },
    {
      email: 'client8@example.com',
      password: plainPassword,
      firstName: 'Léa',
      lastName: 'Dupuis',
      role: 'client',
      phone: '0789012345',
      isActive: true,
      isEmailVerified: true,
      addresses: [
        { label: 'Domicile', street: '23 Cours Mirabeau', city: 'Aix-en-Provence', zipCode: '13100', isDefault: true }
      ]
    },
    {
      email: 'client9@example.com',
      password: plainPassword,
      firstName: 'Maxime',
      lastName: 'Legrand',
      role: 'client',
      phone: '0790123456',
      isActive: true,
      isEmailVerified: true,
      addresses: [
        { label: 'Domicile', street: '67 Avenue Jean Jaurès', city: 'Bordeaux', zipCode: '33000', isDefault: true }
      ]
    },
    {
      email: 'client10@example.com',
      password: plainPassword,
      firstName: 'Camille',
      lastName: 'Perrin',
      role: 'client',
      phone: '0701234567',
      isActive: true,
      isEmailVerified: true,
      addresses: [
        { label: 'Domicile', street: '45 Rue Nationale', city: 'Lille', zipCode: '59000', isDefault: true }
      ]
    }
  ]);

  console.log(`Created ${users.length} users`);
  return users;
};

// Seed boxes (12 boxes)
const seedBoxes = async (adminUser) => {
  console.log('Seeding boxes...');

  const boxes = await Box.create([
    {
      name: 'Box A1',
      description: 'Box premium au rez-de-chaussée, excellent emplacement',
      equipment: ['electricity', 'water', 'ac', 'internet', 'security_camera'],
      location: { floor: 'RDC', zone: 'Zone A', position: 'Entrée principale' },
      dimensions: { area: 50, length: 10, width: 5 },
      availability: { status: 'usable' },
      currentRent: { amount: 150000, currency: 'MGA' },
      isActive: true
    },
    {
      name: 'Box A2',
      description: 'Box standard au rez-de-chaussée',
      equipment: ['electricity', 'ac', 'internet'],
      location: { floor: 'RDC', zone: 'Zone A', position: 'Côté gauche' },
      dimensions: { area: 35, length: 7, width: 5 },
      availability: { status: 'usable' },
      currentRent: { amount: 100000, currency: 'MGA' },
      isActive: true
    },
    {
      name: 'Box A3',
      description: 'Petit box idéal pour débutants',
      equipment: ['electricity', 'internet'],
      location: { floor: 'RDC', zone: 'Zone A', position: 'Côté droit' },
      dimensions: { area: 20, length: 5, width: 4 },
      availability: { status: 'usable' },
      currentRent: { amount: 75000, currency: 'MGA' },
      isActive: true
    },
    {
      name: 'Box B1',
      description: 'Grand box au premier étage',
      equipment: ['electricity', 'water', 'ac', 'heating', 'internet', 'security_camera'],
      location: { floor: '1er', zone: 'Zone B', position: 'Escalator' },
      dimensions: { area: 60, length: 12, width: 5 },
      availability: { status: 'usable' },
      currentRent: { amount: 180000, currency: 'MGA' },
      isActive: true
    },
    {
      name: 'Box B2',
      description: 'Box avec vue sur atrium',
      equipment: ['electricity', 'ac', 'internet', 'fire_alarm'],
      location: { floor: '1er', zone: 'Zone B', position: 'Centre' },
      dimensions: { area: 40, length: 8, width: 5 },
      availability: { status: 'usable' },
      currentRent: { amount: 120000, currency: 'MGA' },
      isActive: true
    },
    {
      name: 'Box B3',
      description: 'Box corner avec double vitrine',
      equipment: ['electricity', 'ac', 'internet'],
      location: { floor: '1er', zone: 'Zone B', position: 'Angle' },
      dimensions: { area: 45, length: 9, width: 5 },
      availability: { status: 'usable' },
      currentRent: { amount: 140000, currency: 'MGA' },
      isActive: true
    },
    {
      name: 'Box C1',
      description: 'Box au deuxième étage, zone calme',
      equipment: ['electricity', 'heating', 'internet'],
      location: { floor: '2ème', zone: 'Zone C', position: 'Nord' },
      dimensions: { area: 30, length: 6, width: 5 },
      availability: { status: 'usable' },
      currentRent: { amount: 90000, currency: 'MGA' },
      isActive: true
    },
    {
      name: 'Box C2',
      description: 'Box spacieux deuxième étage',
      equipment: ['electricity', 'ac', 'internet', 'storage'],
      location: { floor: '2ème', zone: 'Zone C', position: 'Sud' },
      dimensions: { area: 55, length: 11, width: 5 },
      availability: { status: 'usable' },
      currentRent: { amount: 160000, currency: 'MGA' },
      isActive: true
    },
    {
      name: 'Box C3',
      description: 'Box économique deuxième étage',
      equipment: ['electricity', 'internet'],
      location: { floor: '2ème', zone: 'Zone C', position: 'Est' },
      dimensions: { area: 25, length: 5, width: 5 },
      availability: { status: 'usable' },
      currentRent: { amount: 70000, currency: 'MGA' },
      isActive: true
    },
    {
      name: 'Box D1',
      description: 'Box sous-sol avec parking',
      equipment: ['electricity', 'internet', 'parking', 'storage'],
      location: { floor: 'SS', zone: 'Zone D', position: 'Parking' },
      dimensions: { area: 80, length: 16, width: 5 },
      availability: { status: 'usable' },
      currentRent: { amount: 200000, currency: 'MGA' },
      isActive: true
    },
    {
      name: 'Box E1',
      description: 'Box en maintenance',
      equipment: ['electricity', 'ac', 'internet'],
      location: { floor: 'RDC', zone: 'Zone E', position: 'Sortie' },
      dimensions: { area: 35, length: 7, width: 5 },
      availability: { status: 'not_usable', reason: 'maintenance' },
      currentRent: { amount: 100000, currency: 'MGA' },
      isActive: true
    },
    {
      name: 'Box E2',
      description: 'Box en rénovation',
      equipment: ['electricity', 'water', 'ac', 'internet'],
      location: { floor: 'RDC', zone: 'Zone E', position: 'Fond' },
      dimensions: { area: 40, length: 8, width: 5 },
      availability: { status: 'not_usable', reason: 'renovation' },
      currentRent: { amount: 110000, currency: 'MGA' },
      isActive: true
    }
  ]);

  console.log(`Created ${boxes.length} boxes`);
  return boxes;
};

// Seed shops (10 shops)
const seedShops = async (users, categories, boxes) => {
  console.log('Seeding shops...');

  const shopOwners = users.filter(u => u.role === 'shop');
  const modeCategory = categories.find(c => c.name === 'Mode & Vêtements');
  const electroCategory = categories.find(c => c.name === 'Électronique');
  const decoCategory = categories.find(c => c.name === 'Maison & Décoration');
  const beauteCategory = categories.find(c => c.name === 'Beauté & Bien-être');
  const alimCategory = categories.find(c => c.name === 'Alimentation');
  const sportCategory = categories.find(c => c.name === 'Sports & Loisirs');
  const bijouxCategory = categories.find(c => c.name === 'Bijoux & Montres');
  const enfantsCategory = categories.find(c => c.name === 'Enfants & Bébés');
  const livresCategory = categories.find(c => c.name === 'Livres & Papeterie');
  const autoCategory = categories.find(c => c.name === 'Auto & Moto');

  const shops = await Shop.create([
    {
      name: 'Fashion Avenue',
      description: 'Boutique de mode tendance pour homme et femme. Découvrez nos collections exclusives.',
      shortDescription: 'Mode tendance pour tous',
      ownerId: shopOwners[0]._id,
      category: modeCategory._id,
      contact: { email: 'contact@fashionavenue.fr', phone: '0112345678' },
      address: { location: 'Niveau 1, Espace Mode', floor: '1' },
      status: 'approved',
      commission: 5,
      isFeatured: true,
      rating: { average: 4.5, count: 127 }
    },
    {
      name: 'TechWorld',
      description: 'Le meilleur de la technologie : smartphones, ordinateurs, tablettes et accessoires.',
      shortDescription: 'High-tech et innovations',
      ownerId: shopOwners[1]._id,
      category: electroCategory._id,
      contact: { email: 'contact@techworld.fr', phone: '0123456789' },
      address: { location: 'Niveau 2, Espace Tech', floor: '2' },
      status: 'approved',
      commission: 5,
      isFeatured: true,
      rating: { average: 4.7, count: 89 }
    },
    {
      name: 'Maison & Style',
      description: 'Articles de décoration intérieure, mobilier design et objets déco.',
      shortDescription: 'Décoration et mobilier',
      ownerId: shopOwners[2]._id,
      category: decoCategory._id,
      contact: { email: 'contact@maisonstyle.fr', phone: '0134567890' },
      address: { location: 'Niveau 1, Espace Maison', floor: '1' },
      status: 'approved',
      commission: 5,
      isFeatured: false,
      rating: { average: 4.3, count: 56 }
    },
    {
      name: 'Beauté Zen',
      description: 'Institut de beauté et boutique cosmétiques. Soins du visage et du corps.',
      shortDescription: 'Beauté et bien-être',
      ownerId: shopOwners[3]._id,
      category: beauteCategory._id,
      contact: { email: 'contact@beautezen.fr', phone: '0145678901' },
      address: { location: 'Niveau RDC, Espace Beauté', floor: 'RDC' },
      status: 'approved',
      commission: 5,
      isFeatured: true,
      rating: { average: 4.8, count: 203 }
    },
    {
      name: 'Épicerie Fine du Terroir',
      description: 'Produits locaux et artisanaux, vins, fromages et spécialités régionales.',
      shortDescription: 'Saveurs du terroir',
      ownerId: shopOwners[4]._id,
      category: alimCategory._id,
      contact: { email: 'contact@epiceriefine.fr', phone: '0156789012' },
      address: { location: 'Niveau RDC, Espace Gourmand', floor: 'RDC' },
      status: 'approved',
      commission: 4,
      isFeatured: false,
      rating: { average: 4.6, count: 78 }
    },
    {
      name: 'Sport Passion',
      description: 'Équipements sportifs pour tous les niveaux. Running, fitness, sports collectifs.',
      shortDescription: 'Sports et équipements',
      ownerId: shopOwners[5]._id,
      category: sportCategory._id,
      contact: { email: 'contact@sportpassion.fr', phone: '0167890123' },
      address: { location: 'Niveau 2, Espace Sport', floor: '2' },
      status: 'approved',
      commission: 5,
      isFeatured: true,
      rating: { average: 4.4, count: 145 }
    },
    {
      name: 'Bijouterie Élégance',
      description: 'Bijoux fins, montres de luxe et accessoires. Créations uniques et réparations.',
      shortDescription: 'Bijoux et montres de luxe',
      ownerId: shopOwners[6]._id,
      category: bijouxCategory._id,
      contact: { email: 'contact@bijouxelegance.fr', phone: '0178901234' },
      address: { location: 'Niveau 1, Espace Luxe', floor: '1' },
      status: 'approved',
      commission: 6,
      isFeatured: true,
      rating: { average: 4.9, count: 67 }
    },
    {
      name: 'Kids Paradise',
      description: 'Vêtements, jouets et accessoires pour enfants de 0 à 12 ans.',
      shortDescription: 'Tout pour les enfants',
      ownerId: shopOwners[7]._id,
      category: enfantsCategory._id,
      contact: { email: 'contact@kidsparadise.fr', phone: '0189012345' },
      address: { location: 'Niveau RDC, Espace Famille', floor: 'RDC' },
      status: 'approved',
      commission: 5,
      isFeatured: false,
      rating: { average: 4.5, count: 112 }
    },
    {
      name: 'Librairie Culture',
      description: 'Livres, BD, mangas, papeterie et jeux de société. Un monde de culture.',
      shortDescription: 'Livres et culture',
      ownerId: shopOwners[8]._id,
      category: livresCategory._id,
      contact: { email: 'contact@librairieculture.fr', phone: '0190123456' },
      address: { location: 'Niveau 2, Espace Culture', floor: '2' },
      status: 'approved',
      commission: 4,
      isFeatured: false,
      rating: { average: 4.7, count: 89 }
    },
    {
      name: 'Auto Plus',
      description: 'Accessoires automobiles, équipements moto et entretien véhicules.',
      shortDescription: 'Accessoires auto/moto',
      ownerId: shopOwners[9]._id,
      category: autoCategory._id,
      contact: { email: 'contact@autoplus.fr', phone: '0101234567' },
      address: { location: 'Niveau SS, Espace Auto', floor: 'SS' },
      status: 'approved',
      commission: 5,
      isFeatured: false,
      rating: { average: 4.2, count: 45 }
    }
  ]);

  // Assign boxes to shops
  for (let i = 0; i < shops.length && i < boxes.length; i++) {
    if (boxes[i].availability.status === 'usable') {
      boxes[i].currentShopId = shops[i]._id;
      await boxes[i].save();
    }
  }

  // Update users with shopId
  for (let i = 0; i < shopOwners.length && i < shops.length; i++) {
    shopOwners[i].shopId = shops[i]._id;
    await shopOwners[i].save();
  }

  console.log(`Created ${shops.length} shops`);
  return shops;
};

// Seed products (15 products)
const seedProducts = async (shops, categories) => {
  console.log('Seeding products...');

  const modeCategory = categories.find(c => c.name === 'Mode & Vêtements');
  const electroCategory = categories.find(c => c.name === 'Électronique');
  const decoCategory = categories.find(c => c.name === 'Maison & Décoration');
  const beauteCategory = categories.find(c => c.name === 'Beauté & Bien-être');
  const sportCategory = categories.find(c => c.name === 'Sports & Loisirs');

  // Define products with their category assignments
  const productData = [
    // Fashion products (3)
    {
      shopId: shops[0]._id,
      name: 'Robe d\'été Fleurie',
      description: 'Magnifique robe d\'été avec motif floral. Tissu léger et confortable.',
      shortDescription: 'Robe légère motif floral',
      basePrice: 59.99,
      compareAtPrice: 79.99,
      _categoryIds: [modeCategory._id],
      stock: 50,
      images: ['/uploads/products/robe-fleurie.jpg'],
      isActive: true,
      isFeatured: true,
      tags: ['été', 'robe', 'fleurs', 'femme'],
      variations: [
        { name: 'Taille', options: [
          { value: 'S', stock: 15, priceModifier: 0 },
          { value: 'M', stock: 20, priceModifier: 0 },
          { value: 'L', stock: 10, priceModifier: 0 },
          { value: 'XL', stock: 5, priceModifier: 5 }
        ]}
      ]
    },
    {
      shopId: shops[0]._id,
      name: 'Jean Slim Homme',
      description: 'Jean slim coupe moderne en denim stretch.',
      shortDescription: 'Jean slim stretch homme',
      basePrice: 69.99,
      _categoryIds: [modeCategory._id],
      stock: 80,
      images: ['/uploads/products/jean-slim.jpg'],
      isActive: true,
      tags: ['jean', 'homme', 'slim'],
      variations: [
        { name: 'Taille', options: [
          { value: '38', stock: 20, priceModifier: 0 },
          { value: '40', stock: 25, priceModifier: 0 },
          { value: '42', stock: 20, priceModifier: 0 },
          { value: '44', stock: 15, priceModifier: 0 }
        ]}
      ]
    },
    {
      shopId: shops[0]._id,
      name: 'Sneakers Urban',
      description: 'Baskets urbaines au design moderne.',
      shortDescription: 'Baskets confortables',
      basePrice: 89.99,
      _categoryIds: [modeCategory._id],
      stock: 40,
      images: ['/uploads/products/sneakers.jpg'],
      isActive: true,
      isFeatured: true,
      tags: ['chaussures', 'sneakers', 'urban']
    },
    // Tech products (3)
    {
      shopId: shops[1]._id,
      name: 'Smartphone Pro Max',
      description: 'Smartphone dernière génération avec écran AMOLED 6.7".',
      shortDescription: 'Smartphone haut de gamme',
      basePrice: 999.99,
      _categoryIds: [electroCategory._id],
      stock: 25,
      images: ['/uploads/products/smartphone.jpg'],
      isActive: true,
      isFeatured: true,
      tags: ['smartphone', 'mobile', 'high-tech'],
      variations: [
        { name: 'Stockage', options: [
          { value: '128 Go', stock: 10, priceModifier: 0 },
          { value: '256 Go', stock: 10, priceModifier: 100 },
          { value: '512 Go', stock: 5, priceModifier: 200 }
        ]}
      ]
    },
    {
      shopId: shops[1]._id,
      name: 'Écouteurs sans fil Pro',
      description: 'Écouteurs Bluetooth avec réduction de bruit active.',
      shortDescription: 'Écouteurs Bluetooth ANC',
      basePrice: 199.99,
      compareAtPrice: 249.99,
      _categoryIds: [electroCategory._id],
      stock: 60,
      images: ['/uploads/products/ecouteurs.jpg'],
      isActive: true,
      isFeatured: true,
      tags: ['écouteurs', 'bluetooth', 'audio']
    },
    {
      shopId: shops[1]._id,
      name: 'Ordinateur Portable 15"',
      description: 'Ordinateur portable performant. Processeur i7, 16Go RAM, SSD 512Go.',
      shortDescription: 'PC portable i7 16Go',
      basePrice: 1299.99,
      _categoryIds: [electroCategory._id],
      stock: 15,
      images: ['/uploads/products/laptop.jpg'],
      isActive: true,
      tags: ['ordinateur', 'laptop', 'pc']
    },
    // Deco products (3)
    {
      shopId: shops[2]._id,
      name: 'Lampe de Table Design',
      description: 'Lampe de table au design scandinave.',
      shortDescription: 'Lampe design scandinave',
      basePrice: 79.99,
      _categoryIds: [decoCategory._id],
      stock: 30,
      images: ['/uploads/products/lampe.jpg'],
      isActive: true,
      isFeatured: true,
      tags: ['lampe', 'décoration', 'scandinave']
    },
    {
      shopId: shops[2]._id,
      name: 'Coussin Velours',
      description: 'Coussin décoratif en velours doux.',
      shortDescription: 'Coussin velours déco',
      basePrice: 29.99,
      _categoryIds: [decoCategory._id],
      stock: 100,
      images: ['/uploads/products/coussin.jpg'],
      isActive: true,
      tags: ['coussin', 'décoration', 'velours']
    },
    {
      shopId: shops[2]._id,
      name: 'Miroir Rond Doré',
      description: 'Miroir mural rond avec cadre doré. Diamètre 60cm.',
      shortDescription: 'Miroir mural rond',
      basePrice: 149.99,
      _categoryIds: [decoCategory._id],
      stock: 20,
      images: ['/uploads/products/miroir.jpg'],
      isActive: true,
      tags: ['miroir', 'décoration', 'doré']
    },
    // Beauty products (3)
    {
      shopId: shops[3]._id,
      name: 'Crème Hydratante Bio',
      description: 'Crème hydratante naturelle aux ingrédients biologiques.',
      shortDescription: 'Crème bio hydratante',
      basePrice: 34.99,
      _categoryIds: [beauteCategory._id],
      stock: 45,
      images: ['/uploads/products/creme.jpg'],
      isActive: true,
      isFeatured: true,
      tags: ['beauté', 'bio', 'soin']
    },
    {
      shopId: shops[3]._id,
      name: 'Parfum Élégance',
      description: 'Parfum féminin aux notes florales et boisées.',
      shortDescription: 'Parfum floral boisé',
      basePrice: 89.99,
      _categoryIds: [beauteCategory._id],
      stock: 30,
      images: ['/uploads/products/parfum.jpg'],
      isActive: true,
      tags: ['parfum', 'beauté', 'femme']
    },
    {
      shopId: shops[3]._id,
      name: 'Kit Maquillage Complet',
      description: 'Palette de maquillage professionnelle avec 24 couleurs.',
      shortDescription: 'Palette maquillage pro',
      basePrice: 49.99,
      _categoryIds: [beauteCategory._id],
      stock: 25,
      images: ['/uploads/products/maquillage.jpg'],
      isActive: true,
      tags: ['maquillage', 'beauté', 'palette']
    },
    // Sport products (3)
    {
      shopId: shops[5]._id,
      name: 'Tapis de Yoga Premium',
      description: 'Tapis de yoga antidérapant haute densité.',
      shortDescription: 'Tapis yoga antidérapant',
      basePrice: 39.99,
      _categoryIds: [sportCategory._id],
      stock: 50,
      images: ['/uploads/products/tapis-yoga.jpg'],
      isActive: true,
      tags: ['yoga', 'fitness', 'sport']
    },
    {
      shopId: shops[5]._id,
      name: 'Ballon de Football Pro',
      description: 'Ballon de football officiel taille 5.',
      shortDescription: 'Ballon foot taille 5',
      basePrice: 29.99,
      _categoryIds: [sportCategory._id],
      stock: 40,
      images: ['/uploads/products/ballon.jpg'],
      isActive: true,
      tags: ['football', 'sport', 'ballon']
    },
    {
      shopId: shops[5]._id,
      name: 'Haltères Ajustables 20kg',
      description: 'Set d\'haltères ajustables de 2 à 20kg.',
      shortDescription: 'Haltères ajustables',
      basePrice: 149.99,
      _categoryIds: [sportCategory._id],
      stock: 20,
      images: ['/uploads/products/halteres.jpg'],
      isActive: true,
      isFeatured: true,
      tags: ['musculation', 'fitness', 'haltères']
    }
  ];

  // Extract category assignments and create products without categories
  const categoryAssignments = productData.map(p => p._categoryIds);
  const productsToCreate = productData.map(({ _categoryIds, ...rest }) => rest);

  const products = await Product.create(productsToCreate);

  // Create CategoryProduct associations
  const categoryProductData = [];
  products.forEach((product, index) => {
    const categoryIds = categoryAssignments[index];
    categoryIds.forEach((categoryId, order) => {
      categoryProductData.push({
        categoryId,
        productId: product._id,
        order,
        isFeatured: product.isFeatured || false
      });
    });
  });

  await CategoryProduct.create(categoryProductData);

  console.log(`Created ${products.length} products with ${categoryProductData.length} category associations`);
  return products;
};

// Seed promotions (10 promotions)
const seedPromotions = async (shops) => {
  console.log('Seeding promotions...');

  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const promotions = await Promotion.create([
    {
      shopId: shops[0]._id,
      code: 'BIENVENUE10',
      name: 'Bienvenue !',
      description: '10% de réduction sur votre première commande',
      type: 'percentage',
      value: 10,
      minPurchase: 30,
      startDate: now,
      endDate: nextMonth,
      isActive: true,
      isPublic: true,
      conditions: { firstOrderOnly: true }
    },
    {
      shopId: shops[1]._id,
      code: 'TECH20',
      name: 'Promo Tech',
      description: '20€ de réduction dès 100€ d\'achat',
      type: 'fixed',
      value: 20,
      minPurchase: 100,
      startDate: now,
      endDate: nextMonth,
      isActive: true,
      usageLimit: 100
    },
    {
      shopId: shops[2]._id,
      code: 'DECO15',
      name: 'Promo Déco',
      description: '15% sur toute la décoration',
      type: 'percentage',
      value: 15,
      maxDiscount: 50,
      startDate: now,
      endDate: nextMonth,
      isActive: true
    },
    {
      shopId: shops[3]._id,
      code: 'BEAUTE25',
      name: 'Beauté en Fête',
      description: '25% sur les soins du visage',
      type: 'percentage',
      value: 25,
      minPurchase: 50,
      startDate: now,
      endDate: nextWeek,
      isActive: true
    },
    {
      shopId: shops[4]._id,
      code: 'GOURMET10',
      name: 'Saveurs du Terroir',
      description: '10€ offerts dès 80€ d\'achat',
      type: 'fixed',
      value: 10,
      minPurchase: 80,
      startDate: now,
      endDate: nextMonth,
      isActive: true
    },
    {
      shopId: shops[5]._id,
      code: 'SPORT30',
      name: 'Sport Intensif',
      description: '30% sur les équipements fitness',
      type: 'percentage',
      value: 30,
      maxDiscount: 100,
      startDate: now,
      endDate: nextMonth,
      isActive: true
    },
    {
      shopId: shops[6]._id,
      code: 'BIJOUX50',
      name: 'Élégance',
      description: '50€ de réduction dès 300€',
      type: 'fixed',
      value: 50,
      minPurchase: 300,
      startDate: now,
      endDate: nextMonth,
      isActive: true
    },
    {
      shopId: shops[7]._id,
      code: 'KIDS20',
      name: 'Promo Enfants',
      description: '20% sur tous les jouets',
      type: 'percentage',
      value: 20,
      startDate: now,
      endDate: nextMonth,
      isActive: true
    },
    {
      shopId: shops[8]._id,
      code: 'LECTURE15',
      name: 'Amoureux des Livres',
      description: '15% sur les nouveautés',
      type: 'percentage',
      value: 15,
      minPurchase: 25,
      startDate: now,
      endDate: nextMonth,
      isActive: true
    },
    {
      shopId: shops[9]._id,
      code: 'AUTO10',
      name: 'Promo Auto',
      description: '10% sur les accessoires auto',
      type: 'percentage',
      value: 10,
      startDate: now,
      endDate: nextMonth,
      isActive: true
    }
  ]);

  console.log(`Created ${promotions.length} promotions`);
  return promotions;
};

// Seed coupons (10 coupons)
const seedCoupons = async (shops, users) => {
  console.log('Seeding coupons...');

  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const adminUser = users.find(u => u.role === 'admin');

  const coupons = await Coupon.create([
    {
      shopId: null, // Coupon global
      code: 'WELCOME2024',
      name: 'Bienvenue 2024',
      description: 'Coupon de bienvenue pour les nouveaux clients',
      type: 'percentage',
      value: 15,
      conditions: { minOrderAmount: 50, perCustomerLimit: 1, firstOrderOnly: true },
      usage: { totalLimit: 500 },
      validity: { startDate: now, endDate: nextMonth },
      isActive: true,
      createdBy: adminUser._id
    },
    {
      shopId: shops[0]._id,
      code: 'FASHION20',
      name: 'Mode été',
      description: '20% sur la collection été',
      type: 'percentage',
      value: 20,
      conditions: { minOrderAmount: 80, maxDiscount: 50 },
      usage: { totalLimit: 100 },
      validity: { startDate: now, endDate: nextMonth },
      isActive: true,
      createdBy: shops[0].ownerId
    },
    {
      shopId: shops[1]._id,
      code: 'TECHFLASH',
      name: 'Flash Tech',
      description: 'Vente flash high-tech',
      type: 'fixed_amount',
      value: 50,
      conditions: { minOrderAmount: 200 },
      usage: { totalLimit: 50 },
      validity: { startDate: now, endDate: nextMonth, isFlashPromotion: true, flashStartTime: '10:00', flashEndTime: '18:00' },
      isActive: true,
      createdBy: shops[1].ownerId
    },
    {
      shopId: shops[2]._id,
      code: 'DECOLOVE',
      name: 'Amour de la Déco',
      description: 'Réduction spéciale décoration',
      type: 'percentage',
      value: 12,
      conditions: { minOrderAmount: 100 },
      validity: { startDate: now, endDate: nextMonth },
      isActive: true,
      createdBy: shops[2].ownerId
    },
    {
      shopId: shops[3]._id,
      code: 'WELLNESS',
      name: 'Bien-être',
      description: 'Coupon bien-être et beauté',
      type: 'percentage',
      value: 18,
      conditions: { minOrderAmount: 60 },
      validity: { startDate: now, endDate: nextMonth },
      isActive: true,
      createdBy: shops[3].ownerId
    },
    {
      shopId: null,
      code: 'LIVRAISON',
      name: 'Livraison gratuite',
      description: 'Livraison offerte',
      type: 'free_shipping',
      value: 0,
      conditions: { minOrderAmount: 150 },
      validity: { startDate: now, endDate: nextMonth },
      isActive: true,
      createdBy: adminUser._id
    },
    {
      shopId: shops[5]._id,
      code: 'FIT25',
      name: 'Fitness',
      description: '25% sur les équipements fitness',
      type: 'percentage',
      value: 25,
      conditions: { minOrderAmount: 100 },
      usage: { totalLimit: 75 },
      validity: { startDate: now, endDate: nextMonth },
      isActive: true,
      createdBy: shops[5].ownerId
    },
    {
      shopId: shops[6]._id,
      code: 'LUXE100',
      name: 'Luxe VIP',
      description: '100€ offerts pour les achats VIP',
      type: 'fixed_amount',
      value: 100,
      conditions: { minOrderAmount: 500, perCustomerLimit: 2 },
      usage: { totalLimit: 20 },
      validity: { startDate: now, endDate: nextMonth },
      isActive: true,
      createdBy: shops[6].ownerId
    },
    {
      shopId: shops[7]._id,
      code: 'NOEL2024',
      name: 'Noël Enfants',
      description: 'Réduction spéciale Noël',
      type: 'percentage',
      value: 20,
      conditions: { minOrderAmount: 50 },
      validity: { startDate: now, endDate: nextMonth },
      isActive: true,
      createdBy: shops[7].ownerId
    },
    {
      shopId: shops[8]._id,
      code: 'LIVRE10',
      name: 'Passion Lecture',
      description: '10€ offerts sur les livres',
      type: 'fixed_amount',
      value: 10,
      conditions: { minOrderAmount: 40 },
      validity: { startDate: now, endDate: nextMonth },
      isActive: true,
      createdBy: shops[8].ownerId
    }
  ]);

  console.log(`Created ${coupons.length} coupons`);
  return coupons;
};

// Seed orders (12 orders)
const seedOrders = async (users, shops, products) => {
  console.log('Seeding orders...');

  const clients = users.filter(u => u.role === 'client');

  const orders = await Order.create([
    {
      userId: clients[0]._id,
      items: [{
        productId: products[0]._id,
        shopId: shops[0]._id,
        name: products[0].name,
        quantity: 1,
        unitPrice: products[0].basePrice,
        total: products[0].basePrice,
        variation: { variationName: 'Taille', optionValue: 'M' }
      }],
      status: 'delivered',
      deliveryMethod: 'pickup',
      subtotal: products[0].basePrice,
      deliveryFee: 0,
      discount: 0,
      total: products[0].basePrice,
      payment: { method: 'card', status: 'completed', transactionId: 'TXN_001', paidAt: new Date() },
      statusHistory: [
        { status: 'pending', timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        { status: 'delivered', timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) }
      ]
    },
    {
      userId: clients[1]._id,
      items: [{
        productId: products[3]._id,
        shopId: shops[1]._id,
        name: products[3].name,
        quantity: 1,
        unitPrice: products[3].basePrice,
        total: products[3].basePrice
      }],
      status: 'preparing',
      deliveryMethod: 'delivery',
      deliveryAddress: clients[1].addresses[0],
      subtotal: products[3].basePrice,
      deliveryFee: 5,
      discount: 0,
      total: products[3].basePrice + 5,
      payment: { method: 'card', status: 'completed', transactionId: 'TXN_002', paidAt: new Date() },
      statusHistory: [{ status: 'pending', timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) }]
    },
    {
      userId: clients[2]._id,
      items: [{
        productId: products[6]._id,
        shopId: shops[2]._id,
        name: products[6].name,
        quantity: 2,
        unitPrice: products[6].basePrice,
        total: products[6].basePrice * 2
      }],
      status: 'confirmed',
      deliveryMethod: 'pickup',
      subtotal: products[6].basePrice * 2,
      deliveryFee: 0,
      discount: 10,
      total: products[6].basePrice * 2 - 10,
      payment: { method: 'card', status: 'completed', transactionId: 'TXN_003', paidAt: new Date() },
      statusHistory: [{ status: 'pending', timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) }]
    },
    {
      userId: clients[3]._id,
      items: [{
        productId: products[9]._id,
        shopId: shops[3]._id,
        name: products[9].name,
        quantity: 1,
        unitPrice: products[9].basePrice,
        total: products[9].basePrice
      }],
      status: 'delivered',
      deliveryMethod: 'delivery',
      deliveryAddress: clients[3].addresses[0],
      subtotal: products[9].basePrice,
      deliveryFee: 5,
      discount: 0,
      total: products[9].basePrice + 5,
      payment: { method: 'cash', status: 'completed', paidAt: new Date() },
      statusHistory: [{ status: 'delivered', timestamp: new Date() }]
    },
    {
      userId: clients[4]._id,
      items: [{
        productId: products[12]._id,
        shopId: shops[5]._id,
        name: products[12].name,
        quantity: 1,
        unitPrice: products[12].basePrice,
        total: products[12].basePrice
      }],
      status: 'pending',
      deliveryMethod: 'pickup',
      subtotal: products[12].basePrice,
      deliveryFee: 0,
      discount: 0,
      total: products[12].basePrice,
      payment: { method: 'card', status: 'pending' },
      statusHistory: [{ status: 'pending', timestamp: new Date() }]
    },
    {
      userId: clients[5]._id,
      items: [{
        productId: products[1]._id,
        shopId: shops[0]._id,
        name: products[1].name,
        quantity: 1,
        unitPrice: products[1].basePrice,
        total: products[1].basePrice
      }],
      status: 'shipped',
      deliveryMethod: 'delivery',
      deliveryAddress: clients[5].addresses[0],
      subtotal: products[1].basePrice,
      deliveryFee: 7,
      discount: 5,
      total: products[1].basePrice + 7 - 5,
      payment: { method: 'card', status: 'completed', transactionId: 'TXN_006', paidAt: new Date() },
      statusHistory: [{ status: 'shipped', timestamp: new Date() }]
    },
    {
      userId: clients[6]._id,
      items: [{
        productId: products[4]._id,
        shopId: shops[1]._id,
        name: products[4].name,
        quantity: 1,
        unitPrice: products[4].basePrice,
        total: products[4].basePrice
      }],
      status: 'delivered',
      deliveryMethod: 'pickup',
      subtotal: products[4].basePrice,
      deliveryFee: 0,
      discount: 0,
      total: products[4].basePrice,
      payment: { method: 'card', status: 'completed', transactionId: 'TXN_007', paidAt: new Date() },
      statusHistory: [{ status: 'delivered', timestamp: new Date() }]
    },
    {
      userId: clients[7]._id,
      items: [{
        productId: products[7]._id,
        shopId: shops[2]._id,
        name: products[7].name,
        quantity: 3,
        unitPrice: products[7].basePrice,
        total: products[7].basePrice * 3
      }],
      status: 'ready',
      deliveryMethod: 'pickup',
      subtotal: products[7].basePrice * 3,
      deliveryFee: 0,
      discount: 0,
      total: products[7].basePrice * 3,
      payment: { method: 'card', status: 'completed', transactionId: 'TXN_008', paidAt: new Date() },
      statusHistory: [{ status: 'ready', timestamp: new Date() }]
    },
    {
      userId: clients[8]._id,
      items: [{
        productId: products[10]._id,
        shopId: shops[3]._id,
        name: products[10].name,
        quantity: 1,
        unitPrice: products[10].basePrice,
        total: products[10].basePrice
      }],
      status: 'cancelled',
      deliveryMethod: 'delivery',
      deliveryAddress: clients[8].addresses[0],
      subtotal: products[10].basePrice,
      deliveryFee: 5,
      discount: 0,
      total: products[10].basePrice + 5,
      payment: { method: 'card', status: 'refunded' },
      statusHistory: [{ status: 'cancelled', timestamp: new Date() }]
    },
    {
      userId: clients[9]._id,
      items: [{
        productId: products[14]._id,
        shopId: shops[5]._id,
        name: products[14].name,
        quantity: 1,
        unitPrice: products[14].basePrice,
        total: products[14].basePrice
      }],
      status: 'delivered',
      deliveryMethod: 'pickup',
      subtotal: products[14].basePrice,
      deliveryFee: 0,
      discount: 15,
      total: products[14].basePrice - 15,
      payment: { method: 'card', status: 'completed', transactionId: 'TXN_010', paidAt: new Date() },
      statusHistory: [{ status: 'delivered', timestamp: new Date() }]
    },
    {
      userId: clients[0]._id,
      items: [{
        productId: products[2]._id,
        shopId: shops[0]._id,
        name: products[2].name,
        quantity: 1,
        unitPrice: products[2].basePrice,
        total: products[2].basePrice
      }],
      status: 'confirmed',
      deliveryMethod: 'delivery',
      deliveryAddress: clients[0].addresses[0],
      subtotal: products[2].basePrice,
      deliveryFee: 5,
      discount: 0,
      total: products[2].basePrice + 5,
      payment: { method: 'card', status: 'completed', transactionId: 'TXN_011', paidAt: new Date() },
      statusHistory: [{ status: 'confirmed', timestamp: new Date() }]
    },
    {
      userId: clients[1]._id,
      items: [{
        productId: products[5]._id,
        shopId: shops[1]._id,
        name: products[5].name,
        quantity: 1,
        unitPrice: products[5].basePrice,
        total: products[5].basePrice
      }],
      status: 'pending',
      deliveryMethod: 'pickup',
      subtotal: products[5].basePrice,
      deliveryFee: 0,
      discount: 0,
      total: products[5].basePrice,
      payment: { method: 'card', status: 'pending' },
      statusHistory: [{ status: 'pending', timestamp: new Date() }]
    }
  ]);

  console.log(`Created ${orders.length} orders`);
  return orders;
};

// Seed carts (10 carts)
const seedCarts = async (users, products, shops) => {
  console.log('Seeding carts...');

  const clients = users.filter(u => u.role === 'client');

  const carts = await Cart.create([
    {
      userId: clients[0]._id,
      items: [
        { productId: products[0]._id, shopId: shops[0]._id, quantity: 2 },
        { productId: products[1]._id, shopId: shops[0]._id, quantity: 1 }
      ],
      metadata: { source: 'web' }
    },
    {
      userId: clients[1]._id,
      items: [
        { productId: products[3]._id, shopId: shops[1]._id, quantity: 1 }
      ],
      metadata: { source: 'mobile' }
    },
    {
      userId: clients[2]._id,
      items: [
        { productId: products[6]._id, shopId: shops[2]._id, quantity: 1 },
        { productId: products[7]._id, shopId: shops[2]._id, quantity: 2 }
      ],
      metadata: { source: 'web' }
    },
    {
      userId: clients[3]._id,
      items: [
        { productId: products[9]._id, shopId: shops[3]._id, quantity: 1 }
      ],
      metadata: { source: 'web' }
    },
    {
      userId: clients[4]._id,
      items: [
        { productId: products[12]._id, shopId: shops[5]._id, quantity: 1 },
        { productId: products[13]._id, shopId: shops[5]._id, quantity: 2 }
      ],
      metadata: { source: 'mobile' }
    },
    {
      userId: clients[5]._id,
      items: [
        { productId: products[2]._id, shopId: shops[0]._id, quantity: 1 }
      ],
      metadata: { source: 'web' }
    },
    {
      userId: clients[6]._id,
      items: [
        { productId: products[4]._id, shopId: shops[1]._id, quantity: 1 }
      ],
      metadata: { source: 'web' }
    },
    {
      userId: clients[7]._id,
      items: [
        { productId: products[8]._id, shopId: shops[2]._id, quantity: 1 }
      ],
      metadata: { source: 'mobile' }
    },
    {
      userId: clients[8]._id,
      items: [
        { productId: products[10]._id, shopId: shops[3]._id, quantity: 2 }
      ],
      metadata: { source: 'web' }
    },
    {
      userId: clients[9]._id,
      items: [
        { productId: products[14]._id, shopId: shops[5]._id, quantity: 1 }
      ],
      metadata: { source: 'web' }
    }
  ]);

  console.log(`Created ${carts.length} carts`);
  return carts;
};

// Seed tickets (12 tickets)
const seedTickets = async (users, shops, orders) => {
  console.log('Seeding tickets...');

  const clients = users.filter(u => u.role === 'client');
  const admin = users.find(u => u.role === 'admin');

  const tickets = await Ticket.create([
    {
      userId: clients[0]._id,
      shopId: shops[0]._id,
      orderId: orders[0]._id,
      subject: 'Problème de taille sur ma commande',
      category: 'order',
      messages: [{ senderId: clients[0]._id, senderRole: 'client', content: 'La taille M est trop petite pour moi.' }],
      status: 'open',
      priority: 'medium'
    },
    {
      userId: clients[1]._id,
      shopId: shops[1]._id,
      subject: 'Question sur la garantie',
      category: 'product',
      messages: [{ senderId: clients[1]._id, senderRole: 'client', content: 'Quelle est la durée de garantie du smartphone ?' }],
      status: 'waiting_customer',
      priority: 'low'
    },
    {
      userId: clients[2]._id,
      shopId: shops[2]._id,
      subject: 'Livraison en retard',
      category: 'delivery',
      messages: [{ senderId: clients[2]._id, senderRole: 'client', content: 'Ma commande devait arriver hier.' }],
      status: 'in_progress',
      priority: 'high',
      assignedTo: admin._id
    },
    {
      userId: clients[3]._id,
      shopId: shops[3]._id,
      subject: 'Demande de remboursement',
      category: 'refund',
      messages: [{ senderId: clients[3]._id, senderRole: 'client', content: 'Je souhaite être remboursé.' }],
      status: 'open',
      priority: 'urgent'
    },
    {
      userId: clients[4]._id,
      shopId: shops[4]._id,
      subject: 'Produit endommagé',
      category: 'product',
      messages: [{ senderId: clients[4]._id, senderRole: 'client', content: 'Le produit reçu était endommagé.' }],
      status: 'resolved',
      priority: 'high',
      resolution: { resolvedBy: admin._id, resolvedAt: new Date(), note: 'Remplacement envoyé' }
    },
    {
      userId: clients[5]._id,
      shopId: shops[5]._id,
      subject: 'Question sur les tailles',
      category: 'product',
      messages: [{ senderId: clients[5]._id, senderRole: 'client', content: 'Comment choisir ma taille ?' }],
      status: 'closed',
      priority: 'low'
    },
    {
      userId: clients[6]._id,
      shopId: shops[6]._id,
      subject: 'Problème de paiement',
      category: 'payment',
      messages: [{ senderId: clients[6]._id, senderRole: 'client', content: 'Mon paiement a été débité deux fois.' }],
      status: 'in_progress',
      priority: 'urgent',
      assignedTo: admin._id
    },
    {
      userId: clients[7]._id,
      shopId: shops[7]._id,
      subject: 'Échange de produit',
      category: 'order',
      messages: [{ senderId: clients[7]._id, senderRole: 'client', content: 'Je souhaite échanger mon article.' }],
      status: 'waiting_shop',
      priority: 'medium'
    },
    {
      userId: clients[8]._id,
      shopId: shops[8]._id,
      subject: 'Code promo non appliqué',
      category: 'other',
      messages: [{ senderId: clients[8]._id, senderRole: 'client', content: 'Mon code promo n\'a pas fonctionné.' }],
      status: 'open',
      priority: 'low'
    },
    {
      userId: clients[9]._id,
      shopId: shops[9]._id,
      subject: 'Produit manquant',
      category: 'order',
      messages: [{ senderId: clients[9]._id, senderRole: 'client', content: 'Il manque un article dans ma commande.' }],
      status: 'in_progress',
      priority: 'high'
    },
    {
      userId: clients[0]._id,
      shopId: shops[0]._id,
      subject: 'Question générale',
      category: 'other',
      messages: [{ senderId: clients[0]._id, senderRole: 'client', content: 'Quels sont vos horaires d\'ouverture ?' }],
      status: 'resolved',
      priority: 'low',
      resolution: { resolvedBy: admin._id, resolvedAt: new Date(), note: 'Information fournie' }
    },
    {
      userId: clients[1]._id,
      shopId: shops[1]._id,
      subject: 'Suivi de commande',
      category: 'delivery',
      messages: [{ senderId: clients[1]._id, senderRole: 'client', content: 'Où en est ma commande ?' }],
      status: 'open',
      priority: 'medium'
    }
  ]);

  console.log(`Created ${tickets.length} tickets`);
  return tickets;
};

// Seed notifications (15 notifications)
const seedNotifications = async (users, orders, shops) => {
  console.log('Seeding notifications...');

  const clients = users.filter(u => u.role === 'client');
  const shopOwners = users.filter(u => u.role === 'shop');

  const notifications = await Notification.create([
    { userId: clients[0]._id, type: 'order_delivered', title: 'Commande livrée', message: 'Votre commande a été livrée avec succès.', data: { orderId: orders[0]._id } },
    { userId: clients[1]._id, type: 'order_preparing', title: 'Commande en préparation', message: 'Votre commande est en cours de préparation.', data: { orderId: orders[1]._id } },
    { userId: clients[2]._id, type: 'order_confirmed', title: 'Commande confirmée', message: 'Votre commande a été confirmée.', data: { orderId: orders[2]._id } },
    { userId: shopOwners[0]._id, type: 'new_order', title: 'Nouvelle commande', message: 'Vous avez reçu une nouvelle commande.', data: { shopId: shops[0]._id } },
    { userId: shopOwners[1]._id, type: 'new_order', title: 'Nouvelle commande', message: 'Une nouvelle commande attend votre confirmation.', data: { shopId: shops[1]._id } },
    { userId: clients[3]._id, type: 'order_delivered', title: 'Commande livrée', message: 'Votre colis a été livré.', data: { orderId: orders[3]._id } },
    { userId: clients[4]._id, type: 'order_placed', title: 'Commande passée', message: 'Votre commande a été enregistrée.', data: { orderId: orders[4]._id } },
    { userId: shopOwners[2]._id, type: 'low_stock', title: 'Stock faible', message: 'Attention : stock faible sur certains produits.', data: { shopId: shops[2]._id }, priority: 'high' },
    { userId: clients[5]._id, type: 'order_shipped', title: 'Commande expédiée', message: 'Votre commande a été expédiée.', data: { orderId: orders[5]._id } },
    { userId: clients[6]._id, type: 'order_delivered', title: 'Commande livrée', message: 'Commande récupérée avec succès.', data: { orderId: orders[6]._id } },
    { userId: shopOwners[3]._id, type: 'ticket_update', title: 'Nouveau ticket', message: 'Un client a ouvert un ticket de support.' },
    { userId: clients[7]._id, type: 'order_ready', title: 'Commande prête', message: 'Votre commande est prête à être récupérée.', data: { orderId: orders[7]._id } },
    { userId: clients[8]._id, type: 'order_cancelled', title: 'Commande annulée', message: 'Votre commande a été annulée.', data: { orderId: orders[8]._id } },
    { userId: shopOwners[4]._id, type: 'promotion_expiring', title: 'Promotion expirante', message: 'Votre promotion expire bientôt.', priority: 'medium' },
    { userId: clients[9]._id, type: 'order_delivered', title: 'Commande livrée', message: 'Merci pour votre achat !', data: { orderId: orders[9]._id } }
  ]);

  console.log(`Created ${notifications.length} notifications`);
  return notifications;
};

// Seed sellers (12 sellers)
const seedSellers = async (shops) => {
  console.log('Seeding sellers...');

  const sellers = await Seller.create([
    { firstName: 'Alice', lastName: 'Vendeur', email: 'alice@fashionavenue.fr', phone: '0611111111', shopId: shops[0]._id, permissions: { sales: true, stock: true, orders: true }, status: 'active' },
    { firstName: 'Bob', lastName: 'Assistant', email: 'bob@fashionavenue.fr', phone: '0611111112', shopId: shops[0]._id, permissions: { sales: true, orders: true }, status: 'active' },
    { firstName: 'Charlie', lastName: 'Tech', email: 'charlie@techworld.fr', phone: '0622222221', shopId: shops[1]._id, permissions: { sales: true, stock: true, cashRegister: true }, status: 'active' },
    { firstName: 'Diana', lastName: 'Support', email: 'diana@techworld.fr', phone: '0622222222', shopId: shops[1]._id, permissions: { sales: true, customers: true }, status: 'active' },
    { firstName: 'Eva', lastName: 'Déco', email: 'eva@maisonstyle.fr', phone: '0633333331', shopId: shops[2]._id, permissions: { sales: true, stock: true }, status: 'active' },
    { firstName: 'Frank', lastName: 'Design', email: 'frank@maisonstyle.fr', phone: '0633333332', shopId: shops[2]._id, permissions: { sales: true }, status: 'on_leave' },
    { firstName: 'Grace', lastName: 'Beauté', email: 'grace@beautezen.fr', phone: '0644444441', shopId: shops[3]._id, permissions: { sales: true, stock: true, orders: true }, status: 'active' },
    { firstName: 'Henry', lastName: 'Soins', email: 'henry@beautezen.fr', phone: '0644444442', shopId: shops[3]._id, permissions: { sales: true }, status: 'active' },
    { firstName: 'Irene', lastName: 'Gourmet', email: 'irene@epiceriefine.fr', phone: '0655555551', shopId: shops[4]._id, permissions: { sales: true, stock: true }, status: 'active' },
    { firstName: 'Jack', lastName: 'Sport', email: 'jack@sportpassion.fr', phone: '0666666661', shopId: shops[5]._id, permissions: { sales: true, stock: true, orders: true, reports: true }, status: 'active' },
    { firstName: 'Kate', lastName: 'Fitness', email: 'kate@sportpassion.fr', phone: '0666666662', shopId: shops[5]._id, permissions: { sales: true }, status: 'active' },
    { firstName: 'Louis', lastName: 'Bijoux', email: 'louis@bijouxelegance.fr', phone: '0677777771', shopId: shops[6]._id, permissions: { sales: true, stock: true, cashRegister: true }, status: 'active' }
  ]);

  console.log(`Created ${sellers.length} sellers`);
  return sellers;
};

// Seed reservations (12 reservations)
const seedReservations = async (users, shops, products) => {
  console.log('Seeding reservations...');

  const clients = users.filter(u => u.role === 'client');
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const reservations = await Reservation.create([
    {
      userId: clients[0]._id,
      shopId: shops[0]._id,
      items: [{ productId: products[0]._id, name: products[0].name, quantity: 1, unitPrice: products[0].basePrice }],
      type: 'pay_at_pickup',
      status: 'confirmed',
      pickupDetails: { scheduledDate: tomorrow, scheduledTimeSlot: { start: '10:00', end: '12:00' } },
      subtotal: products[0].basePrice,
      total: products[0].basePrice,
      expiresAt: nextWeek
    },
    {
      userId: clients[1]._id,
      shopId: shops[1]._id,
      items: [{ productId: products[3]._id, name: products[3].name, quantity: 1, unitPrice: products[3].basePrice }],
      type: 'paid_in_advance',
      status: 'ready',
      pickupDetails: { scheduledDate: tomorrow, scheduledTimeSlot: { start: '14:00', end: '16:00' } },
      payment: { status: 'paid', method: 'card', paidAt: now },
      subtotal: products[3].basePrice,
      total: products[3].basePrice,
      expiresAt: nextWeek
    },
    {
      userId: clients[2]._id,
      shopId: shops[2]._id,
      items: [{ productId: products[6]._id, name: products[6].name, quantity: 2, unitPrice: products[6].basePrice }],
      type: 'pay_at_pickup',
      status: 'pending',
      pickupDetails: { scheduledDate: nextWeek },
      subtotal: products[6].basePrice * 2,
      total: products[6].basePrice * 2,
      expiresAt: new Date(nextWeek.getTime() + 3 * 24 * 60 * 60 * 1000)
    },
    {
      userId: clients[3]._id,
      shopId: shops[3]._id,
      items: [{ productId: products[9]._id, name: products[9].name, quantity: 1, unitPrice: products[9].basePrice }],
      type: 'paid_in_advance',
      status: 'collected',
      pickupDetails: { scheduledDate: new Date(now.getTime() - 24 * 60 * 60 * 1000), actualPickupDate: now },
      payment: { status: 'paid', method: 'online', paidAt: new Date(now.getTime() - 48 * 60 * 60 * 1000) },
      subtotal: products[9].basePrice,
      total: products[9].basePrice,
      expiresAt: now
    },
    {
      userId: clients[4]._id,
      shopId: shops[4]._id,
      items: [{ productId: products[0]._id, name: products[0].name, quantity: 1, unitPrice: products[0].basePrice }],
      type: 'pay_at_pickup',
      status: 'cancelled',
      pickupDetails: { scheduledDate: tomorrow },
      subtotal: products[0].basePrice,
      total: products[0].basePrice,
      expiresAt: nextWeek,
      cancelledBy: 'customer',
      cancellationReason: 'Changement de plans'
    },
    {
      userId: clients[5]._id,
      shopId: shops[5]._id,
      items: [{ productId: products[12]._id, name: products[12].name, quantity: 1, unitPrice: products[12].basePrice }],
      type: 'pay_at_pickup',
      status: 'confirmed',
      pickupDetails: { scheduledDate: tomorrow, scheduledTimeSlot: { start: '09:00', end: '11:00' } },
      subtotal: products[12].basePrice,
      total: products[12].basePrice,
      expiresAt: nextWeek
    },
    {
      userId: clients[6]._id,
      shopId: shops[6]._id,
      items: [{ productId: products[0]._id, name: products[0].name, quantity: 1, unitPrice: products[0].basePrice }],
      type: 'paid_in_advance',
      status: 'ready',
      pickupDetails: { scheduledDate: tomorrow },
      payment: { status: 'paid', method: 'card', paidAt: now },
      subtotal: products[0].basePrice,
      total: products[0].basePrice,
      expiresAt: nextWeek
    },
    {
      userId: clients[7]._id,
      shopId: shops[7]._id,
      items: [{ productId: products[0]._id, name: products[0].name, quantity: 2, unitPrice: products[0].basePrice }],
      type: 'pay_at_pickup',
      status: 'pending',
      pickupDetails: { scheduledDate: nextWeek },
      subtotal: products[0].basePrice * 2,
      total: products[0].basePrice * 2,
      expiresAt: new Date(nextWeek.getTime() + 3 * 24 * 60 * 60 * 1000)
    },
    {
      userId: clients[8]._id,
      shopId: shops[8]._id,
      items: [{ productId: products[0]._id, name: products[0].name, quantity: 1, unitPrice: products[0].basePrice }],
      type: 'paid_in_advance',
      status: 'confirmed',
      pickupDetails: { scheduledDate: tomorrow },
      payment: { status: 'paid', method: 'online', paidAt: now },
      subtotal: products[0].basePrice,
      total: products[0].basePrice,
      expiresAt: nextWeek
    },
    {
      userId: clients[9]._id,
      shopId: shops[9]._id,
      items: [{ productId: products[0]._id, name: products[0].name, quantity: 1, unitPrice: products[0].basePrice }],
      type: 'pay_at_pickup',
      status: 'expired',
      pickupDetails: { scheduledDate: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
      subtotal: products[0].basePrice,
      total: products[0].basePrice,
      expiresAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000)
    },
    {
      userId: clients[0]._id,
      shopId: shops[0]._id,
      items: [{ productId: products[1]._id, name: products[1].name, quantity: 1, unitPrice: products[1].basePrice }],
      type: 'pay_at_pickup',
      status: 'confirmed',
      pickupDetails: { scheduledDate: nextWeek },
      subtotal: products[1].basePrice,
      total: products[1].basePrice,
      expiresAt: new Date(nextWeek.getTime() + 3 * 24 * 60 * 60 * 1000)
    },
    {
      userId: clients[1]._id,
      shopId: shops[1]._id,
      items: [{ productId: products[4]._id, name: products[4].name, quantity: 1, unitPrice: products[4].basePrice }],
      type: 'paid_in_advance',
      status: 'collected',
      pickupDetails: { scheduledDate: new Date(now.getTime() - 48 * 60 * 60 * 1000), actualPickupDate: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
      payment: { status: 'paid', method: 'card', paidAt: new Date(now.getTime() - 72 * 60 * 60 * 1000) },
      subtotal: products[4].basePrice,
      total: products[4].basePrice,
      expiresAt: now
    }
  ]);

  console.log(`Created ${reservations.length} reservations`);
  return reservations;
};

// Seed rent payments (12 rent payments)
const seedRentPayments = async (shops, boxes, users) => {
  console.log('Seeding rent payments...');

  const admin = users.find(u => u.role === 'admin');
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const rentPayments = await RentPayment.create([
    {
      shopId: shops[0]._id,
      boxId: boxes[0]._id,
      period: { month: currentMonth, year: currentYear },
      amount: boxes[0].currentRent.amount,
      status: 'validated',
      paymentMethod: 'bank_transfer',
      paymentDate: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
      dueDate: new Date(currentYear, currentMonth - 1, 5),
      validation: { validatedBy: admin._id, validatedAt: now }
    },
    {
      shopId: shops[1]._id,
      boxId: boxes[1]._id,
      period: { month: currentMonth, year: currentYear },
      amount: boxes[1].currentRent.amount,
      status: 'pending',
      paymentMethod: 'check',
      paymentDate: now,
      dueDate: new Date(currentYear, currentMonth - 1, 5)
    },
    {
      shopId: shops[2]._id,
      boxId: boxes[2]._id,
      period: { month: currentMonth, year: currentYear },
      amount: boxes[2].currentRent.amount,
      status: 'validated',
      paymentMethod: 'cash',
      paymentDate: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
      dueDate: new Date(currentYear, currentMonth - 1, 5),
      validation: { validatedBy: admin._id, validatedAt: new Date(now.getTime() - 9 * 24 * 60 * 60 * 1000) }
    },
    {
      shopId: shops[3]._id,
      boxId: boxes[3]._id,
      period: { month: currentMonth, year: currentYear },
      amount: boxes[3].currentRent.amount,
      status: 'late',
      paymentMethod: 'bank_transfer',
      paymentDate: now,
      dueDate: new Date(currentYear, currentMonth - 1, 5)
    },
    {
      shopId: shops[4]._id,
      boxId: boxes[4]._id,
      period: { month: currentMonth, year: currentYear },
      amount: boxes[4].currentRent.amount,
      status: 'validated',
      paymentMethod: 'bank_transfer',
      paymentDate: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
      dueDate: new Date(currentYear, currentMonth - 1, 5),
      validation: { validatedBy: admin._id, validatedAt: now }
    },
    {
      shopId: shops[5]._id,
      boxId: boxes[5]._id,
      period: { month: currentMonth, year: currentYear },
      amount: boxes[5].currentRent.amount,
      status: 'pending',
      paymentMethod: 'check',
      paymentDate: now,
      dueDate: new Date(currentYear, currentMonth - 1, 5)
    },
    {
      shopId: shops[6]._id,
      boxId: boxes[6]._id,
      period: { month: currentMonth, year: currentYear },
      amount: boxes[6].currentRent.amount,
      status: 'rejected',
      paymentMethod: 'check',
      paymentDate: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      dueDate: new Date(currentYear, currentMonth - 1, 5),
      validation: { validatedBy: admin._id, validatedAt: now, rejectionReason: 'Chèque sans provision' }
    },
    {
      shopId: shops[7]._id,
      boxId: boxes[7]._id,
      period: { month: currentMonth, year: currentYear },
      amount: boxes[7].currentRent.amount,
      status: 'validated',
      paymentMethod: 'cash',
      paymentDate: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      dueDate: new Date(currentYear, currentMonth - 1, 5),
      validation: { validatedBy: admin._id, validatedAt: now }
    },
    {
      shopId: shops[0]._id,
      boxId: boxes[0]._id,
      period: { month: currentMonth - 1 > 0 ? currentMonth - 1 : 12, year: currentMonth - 1 > 0 ? currentYear : currentYear - 1 },
      amount: boxes[0].currentRent.amount,
      status: 'validated',
      paymentMethod: 'bank_transfer',
      paymentDate: new Date(now.getTime() - 35 * 24 * 60 * 60 * 1000),
      dueDate: new Date(currentYear, currentMonth - 2, 5),
      validation: { validatedBy: admin._id, validatedAt: new Date(now.getTime() - 34 * 24 * 60 * 60 * 1000) }
    },
    {
      shopId: shops[1]._id,
      boxId: boxes[1]._id,
      period: { month: currentMonth - 1 > 0 ? currentMonth - 1 : 12, year: currentMonth - 1 > 0 ? currentYear : currentYear - 1 },
      amount: boxes[1].currentRent.amount,
      status: 'validated',
      paymentMethod: 'check',
      paymentDate: new Date(now.getTime() - 40 * 24 * 60 * 60 * 1000),
      dueDate: new Date(currentYear, currentMonth - 2, 5),
      validation: { validatedBy: admin._id, validatedAt: new Date(now.getTime() - 38 * 24 * 60 * 60 * 1000) }
    },
    {
      shopId: shops[8]._id,
      boxId: boxes[8]._id,
      period: { month: currentMonth, year: currentYear },
      amount: boxes[8].currentRent.amount,
      status: 'pending',
      paymentMethod: 'bank_transfer',
      paymentDate: now,
      dueDate: new Date(currentYear, currentMonth - 1, 5)
    },
    {
      shopId: shops[9]._id,
      boxId: boxes[9]._id,
      period: { month: currentMonth, year: currentYear },
      amount: boxes[9].currentRent.amount,
      status: 'validated',
      paymentMethod: 'cash',
      paymentDate: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
      dueDate: new Date(currentYear, currentMonth - 1, 5),
      validation: { validatedBy: admin._id, validatedAt: now }
    }
  ]);

  console.log(`Created ${rentPayments.length} rent payments`);
  return rentPayments;
};

// Seed shop requests (12 shop requests)
const seedShopRequests = async (shops, boxes, users) => {
  console.log('Seeding shop requests...');

  const admin = users.find(u => u.role === 'admin');

  const shopRequests = await ShopRequest.create([
    {
      shopId: shops[0]._id,
      type: 'problem_report',
      status: 'pending',
      problemReport: { boxId: boxes[0]._id, problemType: 'electricity', description: 'Prise électrique défectueuse', urgency: 'medium' }
    },
    {
      shopId: shops[1]._id,
      type: 'box_change',
      status: 'in_review',
      boxChange: { currentBoxId: boxes[1]._id, requestedBoxId: boxes[3]._id, reason: 'Besoin de plus d\'espace', preferredMoveDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }
    },
    {
      shopId: shops[2]._id,
      type: 'problem_report',
      status: 'approved',
      problemReport: { boxId: boxes[2]._id, problemType: 'ac_heating', description: 'Climatisation en panne', urgency: 'urgent' },
      adminResponse: { respondedBy: admin._id, respondedAt: new Date(), decision: 'approved', notes: 'Technicien envoyé' }
    },
    {
      shopId: shops[3]._id,
      type: 'termination',
      status: 'pending',
      termination: { boxId: boxes[3]._id, departureDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), reason: 'Fermeture de l\'activité' }
    },
    {
      shopId: shops[4]._id,
      type: 'problem_report',
      status: 'completed',
      problemReport: { boxId: boxes[4]._id, problemType: 'plumbing', description: 'Fuite d\'eau', urgency: 'critical' },
      adminResponse: { respondedBy: admin._id, respondedAt: new Date(), decision: 'approved' }
    },
    {
      shopId: shops[5]._id,
      type: 'box_change',
      status: 'rejected',
      boxChange: { currentBoxId: boxes[5]._id, requestedBoxId: boxes[0]._id, reason: 'Meilleur emplacement souhaité' },
      adminResponse: { respondedBy: admin._id, respondedAt: new Date(), decision: 'rejected', reason: 'Box non disponible' }
    },
    {
      shopId: shops[6]._id,
      type: 'problem_report',
      status: 'in_review',
      problemReport: { boxId: boxes[6]._id, problemType: 'security', description: 'Serrure cassée', urgency: 'urgent' }
    },
    {
      shopId: shops[7]._id,
      type: 'problem_report',
      status: 'pending',
      problemReport: { boxId: boxes[7]._id, problemType: 'other', description: 'Vitrine fissurée', urgency: 'low' }
    },
    {
      shopId: shops[8]._id,
      type: 'box_change',
      status: 'approved',
      boxChange: { currentBoxId: boxes[8]._id, requestedBoxId: boxes[7]._id, reason: 'Réduction de surface' },
      adminResponse: { respondedBy: admin._id, respondedAt: new Date(), decision: 'approved' }
    },
    {
      shopId: shops[9]._id,
      type: 'problem_report',
      status: 'pending',
      problemReport: { boxId: boxes[9]._id, problemType: 'pests', description: 'Présence de nuisibles', urgency: 'urgent' }
    },
    {
      shopId: shops[0]._id,
      type: 'problem_report',
      status: 'completed',
      problemReport: { boxId: boxes[0]._id, problemType: 'electricity', description: 'Éclairage défaillant', urgency: 'medium' },
      adminResponse: { respondedBy: admin._id, respondedAt: new Date(), decision: 'approved' }
    },
    {
      shopId: shops[1]._id,
      type: 'problem_report',
      status: 'pending',
      problemReport: { boxId: boxes[1]._id, problemType: 'other', description: 'Peinture à refaire', urgency: 'low' }
    }
  ]);

  console.log(`Created ${shopRequests.length} shop requests`);
  return shopRequests;
};

// Seed vendor requests (10 vendor requests)
const seedVendorRequests = async (users, categories) => {
  console.log('Seeding vendor requests...');

  const clients = users.filter(u => u.role === 'client');
  const admin = users.find(u => u.role === 'admin');

  const vendorRequests = await VendorRequest.create([
    {
      userId: clients[0]._id,
      shopInfo: { name: 'Nouvelle Boutique Mode', description: 'Vêtements tendance', category: categories[0]._id },
      professionalContact: { phone: '0611223344', email: 'newshop@example.com' },
      businessInfo: { registrationNumber: '12345678900001', registrationType: 'siret' },
      commercialAddress: { street: '10 Rue du Commerce', city: 'Paris', zipCode: '75001' },
      status: 'pending'
    },
    {
      userId: clients[1]._id,
      shopInfo: { name: 'Tech Store Pro', description: 'Matériel informatique', category: categories[1]._id },
      professionalContact: { phone: '0622334455', email: 'techpro@example.com' },
      businessInfo: { registrationNumber: '23456789000002', registrationType: 'siret' },
      commercialAddress: { street: '20 Avenue Tech', city: 'Lyon', zipCode: '69001' },
      status: 'under_review',
      assignedTo: admin._id
    },
    {
      userId: clients[2]._id,
      shopInfo: { name: 'Artisanat Local', description: 'Produits artisanaux', category: categories[2]._id },
      professionalContact: { phone: '0633445566', email: 'artisan@example.com' },
      businessInfo: { registrationNumber: '34567890000003', registrationType: 'rc' },
      commercialAddress: { street: '30 Place Artisan', city: 'Marseille', zipCode: '13001' },
      status: 'documents_requested',
      messages: [{ senderId: admin._id, senderRole: 'admin', content: 'Merci de fournir votre Kbis' }]
    },
    {
      userId: clients[3]._id,
      shopInfo: { name: 'Spa Wellness', description: 'Institut de beauté', category: categories[3]._id },
      professionalContact: { phone: '0644556677', email: 'spa@example.com' },
      businessInfo: { registrationNumber: '45678900000004', registrationType: 'siret' },
      commercialAddress: { street: '40 Rue Zen', city: 'Nice', zipCode: '06000' },
      status: 'approved',
      resolution: { resolvedBy: admin._id, resolvedAt: new Date(), note: 'Dossier complet' }
    },
    {
      userId: clients[4]._id,
      shopInfo: { name: 'Bio Market', description: 'Produits bio', category: categories[4]._id },
      professionalContact: { phone: '0655667788', email: 'bio@example.com' },
      businessInfo: { registrationNumber: '56789000000005', registrationType: 'siret' },
      commercialAddress: { street: '50 Avenue Bio', city: 'Bordeaux', zipCode: '33000' },
      status: 'rejected',
      resolution: { resolvedBy: admin._id, resolvedAt: new Date(), note: 'Documents non conformes' }
    },
    {
      userId: clients[5]._id,
      shopInfo: { name: 'Fitness Center', description: 'Équipements sport', category: categories[5]._id },
      professionalContact: { phone: '0666778899', email: 'fitness@example.com' },
      businessInfo: { registrationNumber: '67890000000006', registrationType: 'siret' },
      commercialAddress: { street: '60 Rue Sport', city: 'Toulouse', zipCode: '31000' },
      status: 'pending'
    },
    {
      userId: clients[6]._id,
      shopInfo: { name: 'Bijouterie Fine', description: 'Bijoux artisanaux', category: categories[6]._id },
      professionalContact: { phone: '0677889900', email: 'bijoux@example.com' },
      businessInfo: { registrationNumber: '78900000000007', registrationType: 'siret' },
      commercialAddress: { street: '70 Place Luxe', city: 'Paris', zipCode: '75008' },
      status: 'under_review',
      assignedTo: admin._id
    },
    {
      userId: clients[7]._id,
      shopInfo: { name: 'Jouets et Cie', description: 'Jouets pour enfants', category: categories[7]._id },
      professionalContact: { phone: '0688990011', email: 'jouets@example.com' },
      businessInfo: { registrationNumber: '89000000000008', registrationType: 'siret' },
      commercialAddress: { street: '80 Rue des Enfants', city: 'Nantes', zipCode: '44000' },
      status: 'pending'
    },
    {
      userId: clients[8]._id,
      shopInfo: { name: 'Papeterie Créative', description: 'Fournitures bureau', category: categories[8]._id },
      professionalContact: { phone: '0699001122', email: 'papeterie@example.com' },
      businessInfo: { registrationNumber: '90000000000009', registrationType: 'rc' },
      commercialAddress: { street: '90 Avenue Bureau', city: 'Strasbourg', zipCode: '67000' },
      status: 'approved',
      resolution: { resolvedBy: admin._id, resolvedAt: new Date(), note: 'Bienvenue !' }
    },
    {
      userId: clients[9]._id,
      shopInfo: { name: 'Garage Pro', description: 'Accessoires auto', category: categories[9]._id },
      professionalContact: { phone: '0600112233', email: 'garage@example.com' },
      businessInfo: { registrationNumber: '00000000000010', registrationType: 'siret' },
      commercialAddress: { street: '100 Zone Auto', city: 'Lille', zipCode: '59000' },
      status: 'pending'
    }
  ]);

  console.log(`Created ${vendorRequests.length} vendor requests`);
  return vendorRequests;
};

// Seed stock movements (15 stock movements)
const seedStockMovements = async (products, shops, users) => {
  console.log('Seeding stock movements...');

  const shopOwners = users.filter(u => u.role === 'shop');

  const stockMovements = await StockMovement.create([
    { productId: products[0]._id, shopId: shops[0]._id, type: 'initial', quantity: 50, previousStock: 0, newStock: 50, reason: 'Stock initial', createdBy: shopOwners[0]._id },
    { productId: products[1]._id, shopId: shops[0]._id, type: 'initial', quantity: 80, previousStock: 0, newStock: 80, reason: 'Stock initial', createdBy: shopOwners[0]._id },
    { productId: products[0]._id, shopId: shops[0]._id, type: 'order', quantity: -2, previousStock: 50, newStock: 48, reason: 'Commande client', reference: { type: 'order' } },
    { productId: products[3]._id, shopId: shops[1]._id, type: 'initial', quantity: 25, previousStock: 0, newStock: 25, reason: 'Stock initial', createdBy: shopOwners[1]._id },
    { productId: products[3]._id, shopId: shops[1]._id, type: 'in', quantity: 10, previousStock: 25, newStock: 35, reason: 'Réapprovisionnement', createdBy: shopOwners[1]._id },
    { productId: products[4]._id, shopId: shops[1]._id, type: 'initial', quantity: 60, previousStock: 0, newStock: 60, reason: 'Stock initial', createdBy: shopOwners[1]._id },
    { productId: products[6]._id, shopId: shops[2]._id, type: 'initial', quantity: 30, previousStock: 0, newStock: 30, reason: 'Stock initial', createdBy: shopOwners[2]._id },
    { productId: products[6]._id, shopId: shops[2]._id, type: 'adjustment', quantity: -5, previousStock: 30, newStock: 25, reason: 'Inventaire - produits endommagés', createdBy: shopOwners[2]._id },
    { productId: products[9]._id, shopId: shops[3]._id, type: 'initial', quantity: 45, previousStock: 0, newStock: 45, reason: 'Stock initial', createdBy: shopOwners[3]._id },
    { productId: products[9]._id, shopId: shops[3]._id, type: 'order', quantity: -3, previousStock: 45, newStock: 42, reason: 'Ventes', reference: { type: 'order' } },
    { productId: products[12]._id, shopId: shops[5]._id, type: 'initial', quantity: 50, previousStock: 0, newStock: 50, reason: 'Stock initial', createdBy: shopOwners[5]._id },
    { productId: products[12]._id, shopId: shops[5]._id, type: 'return', quantity: 2, previousStock: 48, newStock: 50, reason: 'Retour client', reference: { type: 'return' } },
    { productId: products[13]._id, shopId: shops[5]._id, type: 'initial', quantity: 40, previousStock: 0, newStock: 40, reason: 'Stock initial', createdBy: shopOwners[5]._id },
    { productId: products[14]._id, shopId: shops[5]._id, type: 'initial', quantity: 20, previousStock: 0, newStock: 20, reason: 'Stock initial', createdBy: shopOwners[5]._id },
    { productId: products[14]._id, shopId: shops[5]._id, type: 'in', quantity: 15, previousStock: 20, newStock: 35, reason: 'Nouvelle livraison fournisseur', createdBy: shopOwners[5]._id }
  ]);

  console.log(`Created ${stockMovements.length} stock movements`);
  return stockMovements;
};

// Seed landing pages (3 landing pages: 1 platform + 2 shops)
const seedLandingPages = async (shops, categories, users) => {
  console.log('Seeding landing pages...');

  const admin = users.find(u => u.role === 'admin');

  const landingPages = await LandingPage.create([
    {
      type: 'platform',
      hero: {
        enabled: true,
        title: "Bienvenue à Bazar'Be",
        subtitle: 'Découvrez nos boutiques et offres exceptionnelles',
        ctaText: 'Explorer',
        ctaLink: '/shops'
      },
      banners: [
        { image: '/uploads/banners/promo1.jpg', title: 'Soldes d\'été', subtitle: 'Jusqu\'à -50%', link: '/promotions', order: 1, isActive: true },
        { image: '/uploads/banners/promo2.jpg', title: 'Nouveautés', subtitle: 'Découvrez les dernières tendances', link: '/new', order: 2, isActive: true }
      ],
      platformContent: {
        generalInfo: {
          hours: 'Lun-Sam: 10h-20h, Dim: 10h-19h',
          address: '123 Centre Commercial, 75001 Paris',
          phone: '01 23 45 67 89',
          email: 'contact@bazarbe.fr',
          description: 'Le centre commercial nouvelle génération'
        },
        featuredShops: [shops[0]._id, shops[1]._id, shops[3]._id],
        featuredCategories: [categories[0]._id, categories[1]._id, categories[3]._id],
        socialLinks: {
          facebook: 'https://facebook.com/bazarbe',
          instagram: 'https://instagram.com/bazarbe'
        },
        seo: {
          metaTitle: "Bazar'Be - Centre Commercial en ligne",
          metaDescription: 'Découvrez les meilleures boutiques et offres',
          keywords: ['shopping', 'boutiques', 'mode', 'tech']
        }
      },
      isPublished: true,
      publishedAt: new Date(),
      lastModifiedBy: admin._id
    },
    {
      type: 'shop',
      shopId: shops[0]._id,
      hero: {
        enabled: true,
        title: 'Fashion Avenue',
        subtitle: 'Mode tendance pour tous'
      },
      shopContent: {
        aboutUs: 'Depuis 2010, Fashion Avenue vous propose les dernières tendances mode.',
        showReviews: true,
        showLocation: true,
        showContact: true,
        theme: { primaryColor: '#E91E63', secondaryColor: '#9C27B0' }
      },
      isPublished: true,
      publishedAt: new Date()
    },
    {
      type: 'shop',
      shopId: shops[1]._id,
      hero: {
        enabled: true,
        title: 'TechWorld',
        subtitle: 'L\'univers high-tech'
      },
      shopContent: {
        aboutUs: 'TechWorld, votre expert en nouvelles technologies depuis 2015.',
        showReviews: true,
        showLocation: true,
        showContact: true,
        theme: { primaryColor: '#2196F3', secondaryColor: '#1976D2' }
      },
      isPublished: true,
      publishedAt: new Date()
    }
  ]);

  console.log(`Created ${landingPages.length} landing pages`);
  return landingPages;
};

// Main seed function
const seed = async () => {
  try {
    await connectDB();

    console.log('\n=== Starting Database Seeding ===\n');

    await clearData();

    const categories = await seedCategories();
    const users = await seedUsers();
    const boxes = await seedBoxes(users.find(u => u.role === 'admin'));
    const shops = await seedShops(users, categories, boxes);
    const products = await seedProducts(shops, categories);
    await seedPromotions(shops);
    await seedCoupons(shops, users);
    const orders = await seedOrders(users, shops, products);
    await seedCarts(users, products, shops);
    await seedTickets(users, shops, orders);
    await seedNotifications(users, orders, shops);
    await seedSellers(shops);
    await seedReservations(users, shops, products);
    await seedRentPayments(shops, boxes, users);
    await seedShopRequests(shops, boxes, users);
    await seedVendorRequests(users, categories);
    await seedStockMovements(products, shops, users);
    await seedLandingPages(shops, categories, users);

    console.log('\n=== Seeding Complete ===\n');
    console.log('Demo Accounts:');
    console.log('  Admin: admin@centrecommercial.fr / password123');
    console.log('  Admin 2: admin2@centrecommercial.fr / password123');
    console.log('  Shop 1: boutique.mode@example.com / password123');
    console.log('  Shop 2: tech.store@example.com / password123');
    console.log('  Shop 3: deco.maison@example.com / password123');
    console.log('  Client 1: client1@example.com / password123');
    console.log('  Client 2: client2@example.com / password123\n');
    console.log('Summary:');
    console.log('  - 10 Categories + 8 subcategories');
    console.log('  - 22 Users (2 admins, 10 shop owners, 10 clients)');
    console.log('  - 12 Boxes');
    console.log('  - 10 Shops');
    console.log('  - 15 Products');
    console.log('  - 10 Promotions');
    console.log('  - 10 Coupons');
    console.log('  - 12 Orders');
    console.log('  - 10 Carts');
    console.log('  - 12 Tickets');
    console.log('  - 15 Notifications');
    console.log('  - 12 Sellers');
    console.log('  - 12 Reservations');
    console.log('  - 12 Rent Payments');
    console.log('  - 12 Shop Requests');
    console.log('  - 10 Vendor Requests');
    console.log('  - 15 Stock Movements');
    console.log('  - 3 Landing Pages\n');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

// Run seed
seed();
