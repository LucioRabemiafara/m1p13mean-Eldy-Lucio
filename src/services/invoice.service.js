/**
 * Invoice Service
 * Generates invoice HTML and numbers for orders
 */

const Order = require('../models/Order');
const Shop = require('../models/Shop');
const User = require('../models/User');
const Settings = require('../models/Settings');

/**
 * Generate unique invoice number
 * Format: FAC-YYYY-XXXXX
 */
const generateInvoiceNumber = async () => {
  const year = new Date().getFullYear();
  const prefix = `FAC-${year}-`;

  // Find the latest invoice for this year
  const latestOrder = await Order.findOne({
    'invoice.number': { $regex: `^${prefix}` }
  }).sort({ 'invoice.number': -1 });

  let sequence = 1;
  if (latestOrder && latestOrder.invoice?.number) {
    const lastNum = parseInt(latestOrder.invoice.number.replace(prefix, ''));
    if (!isNaN(lastNum)) {
      sequence = lastNum + 1;
    }
  }

  return `${prefix}${String(sequence).padStart(5, '0')}`;
};

/**
 * Generate invoice HTML for an order
 */
const generateInvoiceHTML = async (orderId) => {
  const order = await Order.findById(orderId)
    .populate('userId', 'firstName lastName email phone')
    .populate('items.shopId', 'name contact');

  if (!order) {
    throw new Error('Commande non trouvée');
  }

  // Get platform settings
  const settings = await Settings.findOne() || {};
  const companyName = settings.companyName || "Bazar'Be";
  const companyAddress = settings.companyAddress || "Antananarivo, Madagascar";
  const companyPhone = settings.companyPhone || "";
  const companyEmail = settings.companyEmail || "";

  // Group items by shop
  const itemsByShop = {};
  for (const item of order.items) {
    const shopId = item.shopId._id.toString();
    if (!itemsByShop[shopId]) {
      itemsByShop[shopId] = {
        shop: item.shopId,
        items: [],
        total: 0
      };
    }
    itemsByShop[shopId].items.push(item);
    itemsByShop[shopId].total += item.total;
  }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-MG', {
      style: 'decimal',
      minimumFractionDigits: 0
    }).format(price) + ' Ar';
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Generate items HTML by shop
  let itemsHTML = '';
  for (const shopId in itemsByShop) {
    const shopData = itemsByShop[shopId];
    itemsHTML += `
      <tr class="shop-header">
        <td colspan="4" style="background: #f3f4f6; padding: 8px 12px; font-weight: 600;">
          ${shopData.shop.name}
        </td>
      </tr>
    `;
    for (const item of shopData.items) {
      const variationText = item.variation?.optionValue
        ? ` (${item.variation.variationName}: ${item.variation.optionValue})`
        : '';
      itemsHTML += `
        <tr>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb;">
            ${item.name}${variationText}
          </td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">
            ${item.quantity}
          </td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
            ${formatPrice(item.unitPrice)}
          </td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
            ${formatPrice(item.total)}
          </td>
        </tr>
      `;
    }
  }

  // Customer info
  const customer = order.userId;
  const customerName = customer
    ? `${customer.firstName} ${customer.lastName}`
    : 'Client anonyme';
  const customerEmail = customer?.email || '';
  const customerPhone = customer?.phone || order.deliveryAddress?.phone || '';

  // Delivery info
  let deliveryInfo = '';
  if (order.deliveryMethod === 'delivery' && order.deliveryAddress) {
    deliveryInfo = `
      <p><strong>Adresse de livraison:</strong></p>
      <p>
        ${order.deliveryAddress.street || ''}<br>
        ${order.deliveryAddress.zipCode || ''} ${order.deliveryAddress.city || ''}<br>
        ${order.deliveryAddress.country || 'Madagascar'}
      </p>
    `;
  } else {
    deliveryInfo = '<p><strong>Retrait en boutique</strong></p>';
  }

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Facture ${order.invoice?.number || order.orderNumber}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      font-size: 14px;
      color: #1f2937;
      line-height: 1.5;
      background: #fff;
    }
    .invoice-container {
      max-width: 800px;
      margin: 0 auto;
      padding: 40px;
    }
    .invoice-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 40px;
      padding-bottom: 20px;
      border-bottom: 2px solid #1e3a5f;
    }
    .company-info h1 {
      font-size: 28px;
      color: #1e3a5f;
      margin-bottom: 5px;
    }
    .company-info p {
      color: #6b7280;
      font-size: 13px;
    }
    .invoice-title {
      text-align: right;
    }
    .invoice-title h2 {
      font-size: 24px;
      color: #1e3a5f;
      margin-bottom: 10px;
    }
    .invoice-title .invoice-number {
      font-size: 18px;
      color: #4b5563;
    }
    .invoice-title .date {
      color: #6b7280;
      font-size: 13px;
      margin-top: 5px;
    }
    .billing-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 30px;
    }
    .billing-section {
      flex: 1;
    }
    .billing-section h3 {
      font-size: 12px;
      text-transform: uppercase;
      color: #6b7280;
      margin-bottom: 10px;
      letter-spacing: 0.5px;
    }
    .billing-section p {
      color: #374151;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 30px;
    }
    .items-table th {
      background: #1e3a5f;
      color: white;
      padding: 12px;
      text-align: left;
      font-weight: 600;
    }
    .items-table th:nth-child(2),
    .items-table th:nth-child(3),
    .items-table th:nth-child(4) {
      text-align: center;
    }
    .items-table th:last-child {
      text-align: right;
    }
    .totals-section {
      display: flex;
      justify-content: flex-end;
    }
    .totals-table {
      width: 300px;
    }
    .totals-table tr td {
      padding: 8px 12px;
    }
    .totals-table tr td:first-child {
      color: #6b7280;
    }
    .totals-table tr td:last-child {
      text-align: right;
      font-weight: 500;
    }
    .totals-table .total-row {
      border-top: 2px solid #1e3a5f;
      font-size: 18px;
    }
    .totals-table .total-row td {
      padding-top: 12px;
      color: #1e3a5f;
      font-weight: 700;
    }
    .payment-info {
      margin-top: 30px;
      padding: 20px;
      background: #f9fafb;
      border-radius: 8px;
    }
    .payment-info h4 {
      margin-bottom: 10px;
      color: #1e3a5f;
    }
    .payment-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
    }
    .payment-badge.paid {
      background: #d1fae5;
      color: #065f46;
    }
    .payment-badge.pending {
      background: #fef3c7;
      color: #92400e;
    }
    .footer {
      margin-top: 40px;
      text-align: center;
      color: #6b7280;
      font-size: 12px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
    }
    @media print {
      body {
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
      .invoice-container {
        padding: 20px;
      }
    }
  </style>
</head>
<body>
  <div class="invoice-container">
    <div class="invoice-header">
      <div class="company-info">
        <h1>${companyName}</h1>
        <p>${companyAddress}</p>
        ${companyPhone ? `<p>Tél: ${companyPhone}</p>` : ''}
        ${companyEmail ? `<p>Email: ${companyEmail}</p>` : ''}
      </div>
      <div class="invoice-title">
        <h2>FACTURE</h2>
        <div class="invoice-number">${order.invoice?.number || order.orderNumber}</div>
        <div class="date">Date: ${formatDate(order.createdAt)}</div>
      </div>
    </div>

    <div class="billing-info">
      <div class="billing-section">
        <h3>Facturé à</h3>
        <p><strong>${customerName}</strong></p>
        ${customerEmail ? `<p>${customerEmail}</p>` : ''}
        ${customerPhone ? `<p>Tél: ${customerPhone}</p>` : ''}
      </div>
      <div class="billing-section">
        <h3>Livraison</h3>
        ${deliveryInfo}
      </div>
    </div>

    <table class="items-table">
      <thead>
        <tr>
          <th>Article</th>
          <th>Qté</th>
          <th>Prix unit.</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHTML}
      </tbody>
    </table>

    <div class="totals-section">
      <table class="totals-table">
        <tr>
          <td>Sous-total</td>
          <td>${formatPrice(order.subtotal)}</td>
        </tr>
        ${order.deliveryFee > 0 ? `
        <tr>
          <td>Frais de livraison</td>
          <td>${formatPrice(order.deliveryFee)}</td>
        </tr>
        ` : ''}
        ${order.discount > 0 ? `
        <tr>
          <td>Réduction${order.promotionCode ? ` (${order.promotionCode})` : ''}</td>
          <td>-${formatPrice(order.discount)}</td>
        </tr>
        ` : ''}
        <tr class="total-row">
          <td>TOTAL</td>
          <td>${formatPrice(order.total)}</td>
        </tr>
      </table>
    </div>

    <div class="payment-info">
      <h4>Informations de paiement</h4>
      <p>
        <strong>Méthode:</strong>
        ${order.payment.method === 'card' ? 'Carte bancaire' :
          order.payment.method === 'cash' ? 'Espèces' : 'PayPal'}
      </p>
      <p>
        <strong>Statut:</strong>
        <span class="payment-badge ${order.payment.status === 'completed' ? 'paid' : 'pending'}">
          ${order.payment.status === 'completed' ? 'Payé' : 'En attente'}
        </span>
      </p>
      ${order.payment.transactionId ? `<p><strong>Réf. transaction:</strong> ${order.payment.transactionId}</p>` : ''}
    </div>

    <div class="footer">
      <p>Merci pour votre commande !</p>
      <p>N° de commande: ${order.orderNumber}</p>
      <p>${companyName} - ${companyAddress}</p>
    </div>
  </div>
</body>
</html>
  `;

  return html;
};

/**
 * Generate and save invoice for an order
 */
const generateInvoice = async (orderId) => {
  const invoiceNumber = await generateInvoiceNumber();

  const order = await Order.findByIdAndUpdate(orderId, {
    invoice: {
      number: invoiceNumber,
      generatedAt: new Date()
    }
  }, { new: true });

  return {
    invoiceNumber,
    order
  };
};

module.exports = {
  generateInvoiceNumber,
  generateInvoiceHTML,
  generateInvoice
};
