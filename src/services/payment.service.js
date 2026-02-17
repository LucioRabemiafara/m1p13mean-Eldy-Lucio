const { v4: uuidv4 } = require('uuid');

/**
 * Simulated Payment Service
 * In production, this would integrate with Stripe, PayPal, etc.
 */
class PaymentService {
  constructor() {
    this.simulatedFailureRate = 0.05; // 5% failure rate for testing
  }

  /**
   * Process a payment
   * @param {Object} paymentData - Payment details
   * @returns {Promise<Object>} Payment result
   */
  async processPayment(paymentData) {
    const { amount, method, userId, cardDetails } = paymentData;

    // Simulate processing delay
    await this.simulateDelay(500, 1500);

    // Validate amount
    if (!amount || amount <= 0) {
      return {
        success: false,
        error: 'Invalid amount',
        code: 'INVALID_AMOUNT'
      };
    }

    // Simulate random failures for testing
    if (Math.random() < this.simulatedFailureRate) {
      return {
        success: false,
        error: 'Payment declined',
        code: 'PAYMENT_DECLINED'
      };
    }

    // Validate card (simulated)
    if (method === 'card' && cardDetails) {
      const cardValidation = this.validateCard(cardDetails);
      if (!cardValidation.valid) {
        return {
          success: false,
          error: cardValidation.error,
          code: 'INVALID_CARD'
        };
      }
    }

    // Generate transaction ID
    const transactionId = this.generateTransactionId();

    // Log transaction (in production, this would be stored in a transactions table)
    console.log('Payment processed:', {
      transactionId,
      amount,
      method,
      userId,
      timestamp: new Date().toISOString()
    });

    return {
      success: true,
      transactionId,
      amount,
      method,
      processedAt: new Date(),
      cardLast4: cardDetails?.number?.slice(-4) || null
    };
  }

  /**
   * Process a refund
   * @param {String} transactionId - Original transaction ID
   * @param {Number} amount - Refund amount
   * @returns {Promise<Object>} Refund result
   */
  async processRefund(transactionId, amount) {
    // Simulate processing delay
    await this.simulateDelay(300, 800);

    if (!transactionId) {
      return {
        success: false,
        error: 'Invalid transaction ID',
        code: 'INVALID_TRANSACTION'
      };
    }

    // Simulate rare refund failures
    if (Math.random() < 0.02) {
      return {
        success: false,
        error: 'Refund failed',
        code: 'REFUND_FAILED'
      };
    }

    const refundId = this.generateTransactionId('REF');

    console.log('Refund processed:', {
      refundId,
      originalTransactionId: transactionId,
      amount,
      timestamp: new Date().toISOString()
    });

    return {
      success: true,
      refundId,
      originalTransactionId: transactionId,
      amount,
      processedAt: new Date()
    };
  }

  /**
   * Validate payment intent (for card payments)
   * @param {Object} intentData - Payment intent data
   * @returns {Promise<Object>} Intent result
   */
  async createPaymentIntent(intentData) {
    const { amount, currency = 'EUR' } = intentData;

    // Simulate processing delay
    await this.simulateDelay(200, 500);

    const intentId = this.generateTransactionId('PI');

    return {
      success: true,
      intentId,
      amount,
      currency,
      clientSecret: `${intentId}_secret_${uuidv4().substring(0, 8)}`,
      status: 'requires_payment_method'
    };
  }

  /**
   * Confirm payment intent
   * @param {String} intentId - Payment intent ID
   * @param {Object} paymentMethod - Payment method details
   * @returns {Promise<Object>} Confirmation result
   */
  async confirmPaymentIntent(intentId, paymentMethod) {
    // Simulate processing delay
    await this.simulateDelay(500, 1000);

    if (Math.random() < this.simulatedFailureRate) {
      return {
        success: false,
        error: 'Payment confirmation failed',
        code: 'CONFIRMATION_FAILED'
      };
    }

    return {
      success: true,
      intentId,
      status: 'succeeded',
      transactionId: this.generateTransactionId()
    };
  }

  /**
   * Validate card details (simulated)
   * @param {Object} cardDetails - Card details
   * @returns {Object} Validation result
   */
  validateCard(cardDetails) {
    const { number, expMonth, expYear, cvc } = cardDetails;

    // Basic validation
    if (!number || number.length < 13 || number.length > 19) {
      return { valid: false, error: 'Invalid card number' };
    }

    // Luhn algorithm check (simplified)
    if (!this.luhnCheck(number)) {
      return { valid: false, error: 'Invalid card number' };
    }

    // Expiry check
    const now = new Date();
    const expiry = new Date(expYear, expMonth - 1);
    if (expiry < now) {
      return { valid: false, error: 'Card has expired' };
    }

    // CVC check
    if (!cvc || cvc.length < 3 || cvc.length > 4) {
      return { valid: false, error: 'Invalid CVC' };
    }

    // Test card numbers for different scenarios
    if (number === '4000000000000002') {
      return { valid: false, error: 'Card declined' };
    }
    if (number === '4000000000009995') {
      return { valid: false, error: 'Insufficient funds' };
    }

    return { valid: true };
  }

  /**
   * Luhn algorithm for card number validation
   * @param {String} number - Card number
   * @returns {Boolean} Is valid
   */
  luhnCheck(number) {
    const digits = number.replace(/\D/g, '').split('').map(Number);
    let sum = 0;
    let isEven = false;

    for (let i = digits.length - 1; i >= 0; i--) {
      let digit = digits[i];

      if (isEven) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }

      sum += digit;
      isEven = !isEven;
    }

    return sum % 10 === 0;
  }

  /**
   * Generate a transaction ID
   * @param {String} prefix - ID prefix
   * @returns {String} Transaction ID
   */
  generateTransactionId(prefix = 'TXN') {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = uuidv4().substring(0, 8).toUpperCase();
    return `${prefix}_${timestamp}_${random}`;
  }

  /**
   * Simulate processing delay
   * @param {Number} min - Minimum delay (ms)
   * @param {Number} max - Maximum delay (ms)
   */
  simulateDelay(min, max) {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Get payment methods available for a user/shop
   * @returns {Array} Available payment methods
   */
  getAvailablePaymentMethods() {
    return [
      {
        id: 'card',
        name: 'Carte bancaire',
        icon: 'credit_card',
        enabled: true
      },
      {
        id: 'cash',
        name: 'Espèces à la livraison',
        icon: 'payments',
        enabled: true
      },
      {
        id: 'paypal',
        name: 'PayPal',
        icon: 'account_balance_wallet',
        enabled: false
      }
    ];
  }

  /**
   * Calculate transaction fees
   * @param {Number} amount - Transaction amount
   * @param {String} method - Payment method
   * @returns {Object} Fee breakdown
   */
  calculateFees(amount, method) {
    let feePercentage = 0;
    let fixedFee = 0;

    switch (method) {
      case 'card':
        feePercentage = 0.029; // 2.9%
        fixedFee = 0.30; // 30 cents
        break;
      case 'paypal':
        feePercentage = 0.034; // 3.4%
        fixedFee = 0.35;
        break;
      default:
        feePercentage = 0;
        fixedFee = 0;
    }

    const fee = (amount * feePercentage) + fixedFee;

    return {
      subtotal: amount,
      fee: Math.round(fee * 100) / 100,
      total: Math.round((amount + fee) * 100) / 100,
      feePercentage,
      fixedFee
    };
  }
}

module.exports = new PaymentService();
