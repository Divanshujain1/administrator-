const { AuditLog } = require('../models');

const getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.findAll({
      order: [['createdAt', 'DESC']],
      limit: 100
    });

    return res.json({ logs });
  } catch (err) {
    return res.status(500).json({ message: 'Error fetching audit logs', error: err.message });
  }
};

module.exports = {
  getAuditLogs
};
