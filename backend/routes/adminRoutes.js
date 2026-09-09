const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const auditController = require('../controllers/auditController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.get('/stats', verifyToken, requireRole('ADMIN'), adminController.getAdminStats);
router.get('/audit-logs', verifyToken, requireRole('ADMIN'), auditController.getAuditLogs);

module.exports = router;
