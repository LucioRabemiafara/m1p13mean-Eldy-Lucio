const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
    port: parseInt(process.env.SMTP_PORT) || 2525,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

// Email templates
const templates = {
  welcome: (user) => ({
    subject: `Bienvenue sur ${process.env.PLATFORM_NAME || "Bazar'Be"} !`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #3f51b5; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 24px; background: #3f51b5; color: white; text-decoration: none; border-radius: 4px; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${process.env.PLATFORM_NAME || "Bazar'Be"}</h1>
          </div>
          <div class="content">
            <h2>Bienvenue ${user.firstName} !</h2>
            <p>Nous sommes ravis de vous compter parmi nous.</p>
            <p>Vous pouvez dès maintenant :</p>
            <ul>
              <li>Parcourir notre catalogue de produits</li>
              <li>Découvrir les boutiques du centre</li>
              <li>Profiter de nos offres exclusives</li>
            </ul>
            <p style="text-align: center; margin-top: 30px;">
              <a href="${process.env.FRONTEND_URL}" class="button">Découvrir les boutiques</a>
            </p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${process.env.PLATFORM_NAME || "Bazar'Be"}. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  passwordReset: (user, token) => ({
    subject: 'Réinitialisation de votre mot de passe',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #3f51b5; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 24px; background: #f44336; color: white; text-decoration: none; border-radius: 4px; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
          .warning { background: #fff3e0; padding: 15px; border-radius: 4px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${process.env.PLATFORM_NAME || "Bazar'Be"}</h1>
          </div>
            <p>Bonjour ${user.firstName},</p>
            <p>Vous avez demandé la réinitialisation de votre mot de passe.</p>
            <p>Cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe :</p>
            <p style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL}/auth/reset-password?token=${token}" class="button">
                Réinitialiser mon mot de passe
              </a>
            </p>
            <div class="warning">
              <strong>Note :</strong> Ce lien est valide pendant 1 heure.
              Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.
            </div>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${process.env.PLATFORM_NAME || "Bazar'Be"}. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  orderConfirmation: (order, user) => ({
    subject: `Confirmation de commande #${order.orderNumber}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4caf50; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .order-details { background: white; padding: 15px; border-radius: 4px; margin: 20px 0; }
          .item { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
          .total { font-weight: bold; font-size: 18px; text-align: right; margin-top: 20px; }
          .button { display: inline-block; padding: 12px 24px; background: #3f51b5; color: white; text-decoration: none; border-radius: 4px; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Commande confirmée !</h1>
          </div>
          <div class="content">
            <p>Bonjour ${user.firstName},</p>
            <p>Merci pour votre commande ! Voici le récapitulatif :</p>

            <div class="order-details">
              <p><strong>Commande :</strong> #${order.orderNumber}</p>
              <p><strong>Date :</strong> ${new Date(order.createdAt).toLocaleDateString('fr-FR')}</p>
              <p><strong>Mode de livraison :</strong> ${order.deliveryMethod === 'pickup' ? 'Retrait en boutique' : 'Livraison'}</p>

              <h3>Articles</h3>
              ${order.items.map(item => `
                <div class="item">
                  <span>${item.name} x${item.quantity}</span>
                  <span>${item.total.toFixed(2)} €</span>
                </div>
              `).join('')}

              <div class="total">
                Total : ${order.total.toFixed(2)} €
              </div>
            </div>

            <p style="text-align: center; margin-top: 30px;">
              <a href="${process.env.FRONTEND_URL}/orders/${order._id}" class="button">
                Suivre ma commande
              </a>
            </p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${process.env.PLATFORM_NAME || "Bazar'Be"}. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  orderStatusUpdate: (order, user, status) => {
    const statusMessages = {
      confirmed: 'Votre commande a été confirmée',
      preparing: 'Votre commande est en cours de préparation',
      ready: 'Votre commande est prête à être récupérée',
      shipped: 'Votre commande a été expédiée',
      delivered: 'Votre commande a été livrée',
      cancelled: 'Votre commande a été annulée'
    };

    const statusColors = {
      confirmed: '#2196f3',
      preparing: '#ff9800',
      ready: '#4caf50',
      shipped: '#9c27b0',
      delivered: '#4caf50',
      cancelled: '#f44336'
    };

    return {
      subject: `Mise à jour de votre commande #${order.orderNumber}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: ${statusColors[status] || '#3f51b5'}; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .status-badge { display: inline-block; padding: 8px 16px; background: ${statusColors[status] || '#3f51b5'}; color: white; border-radius: 20px; }
            .button { display: inline-block; padding: 12px 24px; background: #3f51b5; color: white; text-decoration: none; border-radius: 4px; }
            .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Mise à jour de commande</h1>
            </div>
            <div class="content">
              <p>Bonjour ${user.firstName},</p>
              <p>${statusMessages[status] || 'Votre commande a été mise à jour'}.</p>

              <p style="text-align: center; margin: 30px 0;">
                <span class="status-badge">${status.toUpperCase()}</span>
              </p>

              <p><strong>Commande :</strong> #${order.orderNumber}</p>

              <p style="text-align: center; margin-top: 30px;">
                <a href="${process.env.FRONTEND_URL}/orders/${order._id}" class="button">
                  Voir les détails
                </a>
              </p>
            </div>
            <div class="footer">
              <p>&copy; ${new Date().getFullYear()} ${process.env.PLATFORM_NAME || "Bazar'Be"}. Tous droits réservés.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
  },

  newOrderNotification: (order, shop) => ({
    subject: `Nouvelle commande #${order.orderNumber}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #ff9800; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .order-details { background: white; padding: 15px; border-radius: 4px; margin: 20px 0; }
          .button { display: inline-block; padding: 12px 24px; background: #3f51b5; color: white; text-decoration: none; border-radius: 4px; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Nouvelle commande !</h1>
          </div>
          <div class="content">
            <p>Vous avez reçu une nouvelle commande pour <strong>${shop.name}</strong>.</p>

            <div class="order-details">
              <p><strong>Commande :</strong> #${order.orderNumber}</p>
              <p><strong>Date :</strong> ${new Date(order.createdAt).toLocaleDateString('fr-FR')}</p>
              <p><strong>Articles :</strong> ${order.items.length}</p>
              <p><strong>Total :</strong> ${order.total.toFixed(2)} €</p>
            </div>

            <p style="text-align: center; margin-top: 30px;">
              <a href="${process.env.FRONTEND_URL}/shop/orders/${order._id}" class="button">
                Voir la commande
              </a>
            </p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${process.env.PLATFORM_NAME || "Bazar'Be"}. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }),

  shopApproved: (user, shop) => ({
    subject: 'Votre boutique a été approuvée !',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4caf50; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 24px; background: #3f51b5; color: white; text-decoration: none; border-radius: 4px; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Félicitations !</h1>
          </div>
          <div class="content">
            <p>Bonjour ${user.firstName},</p>
            <p>Nous avons le plaisir de vous annoncer que votre boutique <strong>${shop.name}</strong> a été approuvée !</p>
            <p>Vous pouvez maintenant :</p>
            <ul>
              <li>Ajouter vos produits</li>
              <li>Gérer votre catalogue</li>
              <li>Recevoir des commandes</li>
            </ul>
            <p style="text-align: center; margin-top: 30px;">
              <a href="${process.env.FRONTEND_URL}/shop/dashboard" class="button">
                Accéder à mon espace boutique
              </a>
            </p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${process.env.PLATFORM_NAME || "Bazar'Be"}. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `
  })
};

// Email service class
class EmailService {
  constructor() {
    this.transporter = null;
  }

  getTransporter() {
    if (!this.transporter) {
      this.transporter = createTransporter();
    }
    return this.transporter;
  }

  async sendEmail(to, subject, html) {
    try {
      const transporter = this.getTransporter();

      const info = await transporter.sendMail({
        from: `"${process.env.PLATFORM_NAME || "Bazar'Be"}" <${process.env.EMAIL_FROM || 'noreply@example.com'}>`,
        to,
        subject,
        html
      });

      console.log('Email sent:', info.messageId);
      return info;
    } catch (error) {
      console.error('Email error:', error);
      throw error;
    }
  }

  async sendWelcomeEmail(user) {
    const { subject, html } = templates.welcome(user);
    return this.sendEmail(user.email, subject, html);
  }

  async sendPasswordResetEmail(user, token) {
    const { subject, html } = templates.passwordReset(user, token);
    return this.sendEmail(user.email, subject, html);
  }

  async sendOrderConfirmation(order, user) {
    const { subject, html } = templates.orderConfirmation(order, user);
    return this.sendEmail(user.email, subject, html);
  }

  async sendOrderStatusUpdate(order, user, status) {
    const { subject, html } = templates.orderStatusUpdate(order, user, status);
    return this.sendEmail(user.email, subject, html);
  }

  async sendNewOrderNotification(order, shop, shopOwnerEmail) {
    const { subject, html } = templates.newOrderNotification(order, shop);
    return this.sendEmail(shopOwnerEmail, subject, html);
  }

  async sendShopApprovedEmail(user, shop) {
    const { subject, html } = templates.shopApproved(user, shop);
    return this.sendEmail(user.email, subject, html);
  }
}

module.exports = new EmailService();
