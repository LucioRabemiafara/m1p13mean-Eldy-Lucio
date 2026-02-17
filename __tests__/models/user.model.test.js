const mongoose = require('mongoose');
const User = require('../../src/models/User');

describe('User Model', () => {

  describe('Schema Validation', () => {
    it('should create a user with valid data', async () => {
      const user = await User.create({
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });

      expect(user.email).toBe('test@example.com');
      expect(user.firstName).toBe('John');
      expect(user.role).toBe('client');
      expect(user.isActive).toBe(true);
    });

    it('should fail without email', async () => {
      await expect(User.create({
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      })).rejects.toThrow();
    });

    it('should fail with invalid email', async () => {
      await expect(User.create({
        email: 'not-an-email',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      })).rejects.toThrow();
    });

    it('should fail without password', async () => {
      await expect(User.create({
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe'
      })).rejects.toThrow();
    });

    it('should fail with short password', async () => {
      await expect(User.create({
        email: 'test@example.com',
        password: '123',
        firstName: 'John',
        lastName: 'Doe'
      })).rejects.toThrow();
    });

    it('should enforce unique email', async () => {
      await User.create({
        email: 'unique@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });

      await expect(User.create({
        email: 'unique@example.com',
        password: 'password123',
        firstName: 'Jane',
        lastName: 'Doe'
      })).rejects.toThrow();
    });

    it('should lowercase email', async () => {
      const user = await User.create({
        email: 'TEST@EXAMPLE.COM',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });

      expect(user.email).toBe('test@example.com');
    });
  });

  describe('Password Hashing', () => {
    it('should hash password on save', async () => {
      const user = await User.create({
        email: 'hash@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });

      // Retrieve with password
      const userWithPwd = await User.findById(user._id).select('+password');
      expect(userWithPwd.password).not.toBe('password123');
      expect(userWithPwd.password).toMatch(/^\$2[ab]\$/);
      
      // expect(userWithPwd.password.startsWith('$2b$')).toBe(true);
    });

    it('should not rehash password if not modified', async () => {
      const user = await User.create({
        email: 'norehash@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });

      const userWithPwd = await User.findById(user._id).select('+password');
      const originalHash = userWithPwd.password;

      userWithPwd.firstName = 'Jane';
      await userWithPwd.save();

      const updated = await User.findById(user._id).select('+password');
      expect(updated.password).toBe(originalHash);
    });
  });

  describe('Method: comparePassword', () => {
    it('should return true for correct password', async () => {
      await User.create({
        email: 'compare@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });

      const user = await User.findByEmailWithPassword('compare@test.com');
      const isMatch = await user.comparePassword('password123');
      expect(isMatch).toBe(true);
    });

    it('should return false for wrong password', async () => {
      await User.create({
        email: 'compare2@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });

      const user = await User.findByEmailWithPassword('compare2@test.com');
      const isMatch = await user.comparePassword('wrongpassword');
      expect(isMatch).toBe(false);
    });
  });

  describe('Virtual: fullName', () => {
    it('should concatenate first and last name', async () => {
      const user = await User.create({
        email: 'fullname@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });

      expect(user.fullName).toBe('John Doe');
    });
  });

  describe('Method: getDefaultAddress', () => {
    it('should return default address', async () => {
      const user = await User.create({
        email: 'addr@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        addresses: [
          { label: 'Home', street: '123 St', city: 'Paris', zipCode: '75001', isDefault: false },
          { label: 'Work', street: '456 Ave', city: 'Lyon', zipCode: '69001', isDefault: true }
        ]
      });

      const defaultAddr = user.getDefaultAddress();
      expect(defaultAddr.label).toBe('Work');
    });

    it('should return first address if no default', async () => {
      const user = await User.create({
        email: 'addr2@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        addresses: [
          { label: 'Home', street: '123 St', city: 'Paris', zipCode: '75001' }
        ]
      });

      const addr = user.getDefaultAddress();
      expect(addr.label).toBe('Home');
    });

    it('should return null if no addresses', async () => {
      const user = await User.create({
        email: 'addr3@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });

      expect(user.getDefaultAddress()).toBeNull();
    });
  });

  describe('Static: findByEmailWithPassword', () => {
    it('should find user and include password field', async () => {
      await User.create({
        email: 'findme@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });

      const user = await User.findByEmailWithPassword('findme@test.com');
      expect(user).toBeTruthy();
      expect(user.password).toBeDefined();
    });

    it('should return null for non-existent email', async () => {
      const user = await User.findByEmailWithPassword('nobody@test.com');
      expect(user).toBeNull();
    });
  });

  describe('Roles', () => {
    it('should accept valid roles', async () => {
      for (const role of ['client', 'shop', 'admin']) {
        const user = await User.create({
          email: `${role}@test.com`,
          password: 'password123',
          firstName: role,
          lastName: 'Test',
          role
        });
        expect(user.role).toBe(role);
      }
    });

    it('should reject invalid role', async () => {
      await expect(User.create({
        email: 'invalid@test.com',
        password: 'password123',
        firstName: 'Invalid',
        lastName: 'Role',
        role: 'superadmin'
      })).rejects.toThrow();
    });
  });
});
