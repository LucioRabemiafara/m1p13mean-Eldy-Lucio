const express = require('express')
const loginController = require('../controllers/admin/loginController')

const routes = express.Router()

routes.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const response = await loginController.login(email, password);
        
        res.status(200).json(response);
        
    } catch (error) {
        next(error);
    }
});



module.exports = routes
