const mongoose = require('mongoose');
const Order = require('../../src/models/Order');
const User = require('../../src/models/User');
const Shop = require('../../src/models/Shop');
const Product = require('../../src/models/Product');

describe('Order Model', () => {
  let user;
  let shop;
  let product;

  beforeEach(async () => {
    const shopOwner = await User.create({
      email: 'shopowner@test.com',
      password: 'password123',
      firstName: 'Shop',
      lastName: 'Owner',
      role: 'shop'
    });

    user = await User.create({
      email: 'buyer@test.com',
      password: 'password123',
      firstName: 'Buyer',
      lastName: 'Test',
      role: 'client'
    });

    shop = await Shop.create({ name: 'Order Shop', ownerId: shopOwner._id, status: 'approved' });

    product = await Product.create({
      name: 'Order Product',
      shopId: shop._id,
      basePrice: 25,
      stock: 10
    });
  });

  const createOrder = (overrides = {}) => {
    return Order.create({
      userId: user._id,
      items: [{
        productId: product._id,
        shopId: shop._id,
        name: product.name,
        quantity: 2,
        unitPrice: 25,
        total: 50
      }],
      deliveryMethod: 'pickup',
      subtotal: 50,
      total: 50,
      ...overrides
    });
  };

  describe('Schema and Pre-save', () => {
    it('should create an order with auto-generated orderNumber', async () => {
      const order = await createOrder();

      expect(order.orderNumber).toBeDefined();
      expect(order.orderNumber).toMatch(/^ORD-\d{8}-[A-F0-9]{6}$/);
      expect(order.status).toBe('pending');
    });

    it('should add to statusHistory via updateStatus method', async () => {
      const order = await createOrder();
      await order.updateStatus('confirmed', user._id, 'Confirmed by test');

      expect(order.statusHistory.length).toBeGreaterThanOrEqual(1);
      expect(order.statusHistory.some(h => h.status === 'confirmed')).toBe(true);
    });

    it('should default deliveryFee to 0', async () => {
      const order = await createOrder();
      expect(order.deliveryFee).toBe(0);
    });
  });

  describe('Virtual: itemsByShop', () => {
    it('should group items by shop', async () => {
      const shop2Owner = await User.create({
        email: 'shop2@test.com',
        password: 'password123',
        firstName: 'Shop2',
        lastName: 'Owner',
        role: 'shop'
      });
      const shop2 = await Shop.create({ name: 'Shop 2', ownerId: shop2Owner._id, status: 'approved' });
      const product2 = await Product.create({ name: 'Product 2', shopId: shop2._id, basePrice: 30, stock: 5 });

      const order = await Order.create({
        userId: user._id,
        items: [
          { productId: product._id, shopId: shop._id, name: 'P1', quantity: 1, unitPrice: 25, total: 25 },
          { productId: product2._id, shopId: shop2._id, name: 'P2', quantity: 2, unitPrice: 30, total: 60 }
        ],
        deliveryMethod: 'pickup',
        subtotal: 85,
        total: 85
      });

      expect(order.itemsByShop).toHaveLength(2);
    });
  });

  describe('Method: calculateTotals', () => {
    it('should calculate totals correctly', async () => {
      const order = await createOrder({
        deliveryFee: 5,
        serviceFee: 2,
        discount: 10
      });

      const total = order.calculateTotals();

      expect(order.subtotal).toBe(50);
      expect(total).toBe(50 + 5 + 2 - 10);
      expect(order.total).toBe(47);
    });
  });

  describe('Method: updateStatus', () => {
    it('should transition from pending to confirmed', async () => {
      const order = await createOrder();
      await order.updateStatus('confirmed', user._id, 'Order confirmed');

      expect(order.status).toBe('confirmed');
      expect(order.statusHistory.length).toBeGreaterThanOrEqual(2);
    });

    it('should transition from confirmed to preparing', async () => {
      const order = await createOrder();
      await order.updateStatus('confirmed', user._id);
      await order.updateStatus('preparing', user._id);

      expect(order.status).toBe('preparing');
    });

    it('should throw for invalid transition', async () => {
      const order = await createOrder();

      await expect(order.updateStatus('delivered', user._id))
        .rejects.toThrow('Cannot transition from pending to delivered');
    });

    it('should not allow transitions from cancelled', async () => {
      const order = await createOrder();
      await order.updateStatus('cancelled', user._id);

      await expect(order.updateStatus('confirmed', user._id))
        .rejects.toThrow();
    });

    it('should allow cancellation from pending', async () => {
      const order = await createOrder();
      await order.updateStatus('cancelled', user._id);
      expect(order.status).toBe('cancelled');
    });
  });

  describe('Method: canBeCancelled', () => {
    it('should return true for cancellable statuses', async () => {
      const order = await createOrder();
      expect(order.canBeCancelled()).toBe(true);

      await order.updateStatus('confirmed', user._id);
      expect(order.canBeCancelled()).toBe(true);
    });

    it('should return false for non-cancellable statuses', async () => {
      const order = await createOrder();
      await order.updateStatus('confirmed', user._id);
      await order.updateStatus('preparing', user._id);
      await order.updateStatus('ready', user._id);
      await order.updateStatus('delivered', user._id);

      expect(order.canBeCancelled()).toBe(false);
    });
  });

  describe('POS Data', () => {
    it('should allow POS-specific fields', async () => {
      const order = await Order.create({
        items: [{
          productId: product._id,
          shopId: shop._id,
          name: 'POS Product',
          quantity: 1,
          unitPrice: 25,
          total: 25
        }],
        deliveryMethod: 'pickup',
        subtotal: 25,
        total: 25,
        payment: { method: 'cash', status: 'completed' },
        metadata: { source: 'pos' },
        posData: {
          cashierName: 'John',
          customerName: 'Walk-in',
          cashReceived: 30,
          changeGiven: 5
        }
      });

      expect(order.posData.cashierName).toBe('John');
      expect(order.posData.cashReceived).toBe(30);
      expect(order.posData.changeGiven).toBe(5);
      expect(order.metadata.source).toBe('pos');
    });
  });
});
