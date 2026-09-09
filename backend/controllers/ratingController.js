const { Rating, Store, User } = require('../models');
const logAudit = require('../utils/auditLogger');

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

      await logAudit({
        action: 'RATING_MODIFIED',
        details: `User rated store "${store.name}" with ${rating} stars`,
        user: req.user,
        req
      });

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

    await logAudit({
      action: 'RATING_SUBMITTED',
      details: `User submitted ${rating}-star rating for store "${store.name}"`,
      user: req.user,
      req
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
        address: store.address,
        category: store.category
      },
      avgRating,
      totalRatings,
      ratings
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error loading owner dashboard', error: err.message });
  }
};

const replyToRating = async (req, res) => {
  try {
    const { id } = req.params;
    const { ownerReply } = req.body;
    const ownerId = req.user.id;

    if (!ownerReply || !ownerReply.trim()) {
      return res.status(400).json({ message: 'Reply text is required' });
    }

    const rating = await Rating.findByPk(id, {
      include: [{ model: Store, as: 'store' }]
    });

    if (!rating) {
      return res.status(404).json({ message: 'Rating not found' });
    }

    if (rating.store.ownerId !== ownerId) {
      return res.status(403).json({ message: 'Unauthorized: You are not the owner of this store' });
    }

    rating.ownerReply = ownerReply.trim();
    rating.ownerRepliedAt = new Date();
    await rating.save();

    await logAudit({
      action: 'OWNER_REPLIED_TO_RATING',
      details: `Store owner replied to review ID ${rating.id} for "${rating.store.name}"`,
      user: req.user,
      req
    });

    return res.json({
      message: 'Reply posted successfully',
      rating
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error posting reply', error: err.message });
  }
};

module.exports = {
  submitRating,
  getOwnerDashboard,
  replyToRating
};
