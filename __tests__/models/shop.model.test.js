const mongoose = require('mongoose');
const Shop = require('../../src/models/Shop');
const User = require('../../src/models/User');

describe('Shop Model', () => {
  let owner;

  beforeEach(async () => {
    owner = await User.create({
      email: 'shopowner@test.com',
      password: 'password123',
      firstName: 'Shop',
      lastName: 'Owner',
      role: 'shop'
    });
  });

  describe('Schema Validation', () => {
    it('should create a shop with required fields', async () => {
      const shop = await Shop.create({
        name: 'My Shop',
        ownerId: owner._id
      });

      expect(shop.name).toBe('My Shop');
      expect(shop.status).toBe('pending');
      expect(shop.commission).toBe(5);
      expect(shop.isFeatured).toBe(false);
      expect(shop.slug).toBeDefined();
    });

    it('should fail without name', async () => {
      await expect(Shop.create({ ownerId: owner._id })).rejects.toThrow();
    });

    it('should fail without ownerId', async () => {
      await expect(Shop.create({ name: 'No Owner Shop' })).rejects.toThrow();
    });

    it('should have default hours', async () => {
      const shop = await Shop.create({ name: 'Hours Shop', ownerId: owner._id });
      expect(shop.hours).toHaveLength(7);
      expect(shop.hours.find(h => h.day === 0).isClosed).toBe(true); // Sunday closed
    });

    it('should have default delivery settings', async () => {
      const shop = await Shop.create({ name: 'Delivery Shop', ownerId: owner._id });
      expect(shop.deliverySettings.offersPickup).toBe(true);
      expect(shop.deliverySettings.offersDelivery).toBe(false);
    });

    it('should have default stock settings', async () => {
      const shop = await Shop.create({ name: 'Stock Shop', ownerId: owner._id });
      expect(shop.stockSettings.valuationMethod).toBe('fifo');
      expect(shop.stockSettings.lowStockThreshold).toBe(5);
    });
  });

  describe('Slug Generation', () => {
    it('should auto-generate slug from name', async () => {
      const shop = await Shop.create({ name: 'My Amazing Shop', ownerId: owner._id });
      expect(shop.slug).toBe('my-amazing-shop');
    });

    it('should update slug when name changes', async () => {
      const shop = await Shop.create({ name: 'Original', ownerId: owner._id });
      shop.name = 'Updated Name';
      await shop.save();
      expect(shop.slug).toBe('updated-name');
    });

    it('should handle special characters in name', async () => {
      const shop = await Shop.create({ name: "L'Artisan & Fils!", ownerId: owner._id });
      expect(shop.slug).not.toContain("'");
      expect(shop.slug).not.toContain('&');
      expect(shop.slug).not.toContain('!');
    });
  });

  describe('Method: isOwner', () => {
    it('should return true for the actual owner', async () => {
      const shop = await Shop.create({ name: 'Owned Shop', ownerId: owner._id });
      expect(shop.isOwner(owner._id)).toBe(true);
    });

    it('should return false for different user', async () => {
      const other = await User.create({
        email: 'other@test.com',
        password: 'password123',
        firstName: 'Other',
        lastName: 'User',
        role: 'shop'
      });
      const shop = await Shop.create({ name: 'Owned Shop', ownerId: owner._id });
      expect(shop.isOwner(other._id)).toBe(false);
    });
  });

  describe('Static: getApprovedShops', () => {
    it('should return only approved shops', async () => {
      await Shop.create({ name: 'Approved', ownerId: owner._id, status: 'approved' });
      await Shop.create({ name: 'Pending', ownerId: owner._id, status: 'pending' });
      await Shop.create({ name: 'Suspended', ownerId: owner._id, status: 'suspended' });

      const approved = await Shop.getApprovedShops();
      expect(approved).toHaveLength(1);
      expect(approved[0].name).toBe('Approved');
    });
  });

  describe('Status enum', () => {
    it('should accept valid statuses', async () => {
      for (const status of ['pending', 'approved', 'suspended', 'rejected']) {
        const shop = await Shop.create({
          name: `Shop ${status}`,
          ownerId: owner._id,
          status
        });
        expect(shop.status).toBe(status);
      }
    });

    it('should reject invalid status', async () => {
      await expect(Shop.create({
        name: 'Invalid Status',
        ownerId: owner._id,
        status: 'invalid'
      })).rejects.toThrow();
    });
  });

  describe('Stats defaults', () => {
    it('should have zero stats by default', async () => {
      const shop = await Shop.create({ name: 'Stats Shop', ownerId: owner._id });
      expect(shop.stats.totalProducts).toBe(0);
      expect(shop.stats.totalOrders).toBe(0);
      expect(shop.stats.totalRevenue).toBe(0);
    });
  });

  describe('Rating', () => {
    it('should have zero rating by default', async () => {
      const shop = await Shop.create({ name: 'Rating Shop', ownerId: owner._id });
      expect(shop.rating.average).toBe(0);
      expect(shop.rating.count).toBe(0);
    });
  });
});
