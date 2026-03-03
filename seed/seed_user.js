// seeds/user.seed.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = require('../src/models/User');
const { roles } = require('../src/utils/validators/userValidator');

require('dotenv').config();

// Schéma utilisateur (copie de votre modèle)


const User = userSchema ; // mongoose.model('User', userSchema);

// Configuration
const MONGODB_URI = process.env.MONGODB_URI;
const DEFAULT_PASSWORD = 'Test123456'; // Mot de passe commun pour tous les comptes de test

// Données de seeding
const seedData = [
  // === ADMINISTRATEURS ===
  {
    nom: 'Super',
    prenom: 'Admin',
    email: 'admin@demo.com',
    telephone: '+33601010101',
    adresse: {
      rue: '1 Avenue de l\'Administration',
      ville: 'Paris',
      codePostal: '75001'
    },
    role: roles.admin,
    actif: true,
    derniereConnexion: new Date('2024-01-15')
  },
  {
    nom: 'Backup',
    prenom: 'Admin',
    email: 'admin2@demo.com',
    telephone: '+33601010102',
    role: roles.admin,
    actif: true
  },

  // === BOUTIQUES / VENDEURS ===
  {
    nom: 'Dupont',
    prenom: 'Marie',
    email: 'boutique@demo.com',
    telephone: '+33602020202',
    adresse: {
      rue: '25 Rue du Commerce',
      ville: 'Lyon',
      codePostal: '69001'
    },
    role: roles.boutique,
    actif: true,
    derniereConnexion: new Date('2024-01-20')
  },
  {
    nom: 'Martin',
    prenom: 'Pierre',
    email: 'boutique2@demo.com',
    telephone: '+33602020203',
    adresse: {
      rue: '8 Place Bellecour',
      ville: 'Lyon',
      codePostal: '69002'
    },
    role: roles.boutique,
    actif: true
  },
  {
    nom: 'Fermée',
    prenom: 'Boutique',
    email: 'boutique.inactive@demo.com',
    role: roles.boutique,
    actif: false // Pour tester le login avec compte inactif
  },

  // === ACHETEURS ===
  {
    nom: 'Durand',
    prenom: 'Sophie',
    email: 'acheteur@demo.com',
    telephone: '+33603030303',
    adresse: {
      rue: '12 Rue des Lilas',
      ville: 'Marseille',
      codePostal: '13001'
    },
    role: roles.acheteur,
    actif: true,
    derniereConnexion: new Date()
  },
  {
    nom: 'Lefebvre',
    prenom: 'Jean',
    email: 'acheteur2@demo.com',
    telephone: '+33603030304',
    role: roles.acheteur,
    actif: true
  },
  {
    nom: 'Inactif',
    prenom: 'Client',
    email: 'acheteur.inactif@demo.com',
    role: roles.acheteur,
    actif: false // Pour tester le blocage login
  },

  // === CAS LIMITES POUR TESTS ===
  {
    nom: 'Spécial',
    prenom: 'Caractères-._',
    email: 'test.special-chars@demo-test.com',
    role: roles.acheteur,
    actif: true
  },
  {
    nom: 'Long',
    prenom: 'NomTrèsLongPourTesterLaffichageEtLesContraintes',
    email: 'long.name@demo.com',
    role: roles.acheteur,
    actif: true
  }
];

// Fonction principale de seeding
async function seedDatabase() {
  try {
    console.log('🔌 Connexion à MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connecté à MongoDB');

    // Nettoyage optionnel (décommenter si besoin)
    console.log('🧹 Nettoyage de la collection users...');
    await User.deleteMany({});
    console.log('✅ Collection nettoyée');

    // Hash des mots de passe et préparation des documents
    console.log('🔐 Hashage des mots de passe...');
    const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, 10);
    
    const usersToInsert = seedData.map(user => ({
      ...user,
      motDePasse: hashedPassword,
      dateInscription: user.dateInscription || new Date()
    }));

    // Insertion
    console.log('🌱 Insertion des utilisateurs...');
    const result = await User.insertMany(usersToInsert);
    
    console.log(`\n✅ ${result.length} utilisateurs créés avec succès !\n`);
    
    // Affichage récapitulatif
    console.log('📋 RÉCAPITULATIF DES COMPTES DE TEST:');
    console.log('=' .repeat(60));
    console.log(`Mot de passe commun: ${DEFAULT_PASSWORD}`);
    console.log('=' .repeat(60));
    
    // Groupés par rôle
    const admins = result.filter(u => u.role === roles.admin);
    const boutiques = result.filter(u => u.role === roles.boutique);
    const acheteurs = result.filter(u => u.role === roles.acheteur);

    console.log(`\n👑 ADMINISTRATEURS (${admins.length}):`);
    admins.forEach(u => {
      console.log(`   • ${u.prenom} ${u.nom} - ${u.email} [${u.actif ? 'ACTIF' : 'INACTIF'}]`);
    });

    console.log(`\n🏪 BOUTIQUES (${boutiques.length}):`);
    boutiques.forEach(u => {
      console.log(`   • ${u.prenom} ${u.nom} - ${u.email} [${u.actif ? 'ACTIF' : 'INACTIF'}]`);
    });

    console.log(`\n🛒 ACHETEURS (${acheteurs.length}):`);
    acheteurs.forEach(u => {
      console.log(`   • ${u.prenom} ${u.nom} - ${u.email} [${u.actif ? 'ACTIF' : 'INACTIF'}]`);
    });

    console.log('\n' + '=' .repeat(60));
    console.log('💡 POUR LES TESTS DE LOGIN:');
    console.log('   • Compte actif: admin@demo.com / Test123456');
    console.log('   • Compte inactif: boutique.inactive@demo.com / Test123456');
    console.log('   • Compte inactif: acheteur.inactif@demo.com / Test123456');
    console.log('=' .repeat(60));

  } catch (error) {
    console.error('❌ Erreur lors du seeding:', error.message);
    if (error.code === 11000) {
      console.error('   → Email dupliqué détecté. Vérifiez vos données.');
    }
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Déconnecté de MongoDB');
    process.exit(0);
  }
}

// Exécution
seedDatabase();