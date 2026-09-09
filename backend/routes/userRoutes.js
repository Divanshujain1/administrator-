const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const { validateCreateUser } = require('../middleware/validationMiddleware');

router.get('/', verifyToken, requireRole('ADMIN'), userController.getUsers);
router.post('/', verifyToken, requireRole('ADMIN'), validateCreateUser, userController.createUser);
router.get('/:id', verifyToken, requireRole('ADMIN'), userController.getUserById);

module.exports = router;
