
/**
 * 
 * 
 *  ADMIN 
 * 
 * 
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

// const { getDb } = require('../../utils/config/db');


const MONGODB_URI = process.env.MONGODB_URI;


const {validateLogin,validateUser, roles} = require('../../utils/validators/userValidator');
const userSchema = require('../../models/User');

const login = async (email, password) => {
    try {
        // const db = getDb() ;
        const errors = validateLogin({ email, password });
        if (errors.length > 0) {
            throw { status: 400, errors };
        }

        console.log('🔌 Connexion à MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connecté à MongoDB');
        const User = userSchema;

        const user = await User.findOne({ email : email }) // db.collection('users').findOne({ email });
        console.log(user);
        
        if (!user || !(await bcrypt.compare(password, user.motDePasse)) || user.role !== roles.admin ) {
            throw { status: 401, error: 'Identifiants invalides' };
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        return {
            token,
            user: {
                _id: user._id,
                email: user.email,
                name: user.name,
                role: user.role
            }
        };
    } catch (error) {
        console.error('Login error:', error);
        throw error;
    }
};

module.exports = { login }
