const express = require('express');
const router = express.Router();
const ratingController = require('../controllers/ratingController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const { validateRating } = require('../middleware/validationMiddleware');

router.post('/', verifyToken, requireRole('USER'), validateRating, ratingController.submitRating);
router.get('/owner-dashboard', verifyToken, requireRole('STORE_OWNER'), ratingController.getOwnerDashboard);
router.post('/:id/reply', verifyToken, requireRole('STORE_OWNER'), ratingController.replyToRating);

module.exports = router;
