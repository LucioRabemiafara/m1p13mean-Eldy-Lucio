const mongoose = require('mongoose');
const Coupon = require('../../src/models/Coupon');
const User = require('../../src/models/User');
const Shop = require('../../src/models/Shop');

describe('Coupon Model', () => {
  let shop;
  let user;

  beforeEach(async () => {
    const owner = await User.create({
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

    shop = await Shop.create({ name: 'Coupon Shop', ownerId: owner._id, status: 'approved' });
  });

  const createValidCoupon = (overrides = {}) => {
    const now = new Date();
    return Coupon.create({
      shopId: shop._id,
      code: 'SAVE20',
      type: 'percentage',
      value: 20,
      validity: {
        startDate: new Date(now.getTime() - 86400000), // yesterday
        endDate: new Date(now.getTime() + 86400000 * 30) // 30 days from now
      },
      createdBy: user._id,
      ...overrides
    });
  };

  describe('Schema Validation', () => {
    it('should create a coupon with valid data', async () => {
      const coupon = await createValidCoupon();

      expect(coupon.code).toBe('SAVE20');
      expect(coupon.type).toBe('percentage');
      expect(coupon.value).toBe(20);
      expect(coupon.isActive).toBe(true);
    });

    it('should uppercase the code', async () => {
      const coupon = await createValidCoupon({ code: 'lowercase' });
      expect(coupon.code).toBe('LOWERCASE');
    });

    it('should fail without required code', async () => {
      await expect(createValidCoupon({ code: undefined })).rejects.toThrow();
    });

    it('should fail without required type', async () => {
      await expect(createValidCoupon({ type: undefined })).rejects.toThrow();
    });

    it('should fail with invalid type', async () => {
      await expect(createValidCoupon({ type: 'invalid' })).rejects.toThrow();
    });
  });

  describe('Virtual: isValid', () => {
    it('should return true for active coupon within date range', async () => {
      const coupon = await createValidCoupon();
      expect(coupon.isValid).toBe(true);
    });

    it('should return false for inactive coupon', async () => {
      const coupon = await createValidCoupon({ isActive: false });
      expect(coupon.isValid).toBe(false);
    });

    it('should return false for expired coupon', async () => {
      const now = new Date();
      const coupon = await createValidCoupon({
        code: 'EXPIRED',
        validity: {
          startDate: new Date(now.getTime() - 86400000 * 60),
          endDate: new Date(now.getTime() - 86400000)
        }
      });
      expect(coupon.isValid).toBe(false);
    });

    it('should return false when usage limit reached', async () => {
      const coupon = await createValidCoupon({
        code: 'LIMITED',
        usage: { totalLimit: 1, currentUsage: 1 }
      });
      expect(coupon.isValid).toBe(false);
    });
  });

  describe('Virtual: remainingUses', () => {
    it('should return null when no limit', async () => {
      const coupon = await createValidCoupon();
      expect(coupon.remainingUses).toBeNull();
    });

    it('should return remaining count', async () => {
      const coupon = await createValidCoupon({
        code: 'REMAIN',
        usage: { totalLimit: 10, currentUsage: 3 }
      });
      expect(coupon.remainingUses).toBe(7);
    });
  });

  describe('Virtual: formattedValue', () => {
    it('should format percentage', async () => {
      const coupon = await createValidCoupon({ code: 'PCT' });
      expect(coupon.formattedValue).toBe('20%');
    });

    it('should format fixed amount', async () => {
      const coupon = await createValidCoupon({ code: 'FIXED', type: 'fixed_amount', value: 15 });
      expect(coupon.formattedValue).toBe('15\u20AC');
    });

    it('should format free shipping', async () => {
      const coupon = await createValidCoupon({ code: 'SHIP', type: 'free_shipping', value: 0 });
      expect(coupon.formattedValue).toBe('Livraison gratuite');
    });
  });

  describe('Method: calculateDiscount', () => {
    it('should calculate percentage discount', async () => {
      const coupon = await createValidCoupon({ code: 'CALC' });
      const discount = coupon.calculateDiscount(100);
      expect(discount).toBe(20); // 20% of 100
    });

    it('should calculate fixed amount discount', async () => {
      const coupon = await createValidCoupon({ code: 'FIX', type: 'fixed_amount', value: 15 });
      const discount = coupon.calculateDiscount(100);
      expect(discount).toBe(15);
    });

    it('should not exceed subtotal', async () => {
      const coupon = await createValidCoupon({ code: 'BIG', type: 'fixed_amount', value: 200 });
      const discount = coupon.calculateDiscount(50);
      expect(discount).toBe(50);
    });

    it('should respect maxDiscount', async () => {
      const coupon = await createValidCoupon({
        code: 'MAX',
        value: 50, // 50%
        conditions: { maxDiscount: 25 }
      });
      const discount = coupon.calculateDiscount(100);
      expect(discount).toBe(25);
    });

    it('should return 0 for subtotal below minOrderAmount', async () => {
      const coupon = await createValidCoupon({
        code: 'MIN',
        conditions: { minOrderAmount: 50 }
      });
      const discount = coupon.calculateDiscount(30);
      expect(discount).toBe(0);
    });

    it('should return 0 for free_shipping type', async () => {
      const coupon = await createValidCoupon({ code: 'FS', type: 'free_shipping', value: 0 });
      const discount = coupon.calculateDiscount(100);
      expect(discount).toBe(0);
    });
  });

  describe('Method: canUserUse', () => {
    it('should allow valid usage', async () => {
      const coupon = await createValidCoupon({ code: 'USE' });
      const result = coupon.canUserUse(user._id);
      expect(result.canUse).toBe(true);
    });

    it('should deny when per-customer limit reached', async () => {
      const coupon = await createValidCoupon({
        code: 'LIMIT',
        conditions: { perCustomerLimit: 1 },
        usage: {
          usageHistory: [{
            userId: user._id,
            discountApplied: 10,
            usedAt: new Date()
          }]
        }
      });

      const result = coupon.canUserUse(user._id);
      expect(result.canUse).toBe(false);
      expect(result.reason).toContain('limite');
    });

    it('should deny first-order coupon for non-first orders', async () => {
      const coupon = await createValidCoupon({
        code: 'FIRST',
        conditions: { firstOrderOnly: true }
      });

      const result = coupon.canUserUse(user._id, false);
      expect(result.canUse).toBe(false);
    });

    it('should allow first-order coupon for first orders', async () => {
      const coupon = await createValidCoupon({
        code: 'FIRST2',
        conditions: { firstOrderOnly: true }
      });

      const result = coupon.canUserUse(user._id, true);
      expect(result.canUse).toBe(true);
    });
  });

  describe('Method: recordUsage', () => {
    it('should increment usage and add to history', async () => {
      const coupon = await createValidCoupon({ code: 'REC' });

      coupon.recordUsage(user._id, null, null, 15, 100);

      expect(coupon.usage.currentUsage).toBe(1);
      expect(coupon.usage.usageHistory).toHaveLength(1);
      expect(coupon.usage.usageHistory[0].discountApplied).toBe(15);
    });
  });

  describe('Static: findValidByCode', () => {
    it('should find valid coupon by code', async () => {
      await createValidCoupon({ code: 'FINDME' });

      const found = await Coupon.findValidByCode('findme');
      expect(found).toBeTruthy();
      expect(found.code).toBe('FINDME');
    });

    it('should not find expired coupon', async () => {
      const now = new Date();
      await createValidCoupon({
        code: 'EXPIRED2',
        validity: {
          startDate: new Date(now.getTime() - 86400000 * 60),
          endDate: new Date(now.getTime() - 86400000)
        }
      });

      const found = await Coupon.findValidByCode('EXPIRED2');
      expect(found).toBeNull();
    });

    it('should not find inactive coupon', async () => {
      await createValidCoupon({ code: 'INACTIVE', isActive: false });

      const found = await Coupon.findValidByCode('INACTIVE');
      expect(found).toBeNull();
    });
  });
});
