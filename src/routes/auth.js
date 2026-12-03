const express = require('express');
const { register, login } = require('../controllers/authController');
const { validateCredentials, validateLogin } = require('../middleware/validate');

const router = express.Router();

router.post('/register', validateCredentials, register);
router.post('/login', validateLogin, login);

module.exports = router;
