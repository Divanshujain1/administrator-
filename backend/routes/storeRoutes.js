const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const storeController = require('../controllers/storeController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const { validateCreateStore } = require('../middleware/validationMiddleware');

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'roxillar_super_secret_jwt_key_2026_production');
      req.user = decoded;
    } catch {}
  }
  next();
};

router.get('/', optionalAuth, storeController.getStores);
router.post('/', verifyToken, requireRole('ADMIN'), validateCreateStore, storeController.createStore);

module.exports = router;
