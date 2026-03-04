const request = require('supertest');
const app = require('../../src/app');
const Product = require('../../src/models/Product');
const Shop = require('../../src/models/Shop');
const Category = require('../../src/models/Category');
const CategoryProduct = require('../../src/models/CategoryProduct');
const User = require('../../src/models/User');
const mongoose = require('mongoose');

describe('Products API', () => {
  let approvedShop;
  let pendingShop;
  let shopOwner;
  let category1;
  let category2;

  beforeEach(async () => {
    shopOwner = await User.create({
      email: 'shopowner@test.com',
      password: 'password123',
      firstName: 'Shop',
      lastName: 'Owner',
      role: 'shop'
    });

    approvedShop = await Shop.create({
      name: 'Approved Shop',
      ownerId: shopOwner._id,
      status: 'approved'
    });

    pendingShop = await Shop.create({
      name: 'Pending Shop',
      ownerId: shopOwner._id,
      status: 'pending'
    });

    category1 = await Category.create({ name: 'Electronics', order: 1 });
    category2 = await Category.create({ name: 'Fashion', order: 2 });
  });

  // ── GET /api/products ──
  describe('GET /api/products', () => {
    it('should return empty list when no products', async () => {
      const res = await request(app).get('/api/products');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.products).toEqual([]);
    });

    it('should return products from approved shops only', async () => {
      await Product.create({
        name: 'Visible Product',
        shopId: approvedShop._id,
        basePrice: 29.99,
        stock: 10
      });
      await Product.create({
        name: 'Hidden Product',
        shopId: pendingShop._id,
        basePrice: 19.99,
        stock: 5
      });

      const res = await request(app).get('/api/products');
      expect(res.status).toBe(200);
      expect(res.body.data.products).toHaveLength(1);
      expect(res.body.data.products[0].name).toBe('Visible Product');
    });

    it('should filter by price range', async () => {
      await Product.create({ name: 'Cheap', shopId: approvedShop._id, basePrice: 5, stock: 10 });
      await Product.create({ name: 'Mid', shopId: approvedShop._id, basePrice: 50, stock: 10 });
      await Product.create({ name: 'Expensive', shopId: approvedShop._id, basePrice: 200, stock: 10 });

      const res = await request(app).get('/api/products?minPrice=10&maxPrice=100');
      expect(res.status).toBe(200);
      expect(res.body.data.products).toHaveLength(1);
      expect(res.body.data.products[0].name).toBe('Mid');
    });

    it('should filter featured products', async () => {
      await Product.create({ name: 'Normal', shopId: approvedShop._id, basePrice: 10, stock: 10 });
      await Product.create({ name: 'Featured', shopId: approvedShop._id, basePrice: 20, stock: 10, isFeatured: true });

      const res = await request(app).get('/api/products?featured=true');
      expect(res.status).toBe(200);
      expect(res.body.data.products).toHaveLength(1);
      expect(res.body.data.products[0].name).toBe('Featured');
    });

    it('should return pagination info', async () => {
      for (let i = 0; i < 5; i++) {
        await Product.create({ name: `Product ${i}`, shopId: approvedShop._id, basePrice: 10, stock: 1 });
      }

      const res = await request(app).get('/api/products?page=1&limit=2');
      expect(res.status).toBe(200);
      expect(res.body.data.products).toHaveLength(2);
      expect(res.body.data.pagination.total).toBe(5);
      expect(res.body.data.pagination.totalPages).toBe(3);
    });

    it('should return empty when no approved shops exist', async () => {
      // Remove the approved shop
      await Shop.deleteMany({ status: 'approved' });

      const res = await request(app).get('/api/products');
      expect(res.status).toBe(200);
      expect(res.body.data.products).toEqual([]);
    });

    it('should only return active products by default', async () => {
      await Product.create({ name: 'Active', shopId: approvedShop._id, basePrice: 10, stock: 5, isActive: true });
      await Product.create({ name: 'Inactive', shopId: approvedShop._id, basePrice: 10, stock: 5, isActive: false });

      const res = await request(app).get('/api/products');
      expect(res.status).toBe(200);
      expect(res.body.data.products).toHaveLength(1);
      expect(res.body.data.products[0].name).toBe('Active');
    });
  });

  // ── GET /api/products/:id ──
  describe('GET /api/products/:id', () => {
    it('should return a product by ID', async () => {
      const product = await Product.create({
        name: 'Test Product',
        shopId: approvedShop._id,
        basePrice: 49.99,
        stock: 10,
        description: 'A test product'
      });

      const res = await request(app).get(`/api/products/${product._id}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.product.name).toBe('Test Product');
      expect(res.body.data.relatedProducts).toBeDefined();
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app).get(`/api/products/${fakeId}`);
      expect(res.status).toBe(404);
    });

    it('should increment view count', async () => {
      const product = await Product.create({
        name: 'Viewed Product',
        shopId: approvedShop._id,
        basePrice: 10,
        stock: 5
      });

      expect(product.viewCount).toBe(0);

      await request(app).get(`/api/products/${product._id}`);

      const updated = await Product.findById(product._id);
      expect(updated.viewCount).toBe(1);
    });

    it('should return 400 for invalid ID format', async () => {
      const res = await request(app).get('/api/products/invalid-id');
      expect(res.status).toBe(400);
    });
  });

  // ── GET /api/products/featured ──
  describe('GET /api/products/featured', () => {
    it('should return only featured products', async () => {
      await Product.create({ name: 'Featured 1', shopId: approvedShop._id, basePrice: 10, stock: 5, isFeatured: true });
      await Product.create({ name: 'Featured 2', shopId: approvedShop._id, basePrice: 20, stock: 5, isFeatured: true });
      await Product.create({ name: 'Not Featured', shopId: approvedShop._id, basePrice: 15, stock: 5, isFeatured: false });

      const res = await request(app).get('/api/products/featured');
      expect(res.status).toBe(200);
      expect(res.body.data.products).toHaveLength(2);
    });

    it('should respect limit parameter', async () => {
      for (let i = 0; i < 5; i++) {
        await Product.create({ name: `Featured ${i}`, shopId: approvedShop._id, basePrice: 10, stock: 5, isFeatured: true });
      }

      const res = await request(app).get('/api/products/featured?limit=2');
      expect(res.status).toBe(200);
      expect(res.body.data.products).toHaveLength(2);
    });
  });

  // ── GET /api/products/popular ──
  describe('GET /api/products/popular', () => {
    it('should return products sorted by sales count', async () => {
      await Product.create({ name: 'Less Popular', shopId: approvedShop._id, basePrice: 10, stock: 5, salesCount: 5 });
      await Product.create({ name: 'Most Popular', shopId: approvedShop._id, basePrice: 10, stock: 5, salesCount: 100 });

      const res = await request(app).get('/api/products/popular');
      expect(res.status).toBe(200);
      expect(res.body.data.products[0].name).toBe('Most Popular');
    });
  });

  // ── GET /api/products/new ──
  describe('GET /api/products/new', () => {
    it('should return products sorted by newest first', async () => {
      const old = await Product.create({ name: 'Old Product', shopId: approvedShop._id, basePrice: 10, stock: 5 });
      // Force different timestamps
      await Product.findByIdAndUpdate(old._id, { createdAt: new Date('2020-01-01') });
      await Product.create({ name: 'New Product', shopId: approvedShop._id, basePrice: 10, stock: 5 });

      const res = await request(app).get('/api/products/new');
      expect(res.status).toBe(200);
      expect(res.body.data.products[0].name).toBe('New Product');
    });
  });

  // ── GET /api/products/shops ──
  describe('GET /api/products/shops', () => {
    it('should return only approved shops', async () => {
      const res = await request(app).get('/api/products/shops');
      expect(res.status).toBe(200);
      expect(res.body.data.shops).toHaveLength(1);
      expect(res.body.data.shops[0].name).toBe('Approved Shop');
    });

    it('should support search query', async () => {
      await Shop.create({ name: 'Bakery Shop', ownerId: shopOwner._id, status: 'approved' });

      const res = await request(app).get('/api/products/shops?search=Bakery');
      expect(res.status).toBe(200);
      expect(res.body.data.shops).toHaveLength(1);
      expect(res.body.data.shops[0].name).toBe('Bakery Shop');
    });

    it('should return pagination info', async () => {
      const res = await request(app).get('/api/products/shops?page=1&limit=10');
      expect(res.status).toBe(200);
      expect(res.body.data.pagination).toBeDefined();
      expect(res.body.data.pagination.total).toBeDefined();
    });
  });

  // ── GET /api/products/shops/:identifier ──
  describe('GET /api/products/shops/:identifier', () => {
    it('should return shop by ID with products', async () => {
      await Product.create({ name: 'Shop Product', shopId: approvedShop._id, basePrice: 10, stock: 5 });

      const res = await request(app).get(`/api/products/shops/${approvedShop._id}`);
      expect(res.status).toBe(200);
      expect(res.body.data.shop.name).toBe('Approved Shop');
      expect(res.body.data.products).toHaveLength(1);
    });

    it('should return shop by slug', async () => {
      const res = await request(app).get(`/api/products/shops/${approvedShop.slug}`);
      expect(res.status).toBe(200);
      expect(res.body.data.shop.name).toBe('Approved Shop');
    });

    it('should return 404 for non-existent shop', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app).get(`/api/products/shops/${fakeId}`);
      expect(res.status).toBe(404);
    });

    it('should return 404 for pending shop', async () => {
      const res = await request(app).get(`/api/products/shops/${pendingShop._id}`);
      expect(res.status).toBe(404);
    });
  });

  // ── GET /api/products/slug/:slug ──
  describe('GET /api/products/slug/:slug', () => {
    it('should return product by slug', async () => {
      const product = await Product.create({
        name: 'Slug Product',
        shopId: approvedShop._id,
        basePrice: 25,
        stock: 3
      });

      const res = await request(app).get(`/api/products/slug/${product.slug}`);
      expect(res.status).toBe(200);
      expect(res.body.data.product.name).toBe('Slug Product');
    });

    it('should return 404 for non-existent slug', async () => {
      const res = await request(app).get('/api/products/slug/non-existent-slug');
      expect(res.status).toBe(404);
    });

    it('should return 404 for product in non-approved shop', async () => {
      const product = await Product.create({
        name: 'Hidden Product',
        shopId: pendingShop._id,
        basePrice: 25,
        stock: 3
      });

      const res = await request(app).get(`/api/products/slug/${product.slug}`);
      expect(res.status).toBe(404);
    });
  });

  // ── GET /api/products/search ──
  describe('GET /api/products/search', () => {
    it('should return 400 for short query', async () => {
      const res = await request(app).get('/api/products/search?q=a');
      expect(res.status).toBe(400);
    });

    it('should return 400 for empty query', async () => {
      const res = await request(app).get('/api/products/search');
      expect(res.status).toBe(400);
    });
  });

  // ── Category filtering ──
  describe('Category Filtering', () => {
    it('should filter products by category', async () => {
      const product1 = await Product.create({
        name: 'Electronics Product',
        shopId: approvedShop._id,
        basePrice: 100,
        stock: 10
      });
      const product2 = await Product.create({
        name: 'Fashion Product',
        shopId: approvedShop._id,
        basePrice: 50,
        stock: 5
      });

      await CategoryProduct.create({ categoryId: category1._id, productId: product1._id });
      await CategoryProduct.create({ categoryId: category2._id, productId: product2._id });

      const res = await request(app).get(`/api/products?category=${category1._id}`);
      expect(res.status).toBe(200);
      expect(res.body.data.products).toHaveLength(1);
      expect(res.body.data.products[0].name).toBe('Electronics Product');
    });

    it('should return empty array when no products in category', async () => {
      await Product.create({
        name: 'Uncategorized Product',
        shopId: approvedShop._id,
        basePrice: 100,
        stock: 10
      });

      const res = await request(app).get(`/api/products?category=${category1._id}`);
      expect(res.status).toBe(200);
      expect(res.body.data.products).toHaveLength(0);
    });

    it('should include categories in product response', async () => {
      const product = await Product.create({
        name: 'Product With Categories',
        shopId: approvedShop._id,
        basePrice: 100,
        stock: 10
      });

      await CategoryProduct.create({ categoryId: category1._id, productId: product._id });
      await CategoryProduct.create({ categoryId: category2._id, productId: product._id });

      const res = await request(app).get(`/api/products/${product._id}`);
      expect(res.status).toBe(200);
      expect(res.body.data.product.categories).toBeDefined();
      expect(res.body.data.product.categories).toHaveLength(2);
    });

    it('should include categories in product list response', async () => {
      const product = await Product.create({
        name: 'Listed Product',
        shopId: approvedShop._id,
        basePrice: 100,
        stock: 10
      });

      await CategoryProduct.create({ categoryId: category1._id, productId: product._id });

      const res = await request(app).get('/api/products');
      expect(res.status).toBe(200);
      expect(res.body.data.products[0].categories).toBeDefined();
      expect(res.body.data.products[0].categories).toHaveLength(1);
      expect(res.body.data.products[0].categories[0].name).toBe('Electronics');
    });
  });
});
