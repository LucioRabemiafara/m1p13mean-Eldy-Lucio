const mongoose = require('mongoose');
const CategoryProduct = require('../../src/models/CategoryProduct');
const Category = require('../../src/models/Category');
const Product = require('../../src/models/Product');
const Shop = require('../../src/models/Shop');
const User = require('../../src/models/User');

describe('CategoryProduct Model', () => {
  let shop;
  let category1;
  let category2;
  let product1;
  let product2;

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
    product1 = await Product.create({ name: 'Product 1', shopId: shop._id, basePrice: 100, isActive: true });
    product2 = await Product.create({ name: 'Product 2', shopId: shop._id, basePrice: 200, isActive: true });
  });

  describe('Schema Validation', () => {
    it('should create a category-product association', async () => {
      const categoryProduct = await CategoryProduct.create({
        categoryId: category1._id,
        productId: product1._id
      });

      expect(categoryProduct.categoryId.toString()).toBe(category1._id.toString());
      expect(categoryProduct.productId.toString()).toBe(product1._id.toString());
      expect(categoryProduct.order).toBe(0);
      expect(categoryProduct.isFeatured).toBe(false);
    });

    it('should fail without required categoryId', async () => {
      await expect(CategoryProduct.create({
        productId: product1._id
      })).rejects.toThrow();
    });

    it('should fail without required productId', async () => {
      await expect(CategoryProduct.create({
        categoryId: category1._id
      })).rejects.toThrow();
    });

    it('should prevent duplicate category-product pairs', async () => {
      await CategoryProduct.create({
        categoryId: category1._id,
        productId: product1._id
      });

      await expect(CategoryProduct.create({
        categoryId: category1._id,
        productId: product1._id
      })).rejects.toThrow();
    });

    it('should allow same product in different categories', async () => {
      await CategoryProduct.create({ categoryId: category1._id, productId: product1._id });
      const cp2 = await CategoryProduct.create({ categoryId: category2._id, productId: product1._id });

      expect(cp2).toBeDefined();
    });

    it('should allow different products in same category', async () => {
      await CategoryProduct.create({ categoryId: category1._id, productId: product1._id });
      const cp2 = await CategoryProduct.create({ categoryId: category1._id, productId: product2._id });

      expect(cp2).toBeDefined();
    });
  });

  describe('Static Methods', () => {
    describe('getProductsByCategory', () => {
      it('should return products in a category', async () => {
        await CategoryProduct.create({ categoryId: category1._id, productId: product1._id, order: 1 });
        await CategoryProduct.create({ categoryId: category1._id, productId: product2._id, order: 2 });

        const results = await CategoryProduct.getProductsByCategory(category1._id);
        expect(results).toHaveLength(2);
      });

      it('should return products sorted by order', async () => {
        await CategoryProduct.create({ categoryId: category1._id, productId: product1._id, order: 2 });
        await CategoryProduct.create({ categoryId: category1._id, productId: product2._id, order: 1 });

        const results = await CategoryProduct.getProductsByCategory(category1._id);
        expect(results[0].productId._id.toString()).toBe(product2._id.toString());
        expect(results[1].productId._id.toString()).toBe(product1._id.toString());
      });

      it('should support pagination', async () => {
        await CategoryProduct.create({ categoryId: category1._id, productId: product1._id, order: 1 });
        await CategoryProduct.create({ categoryId: category1._id, productId: product2._id, order: 2 });

        const results = await CategoryProduct.getProductsByCategory(category1._id, { page: 1, limit: 1 });
        expect(results).toHaveLength(1);
      });

      it('should sort by newest when specified', async () => {
        const cp1 = await CategoryProduct.create({ categoryId: category1._id, productId: product1._id });
        await new Promise(resolve => setTimeout(resolve, 10)); // Small delay
        const cp2 = await CategoryProduct.create({ categoryId: category1._id, productId: product2._id });

        const results = await CategoryProduct.getProductsByCategory(category1._id, { sort: 'newest' });
        expect(results[0].productId._id.toString()).toBe(product2._id.toString());
      });
    });

    describe('getCategoriesByProduct', () => {
      it('should return categories for a product', async () => {
        await CategoryProduct.create({ categoryId: category1._id, productId: product1._id });
        await CategoryProduct.create({ categoryId: category2._id, productId: product1._id });

        const results = await CategoryProduct.getCategoriesByProduct(product1._id);
        expect(results).toHaveLength(2);
      });

      it('should populate category details', async () => {
        await CategoryProduct.create({ categoryId: category1._id, productId: product1._id });

        const results = await CategoryProduct.getCategoriesByProduct(product1._id);
        expect(results[0].categoryId.name).toBe('Electronics');
      });
    });

    describe('addProductToCategory', () => {
      it('should add a product to a category', async () => {
        const result = await CategoryProduct.addProductToCategory(category1._id, product1._id);

        expect(result.categoryId.toString()).toBe(category1._id.toString());
        expect(result.productId.toString()).toBe(product1._id.toString());
      });

      it('should set order and isFeatured options', async () => {
        const result = await CategoryProduct.addProductToCategory(
          category1._id,
          product1._id,
          { order: 5, isFeatured: true }
        );

        expect(result.order).toBe(5);
        expect(result.isFeatured).toBe(true);
      });

      it('should update existing association (upsert)', async () => {
        await CategoryProduct.addProductToCategory(category1._id, product1._id, { order: 1 });
        const result = await CategoryProduct.addProductToCategory(category1._id, product1._id, { order: 10 });

        expect(result.order).toBe(10);

        const count = await CategoryProduct.countDocuments({ categoryId: category1._id, productId: product1._id });
        expect(count).toBe(1);
      });
    });

    describe('removeProductFromCategory', () => {
      it('should remove a product from a category', async () => {
        await CategoryProduct.create({ categoryId: category1._id, productId: product1._id });

        const result = await CategoryProduct.removeProductFromCategory(category1._id, product1._id);
        expect(result).not.toBeNull();

        const found = await CategoryProduct.findOne({ categoryId: category1._id, productId: product1._id });
        expect(found).toBeNull();
      });

      it('should return null if association does not exist', async () => {
        const result = await CategoryProduct.removeProductFromCategory(category1._id, product1._id);
        expect(result).toBeNull();
      });
    });

    describe('bulkAddToCategory', () => {
      it('should add multiple products to a category', async () => {
        const result = await CategoryProduct.bulkAddToCategory(category1._id, [product1._id, product2._id]);

        expect(result.upsertedCount).toBe(2);

        const count = await CategoryProduct.countDocuments({ categoryId: category1._id });
        expect(count).toBe(2);
      });

      it('should set order based on array index', async () => {
        await CategoryProduct.bulkAddToCategory(category1._id, [product1._id, product2._id]);

        const cp1 = await CategoryProduct.findOne({ categoryId: category1._id, productId: product1._id });
        const cp2 = await CategoryProduct.findOne({ categoryId: category1._id, productId: product2._id });

        expect(cp1.order).toBe(0);
        expect(cp2.order).toBe(1);
      });

      it('should not duplicate existing associations', async () => {
        await CategoryProduct.create({ categoryId: category1._id, productId: product1._id, order: 5 });

        await CategoryProduct.bulkAddToCategory(category1._id, [product1._id, product2._id]);

        const count = await CategoryProduct.countDocuments({ categoryId: category1._id });
        expect(count).toBe(2);

        // Original order should be preserved for existing entry
        const cp1 = await CategoryProduct.findOne({ categoryId: category1._id, productId: product1._id });
        expect(cp1.order).toBe(5);
      });
    });
  });

  describe('Indexes', () => {
    it('should have compound unique index on categoryId and productId', async () => {
      const indexes = await CategoryProduct.collection.indexes();
      const compoundIndex = indexes.find(idx =>
        idx.key && idx.key.categoryId === 1 && idx.key.productId === 1 && idx.unique === true
      );
      expect(compoundIndex).toBeDefined();
    });
  });
});
