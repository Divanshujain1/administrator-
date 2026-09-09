const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');
const {
  validateSignup,
  validateLogin,
  validateChangePassword
} = require('../middleware/validationMiddleware');

router.post('/signup', validateSignup, authController.signup);
router.post('/login', validateLogin, authController.login);
router.post('/google', authController.googleAuth);
router.get('/me', verifyToken, authController.getMe);
router.post('/change-password', verifyToken, validateChangePassword, authController.changePassword);

module.exports = router;
