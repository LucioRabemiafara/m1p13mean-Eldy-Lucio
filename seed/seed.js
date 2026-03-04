// seed.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
require('dotenv').config();
// Import des modèles
const {
  User,
  Shop,
  Product,
  Category,
  Order,
  Promotion,
  Cart,
  Ticket,
  Settings,
  Notification,
  VendorRequest,
  StockMovement,
  Box,
  RentPayment,
  ShopRequest,
  LandingPage,
  Seller,
  Reservation,
  Coupon,
  CategoryProduct
} = require('../src/models');

// Connexion MongoDB
//const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/bazarbe';
const MONGODB_URI = process.env.MONGODB_URI;
// Helpers pour générer des données aléatoires
const helpers = {
  randomInt: (min, max) => Math.floor(Math.random() * (max - min + 1)) + min,
  randomElement: (arr) => arr[Math.floor(Math.random() * arr.length)],
  randomDate: (start, end) => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime())),
  generatePhone: () => `03${helpers.randomInt(2, 9)}${helpers.randomInt(1000000, 9999999)}`,
  generateEmail: (firstName, lastName) => `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
  generateSlug: (name) => name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/--+/g, '-'),
  generateOrderNumber: (index) => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `ORD-${dateStr}-${random}${index}`;
  },
  generateTicketNumber: (index) => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = crypto.randomBytes(2).toString('hex').toUpperCase();
    return `TKT-${dateStr}-${random}${index}`;
  },
  generateReservationNumber: (index) => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = crypto.randomBytes(2).toString('hex').toUpperCase();
    return `RES-${dateStr}-${random}${index}`;
  },
  generatePaymentNumber: (index) => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = crypto.randomBytes(2).toString('hex').toUpperCase();
    return `PAY-${dateStr}-${random}${index}`;
  },
  generateRequestNumber: (prefix, index) => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = crypto.randomBytes(2).toString('hex').toUpperCase();
    return `${prefix}-${dateStr}-${random}${index}`;
  },
  firstNames: ['Jean', 'Marie', 'Pierre', 'Sophie', 'Lucas', 'Emma', 'Thomas', 'Lea', 'Hugo', 'Chloe', 'Antoine', 'Manon', 'Louis', 'Camille', 'Theo', 'Julie'],
  lastNames: ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'Roux'],
  productNames: ['T-shirt Premium', 'Jean Slim', 'Robe d\'été', 'Veste en cuir', 'Pull en laine', 'Chemise blanche', 'Pantalon chino', 'Sneakers', 'Sac à main', 'Montre élégante', 'Boucles d\'oreilles', 'Collier', 'Bracelet', 'Ceinture', 'Écharpe', 'Chapeau'],
  shopNames: ['Mode Élégance', 'Style Urbain', 'Boutique Chic', 'Tendance Mode', 'Éclat Fashion', 'Lumière Style', 'Essentiel Mode', 'Pure Élégance', 'Raffiné Boutique', 'Charme Attitude'],
  categories: [
    'Boutique de mode',
    'Boutique de chaussures',
    'Boutique d’accessoires',
    'Bijouterie',
    'Maroquinerie',
    'Parfumerie & cosmétiques',
    'Optique & lunettes',
    'Concept store'
  ],
  // categories: ['Vêtements', 'Accessoires', 'Chaussures', 'Bijoux', 'Sacs', 'Montres', 'Lunettes', 'Cosmétiques'],
  equipment: ['electricity', 'water', 'ac', 'heating', 'internet', 'security_camera', 'fire_alarm', 'parking', 'storage']
};

// Données seedées
let seededData = {
  users: [],
  boxes: [],
  shops: [],
  categories: [],
  products: [],
  orders: [],
  sellers: [],
  reservations: [],
  rentPayments: [],
  tickets: [],
  promotions: [],
  coupons: [],
  vendorRequests: [],
  shopRequests: []
};

// Fonction principale de seed
async function seedDatabase() {
  try {
    console.log('Connexion à MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connecté à MongoDB');

    // Nettoyer la base de données
    console.log('Nettoyage de la base de données...');
    await cleanDatabase();

    // Créer les données dans l'ordre des dépendances
    console.log('Création des utilisateurs...');
    await seedUsers();

    console.log('Création des boxes...');
    await seedBoxes();

    console.log('Création des boutiques...');
    await seedShops();

    console.log('Création des catégories...');
    await seedCategories();

    console.log('Création des produits...');
    await seedProducts();

    console.log('Création des vendeurs...');
    await seedSellers();

    console.log('Création des commandes...');
    await seedOrders();

    console.log('Création des tickets...');
    await seedTickets();

    console.log('Création des paiements de loyer...');
    await seedRentPayments();

    console.log('Création des réservations...');
    await seedReservations();

    console.log(' Création des promotions...');
    await seedPromotions();

    console.log(' Création des coupons...');
    await seedCoupons();

    console.log(' Création des demandes vendeur...');
    await seedVendorRequests();

    console.log(' Création des demandes boutique...');
    await seedShopRequests();

    console.log(' Création des paramètres...');
    await seedSettings();

    console.log(' Création de la landing page...');
    await seedLandingPage();

    console.log(' Seed terminé avec succès !');
    console.log('\n Résumé des données créées :');
    printSummary();

    await mongoose.connection.close();
    console.log('\n Déconnexion réussie');
    process.exit(0);

  } catch (error) {
    console.error('Erreur lors du seed :', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

async function cleanDatabase() {
  const models = [
    User, Shop, Product, Category, Order, Promotion, Cart, Ticket,
    Settings, Notification, VendorRequest, StockMovement, Box,
    RentPayment, ShopRequest, LandingPage, Seller, Reservation, Coupon,
    CategoryProduct
  ];

  for (const model of models) {
    await model.deleteMany({});
  }
  console.log('✅ Base de données nettoyée');
}

async function seedUsers() {
  const users = [];

  // Admin
  const adminPassword = await bcrypt.hash('admin123', 12);
  users.push({
    email: 'admin@bazarbe.com',
    password: adminPassword,
    role: 'admin',
    firstName: 'Admin',
    lastName: 'BazarBe',
    phone: helpers.generatePhone(),
    isEmailVerified: true,
    addresses: [{
      label: 'Bureau Principal',
      street: '123 Avenue des Champs-Élysées',
      city: 'Paris',
      zipCode: '75008',
      country: 'France',
      isDefault: true
    }]
  });

  // Clients
  for (let i = 0; i < 20; i++) {
    const firstName = helpers.randomElement(helpers.firstNames);
    const lastName = helpers.randomElement(helpers.lastNames);
    const password = await bcrypt.hash('password123', 12);

    users.push({
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i + 1}@example.com`,
      password: password,
      role: 'client',
      firstName: firstName,
      lastName: lastName,
      phone: helpers.generatePhone(),
      isEmailVerified: true,
      addresses: [{
        label: 'Domicile',
        street: `${helpers.randomInt(1, 100)} Rue de la Paix`,
        city: 'Paris',
        zipCode: `7500${helpers.randomInt(1, 9)}`,
        country: 'France',
        isDefault: true
      }]
    });
  }

  // Vendeurs (seront liés aux boutiques plus tard)
  for (let i = 0; i < 10; i++) {
    const firstName = helpers.randomElement(helpers.firstNames);
    const lastName = helpers.randomElement(helpers.lastNames);
    const password = await bcrypt.hash('vendor123', 12);
    
    users.push({
      email: `vendor${i + 1}@example.com`,
      password: password,
      role: 'shop',
      firstName: firstName,
      lastName: lastName,
      phone: helpers.generatePhone(),
      isEmailVerified: true
    });
  }

  seededData.users = await User.insertMany(users);
  console.log(`✅ ${seededData.users.length} utilisateurs créés`);
}

async function seedBoxes() {
  const boxes = [];
  const floors = ['RDC', '1er', '2ème', '3ème'];
  const zones = ['A', 'B', 'C', 'D'];

  for (let i = 1; i <= 20; i++) {
    const floor = helpers.randomElement(floors);
    const zone = helpers.randomElement(zones);
    const area = helpers.randomInt(15, 50);
    
    boxes.push({
      name: `Box-${String(i).padStart(3, '0')}`,
      description: `Espace commercial de ${area}m² situé au ${floor}, zone ${zone}`,
      equipment: helpers.equipment.slice(0, helpers.randomInt(3, 6)),
      location: {
        floor: floor,
        zone: zone,
        position: `${zone}-${helpers.randomInt(1, 20)}`
      },
      dimensions: {
        area: area,
        length: Math.sqrt(area * 1.5),
        width: Math.sqrt(area / 1.5)
      },
      availability: {
        status: 'usable',
        reason: undefined,
        reasonDetails: ''
      },
      currentRent: {
        amount: area * helpers.randomInt(800, 1200),
        currency: 'MGA'
      },
      isActive: true
    });
  }

  seededData.boxes = await Box.insertMany(boxes);
  console.log(`✅ ${seededData.boxes.length} boxes créés`);
}

async function seedShops() {
  const shops = [];
  const vendorUsers = seededData.users.filter(u => u.role === 'shop');
  const availableBoxes = [...seededData.boxes];

  for (let i = 0; i < 10; i++) {
    const owner = vendorUsers[i];
    const boxIndex = helpers.randomInt(0, availableBoxes.length - 1);
    const box = availableBoxes.splice(boxIndex, 1)[0];
    const shopName = helpers.shopNames[i] || `Boutique ${i + 1}`;

    const shop = {
      name: shopName,
      slug: helpers.generateSlug(shopName),
      description: `Bienvenue chez ${shopName}, votre destination mode préférée avec les dernières tendances et des prix compétitifs.`,
      shortDescription: `Votre boutique ${shopName} pour un style unique`,
      ownerId: owner._id,
      boxId: box._id,
      contact: {
        email: owner.email,
        phone: owner.phone,
        website: ``
      },
      address: {
        location: `Centre Commercial Bazar'Be, ${box.location.floor}, Zone ${box.location.zone}`,
        floor: box.location.floor,
        mapCoordinates: {
          lat: 48.8566 + (Math.random() - 0.5) * 0.1,
          lng: 2.3522 + (Math.random() - 0.5) * 0.1
        }
      },
      status: 'approved',
      commission: helpers.randomInt(5, 15),
      rating: {
        average: helpers.randomInt(30, 50) / 10,
        count: helpers.randomInt(10, 100)
      },
      stats: {
        totalProducts: 0,
        totalOrders: 0,
        totalRevenue: 0
      },
      deliverySettings: {
        offersDelivery: Math.random() > 0.3,
        offersPickup: true,
        defaultDeliveryFee: helpers.randomInt(0, 10)
      },
      isFeatured: i < 3
    };

    shops.push(shop);

    // Mettre à jour l'utilisateur avec le shopId
    await User.findByIdAndUpdate(owner._id, { shopId: shop._id });
    
    // Assigner le box à la boutique
    await Box.findByIdAndUpdate(box._id, { currentShopId: shop._id });
  }

  seededData.shops = await Shop.insertMany(shops);
  console.log(`✅ ${seededData.shops.length} boutiques créées`);
}

async function seedCategories() {
  const categories = [];

  for (let i = 0; i < helpers.categories.length; i++) {
    categories.push({
      name: helpers.categories[i],
      slug: helpers.generateSlug(helpers.categories[i]),
      description: ` `,
      metadata: {
        productsCount: 0,
        shopsCount: helpers.randomInt(2, 8)
      }
    });
  }

  seededData.categories = await Category.insertMany(categories);
  console.log(`✅ ${seededData.categories.length} catégories créées`);
}

async function seedProducts() {
  const products = [];
  let productIndex = 0;
  const productImages = [
    'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500',
    'https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?w=500',
    'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=500',
    'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=500',
    'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=500',
    'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500',
    'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500',
    'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=500'
  ];

  for (const shop of seededData.shops) {
    const numProducts = helpers.randomInt(8, 20);
    
    for (let i = 0; i < numProducts; i++) {
      const hasVariations = Math.random() > 0.5;
      const basePrice = helpers.randomInt(10000, 200000);
      
      const productName = `${helpers.randomElement(helpers.productNames)} ${helpers.randomElement(['Premium', 'Classic', 'Édition Limitée', 'Nouvelle Collection', ''])}`.trim();
      const product = {
        shopId: shop._id,
        name: productName,
        slug: `${helpers.generateSlug(productName)}-${productIndex++}`,
        description: `Produit de haute qualité disponible dans notre boutique. Confort et style garantis.`,
        shortDescription: 'Produit tendance et qualité premium',
        images: [helpers.randomElement(productImages), helpers.randomElement(productImages)],
        basePrice: basePrice,
        compareAtPrice: basePrice * 1.2,
        stock: helpers.randomInt(5, 100),
        sku: `SKU-${shop._id.toString().slice(-4)}-${helpers.randomInt(1000, 9999)}`,
        weight: helpers.randomInt(100, 2000),
        dimensions: {
          length: helpers.randomInt(10, 50),
          width: helpers.randomInt(10, 50),
          height: helpers.randomInt(5, 30)
        },
        isActive: true,
        isFeatured: Math.random() > 0.8,
        tags: ['tendance', 'qualité', 'mode'],
        rating: {
          average: helpers.randomInt(30, 50) / 10,
          count: helpers.randomInt(5, 50)
        },
        salesCount: helpers.randomInt(0, 100),
        viewCount: helpers.randomInt(100, 1000)
      };

      if (hasVariations) {
        const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
        const colors = ['Noir', 'Blanc', 'Bleu', 'Rouge', 'Gris', 'Beige'];
        
        product.variations = [
          {
            name: 'Taille',
            options: sizes.slice(0, helpers.randomInt(3, 6)).map(size => ({
              value: size,
              priceModifier: helpers.randomInt(-5000, 10000),
              stock: helpers.randomInt(5, 20),
              sku: `${product.sku}-${size}`
            }))
          },
          {
            name: 'Couleur',
            options: colors.slice(0, helpers.randomInt(3, 6)).map(color => ({
              value: color,
              priceModifier: 0,
              stock: helpers.randomInt(5, 20),
              sku: `${product.sku}-${color.substring(0, 3).toUpperCase()}`
            }))
          }
        ];
      }

      products.push(product);
    }
  }

  seededData.products = await Product.insertMany(products);
  console.log(`✅ ${seededData.products.length} produits créés`);

  // Associer les produits aux catégories
  for (const product of seededData.products) {
    const numCategories = helpers.randomInt(1, 3);
    const shuffledCategories = [...seededData.categories].sort(() => 0.5 - Math.random());
    const selectedCategories = shuffledCategories.slice(0, numCategories);

    for (const category of selectedCategories) {
      await CategoryProduct.create({
        categoryId: category._id,
        productId: product._id,
        order: helpers.randomInt(0, 10),
        isFeatured: Math.random() > 0.9
      });
    }
  }
}

async function seedSellers() {
  const sellers = [];
  let sellerIndex = 0;

  for (const shop of seededData.shops) {
    // Créer 2-4 vendeurs par boutique
    const numSellers = helpers.randomInt(2, 4);

    for (let i = 0; i < numSellers; i++) {
      const firstName = helpers.randomElement(helpers.firstNames);
      const lastName = helpers.randomElement(helpers.lastNames);

      sellers.push({
        firstName: firstName,
        lastName: lastName,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${sellerIndex++}@seller.com`,
        phone: helpers.generatePhone(),
        shopId: shop._id,
        permissions: {
          sales: true,
          stock: Math.random() > 0.5,
          cashRegister: Math.random() > 0.3,
          orders: true,
          customers: Math.random() > 0.5,
          reports: Math.random() > 0.7
        },
        performance: {
          totalSales: helpers.randomInt(0, 500),
          totalOrders: helpers.randomInt(0, 200),
          totalRevenue: helpers.randomInt(0, 5000000),
          averageOrderValue: helpers.randomInt(50000, 150000),
          lastSaleAt: helpers.randomDate(new Date(2024, 0, 1), new Date())
        },
        schedule: {
          monday: { start: '09:00', end: '18:00', isOff: false },
          tuesday: { start: '09:00', end: '18:00', isOff: false },
          wednesday: { start: '09:00', end: '18:00', isOff: false },
          thursday: { start: '09:00', end: '18:00', isOff: false },
          friday: { start: '09:00', end: '18:00', isOff: false },
          saturday: { start: '10:00', end: '17:00', isOff: Math.random() > 0.7 },
          sunday: { start: '10:00', end: '17:00', isOff: true }
        },
        status: 'active',
        hiredAt: helpers.randomDate(new Date(2023, 0, 1), new Date())
      });
    }
  }

  seededData.sellers = await Seller.insertMany(sellers);
  console.log(`✅ ${seededData.sellers.length} vendeurs créés`);
}

async function seedOrders() {
  const orders = [];
  const clients = seededData.users.filter(u => u.role === 'client');
  const orderStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'shipped', 'delivered', 'cancelled'];
  const deliveryMethods = ['pickup', 'delivery'];
  const paymentMethods = ['card', 'cash', 'paypal'];

  for (let i = 0; i < 50; i++) {
    const client = helpers.randomElement(clients);
    const shop = helpers.randomElement(seededData.shops);
    const numItems = helpers.randomInt(1, 5);
    
    const items = [];
    let subtotal = 0;

    // Sélectionner des produits aléatoires de la boutique
    const shopProducts = seededData.products.filter(p => p.shopId.toString() === shop._id.toString());
    
    for (let j = 0; j < numItems; j++) {
      if (shopProducts.length === 0) break;
      
      const product = helpers.randomElement(shopProducts);
      const quantity = helpers.randomInt(1, 3);
      const unitPrice = product.basePrice;
      const total = unitPrice * quantity;

      items.push({
        productId: product._id,
        shopId: shop._id,
        name: product.name,
        image: product.images[0],
        quantity: quantity,
        unitPrice: unitPrice,
        total: total
      });

      subtotal += total;
    }

    if (items.length === 0) continue;

    const deliveryFee = deliveryMethods[0] === 'delivery' ? helpers.randomInt(0, 15) : 0;
    const discount = Math.random() > 0.7 ? subtotal * 0.1 : 0;
    const total = subtotal + deliveryFee - discount;

    const status = helpers.randomElement(orderStatuses);
    const createdAt = helpers.randomDate(new Date(2024, 0, 1), new Date());

    const order = {
      orderNumber: helpers.generateOrderNumber(i),
      userId: client._id,
      items: items,
      status: status,
      statusHistory: [{
        status: 'pending',
        timestamp: createdAt
      }],
      deliveryMethod: helpers.randomElement(deliveryMethods),
      subtotal: subtotal,
      deliveryFee: deliveryFee,
      discount: discount,
      total: total,
      payment: {
        method: helpers.randomElement(paymentMethods),
        status: Math.random() > 0.2 ? 'completed' : 'pending',
        paidAt: Math.random() > 0.2 ? new Date(createdAt.getTime() + helpers.randomInt(1000, 3600000)) : null
      },
      createdAt: createdAt,
      updatedAt: createdAt
    };

    if (order.deliveryMethod === 'delivery') {
      order.deliveryAddress = {
        label: 'Domicile',
        street: client.addresses[0]?.street || '123 Rue de Paris',
        city: client.addresses[0]?.city || 'Paris',
        zipCode: client.addresses[0]?.zipCode || '75001',
        country: 'France',
        phone: client.phone
      };
    } else {
      order.pickupInfo = {
        shopId: shop._id,
        scheduledTime: new Date(createdAt.getTime() + 86400000)
      };
    }

    // Ajouter des statuts historiques si la commande est avancée
    if (['confirmed', 'preparing', 'ready', 'shipped', 'delivered'].includes(status)) {
      order.statusHistory.push({
        status: 'confirmed',
        timestamp: new Date(createdAt.getTime() + 3600000)
      });
    }
    if (['preparing', 'ready', 'shipped', 'delivered'].includes(status)) {
      order.statusHistory.push({
        status: 'preparing',
        timestamp: new Date(createdAt.getTime() + 7200000)
      });
    }
    if (['ready', 'shipped', 'delivered'].includes(status)) {
      order.statusHistory.push({
        status: 'ready',
        timestamp: new Date(createdAt.getTime() + 14400000)
      });
    }
    if (['shipped', 'delivered'].includes(status)) {
      order.statusHistory.push({
        status: 'shipped',
        timestamp: new Date(createdAt.getTime() + 172800000)
      });
    }
    if (status === 'delivered') {
      order.statusHistory.push({
        status: 'delivered',
        timestamp: new Date(createdAt.getTime() + 259200000)
      });
      
      // Ajouter une notation aléatoire
      if (Math.random() > 0.5) {
        order.rating = {
          score: helpers.randomInt(3, 5),
          comment: 'Excellent produit et service !',
          ratedAt: new Date(createdAt.getTime() + 300000000)
        };
      }
    }

    orders.push(order);
  }

  seededData.orders = await Order.insertMany(orders);
  console.log(`✅ ${seededData.orders.length} commandes créées`);
}

async function seedTickets() {
  const tickets = [];
  const clients = seededData.users.filter(u => u.role === 'client');
  const categories = ['order', 'product', 'payment', 'delivery', 'refund', 'other'];
  const priorities = ['low', 'medium', 'high', 'urgent'];
  const statuses = ['open', 'in_progress', 'waiting_customer', 'waiting_shop', 'resolved', 'closed'];

  for (let i = 0; i < 15; i++) {
    const client = helpers.randomElement(clients);
    const shop = helpers.randomElement(seededData.shops);
    const order = helpers.randomElement(seededData.orders);
    const category = helpers.randomElement(categories);
    const priority = helpers.randomElement(priorities);
    const status = helpers.randomElement(statuses);

    const messages = [];
    const numMessages = helpers.randomInt(1, 5);

    for (let j = 0; j < numMessages; j++) {
      const isClient = j % 2 === 0;
      messages.push({
        senderId: isClient ? client._id : shop.ownerId,
        senderRole: isClient ? 'client' : 'shop',
        content: isClient 
          ? `Message du client concernant ${category}. Besoin d'aide s'il vous plaît.`
          : `Réponse du vendeur : Nous traitons votre demande concernant ${category}.`,
        isRead: j < numMessages - 1
      });
    }

    tickets.push({
      ticketNumber: helpers.generateTicketNumber(i),
      userId: client._id,
      shopId: shop._id,
      orderId: order._id,
      subject: `Question concernant ${category} - Commande ${order.orderNumber || 'N/A'}`,
      category: category,
      messages: messages,
      status: status,
      priority: priority,
      tags: [category, priority]
    });
  }

  seededData.tickets = await Ticket.insertMany(tickets);
  console.log(`✅ ${seededData.tickets.length} tickets créés`);
}

async function seedRentPayments() {
  const payments = [];
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;
  let paymentIndex = 0;

  for (const shop of seededData.shops) {
    const box = seededData.boxes.find(b => b._id.toString() === shop.boxId?.toString());
    if (!box) continue;

    // Créer des paiements pour les 6 derniers mois
    for (let i = 0; i < 6; i++) {
      let month = currentMonth - i;
      let year = currentYear;
      
      if (month <= 0) {
        month += 12;
        year -= 1;
      }

      const status = i === 0 && Math.random() > 0.5 ? 'pending' : 
                     i === 1 && Math.random() > 0.3 ? 'late' : 'validated';

      const dueDate = new Date(year, month - 1, 5);
      const paymentDate = new Date(year, month - 1, helpers.randomInt(1, 10));

      payments.push({
        paymentNumber: helpers.generatePaymentNumber(paymentIndex++),
        shopId: shop._id,
        boxId: box._id,
        period: {
          month: month,
          year: year
        },
        amount: box.currentRent.amount,
        status: status,
        paymentMethod: helpers.randomElement(['cash', 'check', 'bank_transfer']),
        paymentDate: paymentDate,
        dueDate: dueDate,
        notes: status === 'validated' ? 'Paiement reçu et validé' : ''
      });
    }
  }

  seededData.rentPayments = await RentPayment.insertMany(payments);
  console.log(`✅ ${seededData.rentPayments.length} paiements de loyer créés`);
}

async function seedReservations() {
  const reservations = [];
  const clients = seededData.users.filter(u => u.role === 'client');
  const types = ['pay_at_pickup', 'paid_in_advance'];
  const statuses = ['pending', 'confirmed', 'ready', 'collected', 'cancelled'];

  for (let i = 0; i < 20; i++) {
    const client = helpers.randomElement(clients);
    const shop = helpers.randomElement(seededData.shops);
    const type = helpers.randomElement(types);
    const status = helpers.randomElement(statuses);

    const shopProducts = seededData.products.filter(p => p.shopId.toString() === shop._id.toString());
    if (shopProducts.length === 0) continue;

    const numItems = helpers.randomInt(1, 3);
    const items = [];
    let subtotal = 0;

    for (let j = 0; j < numItems; j++) {
      const product = helpers.randomElement(shopProducts);
      const quantity = helpers.randomInt(1, 2);
      const unitPrice = product.basePrice;

      items.push({
        productId: product._id,
        name: product.name,
        image: product.images[0],
        quantity: quantity,
        unitPrice: unitPrice
      });

      subtotal += unitPrice * quantity;
    }

    const scheduledDate = new Date();
    scheduledDate.setDate(scheduledDate.getDate() + helpers.randomInt(1, 7));

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    reservations.push({
      reservationNumber: helpers.generateReservationNumber(i),
      userId: client._id,
      shopId: shop._id,
      items: items,
      type: type,
      status: status,
      pickupDetails: {
        scheduledDate: scheduledDate,
        scheduledTimeSlot: {
          start: `${helpers.randomInt(9, 17)}:00`,
          end: `${helpers.randomInt(10, 18)}:00`
        },
        instructions: 'Merci de prévoir une pièce d\'identité'
      },
      payment: {
        status: type === 'paid_in_advance' ? 'paid' : 'unpaid',
        method: type === 'paid_in_advance' ? 'card' : null,
        paidAt: type === 'paid_in_advance' ? new Date() : null
      },
      subtotal: subtotal,
      total: subtotal,
      expiresAt: expiresAt,
      statusHistory: [{
        status: 'pending',
        changedAt: new Date()
      }]
    });
  }

  seededData.reservations = await Reservation.insertMany(reservations);
  console.log(`✅ ${seededData.reservations.length} réservations créées`);
}

async function seedPromotions() {
  const promotions = [];

  for (const shop of seededData.shops) {
    // 1-3 promotions par boutique
    const numPromotions = helpers.randomInt(1, 3);
    
    for (let i = 0; i < numPromotions; i++) {
      const type = helpers.randomElement(['percentage', 'fixed']);
      const value = type === 'percentage' ? helpers.randomInt(10, 50) : helpers.randomInt(5000, 50000);
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + helpers.randomInt(7, 30));

      promotions.push({
        shopId: shop._id,
        code: `PROMO${shop.name.substring(0, 3).toUpperCase()}${helpers.randomInt(10, 99)}`,
        name: `Promotion ${i + 1} - ${shop.name}`,
        description: 'Offre spéciale pour nos clients fidèles',
        type: type,
        value: value,
        minPurchase: helpers.randomInt(0, 50000),
        maxDiscount: type === 'percentage' ? helpers.randomInt(20000, 100000) : null,
        startDate: startDate,
        endDate: endDate,
        isActive: true,
        isPublic: Math.random() > 0.3,
        usageLimit: helpers.randomInt(10, 100),
        usedCount: helpers.randomInt(0, 10),
        conditions: {
          firstOrderOnly: Math.random() > 0.9,
          minItems: Math.random() > 0.7 ? helpers.randomInt(2, 5) : null
        }
      });
    }
  }

  seededData.promotions = await Promotion.insertMany(promotions);
  console.log(`✅ ${seededData.promotions.length} promotions créées`);
}

async function seedCoupons() {
  const coupons = [];
  const couponTypes = ['percentage', 'fixed_amount', 'free_shipping'];

  // Coupons globaux (plateforme)
  for (let i = 0; i < 5; i++) {
    const type = helpers.randomElement(couponTypes);
    const value = type === 'percentage' ? helpers.randomInt(5, 30) : 
                  type === 'fixed_amount' ? helpers.randomInt(5000, 50000) : 0;

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + helpers.randomInt(14, 60));

    coupons.push({
      shopId: null, // Coupon global
      code: `BBGLOBAL${helpers.randomInt(10, 99)}`,
      name: `Coupon Global ${i + 1}`,
      description: 'Réduction spéciale sur toute la plateforme',
      type: type,
      value: value,
      conditions: {
        minOrderAmount: helpers.randomInt(20000, 100000),
        maxDiscount: type === 'percentage' ? helpers.randomInt(30000, 100000) : null,
        perCustomerLimit: helpers.randomInt(1, 3),
        firstOrderOnly: Math.random() > 0.9
      },
      usage: {
        totalLimit: helpers.randomInt(50, 200),
        currentUsage: helpers.randomInt(0, 20)
      },
      validity: {
        startDate: startDate,
        endDate: endDate,
        isFlashPromotion: Math.random() > 0.9
      },
      isActive: true
    });
  }

  // Coupons par boutique
  for (const shop of seededData.shops) {
    const numCoupons = helpers.randomInt(0, 2);
    
    for (let i = 0; i < numCoupons; i++) {
      const type = helpers.randomElement(couponTypes);
      const value = type === 'percentage' ? helpers.randomInt(10, 40) : 
                    type === 'fixed_amount' ? helpers.randomInt(5000, 30000) : 0;

      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + helpers.randomInt(7, 30));

      coupons.push({
        shopId: shop._id,
        code: `${shop.name.substring(0, 3).toUpperCase()}${helpers.randomInt(100, 999)}`,
        name: `Offre Spéciale ${shop.name}`,
        description: 'Réduction exclusive dans notre boutique',
        type: type,
        value: value,
        conditions: {
          minOrderAmount: helpers.randomInt(15000, 80000),
          perCustomerLimit: 1
        },
        usage: {
          totalLimit: helpers.randomInt(20, 100),
          currentUsage: helpers.randomInt(0, 10)
        },
        validity: {
          startDate: startDate,
          endDate: endDate
        },
        isActive: true
      });
    }
  }

  seededData.coupons = await Coupon.insertMany(coupons);
  console.log(`✅ ${seededData.coupons.length} coupons créés`);
}

async function seedVendorRequests() {
  const requests = [];
  const clients = seededData.users.filter(u => u.role === 'client');
  const statuses = ['pending', 'under_review', 'documents_requested', 'approved', 'rejected'];

  for (let i = 0; i < 8; i++) {
    const client = helpers.randomElement(clients);
    const status = helpers.randomElement(statuses);

    requests.push({
      requestNumber: helpers.generateRequestNumber('VDR', i),
      userId: client._id,
      shopInfo: {
        name: `Nouvelle Boutique ${i + 1}`,
        description: 'Une boutique innovante avec des produits uniques',
        category: helpers.randomElement(seededData.categories)._id
      },
      professionalContact: {
        phone: helpers.generatePhone(),
        email: client.email
      },
      businessInfo: {
        registrationNumber: `SIRET${helpers.randomInt(100000000, 999999999)}`,
        registrationType: 'siret'
      },
      commercialAddress: {
        street: `${helpers.randomInt(1, 100)} Avenue des Champs-Élysées`,
        city: 'Paris',
        zipCode: '75008',
        country: 'France'
      },
      documents: {
        idDocument: {
          filename: 'id_card.pdf',
          path: '/uploads/documents/id_card.pdf',
          label: 'Pièce d\'identité'
        },
        businessDocument: {
          filename: 'kbis.pdf',
          path: '/uploads/documents/kbis.pdf',
          label: 'Extrait Kbis'
        }
      },
      status: status,
      messages: [{
        senderId: client._id,
        senderRole: 'client',
        content: 'Je souhaite ouvrir une boutique sur votre plateforme.',
        isRead: true
      }]
    });
  }

  seededData.vendorRequests = await VendorRequest.insertMany(requests);
  console.log(`✅ ${seededData.vendorRequests.length} demandes vendeur créées`);
}

async function seedShopRequests() {
  const requests = [];
  const types = ['box_change', 'problem_report', 'termination'];
  const statuses = ['pending', 'in_review', 'approved', 'rejected', 'completed'];
  const problemTypes = ['electricity', 'plumbing', 'ac_heating', 'security', 'pests', 'other'];
  const urgencies = ['low', 'medium', 'urgent', 'critical'];
  let requestIndex = 0;

  for (const shop of seededData.shops) {
    // 0-2 demandes par boutique
    const numRequests = helpers.randomInt(0, 2);

    for (let i = 0; i < numRequests; i++) {
      const type = helpers.randomElement(types);
      const status = helpers.randomElement(statuses);
      const box = seededData.boxes.find(b => b._id.toString() === shop.boxId?.toString());

      const requestData = {
        requestNumber: helpers.generateRequestNumber('SHR', requestIndex++),
        shopId: shop._id,
        type: type,
        status: status
      };

      if (type === 'box_change') {
        const availableBoxes = seededData.boxes.filter(b => !b.currentShopId);
        if (availableBoxes.length > 0) {
          requestData.boxChange = {
            currentBoxId: box?._id,
            requestedBoxId: helpers.randomElement(availableBoxes)._id,
            reason: 'Besoin d\'un espace plus grand',
            preferredMoveDate: new Date(Date.now() + 86400000 * 30)
          };
        }
      } else if (type === 'problem_report') {
        requestData.problemReport = {
          boxId: box?._id,
          problemType: helpers.randomElement(problemTypes),
          description: 'Problème technique nécessitant une intervention',
          urgency: helpers.randomElement(urgencies)
        };
      } else if (type === 'termination') {
        requestData.termination = {
          boxId: box?._id,
          departureDate: new Date(Date.now() + 86400000 * 60),
          reason: 'Changement d\'activité professionnelle'
        };
      }

      requests.push(requestData);
    }
  }

  seededData.shopRequests = await ShopRequest.insertMany(requests);
  console.log(`✅ ${seededData.shopRequests.length} demandes boutique créées`);
}

async function seedSettings() {
  const settings = [
    {
      key: 'platform',
      platform: {
        name: "Bazar'Be",
        description: "Votre plateforme e-commerce de référence",
        commission: 10,
        serviceFee: 2,
        minOrderAmount: 5000,
        currency: 'MGA',
        locale: 'fr-FR',
        timezone: 'Indian/Antananarivo',
        maintenanceMode: { enabled: false }
      }
    },
    {
      key: 'payment',
      payment: {
        methods: [
          { name: 'card', enabled: true, label: 'Carte bancaire', icon: 'credit_card' },
          { name: 'cash', enabled: true, label: 'Espèces', icon: 'payments' },
          { name: 'paypal', enabled: false, label: 'PayPal', icon: 'paypal' }
        ],
        stripe: { enabled: false },
        paypal: { enabled: false },
        cashOnDelivery: { enabled: true, maxAmount: 100000 }
      }
    },
    {
      key: 'delivery',
      delivery: {
        enabled: true,
        methods: [
          { name: 'pickup', enabled: true, label: 'Retrait en boutique', fee: 0, estimatedTime: '1-2 heures' },
          { name: 'delivery', enabled: true, label: 'Livraison à domicile', fee: 5000, freeThreshold: 100000, estimatedTime: '24-48 heures' }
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
        from: { name: "Bazar'Be", email: 'contact@bazarbe.mg' }
      }
    }
  ];

  await Settings.insertMany(settings);
  console.log(`✅ ${settings.length} paramètres créés`);
}

async function seedLandingPage() {
  const landingPage = {
    type: 'platform',
    hero: {
      enabled: true,
      title: "Bienvenue à Bazar'Be",
      subtitle: 'Découvrez nos boutiques et offres exceptionnelles',
      ctaText: 'Explorer les boutiques',
      ctaLink: '/shops'
    },
    banners: [
      {
        image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200',
        title: 'Nouvelle Collection',
        subtitle: 'Découvrez les dernières tendances',
        link: '/category/vetements',
        linkText: 'Voir la collection',
        order: 0,
        isActive: true
      },
      {
        image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200',
        title: 'Soldes d\'été',
        subtitle: 'Jusqu\'à -50% sur une sélection d\'articles',
        link: '/promotions',
        linkText: 'Profiter des offres',
        order: 1,
        isActive: true
      }
    ],
    platformContent: {
      generalInfo: {
        hours: 'Lun-Sam: 10h-20h, Dim: 10h-19h',
        address: '123 Avenue des Champs-Élysées, Paris',
        phone: '+261 34 12 345 67',
        email: 'contact@bazarbe.mg',
        description: 'Bazar\'Be est votre destination shopping en ligne de référence.'
      },
      featuredShops: seededData.shops.slice(0, 4).map(s => s._id),
      featuredCategories: seededData.categories.slice(0, 4).map(c => c._id),
      featuredEvents: [
        {
          title: 'Grande Vente de Printemps',
          description: 'Venez découvrir nos offres exceptionnelles',
          date: new Date(Date.now() + 86400000 * 7),
          location: 'Centre Commercial Bazar\'Be',
          isActive: true
        }
      ],
      socialLinks: {
        facebook: 'https://facebook.com/bazarbe',
        instagram: 'https://instagram.com/bazarbe',
        twitter: 'https://twitter.com/bazarbe'
      }
    },
    isPublished: true,
    publishedAt: new Date()
  };

  await LandingPage.create(landingPage);
  console.log(`✅ Landing page créée`);
}

function printSummary() {
  console.table([
    { Entité: 'Utilisateurs', Total: seededData.users.length, 'Détails': '1 admin, 10 vendeurs, 20 clients' },
    { Entité: 'Boxes', Total: seededData.boxes.length, 'Détails': 'Espaces commerciaux' },
    { Entité: 'Boutiques', Total: seededData.shops.length, 'Détails': 'Toutes approuvées' },
    { Entité: 'Catégories', Total: seededData.categories.length, 'Détails': 'Avec sous-catégories' },
    { Entité: 'Produits', Total: seededData.products.length, 'Détails': '8-20 par boutique' },
    { Entité: 'Vendeurs', Total: seededData.sellers.length, 'Détails': '2-4 par boutique' },
    { Entité: 'Commandes', Total: seededData.orders.length, 'Détails': '50 commandes' },
    { Entité: 'Tickets', Total: seededData.tickets.length, 'Détails': 'Support client' },
    { Entité: 'Paiements Loyer', Total: seededData.rentPayments.length, 'Détails': '6 mois d\'historique' },
    { Entité: 'Réservations', Total: seededData.reservations.length, 'Détails': 'Retrait en boutique' },
    { Entité: 'Promotions', Total: seededData.promotions.length, 'Détails': 'Par boutique' },
    { Entité: 'Coupons', Total: seededData.coupons.length, 'Détails': 'Globaux et par boutique' },
    { Entité: 'Demandes Vendeur', Total: seededData.vendorRequests.length, 'Détails': 'Nouvelles inscriptions' },
    { Entité: 'Demandes Boutique', Total: seededData.shopRequests.length, 'Détails': 'Changements/résiliations' }
  ]);
}

// Exécuter le seed
seedDatabase();