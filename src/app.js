const express = require('express')

const path = require('path');
const http = require('http');
const cors = require('cors');

require('dotenv').config();

const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const shopRoutes = require('./routes/shop.routes');
const clientRoutes = require('./routes/client.routes');
const productRoutes = require('./routes/products.routes');
const orderRoutes = require('./routes/orders.routes');
const vendorRequestRoutes = require('./routes/vendorRequest.routes');
const deliveryRoutes = require('./routes/delivery.routes');


const boxRoutes = require('./routes/box.routes');
const { shopRouter: rentPaymentShopRoutes, adminRouter: rentPaymentAdminRoutes } = require('./routes/rentPayment.routes');
const { shopRouter: shopRequestShopRoutes, adminRouter: shopRequestAdminRoutes } = require('./routes/shopRequest.routes');
const { publicRouter: landingPublicRoutes, adminRouter: landingAdminRoutes, shopRouter: landingShopRoutes } = require('./routes/landingPage.routes');
const sellerRoutes = require('./routes/seller.routes');
const { clientRouter: reservationClientRoutes, shopRouter: reservationShopRoutes } = require('./routes/reservation.routes');
const { publicRouter: couponPublicRoutes, shopRouter: couponShopRoutes, adminRouter: couponAdminRoutes } = require('./routes/coupon.routes');
const posRoutes = require('./routes/pos.routes');
const chatbotRoutes = require('./routes/chatbot.routes');
const categoryProductRoutes = require('./routes/categoryProduct.routes');

const app = express()

// app.use(cors({
//   origin: process.env.FRONTEND_URL || 'https://m1p13mean-eldy-lucio.netlify.app',
//   credentials: true
// }));

const allowedOrigins = [
  'https://m1p13mean-eldy-lucio.netlify.app',
  'http://localhost:4200'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));


app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/shop', shopRoutes);
app.use('/api/client', clientRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/vendor-requests', vendorRequestRoutes);
app.use('/api/delivery', deliveryRoutes);

// Mall management routes - Admin
app.use('/api/admin/boxes', boxRoutes);
app.use('/api/admin/rent-payments', rentPaymentAdminRoutes);
app.use('/api/admin/shop-requests', shopRequestAdminRoutes);
app.use('/api/admin/landing', landingAdminRoutes);
app.use('/api/admin/coupons', couponAdminRoutes);
app.use('/api/admin/category-products', categoryProductRoutes);

// Mall management routes - Shop
app.use('/api/shop/rent-payments', rentPaymentShopRoutes);
app.use('/api/shop/requests', shopRequestShopRoutes);
app.use('/api/shop/landing', landingShopRoutes);
app.use('/api/shop/sellers', sellerRoutes);
app.use('/api/shop/reservations', reservationShopRoutes);
app.use('/api/shop/coupons', couponShopRoutes);
app.use('/api/shop/pos', posRoutes);

// Mall management routes - Client
app.use('/api/client/reservations', reservationClientRoutes);

// Mall management routes - Public
app.use('/api/landing', landingPublicRoutes);
app.use('/api/coupons', couponPublicRoutes);
app.use('/api/chatbot', chatbotRoutes);

app.use('/teste',async(req,res)=>{
  res.status(200).json({message : "valide"});
})

// 404 - Route non trouvée
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    error: 'Route non trouvée',
    path: req.originalUrl
  });
});


app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  const isDev = process.env.NODE_ENV === 'development';
  
  res.status(err.status || 500).json({
    success: false,
    error: err.status === 500 || !isDev 
      ? 'Erreur interne du serveur' 
      : err.message,
    ...(isDev && { stack: err.stack }) 
  });
});



module.exports = app
