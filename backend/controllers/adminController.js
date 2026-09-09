const { User, Store, Rating } = require('../models');

const getAdminStats = async (req, res) => {
  try {
    const [totalUsers, totalStores, totalRatings] = await Promise.all([
      User.count(),
      Store.count(),
      Rating.count()
    ]);

    return res.json({
      totalUsers,
      totalStores,
      totalRatings
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error retrieving admin statistics', error: err.message });
  }
};

module.exports = {
  getAdminStats
};
