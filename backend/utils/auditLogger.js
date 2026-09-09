const { AuditLog } = require('../models');

const logAudit = async ({ action, details, user, req }) => {
  try {
    const userId = user?.id || null;
    const userEmail = user?.email || 'System';
    const role = user?.role || 'Guest';
    const ipAddress = req?.ip || req?.headers?.['x-forwarded-for'] || '127.0.0.1';

    await AuditLog.create({
      action,
      details,
      userId,
      userEmail,
      role,
      ipAddress
    });
  } catch (err) {
    console.error('Audit Log Error:', err.message);
  }
};

module.exports = logAudit;
