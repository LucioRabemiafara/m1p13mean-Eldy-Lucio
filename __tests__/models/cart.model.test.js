const mongoose = require('mongoose');
const Cart = require('../../src/models/Cart');
const User = require('../../src/models/User');
const Product = require('../../src/models/Product');
const Shop = require('../../src/models/Shop');

describe('Cart Model', () => {
  let user;
  let shop;
  let product;
  let product2;

  beforeEach(async () => {
    const shopOwner = await User.create({
      email: 'owner@test.com',
      password: 'password123',
      firstName: 'Owner',
      lastName: 'Test',
      role: 'shop'
    });

    user = await User.create({
      email: 'client@test.com',
      password: 'password123',
      firstName: 'Client',
      lastName: 'Test',
      role: 'client'
    });

    shop = await Shop.create({ name: 'Cart Shop', ownerId: shopOwner._id, status: 'approved' });

    product = await Product.create({
      name: 'Cart Product',
      shopId: shop._id,
      basePrice: 25,
      stock: 10
    });

    product2 = await Product.create({
      name: 'Cart Product 2',
      shopId: shop._id,
      basePrice: 15,
      stock: 5
    });
  });

  describe('Method: addItem', () => {
    it('should add a new item to cart', async () => {
      const cart = await Cart.create({ userId: user._id, items: [] });
      cart.addItem(product._id, shop._id, 2);

      expect(cart.items).toHaveLength(1);
      expect(cart.items[0].quantity).toBe(2);
    });

    it('should increase quantity for existing item', async () => {
      const cart = await Cart.create({ userId: user._id, items: [] });
      cart.addItem(product._id, shop._id, 2);
      cart.addItem(product._id, shop._id, 3);

      expect(cart.items).toHaveLength(1);
      expect(cart.items[0].quantity).toBe(5);
    });

    it('should cap quantity at 99', async () => {
      const cart = await Cart.create({ userId: user._id, items: [] });
      cart.addItem(product._id, shop._id, 50);
      cart.addItem(product._id, shop._id, 60);

      expect(cart.items[0].quantity).toBe(99);
    });

    it('should treat different variations as separate items', async () => {
      const cart = await Cart.create({ userId: user._id, items: [] });
      const varId = new mongoose.Types.ObjectId();
      const opt1 = new mongoose.Types.ObjectId();
      const opt2 = new mongoose.Types.ObjectId();

      cart.addItem(product._id, shop._id, 1, { variationId: varId, optionId: opt1 });
      cart.addItem(product._id, shop._id, 1, { variationId: varId, optionId: opt2 });

      expect(cart.items).toHaveLength(2);
    });
  });

  describe('Method: updateItemQuantity', () => {
    it('should update item quantity', async () => {
      const cart = await Cart.create({ userId: user._id, items: [] });
      cart.addItem(product._id, shop._id, 2);
      await cart.save();

      const itemId = cart.items[0]._id;
      cart.updateItemQuantity(itemId, 5);

      expect(cart.items[0].quantity).toBe(5);
    });

    it('should remove item when quantity is 0', async () => {
      const cart = await Cart.create({ userId: user._id, items: [] });
      cart.addItem(product._id, shop._id, 2);
      await cart.save();

      const itemId = cart.items[0]._id;
      cart.updateItemQuantity(itemId, 0);

      expect(cart.items).toHaveLength(0);
    });

    it('should throw for non-existent item', async () => {
      const cart = await Cart.create({ userId: user._id, items: [] });
      const fakeId = new mongoose.Types.ObjectId();

      expect(() => cart.updateItemQuantity(fakeId, 5)).toThrow('Item not found in cart');
    });
  });

  describe('Method: removeItem', () => {
    it('should remove specific item', async () => {
      const cart = await Cart.create({ userId: user._id, items: [] });
      cart.addItem(product._id, shop._id, 1);
      cart.addItem(product2._id, shop._id, 1);
      await cart.save();

      cart.removeItem(cart.items[0]._id);
      expect(cart.items).toHaveLength(1);
    });
  });

  describe('Method: clear', () => {
    it('should remove all items and promo code', async () => {
      const cart = await Cart.create({ userId: user._id, items: [], promotionCode: 'SAVE10' });
      cart.addItem(product._id, shop._id, 1);
      cart.addItem(product2._id, shop._id, 2);

      cart.clear();

      expect(cart.items).toHaveLength(0);
      expect(cart.promotionCode).toBeNull();
    });
  });

  describe('Method: clearShop', () => {
    it('should remove items from specific shop only', async () => {
      const shopOwner2 = await User.create({
        email: 'owner2@test.com',
        password: 'password123',
        firstName: 'Owner2',
        lastName: 'Test',
        role: 'shop'
      });
      const shop2 = await Shop.create({ name: 'Shop 2', ownerId: shopOwner2._id, status: 'approved' });
      const product3 = await Product.create({ name: 'Shop2 Product', shopId: shop2._id, basePrice: 10, stock: 5 });

      const cart = await Cart.create({ userId: user._id, items: [] });
      cart.addItem(product._id, shop._id, 1);
      cart.addItem(product3._id, shop2._id, 1);

      cart.clearShop(shop._id);

      expect(cart.items).toHaveLength(1);
      expect(cart.items[0].shopId.toString()).toBe(shop2._id.toString());
    });
  });

  describe('Virtuals', () => {
    it('itemCount should sum quantities', async () => {
      const cart = await Cart.create({ userId: user._id, items: [] });
      cart.addItem(product._id, shop._id, 3);
      cart.addItem(product2._id, shop._id, 2);

      expect(cart.itemCount).toBe(5);
    });

    it('uniqueItemCount should count distinct items', async () => {
      const cart = await Cart.create({ userId: user._id, items: [] });
      cart.addItem(product._id, shop._id, 3);
      cart.addItem(product2._id, shop._id, 2);

      expect(cart.uniqueItemCount).toBe(2);
    });
  });

  describe('Static: getOrCreate', () => {
    it('should create cart if none exists', async () => {
      const cart = await Cart.getOrCreate(user._id);
      expect(cart).toBeTruthy();
      expect(cart.userId.toString()).toBe(user._id.toString());
    });

    it('should return existing cart', async () => {
      const created = await Cart.create({ userId: user._id, items: [] });
      created.addItem(product._id, shop._id, 1);
      await created.save();

      const found = await Cart.getOrCreate(user._id);
      expect(found._id.toString()).toBe(created._id.toString());
      expect(found.items).toHaveLength(1);
    });
  });
});
