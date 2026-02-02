
/**
 * 
 * 
 *  BOUTIQUE 
 * 
 * 
 */


const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../../utils/config/db') 
const { validateUser, validateLogin } = require('../validators/user.validator')

const {validateLogin,validateUser, roles} = require('../../utils/validators/userValidator')

const login = async (email, password) => {
    try {
        const db = getDb();
        
        const errors = validateLogin({ email, password });
        if (errors.length > 0) {
            throw { status: 400, errors };
        }

        const user = await db.collection('users').findOne({ email });
        if (!user || !(await bcrypt.compare(password, user.password)) || user.role !== roles.boutique ) {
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
