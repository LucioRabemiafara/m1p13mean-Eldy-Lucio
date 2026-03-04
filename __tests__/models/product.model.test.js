const mongoose = require('mongoose');
const Product = require('../../src/models/Product');
const Shop = require('../../src/models/Shop');
const User = require('../../src/models/User');
const Category = require('../../src/models/Category');
const CategoryProduct = require('../../src/models/CategoryProduct');

describe('Product Model', () => {
  let shop;
  let category1;
  let category2;

  beforeEach(async () => {
    const owner = await User.create({
      email: 'owner@test.com',
      password: 'password123',
      firstName: 'Owner',
      lastName: 'Test',
      role: 'shop'
    });
    shop = await Shop.create({ name: 'Test Shop', ownerId: owner._id, status: 'approved' });
    category1 = await Category.create({ name: 'Electronics', order: 1 });
    category2 = await Category.create({ name: 'Fashion', order: 2 });
  });

  describe('Schema Validation', () => {
    it('should create a product with required fields', async () => {
      const product = await Product.create({
        name: 'Test Product',
        shopId: shop._id,
        basePrice: 29.99,
        stock: 10
      });

      expect(product.name).toBe('Test Product');
      expect(product.basePrice).toBe(29.99);
      expect(product.stock).toBe(10);
      expect(product.isActive).toBe(true);
      expect(product.slug).toBeDefined();
    });

    it('should fail without required name', async () => {
      await expect(Product.create({
        shopId: shop._id,
        basePrice: 10
      })).rejects.toThrow();
    });

    it('should fail without required shopId', async () => {
      await expect(Product.create({
        name: 'No Shop',
        basePrice: 10
      })).rejects.toThrow();
    });

    it('should fail without required basePrice', async () => {
      await expect(Product.create({
        name: 'No Price',
        shopId: shop._id
      })).rejects.toThrow();
    });

    it('should fail with negative price', async () => {
      await expect(Product.create({
        name: 'Negative Price',
        shopId: shop._id,
        basePrice: -5
      })).rejects.toThrow();
    });
  });

  describe('Slug Generation', () => {
    it('should auto-generate slug from name', async () => {
      const product = await Product.create({
        name: 'My Amazing Product',
        shopId: shop._id,
        basePrice: 10
      });

      expect(product.slug).toContain('my-amazing-product');
    });

    it('should update slug when name changes', async () => {
      const product = await Product.create({
        name: 'Original Name',
        shopId: shop._id,
        basePrice: 10
      });

      const originalSlug = product.slug;
      product.name = 'New Name';
      await product.save();

      expect(product.slug).not.toBe(originalSlug);
      expect(product.slug).toContain('new-name');
    });
  });

  describe('Virtuals', () => {
    it('inStock should return true when stock > 0', async () => {
      const product = await Product.create({
        name: 'In Stock',
        shopId: shop._id,
        basePrice: 10,
        stock: 5
      });

      expect(product.inStock).toBe(true);
    });

    it('inStock should return false when stock is 0', async () => {
      const product = await Product.create({
        name: 'Out of Stock',
        shopId: shop._id,
        basePrice: 10,
        stock: 0
      });

      expect(product.inStock).toBe(false);
    });

    it('inStock should check variation stock', async () => {
      const product = await Product.create({
        name: 'With Variations',
        shopId: shop._id,
        basePrice: 10,
        stock: 0,
        variations: [{
          name: 'Size',
          options: [
            { value: 'S', stock: 0, priceModifier: 0 },
            { value: 'M', stock: 3, priceModifier: 5 }
          ]
        }]
      });

      expect(product.inStock).toBe(true);
    });

    it('totalStock should sum variation stocks', async () => {
      const product = await Product.create({
        name: 'Multi Stock',
        shopId: shop._id,
        basePrice: 10,
        variations: [{
          name: 'Size',
          options: [
            { value: 'S', stock: 2, priceModifier: 0 },
            { value: 'M', stock: 3, priceModifier: 5 },
            { value: 'L', stock: 5, priceModifier: 10 }
          ]
        }]
      });

      expect(product.totalStock).toBe(10);
    });

    it('totalStock should return stock for products without variations', async () => {
      const product = await Product.create({
        name: 'Simple Stock',
        shopId: shop._id,
        basePrice: 10,
        stock: 7
      });

      expect(product.totalStock).toBe(7);
    });

    it('priceRange should return min/max with variations', async () => {
      const product = await Product.create({
        name: 'Price Range',
        shopId: shop._id,
        basePrice: 100,
        variations: [{
          name: 'Size',
          options: [
            { value: 'S', stock: 2, priceModifier: -10 },
            { value: 'M', stock: 3, priceModifier: 0 },
            { value: 'L', stock: 5, priceModifier: 20 }
          ]
        }]
      });

      expect(product.priceRange.min).toBe(90);
      expect(product.priceRange.max).toBe(120);
    });

    it('priceRange should return base price for no variations', async () => {
      const product = await Product.create({
        name: 'No Variations',
        shopId: shop._id,
        basePrice: 50
      });

      expect(product.priceRange.min).toBe(50);
      expect(product.priceRange.max).toBe(50);
    });

    it('mainImage should return first image or null', async () => {
      const withImage = await Product.create({
        name: 'With Image',
        shopId: shop._id,
        basePrice: 10,
        images: ['img1.jpg', 'img2.jpg']
      });

      const noImage = await Product.create({
        name: 'No Image',
        shopId: shop._id,
        basePrice: 10
      });

      expect(withImage.mainImage).toBe('img1.jpg');
      expect(noImage.mainImage).toBeNull();
    });
  });

  describe('Methods', () => {
    it('calculatePrice should return base price without variation', async () => {
      const product = await Product.create({
        name: 'Price Test',
        shopId: shop._id,
        basePrice: 100
      });

      expect(product.calculatePrice()).toBe(100);
      expect(product.calculatePrice(null, null)).toBe(100);
    });

    it('calculatePrice should apply variation price modifier', async () => {
      const product = await Product.create({
        name: 'Variation Price',
        shopId: shop._id,
        basePrice: 100,
        variations: [{
          name: 'Size',
          options: [{ value: 'XL', stock: 5, priceModifier: 15 }]
        }]
      });

      const varId = product.variations[0]._id;
      const optId = product.variations[0].options[0]._id;

      expect(product.calculatePrice(varId, optId)).toBe(115);
    });

    it('checkStock should verify simple stock', async () => {
      const product = await Product.create({
        name: 'Stock Check',
        shopId: shop._id,
        basePrice: 10,
        stock: 5
      });

      expect(product.checkStock(null, null, 3)).toBe(true);
      expect(product.checkStock(null, null, 10)).toBe(false);
    });

    it('checkStock should verify variation stock', async () => {
      const product = await Product.create({
        name: 'Var Stock Check',
        shopId: shop._id,
        basePrice: 10,
        variations: [{
          name: 'Color',
          options: [{ value: 'Red', stock: 3, priceModifier: 0 }]
        }]
      });

      const varId = product.variations[0]._id;
      const optId = product.variations[0].options[0]._id;

      expect(product.checkStock(varId, optId, 2)).toBe(true);
      expect(product.checkStock(varId, optId, 5)).toBe(false);
    });

    it('reduceStock should reduce simple stock', async () => {
      const product = await Product.create({
        name: 'Reduce Stock',
        shopId: shop._id,
        basePrice: 10,
        stock: 10
      });

      product.reduceStock(3);
      expect(product.stock).toBe(7);
    });

    it('reduceStock should not go below 0', async () => {
      const product = await Product.create({
        name: 'Min Stock',
        shopId: shop._id,
        basePrice: 10,
        stock: 2
      });

      product.reduceStock(5);
      expect(product.stock).toBe(0);
    });

    it('reduceStock should reduce variation stock', async () => {
      const product = await Product.create({
        name: 'Var Reduce',
        shopId: shop._id,
        basePrice: 10,
        variations: [{
          name: 'Size',
          options: [{ value: 'M', stock: 10, priceModifier: 0 }]
        }]
      });

      const varId = product.variations[0]._id;
      const optId = product.variations[0].options[0]._id;

      product.reduceStock(4, varId, optId);
      expect(product.variations[0].options[0].stock).toBe(6);
    });
  });

  describe('Category Methods', () => {
    it('getCategories should return empty array for product with no categories', async () => {
      const product = await Product.create({
        name: 'No Categories',
        shopId: shop._id,
        basePrice: 10
      });

      const categories = await product.getCategories();
      expect(categories).toEqual([]);
    });

    it('setCategories should add categories to product', async () => {
      const product = await Product.create({
        name: 'With Categories',
        shopId: shop._id,
        basePrice: 10
      });

      await product.setCategories([category1._id, category2._id]);

      const categories = await product.getCategories();
      expect(categories).toHaveLength(2);
      expect(categories.map(c => c.name)).toContain('Electronics');
      expect(categories.map(c => c.name)).toContain('Fashion');
    });

    it('setCategories should replace existing categories', async () => {
      const product = await Product.create({
        name: 'Replace Categories',
        shopId: shop._id,
        basePrice: 10
      });

      await product.setCategories([category1._id, category2._id]);
      await product.setCategories([category1._id]);

      const categories = await product.getCategories();
      expect(categories).toHaveLength(1);
      expect(categories[0].name).toBe('Electronics');
    });

    it('setCategories with empty array should remove all categories', async () => {
      const product = await Product.create({
        name: 'Remove Categories',
        shopId: shop._id,
        basePrice: 10
      });

      await product.setCategories([category1._id]);
      await product.setCategories([]);

      const categories = await product.getCategories();
      expect(categories).toHaveLength(0);
    });

    it('addToCategory should add product to a category', async () => {
      const product = await Product.create({
        name: 'Add To Category',
        shopId: shop._id,
        basePrice: 10
      });

      await product.addToCategory(category1._id, { order: 5, isFeatured: true });

      const categoryProduct = await CategoryProduct.findOne({
        productId: product._id,
        categoryId: category1._id
      });

      expect(categoryProduct).not.toBeNull();
      expect(categoryProduct.order).toBe(5);
      expect(categoryProduct.isFeatured).toBe(true);
    });

    it('removeFromCategory should remove product from a category', async () => {
      const product = await Product.create({
        name: 'Remove From Category',
        shopId: shop._id,
        basePrice: 10
      });

      await product.addToCategory(category1._id);
      await product.removeFromCategory(category1._id);

      const categoryProduct = await CategoryProduct.findOne({
        productId: product._id,
        categoryId: category1._id
      });

      expect(categoryProduct).toBeNull();
    });
  });

  describe('Static Methods with Categories', () => {
    it('getByCategory should return products in a category', async () => {
      const product1 = await Product.create({
        name: 'Product 1',
        shopId: shop._id,
        basePrice: 10,
        isActive: true
      });

      const product2 = await Product.create({
        name: 'Product 2',
        shopId: shop._id,
        basePrice: 20,
        isActive: true
      });

      await product1.addToCategory(category1._id, { order: 1 });
      await product2.addToCategory(category1._id, { order: 2 });

      const products = await Product.getByCategory(category1._id);
      expect(products).toHaveLength(2);
      expect(products[0].name).toBe('Product 1');
      expect(products[1].name).toBe('Product 2');
    });

    it('getByCategory should respect pagination', async () => {
      const product1 = await Product.create({ name: 'P1', shopId: shop._id, basePrice: 10, isActive: true });
      const product2 = await Product.create({ name: 'P2', shopId: shop._id, basePrice: 10, isActive: true });
      const product3 = await Product.create({ name: 'P3', shopId: shop._id, basePrice: 10, isActive: true });

      await product1.addToCategory(category1._id, { order: 1 });
      await product2.addToCategory(category1._id, { order: 2 });
      await product3.addToCategory(category1._id, { order: 3 });

      const products = await Product.getByCategory(category1._id, { page: 1, limit: 2 });
      expect(products).toHaveLength(2);
    });

    it('getByCategory should only return active products', async () => {
      const activeProduct = await Product.create({ name: 'Active', shopId: shop._id, basePrice: 10, isActive: true });
      const inactiveProduct = await Product.create({ name: 'Inactive', shopId: shop._id, basePrice: 10, isActive: false });

      await activeProduct.addToCategory(category1._id);
      await inactiveProduct.addToCategory(category1._id);

      const products = await Product.getByCategory(category1._id);
      expect(products).toHaveLength(1);
      expect(products[0].name).toBe('Active');
    });
  });
});
