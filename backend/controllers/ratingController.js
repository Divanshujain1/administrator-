const { Rating, Store, User } = require('../models');

const submitRating = async (req, res) => {
  try {
    const { storeId, rating } = req.body;
    const userId = req.user.id;

    const store = await Store.findByPk(storeId);
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }

    const existingRating = await Rating.findOne({
      where: { userId, storeId }
    });

    if (existingRating) {
      existingRating.rating = rating;
      await existingRating.save();
      return res.json({
        message: 'Rating modified successfully',
        rating: existingRating
      });
    }

    const newRating = await Rating.create({
      userId,
      storeId,
      rating
    });

    return res.status(201).json({
      message: 'Rating submitted successfully',
      rating: newRating
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error submitting rating', error: err.message });
  }
};

const getOwnerDashboard = async (req, res) => {
  try {
    const ownerId = req.user.id;

    const store = await Store.findOne({
      where: { ownerId },
      include: [
        {
          model: Rating,
          as: 'ratings',
          include: [
            {
              model: User,
              as: 'user',
              attributes: ['id', 'name', 'email', 'address']
            }
          ]
        }
      ]
    });

    if (!store) {
      return res.json({
        store: null,
        avgRating: 0,
        totalRatings: 0,
        ratings: []
      });
    }

    const ratings = store.ratings || [];
    const totalRatings = ratings.length;
    const sum = ratings.reduce((acc, curr) => acc + curr.rating, 0);
    const avgRating = totalRatings > 0 ? Number((sum / totalRatings).toFixed(1)) : 0;

    return res.json({
      store: {
        id: store.id,
        name: store.name,
        email: store.email,
        address: store.address
      },
      avgRating,
      totalRatings,
      ratings
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error loading owner dashboard', error: err.message });
  }
};

module.exports = {
  submitRating,
  getOwnerDashboard
};
