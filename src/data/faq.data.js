/**
 * FAQ Data - Questions fréquentes et réponses
 * Chaque entrée contient des mots-clés et une réponse
 */

const faqData = [
  // Commandes
  {
    keywords: ['commande', 'commander', 'achat', 'acheter'],
    question: 'Comment passer une commande ?',
    answer: 'Pour passer une commande :\n1. Parcourez le catalogue et ajoutez des produits au panier\n2. Cliquez sur le panier et vérifiez vos articles\n3. Cliquez sur "Commander" et remplissez vos informations de livraison\n4. Confirmez et payez votre commande'
  },
  {
    keywords: ['suivi', 'suivre', 'où est', 'statut', 'état', 'tracking'],
    question: 'Comment suivre ma commande ?',
    answer: 'Pour suivre votre commande :\n1. Connectez-vous à votre compte\n2. Allez dans "Mes commandes"\n3. Cliquez sur la commande pour voir son statut détaillé\n\nVous recevrez aussi des notifications par email à chaque étape.'
  },
  {
    keywords: ['annuler', 'annulation', 'rembourser', 'remboursement'],
    question: 'Comment annuler une commande ?',
    answer: 'Vous pouvez annuler une commande tant qu\'elle n\'est pas encore "En préparation".\n\nAllez dans "Mes commandes" et cliquez sur "Annuler". Si la commande est déjà en préparation, contactez directement la boutique via le chat.'
  },

  // Livraison
  {
    keywords: ['livraison', 'livrer', 'délai', 'combien de temps', 'quand'],
    question: 'Quels sont les délais de livraison ?',
    answer: 'Les délais de livraison varient selon la boutique et votre localisation :\n- Antananarivo : 24-48h\n- Autres villes : 3-5 jours\n\nLe délai estimé est affiché lors de la commande.'
  },
  {
    keywords: ['frais', 'coût', 'prix livraison', 'gratuit'],
    question: 'Quels sont les frais de livraison ?',
    answer: 'Les frais de livraison dépendent de chaque boutique et de la zone de livraison. Ils sont calculés et affichés avant la validation de votre commande.\n\nCertaines boutiques offrent la livraison gratuite à partir d\'un certain montant !'
  },

  // Paiement
  {
    keywords: ['paiement', 'payer', 'moyen', 'méthode', 'carte', 'mobile money'],
    question: 'Quels sont les moyens de paiement ?',
    answer: 'Nous acceptons plusieurs moyens de paiement :\n- Mobile Money (MVola, Orange Money, Airtel Money)\n- Paiement à la livraison\n- Virement bancaire\n\nLes options disponibles dépendent de chaque boutique.'
  },
  {
    keywords: ['sécurisé', 'sécurité', 'sûr', 'confiance'],
    question: 'Le paiement est-il sécurisé ?',
    answer: 'Oui, tous les paiements sont 100% sécurisés. Nous utilisons des protocoles de cryptage pour protéger vos données. Vos informations bancaires ne sont jamais stockées sur nos serveurs.'
  },

  // Compte
  {
    keywords: ['inscription', 'inscrire', 'créer compte', 'nouveau compte'],
    question: 'Comment créer un compte ?',
    answer: 'Pour créer un compte :\n1. Cliquez sur "Inscription" en haut de la page\n2. Remplissez vos informations (nom, email, mot de passe)\n3. Validez votre email via le lien envoyé\n\nVous pouvez aussi vous connecter avec Google !'
  },
  {
    keywords: ['mot de passe', 'oublié', 'réinitialiser', 'changer'],
    question: 'J\'ai oublié mon mot de passe',
    answer: 'Pas de panique !\n1. Cliquez sur "Connexion"\n2. Cliquez sur "Mot de passe oublié"\n3. Entrez votre email\n4. Suivez le lien reçu par email pour créer un nouveau mot de passe'
  },

  // Vendeur
  {
    keywords: ['vendeur', 'vendre', 'boutique', 'devenir vendeur', 'ouvrir boutique'],
    question: 'Comment devenir vendeur ?',
    answer: 'Pour devenir vendeur sur Bazar\'Be :\n1. Créez un compte client\n2. Allez dans "Devenir vendeur"\n3. Remplissez le formulaire avec vos informations\n4. Soumettez les documents requis\n5. Attendez la validation (24-48h)\n\nUne fois approuvé, vous pourrez créer votre boutique !'
  },
  {
    keywords: ['loyer', 'box', 'location', 'emplacement'],
    question: 'Comment fonctionne la location de box ?',
    answer: 'Les vendeurs peuvent louer un emplacement (box) dans notre centre commercial :\n- Différentes tailles disponibles\n- Loyer mensuel selon l\'emplacement\n- Paiement via l\'interface vendeur\n\nContactez l\'administration pour plus d\'infos sur les disponibilités.'
  },

  // Produits
  {
    keywords: ['produit', 'article', 'disponible', 'stock', 'rupture'],
    question: 'Un produit est-il disponible ?',
    answer: 'La disponibilité est indiquée sur chaque fiche produit :\n- "En stock" : disponible immédiatement\n- "Stock limité" : quelques unités restantes\n- "Rupture" : temporairement indisponible\n\nVous pouvez activer une alerte pour être notifié du retour en stock.'
  },
  {
    keywords: ['qualité', 'authentique', 'original', 'garanti'],
    question: 'Les produits sont-ils authentiques ?',
    answer: 'Tous nos vendeurs sont vérifiés et s\'engagent à vendre des produits authentiques. En cas de doute sur un produit, vous pouvez :\n- Contacter la boutique\n- Signaler le produit\n- Demander un remboursement si non conforme'
  },

  // Contact
  {
    keywords: ['contact', 'contacter', 'joindre', 'téléphone', 'email', 'adresse'],
    question: 'Comment contacter le support ?',
    answer: 'Vous pouvez nous contacter de plusieurs façons :\n- Ce chat (réponse rapide)\n- Email : support@bazarbe.mg\n- Téléphone : +261 34 00 000 00\n- Formulaire de contact sur le site\n\nNotre équipe répond sous 24h ouvrées.'
  },
  {
    keywords: ['réclamation', 'problème', 'plainte', 'litige'],
    question: 'Comment faire une réclamation ?',
    answer: 'Pour toute réclamation :\n1. Allez dans "Mes commandes"\n2. Sélectionnez la commande concernée\n3. Cliquez sur "Signaler un problème"\n4. Décrivez le souci et ajoutez des photos si nécessaire\n\nNotre équipe traitera votre demande sous 48h.'
  },

  // Retours
  {
    keywords: ['retour', 'retourner', 'échanger', 'échange'],
    question: 'Comment retourner un produit ?',
    answer: 'Vous disposez de 7 jours après réception pour retourner un produit :\n1. Le produit doit être non utilisé et dans son emballage\n2. Contactez la boutique via "Mes commandes"\n3. Organisez le retour avec le vendeur\n4. Le remboursement est effectué sous 5 jours après réception'
  },

  // Horaires
  {
    keywords: ['horaire', 'ouvert', 'fermé', 'heure', 'ouverture'],
    question: 'Quels sont les horaires ?',
    answer: 'Notre plateforme est accessible 24h/24, 7j/7 !\n\nPour le centre commercial physique :\n- Lundi à Samedi : 9h - 20h\n- Dimanche : 10h - 18h\n\nLes horaires peuvent varier selon les boutiques.'
  }
];

// Réponse par défaut si aucune correspondance
const defaultResponse = {
  answer: 'Je n\'ai pas compris votre question. Pouvez-vous reformuler ?\n\nVoici les sujets sur lesquels je peux vous aider :\n- Commandes et suivi\n- Livraison et frais\n- Paiement\n- Compte et inscription\n- Devenir vendeur\n- Retours et réclamations\n\nOu tapez "aide" pour voir toutes les questions fréquentes.'
};

// Message de bienvenue
const welcomeMessage = {
  answer: 'Bonjour ! Je suis l\'assistant virtuel de Bazar\'Be. Comment puis-je vous aider ?\n\nVous pouvez me poser des questions sur :\n- Vos commandes\n- La livraison\n- Les paiements\n- Votre compte\n- Et plus encore !'
};

// Liste des questions pour "aide"
const helpMessage = {
  answer: 'Voici les questions fréquentes :\n\n' +
    faqData.map((faq, i) => `${i + 1}. ${faq.question}`).join('\n') +
    '\n\nCliquez sur une question ou posez la vôtre !'
};

module.exports = {
  faqData,
  defaultResponse,
  welcomeMessage,
  helpMessage
};
